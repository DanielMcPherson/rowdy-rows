// Lane Battle — computer opponent. Rule-based, with play styles (for balance testing)
// and levels (for people). It only acts through LB.play, like a person.
(function (LB) {
  function rngFrom(seed) {
    var s = (seed >>> 0) || 7;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }

  // gens: how many generators to aim for at times genAt (seconds).
  LB.AI_STYLES = {
    // Medium economy, steady three-unit pushes into the weakest row, one shooter per row once it can afford it.
    balanced: { gens: [2, 4, 5, 6], genAt: [0, 30, 70, 130], shooters: 1, defAfter: 60, wall: false, lobAfter: 999, mines: true,
      attackAfter: 35, reserve: 75, wave: 3, bank: 150, spread: false, mix: { runner: 2, grunt: 4, brute: 2, ranged: 2, hopper: 2, bomber: 1 } },
    // Heavy standing defence, then slow brute-led pushes.
    turtle:   { gens: [2, 5, 7, 8], genAt: [0, 30, 70, 120], shooters: 2, defAfter: 10, wall: true, lobAfter: 60, mines: true,
      attackAfter: 130, reserve: 200, wave: 3, bank: 250, spread: false, mix: { runner: 0, grunt: 2, brute: 5, ranged: 2, hopper: 2, bomber: 1 } },
    // Small economy, attacks from the first second.
    rusher:   { gens: [1, 2, 3, 3], genAt: [0, 60, 120, 200], shooters: 0, defAfter: 999, wall: false, lobAfter: 999, mines: false,
      attackAfter: 0, reserve: 0, wave: 2, bank: 0, spread: false, mix: { runner: 3, grunt: 5, brute: 1, ranged: 1, hopper: 3, bomber: 2 } },
    // Big economy, defends only when attacked, then sends huge waves.
    greedy:   { gens: [3, 6, 9, 10], genAt: [0, 20, 50, 90], shooters: 0, defAfter: 999, wall: false, lobAfter: 999, mines: false,
      attackAfter: 90, reserve: 200, wave: 3, bank: 400, spread: false, mix: { runner: 1, grunt: 3, brute: 4, ranged: 2, hopper: 2, bomber: 1 } },
    // Ranged attackers behind a few lobbers.
    sniper:   { gens: [2, 4, 6, 7], genAt: [0, 35, 80, 140], shooters: 1, defAfter: 30, wall: false, lobAfter: 70, mines: true,
      attackAfter: 30, reserve: 120, wave: 2, bank: 120, spread: false, mix: { runner: 0, grunt: 1, brute: 1, ranged: 5, hopper: 1, bomber: 0 } },
  };
  // Tuned Dec 16 with tools/search.js and tools/balance.js (see docs/DESIGN.md).
  Object.assign(LB.AI_STYLES.balanced, {"gens": [2, 3, 5, 6], "genAt": [0, 30, 70, 120], "attackAfter": 40, "wave": 3, "bank": 200, "reserve": 100, "shooters": 0, "defAfter": 999});
  Object.assign(LB.AI_STYLES.turtle, {"gens": [2, 4, 5, 6], "genAt": [0, 30, 70, 120], "shooters": 1, "defAfter": 30, "wall": false, "lobAfter": 999, "attackAfter": 80, "wave": 4, "bank": 250, "reserve": 100});
  Object.assign(LB.AI_STYLES.sniper, {"gens": [2, 3, 5, 6], "genAt": [0, 30, 70, 120], "shooters": 0, "defAfter": 999, "lobAfter": 999, "attackAfter": 40, "wave": 3, "bank": 200, "reserve": 100, "mix": {"runner": 0, "grunt": 2, "brute": 1, "ranged": 5, "hopper": 1, "bomber": 0}});
  LB.AI_LEVELS = {
    easy:   { period: 2.2, actions: 1, react: 0.55, noise: 0.45, mines: false },
    normal: { period: 1.1, actions: 2, react: 0.85, noise: 0.2,  mines: true },
    hard:   { period: 0.5, actions: 3, react: 1.0,  noise: 0.05, mines: true },
  };

  var VAL = { shooter: 110, guard: 90, lobber: 150, wall: 60, mine: 90, gen: 0 };

  LB.AI = function (p, opts) {
    opts = opts || {};
    this.p = p;
    this.styleName = opts.style || 'balanced';
    this.S = LB.AI_STYLES[this.styleName];
    this.L = LB.AI_LEVELS[opts.level || 'normal'];
    this.rng = rngFrom(opts.seed || (p + 1) * 9973);
    this.timer = 0.5 + this.rng();
    this.plan = null; // a wave being saved for: { row, units }
  };

  LB.AI.prototype.interp = function (t) {
    var S = this.S, n = S.gens[0];
    for (var i = 0; i < S.genAt.length; i++) if (t >= S.genAt[i]) n = S.gens[i];
    return n;
  };

  LB.AI.prototype.look = function (g) {
    var p = this.p, C = g.cards, R = LB.ROWS, info = [];
    for (var r = 0; r < R; r++) info.push({ row: r, threat: 0, near: 99, lead: null, bigHp: 0, def: 0, shooters: 0, walls: 0, guards: 0, lobbers: 0,
      foeDef: 0, foeWalls: 0, foeShooters: 0, foeUnits: 0, mine: 0, myUnits: 0 });
    g.units.forEach(function (u) {
      var I = info[u.row], c = C[u.type], frac = u.hp / u.maxHp;
      if (u.owner !== p) {
        var dist = p === 0 ? u.x : LB.COLS - u.x;     // how far from my base edge
        I.threat += c.cost * frac * (1 + Math.max(0, (LB.COLS - dist) / LB.COLS));
        I.foeUnits += c.cost * frac;
        if (dist < I.near) { I.near = dist; I.lead = u; }
        if (u.hp > 300) I.bigHp += u.hp;
      } else { I.def += 0.6 * c.cost * frac; I.myUnits += c.cost * frac; }
    });
    g.pieces.forEach(function (q) {
      var I = info[q.row], frac = q.hp / q.maxHp, v = (VAL[q.type] || 0) * (q.type === 'wall' || q.type === 'guard' ? frac : 1);
      if (q.type === 'mine' && !q.armed) v *= 0.4;
      if (q.owner === p) {
        I.def += v;
        if (q.type === 'shooter') I.shooters++; if (q.type === 'wall') I.walls++; if (q.type === 'guard') I.guards++;
        if (q.type === 'lobber') I.lobbers++; if (q.type === 'mine') I.mine++;
      } else {
        I.foeDef += v;
        if (q.type === 'wall') I.foeWalls++; if (q.type === 'shooter' || q.type === 'lobber') I.foeShooters++;
      }
    });
    return info;
  };

  // First free cell in row r trying depths in order; skips cells an enemy already stands past.
  LB.AI.prototype.cell = function (g, r, depths, lead) {
    for (var i = 0; i < depths.length; i++) {
      var col = LB.colOf(this.p, depths[i]);
      if (g.grid[r][col]) continue;
      if (lead) { var behind = this.p === 0 ? (col + 0.5 < lead.x - 0.6) : (col + 0.5 > lead.x + 0.6); if (!behind) continue; }
      return col;
    }
    return -1;
  };

  LB.AI.prototype.tryPlay = function (g, card, r, col) {
    var why = LB.canPlay(g, this.p, card, r, col);
    if (why) return false;
    return LB.play(g, this.p, card, r, col) === '';
  };

  LB.AI.prototype.pickUnit = function (g, I, P) {
    var S = this.S, w = {}, total = 0, rng = this.rng;
    for (var k in S.mix) w[k] = S.mix[k];
    if (I.foeWalls > 0) { w.hopper += 3; w.brute += 2; w.runner *= 0.3; }
    if (I.foeShooters >= 2) { w.brute += 3; w.runner *= 0.3; }
    if (I.foeDef < 30) { w.runner += 3; }
    if (I.foeUnits > 150) { w.bomber += 2; w.grunt += 2; }
    for (var k2 in w) { var c = g.cards[k2]; if (P.cd[k2] > 0 || P.energy < c.cost) w[k2] = 0; total += w[k2]; }
    if (total <= 0) return null;
    var x = rng() * total;
    for (var k3 in w) { x -= w[k3]; if (x <= 0 && w[k3] > 0) return k3; }
    return null;
  };

  LB.AI.prototype.think = function (g) {
    this.timer -= LB.DT;
    if (this.timer > 0 || g.over) return;
    this.timer = this.L.period * (0.75 + 0.5 * this.rng());
    var p = this.p, P = g.players[p], S = this.S, L = this.L, rng = this.rng, t = g.t, self = this;
    var info = this.look(g), acts = L.actions;
    var myGens = g.pieces.filter(function (q) { return q.owner === p && q.type === 'gen'; }).length;

    // 1. Answer threats, worst first.
    var rows = info.slice().sort(function (a, b) { return (b.threat - b.def) - (a.threat - a.def); });
    for (var i = 0; i < rows.length && acts > 0; i++) {
      var I = rows[i];
      if (I.threat <= 0 || I.threat < I.def * 0.85) continue;
      if (rng() > L.react) continue;
      var done = false;
      if (I.near < 3.2) {
        // Close to home: send someone straight out of the gate to meet it.
        var pick = I.bigHp > 0 ? ['bomber', 'grunt', 'runner'] : ['grunt', 'runner', 'bomber'];
        for (var a = 0; a < pick.length && !done; a++) done = this.tryPlay(g, pick[a], I.row, 0);
      }
      if (!done && I.shooters === 0) { var col = this.cell(g, I.row, [2, 3, 1, 4, 0], I.lead); if (col >= 0) done = this.tryPlay(g, 'shooter', I.row, col); }
      if (!done && I.bigHp > 0 && L.mines && I.mine === 0 && I.lead) {
        var sp = g.cards[I.lead.type].speed, cells = Math.floor(I.near - g.cards.mine.arm * sp - 0.5);
        if (cells >= 1) { var mc = this.cell(g, I.row, [Math.min(5, cells), Math.min(5, cells) - 1], I.lead); if (mc >= 0) done = this.tryPlay(g, 'mine', I.row, mc); }
      }
      if (!done && I.threat > 320 && I.lobbers === 0) { var lc0 = this.cell(g, I.row, [1, 2, 0, 3], I.lead); if (lc0 >= 0) done = this.tryPlay(g, 'lobber', I.row, lc0); }
      if (!done && I.walls === 0) { var wc = this.cell(g, I.row, [4, 5, 3], I.lead); if (wc >= 0) done = this.tryPlay(g, 'wall', I.row, wc); }
      if (!done) { var gc = this.cell(g, I.row, [3, 4, 2], I.lead); if (gc >= 0) done = this.tryPlay(g, 'guard', I.row, gc); }
      if (!done && I.near < 6) { var pk = ['grunt', 'runner']; for (var b = 0; b < pk.length && !done; b++) done = this.tryPlay(g, pk[b], I.row, 0); }
      if (done) acts--;
    }
    if (acts <= 0) return;

    // 2. Economy.
    if (myGens < this.interp(t)) {
      var order = [0, 1, 2, 3, 4], rs = [2, 1, 3, 0, 4];
      for (var d = 0; d < 2 && acts > 0; d++) for (var k = 0; k < rs.length; k++) {
        var gcol = LB.colOf(p, order[d]);
        if (!g.grid[rs[k]][gcol] && this.tryPlay(g, 'gen', rs[k], gcol)) { acts--; d = 9; break; }
      }
      if (acts <= 0) return;
    }

    // 3. Standing defence.
    if (t >= S.defAfter) {
      var byWeak = info.slice().sort(function (a, b) { return a.shooters - b.shooters || b.threat - a.threat; });
      for (var j = 0; j < byWeak.length && acts > 0; j++) {
        var J = byWeak[j];
        if (J.shooters < S.shooters && P.energy >= 100 + 25) {
          var sc = this.cell(g, J.row, [2, 3, 1, 4], J.lead); if (sc >= 0 && this.tryPlay(g, 'shooter', J.row, sc)) acts--;
        } else if (S.wall && J.shooters > 0 && J.walls === 0 && P.energy >= 50 + S.reserve * 0.5) {
          var wcol = this.cell(g, J.row, [5, 4], J.lead); if (wcol >= 0 && this.tryPlay(g, 'wall', J.row, wcol)) acts--;
        } else if (t >= S.lobAfter && J.lobbers === 0 && P.energy >= 150 + S.reserve * 0.5) {
          var lc = this.cell(g, J.row, [1, 2, 3], J.lead); if (lc >= 0 && this.tryPlay(g, 'lobber', J.row, lc)) acts--;
        }
      }
      if (acts <= 0) return;
    }

    // 4. Offence.
    if (t >= S.attackAfter) {
      if (!this.plan) {
        var target = info.slice().sort(function (a, b) { return (a.foeDef + a.foeUnits * 0.7) - (b.foeDef + b.foeUnits * 0.7); })[0].row;
        if (rng() < L.noise) target = Math.floor(rng() * LB.ROWS);
        this.plan = { row: target, left: S.wave };
      }
      var need = S.reserve + (this.plan.left === S.wave ? (S.bank || 0) : 0);
      while (acts > 0 && this.plan && P.energy >= need + 40) {
        var u = this.pickUnit(g, info[this.plan.row], P);
        if (!u || !this.tryPlay(g, u, this.plan.row, 0)) break;
        acts--; need = S.reserve;
        if (--this.plan.left <= 0) this.plan = null;
        else if (S.spread) { var used = this.plan.row, alt = info.filter(function (x) { return x.row !== used; })
          .sort(function (a, b) { return (a.foeDef + a.foeUnits * 0.7) - (b.foeDef + b.foeUnits * 0.7); })[0]; this.plan.row = alt.row; }
      }
    }
  };
})(LB);
if (typeof module !== 'undefined') module.exports = LB;
