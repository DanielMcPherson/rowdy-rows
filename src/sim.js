// Lane Battle — rules and simulation. Pure logic, no drawing, deterministic for a seed.
// Runs in the browser (global LB) and in Node (tools/balance.js loads it with vm).
var LB = (typeof LB !== 'undefined') ? LB : {};
(function (LB) {
  LB.ROWS = 5;
  LB.COLS = 15;          // P1 home 0..5, middle 6..8, P2 home 9..14
  LB.HOME = 6;
  LB.DT = 0.05;          // 20 steps per second
  LB.START_ENERGY = 150;
  LB.BASE_HP = 12;
  LB.OVERTIME = 270;     // seconds: frenzy — income and breach damage double, attackers hit pieces twice as hard and move faster
  LB.TIME_LIMIT = 540;   // seconds: most base left wins

  // Shared stats. Themes only change names, art and flavour.
  // kind piece = placed on a home cell; kind unit = sent from your gate down a row.
  LB.CARDS = {
    gen:     { kind: 'piece', role: 'eco',   cost: 75,  hp: 70,  cd: 5,  rate: 11, yield: 25, first: 4 },
    wall:    { kind: 'piece', role: 'wall',  cost: 50,  hp: 480, cd: 14 },
    shooter: { kind: 'piece', role: 'shoot', cost: 100, hp: 90,  cd: 7.5, build: 4, range: 7, reload: 1.2, dmg: 25, pspeed: 9 },
    guard:   { kind: 'piece', role: 'melee', cost: 75,  hp: 220, cd: 9,  build: 3,  reach: 1.2, reload: 1.0, dmg: 42 },
    lobber:  { kind: 'piece', role: 'lob',   cost: 150, hp: 90,  cd: 12, range: 8, reload: 2.6, dmg: 22, splash: 0.9, slow: 0.5, slowT: 3, flight: 0.9 },
    mine:    { kind: 'piece', role: 'mine',  cost: 25,  hp: 40,  cd: 16, arm: 8, dmg: 190, splash: 0.7 },
    runner:  { kind: 'unit', cost: 40,  hp: 70,  cd: 4,  speed: 1.8,  reload: 0.6, dmg: 11, reach: 0.45, breach: 1 },
    grunt:   { kind: 'unit', cost: 75,  hp: 210, cd: 6,  speed: 1.0,  reload: 1.0, dmg: 26, reach: 0.45, breach: 1 },
    brute:   { kind: 'unit', cost: 200, hp: 620, cd: 15, speed: 0.6,  reload: 1.5, dmg: 72, reach: 0.5,  breach: 2, siege: 1.5 },
    ranged:  { kind: 'unit', cost: 110, hp: 150, cd: 8,  speed: 0.85, reload: 1.3, dmg: 25, range: 4.5, pspeed: 7, breach: 1 },
    hopper:  { kind: 'unit', cost: 100, hp: 130, cd: 8,  speed: 1.25, reload: 1.0, dmg: 21, reach: 0.45, breach: 1, hops: 1, hopT: 0.7 },
    bomber:  { kind: 'unit', cost: 90,  hp: 80,  cd: 10, speed: 1.2,  dmg: 230, splash: 1.0, splashDmg: 70, reach: 0.45, breach: 1 },
  };
  LB.ORDER = ['gen', 'wall', 'shooter', 'guard', 'lobber', 'mine', 'runner', 'grunt', 'brute', 'ranged', 'hopper', 'bomber'];
  LB.PIECES = LB.ORDER.filter(function (k) { return LB.CARDS[k].kind === 'piece'; });
  LB.UNITS = LB.ORDER.filter(function (k) { return LB.CARDS[k].kind === 'unit'; });
  LB.PASSIVE = { every: 4, amount: 18 };

  LB.dir = function (p) { return p === 0 ? 1 : -1; };
  // depth 0 = rearmost home column, 5 = front of home.
  LB.colOf = function (p, depth) { return p === 0 ? depth : LB.COLS - 1 - depth; };
  LB.depthOf = function (p, col) { return p === 0 ? col : LB.COLS - 1 - col; };
  LB.inHome = function (p, col) { var d = LB.depthOf(p, col); return d >= 0 && d < LB.HOME; };
  LB.gateX = function (p) { return p === 0 ? 0.3 : LB.COLS - 0.3; };

  function rngFrom(seed) {
    var s = (seed >>> 0) || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }

  function newPlayer() {
    return { energy: LB.START_ENERGY, base: LB.BASE_HP, cd: {}, incomeT: 0,
      stats: { spent: 0, energyMade: 0, placed: {}, spentBy: {}, breaches: 0, kills: 0, lost: 0 } };
  }

  LB.newGame = function (opts) {
    opts = opts || {};
    var g = { t: 0, rng: rngFrom(opts.seed || 12345), players: [newPlayer(), newPlayer()],
      pieces: [], units: [], shots: [], events: [], grid: [], over: false, winner: -1,
      nextId: 1, cards: opts.cards || LB.CARDS };
    for (var r = 0; r < LB.ROWS; r++) { g.grid.push(new Array(LB.COLS).fill(null)); }
    LB.ORDER.forEach(function (k) { g.players[0].cd[k] = 0; g.players[1].cd[k] = 0; });
    return g;
  };

  LB.overtime = function (g) { return g.t >= LB.OVERTIME; };

  // Each generator you already have makes the next one dearer (stops runaway economies).
  LB.GEN_STEP = 50;
  LB.GEN_STEP2 = 0;       // extra cost per energy maker squared
  LB.GEN_CAP = 99;        // most energy makers a side may own
  LB.BUILD_HP = 0.4;      // a piece that is still setting up starts at this share of its health
  LB.BREACH_BOUNTY = 40;  // energy the attacker gets per point of base damage
  LB.cost = function (g, p, card) {
    var c = g.cards[card];
    if (card !== 'gen') return c.cost;
    var n = 0; for (var i = 0; i < g.pieces.length; i++) if (g.pieces[i].owner === p && g.pieces[i].type === 'gen') n++;
    return c.cost + LB.GEN_STEP * n + LB.GEN_STEP2 * n * n;
  };
  LB.genCount = function (g, p) { var n = 0; for (var i = 0; i < g.pieces.length; i++) if (g.pieces[i].owner === p && g.pieces[i].type === 'gen') n++; return n; };

  // Why a placement would fail, or '' if it is fine.
  LB.canPlay = function (g, p, card, row, col) {
    if (g.over) return 'over';
    var c = g.cards[card], P = g.players[p];
    if (!c) return 'card';
    if (row < 0 || row >= LB.ROWS) return 'row';
    if (P.cd[card] > 0) return 'cooldown';
    if (card === 'gen' && LB.genCount(g, p) >= LB.GEN_CAP) return 'limit';
    if (P.energy < LB.cost(g, p, card)) return 'energy';
    if (c.kind === 'piece') {
      if (col < 0 || col >= LB.COLS || !LB.inHome(p, col)) return 'zone';
      if (g.grid[row][col]) return 'taken';
    }
    return '';
  };

  LB.play = function (g, p, card, row, col) {
    var why = LB.canPlay(g, p, card, row, col);
    if (why) return why;
    var c = g.cards[card], P = g.players[p], price = LB.cost(g, p, card);
    P.energy -= price; P.cd[card] = c.cd;
    P.stats.spent += price; P.stats.placed[card] = (P.stats.placed[card] || 0) + 1;
    P.stats.spentBy[card] = (P.stats.spentBy[card] || 0) + price;
    if (c.kind === 'piece') {
      var pc = { id: g.nextId++, type: card, owner: p, row: row, col: col, x: col + 0.5, hp: c.hp, maxHp: c.hp,
        timer: card === 'gen' ? c.first : (card === 'mine' ? c.arm : 0.3), armed: false, born: g.t, hitT: 0, actT: 0,
        build: c.build || 0, buildMax: c.build || 0 };
      if (pc.build > 0) pc.hp = Math.max(1, Math.round(c.hp * LB.BUILD_HP));
      g.pieces.push(pc); g.grid[row][col] = pc;
      g.events.push({ e: 'place', p: p, card: card, row: row, x: pc.x, id: pc.id });
    } else {
      var u = { id: g.nextId++, type: card, owner: p, row: row, x: LB.gateX(p), hp: c.hp, maxHp: c.hp,
        reload: 0, slowT: 0, hops: c.hops || 0, hop: null, state: 'walk', born: g.t, hitT: 0, actT: 0, target: null };
      g.units.push(u);
      g.events.push({ e: 'send', p: p, card: card, row: row, x: u.x, id: u.id });
    }
    return '';
  };

  function damage(g, target, amt, src) {
    if (target.hp <= 0) return;
    target.hp -= amt; target.hitT = 0.15;
    if (target.hp <= 0) {
      target.hp = 0;
      if (src !== undefined && src >= 0) g.players[src].stats.kills++;
      g.players[target.owner].stats.lost++;
    }
  }

  function enemyUnitsInRow(g, p, row) {
    var out = [];
    for (var i = 0; i < g.units.length; i++) { var u = g.units[i]; if (u.owner !== p && u.row === row && u.hp > 0) out.push(u); }
    return out;
  }
  function enemyPiecesInRow(g, p, row) {
    var out = [];
    for (var i = 0; i < g.pieces.length; i++) { var q = g.pieces[i]; if (q.owner !== p && q.row === row && q.hp > 0) out.push(q); }
    return out;
  }

  function splash(g, p, row, x, radius, amt, hitPieces, hitUnits, slow, slowT) {
    if (hitUnits) enemyUnitsInRow(g, p, row).forEach(function (u) {
      if (!u.hop && Math.abs(u.x - x) <= radius) { damage(g, u, amt, p); if (slow) u.slowT = Math.max(u.slowT, slowT); }
    });
    if (hitPieces) enemyPiecesInRow(g, p, row).forEach(function (q) { if (Math.abs(q.x - x) <= radius + 0.3) damage(g, q, amt, p); });
  }

  // Nearest enemy thing ahead of unit u that it must stop for (melee reach).
  function blockerFor(g, u, reach) {
    var d = LB.dir(u.owner), best = null, bestD = 1e9;
    var us = enemyUnitsInRow(g, u.owner, u.row);
    for (var i = 0; i < us.length; i++) {
      var v = us[i]; if (v.hop) continue;
      var ahead = (v.x - u.x) * d;
      if (ahead >= -0.1 && ahead <= reach + 0.35 && ahead < bestD) { best = v; bestD = ahead; }
    }
    var ps = enemyPiecesInRow(g, u.owner, u.row);
    for (var j = 0; j < ps.length; j++) {
      var q = ps[j];
      if (q.type === 'mine' && q.armed) continue;           // armed traps don't block, they go off
      var edge = d > 0 ? q.col : q.col + 1;                 // near edge of the cell
      var gap = (edge - u.x) * d;
      var centerAhead = (q.x - u.x) * d;
      if (centerAhead > 0 && gap <= reach && gap < bestD) { best = q; bestD = gap; }
    }
    return best;
  }

  // First enemy target within range ahead (for ranged units: units or pieces).
  function rangedTarget(g, u, range) {
    var d = LB.dir(u.owner), best = null, bestD = 1e9;
    enemyUnitsInRow(g, u.owner, u.row).forEach(function (v) {
      var a = (v.x - u.x) * d; if (!v.hop && a >= -0.1 && a <= range && a < bestD) { best = v; bestD = a; }
    });
    enemyPiecesInRow(g, u.owner, u.row).forEach(function (q) {
      var a = (q.x - u.x) * d; if (a > 0 && a - 0.5 <= range && a < bestD) { best = q; bestD = a; }
    });
    return best;
  }

  LB.step = function (g) {
    if (g.over) return;
    var dt = LB.DT, C = g.cards, ot = LB.overtime(g);
    g.t += dt;
    if (g.events.length > 400) g.events.splice(0, g.events.length - 200); // the game drains events each frame
    // Passive income and cooldowns
    for (var p = 0; p < 2; p++) {
      var P = g.players[p];
      P.incomeT += dt;
      if (P.incomeT >= LB.PASSIVE.every) { P.incomeT -= LB.PASSIVE.every; var amt = LB.PASSIVE.amount * (ot ? 2 : 1); P.energy += amt; P.stats.energyMade += amt; }
      for (var k in P.cd) if (P.cd[k] > 0) P.cd[k] = Math.max(0, P.cd[k] - dt);
    }

    // Pieces
    for (var i = 0; i < g.pieces.length; i++) {
      var q = g.pieces[i]; if (q.hp <= 0) continue;
      var c = C[q.type], d = LB.dir(q.owner);
      if (q.hitT > 0) q.hitT -= dt; if (q.actT > 0) q.actT -= dt;
      if (q.build > 0) {                                   // still setting up: tougher by the second, does nothing yet
        var step = Math.min(dt, q.build); q.build -= dt;
        q.hp = Math.min(q.maxHp, q.hp + q.maxHp * (1 - LB.BUILD_HP) * step / q.buildMax);
        if (q.build <= 0) g.events.push({ e: 'ready', p: q.owner, row: q.row, x: q.x, card: q.type });
        continue;
      }
      q.timer -= dt;
      if (q.type === 'gen') {
        if (q.timer <= 0) { q.timer += c.rate; g.players[q.owner].energy += c.yield; g.players[q.owner].stats.energyMade += c.yield;
          q.actT = 0.6; g.events.push({ e: 'energy', p: q.owner, row: q.row, x: q.x, amt: c.yield }); }
      } else if (q.type === 'mine') {
        if (!q.armed && q.timer <= 0) { q.armed = true; g.events.push({ e: 'armed', p: q.owner, row: q.row, x: q.x }); }
        if (q.armed) {
          var trig = enemyUnitsInRow(g, q.owner, q.row).some(function (u) { return !u.hop && Math.abs(u.x - q.x) < 0.55; });
          if (trig) { splash(g, q.owner, q.row, q.x, c.splash, c.dmg, false, true); q.hp = 0; q.boom = true;
            g.events.push({ e: 'boom', p: q.owner, row: q.row, x: q.x, big: true }); }
        }
      } else if (q.type === 'shooter') {
        if (q.timer <= 0) {
          var tgt = enemyUnitsInRow(g, q.owner, q.row).some(function (u) { var a = (u.x - q.x) * d; return !u.hop && a > -0.3 && a <= c.range; });
          if (tgt) { q.timer = c.reload; q.actT = 0.25;
            g.shots.push({ owner: q.owner, row: q.row, x: q.x + d * 0.3, d: d, speed: c.pspeed, dmg: c.dmg, units: true, pieces: false, kind: 'shooter', maxX: q.x + d * (c.range + 0.5) });
            g.events.push({ e: 'shoot', p: q.owner, card: 'shooter', row: q.row, x: q.x }); }
        }
      } else if (q.type === 'guard') {
        if (q.timer <= 0) {
          var near = null, nd = 1e9;
          enemyUnitsInRow(g, q.owner, q.row).forEach(function (u) { var a = (u.x - q.x) * d; if (!u.hop && a >= -0.6 && a <= c.reach && Math.abs(a) < nd) { near = u; nd = Math.abs(a); } });
          if (near) { q.timer = c.reload; q.actT = 0.3; damage(g, near, c.dmg, q.owner); g.events.push({ e: 'swing', p: q.owner, row: q.row, x: q.x, tx: near.x }); }
        }
      } else if (q.type === 'lobber') {
        if (q.timer <= 0) {
          var best = null, bd = 1e9;
          enemyUnitsInRow(g, q.owner, q.row).forEach(function (u) { var a = (u.x - q.x) * d; if (!u.hop && a > -0.3 && a <= c.range && a < bd) { best = u; bd = a; } });
          if (best) { q.timer = c.reload; q.actT = 0.35;
            g.shots.push({ owner: q.owner, row: q.row, x: q.x, x0: q.x, tx: best.x, target: best, d: d, lob: true, t: 0, T: c.flight, dmg: c.dmg, kind: 'lobber' });
            g.events.push({ e: 'shoot', p: q.owner, card: 'lobber', row: q.row, x: q.x }); }
        }
      }
    }

    // Units
    for (var j = 0; j < g.units.length; j++) {
      var u = g.units[j]; if (u.hp <= 0) continue;
      var uc = C[u.type], ud = LB.dir(u.owner);
      if (u.hitT > 0) u.hitT -= dt; if (u.actT > 0) u.actT -= dt;
      if (u.slowT > 0) u.slowT -= dt;
      if (u.reload > 0) u.reload -= dt;
      if (u.hop) {
        u.hop.t += dt; var f = Math.min(1, u.hop.t / uc.hopT);
        u.x = u.hop.x0 + (u.hop.x1 - u.hop.x0) * f;
        if (f >= 1) u.hop = null;
        continue;
      }
      var blk = blockerFor(g, u, uc.reach || 0.45);
      if (blk) {
        u.target = blk.id;
        if (u.type === 'bomber') {
          damage(g, blk, uc.dmg, u.owner);
          splash(g, u.owner, u.row, blk.x, uc.splash, uc.splashDmg, true, true);
          u.hp = 0; u.boomed = true;
          g.events.push({ e: 'boom', p: u.owner, row: u.row, x: blk.x });
          continue;
        }
        if (u.type === 'hopper' && u.hops > 0 && blk.col !== undefined) {
          u.hops--; u.state = 'hop';
          var landing = (ud > 0 ? blk.col + 1 : blk.col) + ud * 0.3;
          u.hop = { t: 0, x0: u.x, x1: landing };
          g.events.push({ e: 'hop', p: u.owner, row: u.row, x: u.x });
          continue;
        }
        u.state = 'fight';
        if (u.reload <= 0) { u.reload = uc.reload; u.actT = 0.25;
          var hitAmt = uc.dmg; if (blk.col !== undefined) hitAmt *= (uc.siege || 1) * (ot ? 2 : 1);
          damage(g, blk, hitAmt, u.owner);
          g.events.push({ e: 'bite', p: u.owner, row: u.row, x: (u.x + blk.x) / 2 }); }
        continue;
      }
      if (u.type === 'ranged') {
        var rt = rangedTarget(g, u, uc.range);
        if (rt) {
          u.state = 'shoot'; u.target = rt.id;
          if (u.reload <= 0) { u.reload = uc.reload; u.actT = 0.25;
            g.shots.push({ owner: u.owner, row: u.row, x: u.x + ud * 0.3, d: ud, speed: uc.pspeed, dmg: uc.dmg, units: true, pieces: true, kind: 'ranged', maxX: u.x + ud * (uc.range + 0.6) });
            g.events.push({ e: 'shoot', p: u.owner, card: 'ranged', row: u.row, x: u.x }); }
          continue;
        }
      }
      u.state = 'walk'; u.target = null;
      var sp = uc.speed * (u.slowT > 0 ? (1 - C.lobber.slow) : 1) * (ot ? 1.25 : 1);
      u.x += ud * sp * dt;
      if ((ud > 0 && u.x >= LB.COLS) || (ud < 0 && u.x <= 0)) {
        var foe = g.players[1 - u.owner], dmgB = uc.breach * (ot ? 2 : 1);
        foe.base = Math.max(0, foe.base - dmgB);
        g.players[u.owner].stats.breaches += dmgB;
        if (LB.BREACH_BOUNTY) { g.players[u.owner].energy += LB.BREACH_BOUNTY * dmgB; g.players[u.owner].stats.energyMade += LB.BREACH_BOUNTY * dmgB; }
        u.hp = 0; u.breached = true;
        g.events.push({ e: 'breach', p: u.owner, row: u.row, x: u.x, amt: dmgB });
      }
    }

    // Shots
    for (var s = 0; s < g.shots.length; s++) {
      var sh = g.shots[s]; if (sh.dead) continue;
      if (sh.lob) {
        sh.t += dt;
        if (sh.target && sh.target.hp > 0 && !sh.target.hop) sh.tx = sh.target.x;
        sh.x = sh.x0 + (sh.tx - sh.x0) * Math.min(1, sh.t / sh.T);
        if (sh.t >= sh.T) { sh.dead = true; splash(g, sh.owner, sh.row, sh.tx, C.lobber.splash, sh.dmg, false, true, true, C.lobber.slowT);
          g.events.push({ e: 'splat', p: sh.owner, row: sh.row, x: sh.tx }); }
        continue;
      }
      var x0 = sh.x, x1 = sh.x + sh.d * sh.speed * dt, hit = null, hd = 1e9;
      var lo = Math.min(x0, x1) - 0.25, hi = Math.max(x0, x1) + 0.25;
      if (sh.units) enemyUnitsInRow(g, sh.owner, sh.row).forEach(function (v) { if (!v.hop && v.x >= lo && v.x <= hi) { var a = (v.x - x0) * sh.d; if (a < hd) { hit = v; hd = a; } } });
      if (sh.pieces) enemyPiecesInRow(g, sh.owner, sh.row).forEach(function (q) { if (q.x >= lo - 0.2 && q.x <= hi + 0.2) { var a = (q.x - x0) * sh.d; if (a < hd) { hit = q; hd = a; } } });
      if (hit) { damage(g, hit, sh.dmg, sh.owner); sh.dead = true; g.events.push({ e: 'hit', p: sh.owner, row: sh.row, x: hit.x, kind: sh.kind }); continue; }
      sh.x = x1;
      if ((sh.x - sh.maxX) * sh.d > 0 || sh.x < -1 || sh.x > LB.COLS + 1) sh.dead = true;
    }

    // Clean up
    var keep = [];
    for (var a = 0; a < g.pieces.length; a++) {
      var pc = g.pieces[a];
      if (pc.hp > 0) keep.push(pc);
      else { if (g.grid[pc.row][pc.col] === pc) g.grid[pc.row][pc.col] = null; if (!pc.boom) g.events.push({ e: 'destroyed', p: pc.owner, row: pc.row, x: pc.x, card: pc.type }); }
    }
    g.pieces = keep;
    var ku = [];
    for (var b = 0; b < g.units.length; b++) {
      var un = g.units[b];
      if (un.hp > 0) ku.push(un);
      else if (!un.breached && !un.boomed) g.events.push({ e: 'down', p: un.owner, row: un.row, x: un.x, card: un.type });
    }
    g.units = ku;
    g.shots = g.shots.filter(function (x) { return !x.dead; });

    // End of game
    var b0 = g.players[0].base, b1 = g.players[1].base;
    if (b0 <= 0 || b1 <= 0) { g.over = true; g.winner = (b0 <= 0 && b1 <= 0) ? -1 : (b0 <= 0 ? 1 : 0); g.reason = 'base'; }
    else if (g.t >= LB.TIME_LIMIT) {
      g.over = true; g.reason = 'time';
      var k0 = g.players[0].stats.kills, k1 = g.players[1].stats.kills;
      g.winner = b0 !== b1 ? (b0 > b1 ? 0 : 1) : (k0 !== k1 ? (k0 > k1 ? 0 : 1) : -1);
    }
    if (g.over) g.events.push({ e: 'over', winner: g.winner });
  };
})(LB);
if (typeof module !== 'undefined') module.exports = LB;
