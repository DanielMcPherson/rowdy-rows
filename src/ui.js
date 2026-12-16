// Lane Battle — screens, HUD, input and the match loop. Host-independent: main.js wires it to the page.
var UI = (typeof UI !== 'undefined') ? UI : {};
(function (UI) {
  var W = R.W, H = R.H;
  UI.TITLE = 'Rowdy Rows';
  var S = UI.s = {
    screen: 'title', mode: 'cpu', level: 'normal', theme: 'tidepool', g: null, ai: [null, null], fx: R.newFx(),
    sel: ['shooter', 'shooter'], cur: [{ row: 2, col: 3 }, { row: 2, col: 11 }], paused: false, hover: null,
    toast: [null, null], acc: 0, alpha: 0, hits: [], help: false, galleryPose: 0, loading: false, now: 0, overT: 0, speed: 1,
  };
  UI.sound = null; // set by host: function (name) {}
  function snd(n) { if (UI.sound) UI.sound(n); }
  function T() { return ART.themes[S.theme]; }
  function human(p) { return S.mode === 'pvp' || (S.mode === 'cpu' && p === 0); }
  UI.human = human;

  // ---------- match ----------
  UI.newMatch = function (seed) {
    S.g = LB.newGame({ seed: seed || (Date.now() & 0x7fffffff) });
    S.ai = [null, null];
    if (S.mode === 'cpu') {
      // Hard picks one of the three strongest plans each match, so it can't be beaten the same way every time.
      var hardPlans = ['rusher', 'balanced', 'greedy'], st0 = S.level === 'hard' ? hardPlans[Math.floor(Math.random() * 3)] : 'balanced';
      S.ai[1] = new LB.AI(1, { style: st0, level: S.level, seed: 17 + Math.floor(Math.random() * 100000) });
    }
    if (S.mode === 'watch') { var st = ['balanced', 'turtle', 'greedy', 'rusher', 'sniper']; S.ai[0] = new LB.AI(0, { style: st[Math.floor(Math.random() * 5)], level: 'hard', seed: 3 + Math.floor(Math.random() * 1e5) });
      S.ai[1] = new LB.AI(1, { style: st[Math.floor(Math.random() * 5)], level: 'hard', seed: 11 + Math.floor(Math.random() * 1e5) }); }
    S.fx = R.newFx(); S.sel = ['gen', 'gen']; S.cur = [{ row: 2, col: 1 }, { row: 2, col: LB.COLS - 2 }];
    S.paused = false; S.screen = 'play'; S.acc = 0; S.overT = 0;
  };

  UI.update = function (dt) {
    S.now += dt;
    if (S.screen !== 'play' || S.paused) { R.updateFx(S.fx, S.screen === 'play' ? 0 : dt); return; }
    var g = S.g;
    S.acc += Math.min(dt, 0.25) * S.speed;
    while (S.acc >= LB.DT) {
      S.acc -= LB.DT;
      g.units.forEach(function (u) { u.px = u.x; }); g.shots.forEach(function (s) { s.px = s.x; });
      for (var p = 0; p < 2; p++) if (S.ai[p]) S.ai[p].think(g);
      LB.step(g);
      for (var i = 0; i < g.events.length; i++) { var e = g.events[i]; R.fxEvent(S.fx, e, T()); soundFor(e); }
      g.events.length = 0;
      if (g.over) { S.screen = 'over'; snd('win'); break; }
    }
    S.alpha = S.acc / LB.DT;
    R.updateFx(S.fx, dt);
    for (var q = 0; q < 2; q++) if (S.toast[q] && (S.toast[q].t -= dt) <= 0) S.toast[q] = null;
  };
  var lastSnd = {};
  function soundFor(e) {
    var k = e.e === 'shoot' ? 'shoot' : e.e;
    if (['place', 'send', 'shoot', 'hit', 'boom', 'breach', 'down', 'destroyed', 'energy', 'splat', 'hop', 'bite'].indexOf(k) < 0) return;
    if (lastSnd[k] && S.now - lastSnd[k] < 0.06) return;
    lastSnd[k] = S.now; snd(k);
  }

  // ---------- player actions ----------
  var WHY = { limit: function () { return 'That\'s as many as you can have'; }, energy: function () { return 'Not enough ' + T().energy; }, cooldown: function () { return 'Still recharging'; },
    zone: function () { return 'Pieces go in your own area'; }, taken: function () { return 'That spot is taken'; } };
  UI.playAt = function (p, row, col) {
    var card = S.sel[p]; if (!card || !S.g) return;
    var why = LB.play(S.g, p, card, row, col);
    if (why) { S.toast[p] = { m: (WHY[why] || function () { return 'Can\'t do that'; })(), t: 1.4 }; snd('nope'); }
  };
  UI.pick = function (p, card) { S.sel[p] = card; snd('click'); };
  UI.cycle = function (p, d) { var i = LB.ORDER.indexOf(S.sel[p]); S.sel[p] = LB.ORDER[(i + d + LB.ORDER.length) % LB.ORDER.length]; snd('click'); };
  UI.moveCur = function (p, dr, dc) {
    var c = S.cur[p]; c.row = Math.max(0, Math.min(LB.ROWS - 1, c.row + dr));
    var nc = c.col + dc; if (LB.inHome(p, nc)) c.col = nc;
  };

  // ---------- input ----------
  UI.key = function (code) {
    if (S.screen === 'title') {
      if (S.help) { S.help = false; return; }
      if (code === 'Enter' || code === 'Space') startMatch();
      else if (code === 'KeyT' || code === 'ArrowRight') cycleTheme(1);
      else if (code === 'ArrowLeft') cycleTheme(-1);
      else if (code === 'KeyM' || code === 'ArrowDown') { var m = ['cpu', 'pvp', 'watch']; S.mode = m[(m.indexOf(S.mode) + 1) % 3]; }
      else if (code === 'KeyC') S.screen = 'gallery';
      return;
    }
    if (S.screen === 'gallery') { if (code === 'ArrowRight') cycleTheme(1); else if (code === 'ArrowLeft') cycleTheme(-1); else if (code === 'Escape' || code === 'Enter' || code === 'Backspace') S.screen = 'title'; else if (code === 'Space') S.galleryPose ^= 1; return; }
    if (S.screen === 'over') { if (code === 'Enter' || code === 'KeyR') UI.newMatch(); else if (code === 'Escape') S.screen = 'title'; return; }
    if (S.screen !== 'play') return;
    if (code === 'Escape' || code === 'KeyP') { S.paused = !S.paused; return; }
    if (S.paused) { if (code === 'KeyQ') S.screen = 'title'; return; }
    if (S.mode === 'watch') { if (code === 'Equal' || code === 'NumpadAdd') S.speed = Math.min(4, S.speed * 2); if (code === 'Minus' || code === 'NumpadSubtract') S.speed = Math.max(0.5, S.speed / 2); return; }
    var p2 = S.mode === 'pvp' ? 1 : 0; // in vs-computer mode both key sets steer you
    var A = { KeyW: [0, -1, 0], KeyS: [0, 1, 0], KeyA: [0, 0, -1], KeyD: [0, 0, 1], ArrowUp: [p2, -1, 0], ArrowDown: [p2, 1, 0], ArrowLeft: [p2, 0, -1], ArrowRight: [p2, 0, 1] }[code];
    if (A) { UI.moveCur(A[0], A[1], A[2]); return; }
    if (code === 'KeyQ') UI.cycle(0, -1); else if (code === 'KeyE') UI.cycle(0, 1);
    else if (code === 'Space' || code === 'KeyF') UI.playAt(0, S.cur[0].row, S.cur[0].col);
    else if (code === 'Comma' || code === 'BracketLeft') UI.cycle(p2, -1); else if (code === 'Period' || code === 'BracketRight') UI.cycle(p2, 1);
    else if (code === 'Enter' || code === 'NumpadEnter' || code === 'ShiftRight' || code === 'Slash') UI.playAt(p2, S.cur[p2].row, S.cur[p2].col);
    else {
      var digits = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];
      var di = digits.indexOf(code); if (di >= 0) UI.pick(0, LB.ORDER[di]);
      var np = ['Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Numpad5', 'Numpad6', 'Numpad7', 'Numpad8', 'Numpad9', 'Numpad0', 'NumpadDecimal', 'NumpadDivide'];
      var ni = np.indexOf(code); if (ni >= 0) UI.pick(p2, LB.ORDER[ni]);
    }
  };

  UI.pointer = function (x, y, type) {
    if (type === 'move') { S.hover = boardCell(x, y); return; }
    if (type !== 'down') return;
    for (var i = S.hits.length - 1; i >= 0; i--) { var h = S.hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { h.fn(); snd('click'); return; } }
    if (S.screen === 'title' && S.help) { S.help = false; return; }
    if (S.screen !== 'play' || S.paused) return;
    var c = boardCell(x, y); if (!c) return;
    var p = c.col < LB.HOME ? 0 : (c.col >= LB.COLS - LB.HOME ? 1 : -1);
    if (S.mode === 'cpu') p = 0;                       // vs computer: every click is yours
    if (p < 0 && S.mode === 'pvp') return;             // middle squares belong to no one
    if (p < 0 || !human(p)) return;
    if (!LB.inHome(p, c.col) && S.g.cards[S.sel[p]].kind !== 'unit') { S.toast[p] = { m: 'Pieces go in your own area', t: 1.4 }; snd('nope'); return; }
    if (!LB.inHome(p, c.col)) c.col = S.cur[p].col;
    S.cur[p].row = c.row; S.cur[p].col = c.col;
    UI.playAt(p, c.row, c.col);
  };
  function boardCell(x, y) {
    var col = Math.floor((x - R.BX) / R.CS), row = Math.floor((y - R.BY) / R.CS);
    if (col < 0 || col >= LB.COLS || row < 0 || row >= LB.ROWS) return null;
    return { row: row, col: col };
  }
  function cycleTheme(d) { var L = ART.list, i = L.indexOf(S.theme); S.theme = L[(i + d + L.length) % L.length]; R.loadTheme(S.theme); }
  function startMatch() { R.loadTheme(S.theme, function () { UI.newMatch(); }); }
  UI.startMatch = startMatch;

  // ---------- drawing ----------
  function button(ctx, label, x, y, w, h, on, fn, col, px) {
    R.rr(ctx, x, y, w, h, 12); ctx.fillStyle = on ? (col || '#ffd166') : 'rgba(255,255,255,.12)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = on ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.35)'; ctx.stroke();
    R.text(ctx, label, x + w / 2, y + h / 2 + 1, px || 22, on ? '#2b2233' : '#fff', 'center');
    if (fn) S.hits.push({ x: x, y: y, w: w, h: h, fn: fn });
  }
  UI.button = button;

  UI.draw = function (ctx) {
    S.hits = [];
    var th = T(), tid = S.theme, ready = R.cache[tid] && R.cache[tid].__ready;
    if (!ready) { ctx.fillStyle = '#1b1b24'; ctx.fillRect(0, 0, W, H); R.text(ctx, 'Loading…', W / 2, H / 2, 32, '#fff', 'center'); return; }
    if (S.screen === 'title') return drawTitle(ctx, th, tid);
    if (S.screen === 'gallery') return drawGallery(ctx, th, tid);
    var g = S.g, fx = S.fx;
    ctx.save();
    if (fx.shake > 0) ctx.translate((Math.random() - 0.5) * 10 * fx.shake, (Math.random() - 0.5) * 10 * fx.shake);
    R.drawBoard(ctx, th, S.now);
    drawCursors(ctx, th, tid);
    R.drawBases(ctx, th, tid, g, fx);
    R.drawPlay(ctx, th, tid, g, S.alpha, fx);
    R.drawFx(ctx, fx, tid);
    ctx.restore();
    drawHud(ctx, th, tid, g);
    R.drawOrbs(ctx, fx, tid);
    drawTray(ctx, th, tid, g, 0); drawTray(ctx, th, tid, g, 1);
    if (S.paused) drawPause(ctx, th);
    if (S.screen === 'over') drawOver(ctx, th, tid, g);
  };

  function drawCursors(ctx, th, tid) {
    for (var p = 0; p < 2; p++) {
      if (!human(p) || S.paused) continue;
      var card = S.sel[p], c = S.g.cards[card], col = th.sides[p].m, cur = S.cur[p];
      if (S.mode === 'cpu' && S.hover && p === 0 && LB.inHome(0, S.hover.col)) cur = S.hover;
      var x = R.cellX(cur.col), y = R.rowY(cur.row), CS = R.CS;
      if (c.kind === 'unit') {
        var gx = p === 0 ? R.BX : R.BX + LB.COLS * CS;
        ctx.fillStyle = col; ctx.globalAlpha = 0.18; ctx.fillRect(p === 0 ? R.BX : R.cellX(LB.COLS - LB.HOME), y, LB.HOME * CS, CS); ctx.globalAlpha = 1;
        ctx.fillStyle = col; ctx.beginPath(); var d = LB.dir(p);
        ctx.moveTo(gx + d * 6, y + CS / 2 - 16); ctx.lineTo(gx + d * 34, y + CS / 2); ctx.lineTo(gx + d * 6, y + CS / 2 + 16); ctx.closePath(); ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = '#fff'; ctx.stroke();
      } else {
        var sp = R.sprite(tid, card, p, false);
        R.drawSprite(ctx, sp, x + CS / 2, y + CS - 6, CS, p === 1, 0, 0.45);
        ctx.lineWidth = 4; ctx.strokeStyle = col; R.rr(ctx, x + 3, y + 3, CS - 6, CS - 6, 10); ctx.stroke();
        ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; R.rr(ctx, x + 6, y + 6, CS - 12, CS - 12, 8); ctx.stroke();
      }
    }
  }

  function drawHud(ctx, th, tid, g) {
    ctx.fillStyle = th.board.panel; ctx.fillRect(0, 0, W, 62);
    var en = R.cache[tid].energy;
    for (var p = 0; p < 2; p++) {
      var P = g.players[p], side = th.sides[p], left = p === 0;
      var x = left ? 20 : W - 20, al = left ? 'left' : 'right';
      R.text(ctx, side.name + (S.mode === 'cpu' && p === 1 ? ' (computer)' : ''), x, 18, 18, side.m, al, 'rgba(0,0,0,.4)');
      var ex = left ? 20 : W - 140;
      var bz = 28 + 10 * (S.fx.bump ? S.fx.bump[p] : 0); ctx.drawImage(en.img, ex + 14 - bz / 2, 44 - bz / 2, bz, bz);
      R.text(ctx, String(Math.floor(P.energy)), ex + 34, 45, 26, '#fff', 'left', 'rgba(0,0,0,.5)');
      // base health pips
      var bx = left ? 150 : W - 150 - LB.BASE_HP * 16;
      for (var i = 0; i < LB.BASE_HP; i++) {
        var on = left ? i < P.base : (LB.BASE_HP - 1 - i) < P.base;
        ctx.fillStyle = on ? side.m : 'rgba(255,255,255,.15)'; R.rr(ctx, bx + i * 16, 36, 12, 18, 4); ctx.fill();
        if (on) { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(bx + i * 16 + 2, 38, 3, 8); }
      }
    }
    var t = Math.max(0, g.t), mm = Math.floor(t / 60), ss = Math.floor(t % 60);
    R.text(ctx, mm + ':' + (ss < 10 ? '0' : '') + ss, W / 2, 22, 26, '#fff', 'center', 'rgba(0,0,0,.4)');
    if (LB.overtime(g)) R.text(ctx, 'FRENZY! attackers hit harder', W / 2, 48, 16, '#ffd166', 'center', 'rgba(0,0,0,.5)');
    else { var left2 = LB.OVERTIME - g.t; R.text(ctx, 'frenzy in ' + Math.ceil(left2) + 's', W / 2, 48, 14, 'rgba(255,255,255,.6)', 'center'); }
    if (S.mode === 'watch') R.text(ctx, 'speed x' + S.speed + '  (+ / -)', W / 2 + 160, 22, 14, 'rgba(255,255,255,.6)', 'center');
    button(ctx, '❚❚', W / 2 + 70, 10, 40, 40, false, function () { S.paused = true; }, null, 16);
  }

  function drawTray(ctx, th, tid, g, p) {
    var tx = p === 0 ? 16 : W / 2 + 8, tw = W / 2 - 24, ty = R.TRAY_Y, side = th.sides[p];
    ctx.fillStyle = th.board.panel2; R.rr(ctx, tx - 6, ty - 28, tw + 12, H - ty + 22, 14); ctx.fill();
    var card = S.sel[p], c = g.cards[card], name = th.cards[card].name, P = g.players[p];
    var hint;
    if (!human(p)) hint = 'Computer';
    else if (S.mode === 'pvp') hint = p === 0 ? 'W A S D move · Q E pick · Space place' : 'Arrows move · , . pick · Enter place';
    else hint = 'Click a card, then your area · keys 1–9 0 - = · Space';
    if (S.toast[p]) R.text(ctx, S.toast[p].m, tx + tw / 2, ty - 14, 16, '#ffd166', 'center', 'rgba(0,0,0,.5)');
    else if (human(p)) R.text(ctx, name + ' — ' + th.cards[card].line, tx + 4, ty - 14, 14, '#fff', 'left', null, '600');
    else R.text(ctx, hint, tx + tw / 2, ty - 14, 14, 'rgba(255,255,255,.6)', 'center');
    if (human(p) && !S.toast[p]) {} // hint shown on hover below
    LB.ORDER.forEach(function (k, i) {
      var col = i % 6, row = Math.floor(i / 6), x = tx + col * (R.CARD_W + R.CARD_GAP) + 2, y = ty + row * (R.CARD_H + 6);
      var cc = g.cards[k], cost = LB.cost(g, p, k), can = P.energy >= cost, cd = P.cd[k] / cc.cd, on = S.sel[p] === k && human(p);
      R.rr(ctx, x, y, R.CARD_W, R.CARD_H, 10);
      ctx.fillStyle = cc.kind === 'unit' ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.26)'; ctx.fill();
      if (on) { ctx.lineWidth = 4; ctx.strokeStyle = side.m; ctx.stroke(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; R.rr(ctx, x + 4, y + 4, R.CARD_W - 8, R.CARD_H - 8, 7); ctx.stroke(); }
      var sp = R.sprite(tid, k, p, false);
      R.drawSprite(ctx, sp, x + R.CARD_W / 2, y + 74, 72, p === 1, 0, can ? 1 : 0.45);
      if (cd > 0) { ctx.save(); R.rr(ctx, x, y, R.CARD_W, R.CARD_H, 10); ctx.clip(); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x, y, R.CARD_W, R.CARD_H * cd); ctx.restore(); }
      R.text(ctx, String(cost), x + 8, y + R.CARD_H - 14, 18, can ? '#fff' : '#ff9aa2', 'left', 'rgba(0,0,0,.65)');
      if (cc.kind === 'unit') { ctx.fillStyle = side.m; ctx.beginPath(); var ax = x + R.CARD_W - 14, ay = y + R.CARD_H - 14, d = LB.dir(p); ctx.moveTo(ax - d * 6, ay - 7); ctx.lineTo(ax + d * 6, ay); ctx.lineTo(ax - d * 6, ay + 7); ctx.fill(); }
      if (p === 0 && human(0)) R.text(ctx, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='][i], x + R.CARD_W - 10, y + 12, 12, 'rgba(255,255,255,.7)', 'center');
      if (human(p)) S.hits.push({ x: x, y: y, w: R.CARD_W, h: R.CARD_H, fn: function () { S.sel[p] = k; } });
    });
    if (human(p)) R.text(ctx, hint, tx + tw / 2, H - 6, 11, 'rgba(255,255,255,.5)', 'center', null, '600');
  }

  function panel(ctx, w, h, col) {
    var x = (W - w) / 2, y = (H - h) / 2;
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H);
    R.rr(ctx, x, y, w, h, 22); ctx.fillStyle = col || '#1f2033'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.stroke();
    return { x: x, y: y };
  }
  function drawPause(ctx, th) {
    var o = panel(ctx, 420, 260, th.board.panel);
    R.text(ctx, 'Paused', W / 2, o.y + 56, 40, '#fff', 'center');
    button(ctx, 'Resume', W / 2 - 170, o.y + 120, 160, 56, true, function () { S.paused = false; }, '#ffd166');
    button(ctx, 'Main menu', W / 2 + 10, o.y + 120, 160, 56, false, function () { S.screen = 'title'; });
    R.text(ctx, 'Esc or P to resume', W / 2, o.y + 214, 14, 'rgba(255,255,255,.6)', 'center');
  }
  function drawOver(ctx, th, tid, g) {
    var o = panel(ctx, 640, 380, th.board.panel), w = g.winner;
    var title = w < 0 ? 'A draw!' : th.sides[w].name + ' win!';
    if (w >= 0) R.drawSprite(ctx, R.cache[tid]['base:' + w], W / 2, o.y + 130, 110, w === 1);
    R.text(ctx, title, W / 2, o.y + 160, 44, w < 0 ? '#fff' : th.sides[w].m, 'center', 'rgba(0,0,0,.5)');
    var why = g.reason === 'time' ? 'Time ran out: more of their ' + th.base.toLowerCase() + ' was left standing.' : 'They broke through to the other ' + th.base.toLowerCase() + '.';
    R.text(ctx, why, W / 2, o.y + 200, 16, 'rgba(255,255,255,.8)', 'center', null, '600');
    for (var p = 0; p < 2; p++) {
      var st = g.players[p].stats, x = W / 2 + (p ? 150 : -150);
      R.text(ctx, th.sides[p].name, x, o.y + 232, 17, th.sides[p].m, 'center');
      R.text(ctx, Math.round(st.energyMade) + ' ' + th.energy + ' made · ' + st.kills + ' knocked out', x, o.y + 254, 14, '#fff', 'center', null, '600');
    }
    var PLAN = { rusher: 'rushing early', balanced: 'a balanced plan', greedy: 'a big economy', turtle: 'heavy defence', sniper: 'ranged attackers' };
    var plans = [0, 1].filter(function (q) { return S.ai[q]; }).map(function (q) { return th.sides[q].name + ' played ' + PLAN[S.ai[q].styleName]; });
    var mm = Math.floor(g.t / 60), ss = Math.floor(g.t % 60);
    if (plans.length) R.text(ctx, plans.join(' · '), W / 2, o.y + 274 + 0, 13, 'rgba(255,255,255,.6)', 'center');
    R.text(ctx, 'Match time ' + mm + ':' + (ss < 10 ? '0' : '') + ss, W / 2, o.y + 294, 13, 'rgba(255,255,255,.6)', 'center');
    button(ctx, 'Rematch', W / 2 - 170, o.y + 308, 160, 52, true, function () { UI.newMatch(); }, '#ffd166');
    button(ctx, 'Main menu', W / 2 + 10, o.y + 308, 160, 52, false, function () { S.screen = 'title'; });
  }

  function drawTitle(ctx, th, tid) {
    R.drawBoard(ctx, th, S.now);
    ctx.fillStyle = 'rgba(10,10,20,.55)'; ctx.fillRect(0, 0, W, H);
    // the two sides facing off
    var lineup = ['gen', 'shooter', 'grunt', 'brute'], i;
    for (i = 0; i < lineup.length; i++) {
      var bob = Math.sin(S.now * 3 + i) * 3;
      R.drawSprite(ctx, R.sprite(tid, lineup[i], 0, false), 110 + i * 88, 340 + bob, 104, false);
      R.drawSprite(ctx, R.sprite(tid, lineup[i], 1, false), W - 110 - i * 88, 340 + bob, 104, true);
    }
    R.text(ctx, UI.TITLE, W / 2, 92, 84, '#fff', 'center', 'rgba(0,0,0,.55)', '800');
    R.text(ctx, th.name, W / 2, 158, 30, th.sides[0].a, 'center', 'rgba(0,0,0,.5)');
    R.text(ctx, th.sides[0].name + '  vs  ' + th.sides[1].name, W / 2, 196, 20, '#fff', 'center', 'rgba(0,0,0,.5)', '600');
    R.text(ctx, th.blurb, W / 2, 228, 16, 'rgba(255,255,255,.85)', 'center', null, '600');
    // options
    var y = 360;
    R.text(ctx, 'Play', 250, y + 28, 18, 'rgba(255,255,255,.7)', 'right');
    [['cpu', 'vs Computer'], ['pvp', '2 Players'], ['watch', 'Watch 2 computers']].forEach(function (m, j) {
      button(ctx, m[1], 270 + j * 250, y, 230, 56, S.mode === m[0], function () { S.mode = m[0]; });
    });
    y += 74;
    R.text(ctx, 'Computer', 250, y + 26, 18, 'rgba(255,255,255,.7)', 'right');
    ['easy', 'normal', 'hard'].forEach(function (l, j) {
      button(ctx, l[0].toUpperCase() + l.slice(1), 270 + j * 170, y, 150, 52, S.level === l && S.mode === 'cpu', S.mode === 'cpu' ? function () { S.level = l; } : null);
    });
    y += 72;
    R.text(ctx, 'Theme', 250, y + 34, 18, 'rgba(255,255,255,.7)', 'right');
    ART.list.forEach(function (id, j) {
      var T2 = ART.themes[id], x = 270 + j * 190, on = id === S.theme;
      R.rr(ctx, x, y, 176, 70, 12); ctx.fillStyle = on ? T2.sides[0].m : 'rgba(255,255,255,.1)'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.3)'; ctx.stroke();
      var c2 = R.cache[id];
      if (c2 && c2.__ready) { R.drawSprite(ctx, c2['gen:0:0'], x + 30, y + 66, 56, false); }
      R.text(ctx, T2.name, x + 108, y + 36, 15, '#fff', 'center', 'rgba(0,0,0,.4)');
      S.hits.push({ x: x, y: y, w: 176, h: 70, fn: function () { S.theme = id; R.loadTheme(id); } });
    });
    y += 96;
    button(ctx, 'Start!', W / 2 - 130, y, 260, 70, true, startMatch, '#7ae582', 34);
    button(ctx, 'Characters', W / 2 - 330, y + 10, 180, 52, false, function () { S.screen = 'gallery'; });
    button(ctx, 'How to play', W / 2 + 150, y + 10, 180, 52, false, function () { S.help = true; });
    if (S.help) drawHelp(ctx, th);
  }

  function pl(n) { return /(ch|sh|s|x)$/.test(n) ? n + 'es' : /[^aeiou]y$/.test(n) ? n.slice(0, -1) + 'ies' : n + 's'; }
  UI.helpLines = function (th) {
    var e = th.energy;
    return [
      ['Goal', 'Get your attackers across the board and into the other ' + th.base.toLowerCase() + '. Each one that gets in knocks off a chunk of its health. Empty it to win.'],
      ['Energy', 'Everything costs ' + e + '. You get some over time, and ' + pl(th.cards.gen.name) + ' make more. Each extra one costs more than the last, so a big economy is a gamble. Every time one of your attackers gets in, you also get a bonus.'],
      ['Your area', 'Defenders and ' + pl(th.cards.gen.name) + ' go on the six columns on your side. The middle three are no-man\'s land.'],
      ['Attackers', 'Cards with an arrow send a fighter out of your gate down the row you pick. They walk past your own pieces, and stop to fight anything of the enemy\'s: pieces, or enemy attackers coming the other way.'],
      ['Defenders', th.cards.wall.name + ' blocks. ' + th.cards.shooter.name + ' shoots down its row. ' + th.cards.guard.name + ' hits anything close. ' + th.cards.lobber.name + ' slows. ' + th.cards.mine.name + ' needs a few seconds to set, then goes off once. ' + pl(th.cards.shooter.name) + ' and ' + pl(th.cards.guard.name) + ' take a few seconds to set up, so place them before trouble arrives.'],
      ['Frenzy', 'After 4½ minutes, attackers hit pieces twice as hard, move faster, and each one that gets in counts double. At 9 minutes the side with more ' + th.base.toLowerCase() + ' left wins.'],
      ['Controls', 'Mouse or touch: tap a card, then a square in your area (or any square in a row, for an attacker). Keyboard: player 1 uses W A S D, Q E and Space; player 2 uses the arrows, comma and full stop, and Enter. Esc pauses.'],
    ];
  };
  function drawHelp(ctx, th) {
    var o = panel(ctx, 980, 600, th.board.panel);
    R.text(ctx, 'How to play', W / 2, o.y + 44, 34, '#fff', 'center');
    var y = o.y + 92;
    UI.helpLines(th).forEach(function (l) {
      R.text(ctx, l[0], o.x + 40, y, 18, th.sides[0].a, 'left');
      y = wrap(ctx, l[1], o.x + 170, y, 770, 22, 16) + 34;
    });
    R.text(ctx, 'Click anywhere to close', W / 2, o.y + 574, 14, 'rgba(255,255,255,.6)', 'center');
  }
  function wrap(ctx, s, x, y, w, lh, px) {
    ctx.font = R.font(px, '600'); var words = s.split(' '), line = '';
    for (var i = 0; i < words.length; i++) {
      var t = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width > w && line) { R.text(ctx, line, x, y, px, '#fff', 'left', null, '600'); y += lh; line = words[i]; } else line = t;
    }
    if (line) R.text(ctx, line, x, y, px, '#fff', 'left', null, '600');
    return y;
  }
  UI.wrap = wrap;

  var ROLE = { gen: 'Makes energy', wall: 'Blocker', shooter: 'Shooter', guard: 'Close fighter', lobber: 'Slows', mine: 'Trap',
    runner: 'Fast attacker', grunt: 'Attacker', brute: 'Heavy attacker', ranged: 'Ranged attacker', hopper: 'Jumps a blocker', bomber: 'Blows up' };
  function drawGallery(ctx, th, tid) {
    ctx.fillStyle = th.board.bg; ctx.fillRect(0, 0, W, H);
    R.text(ctx, th.name, W / 2, 40, 36, '#fff', 'center', 'rgba(0,0,0,.4)');
    R.text(ctx, th.sides[0].name + ' (left) and ' + th.sides[1].name + ' (right) · ' + th.energy + ' · ' + th.base, W / 2, 76, 16, 'rgba(255,255,255,.75)', 'center', null, '600');
    LB.ORDER.forEach(function (k, i) {
      var col = i % 4, row = Math.floor(i / 4), x = 30 + col * 308, y = 100 + row * 196, C = LB.CARDS[k];
      R.rr(ctx, x, y, 296, 184, 14); ctx.fillStyle = i < 6 ? th.board.tileA : th.board.mid; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.stroke();
      R.drawSprite(ctx, R.sprite(tid, k, 0, S.galleryPose), x + 44, y + 126, 84, false);
      R.drawSprite(ctx, R.sprite(tid, k, 1, S.galleryPose), x + 252, y + 126, 84, true);
      R.text(ctx, th.cards[k].name, x + 148, y + 22, 17, '#2b2233', 'center');
      R.text(ctx, ROLE[k] + ' · ' + C.cost, x + 148, y + 42, 13, 'rgba(43,34,51,.75)', 'center', null, '600');
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.75)'; R.rr(ctx, x + 8, y + 128, 280, 50, 8); ctx.fill(); ctx.restore();
      wrapDark(ctx, th.cards[k].line, x + 16, y + 143, 266, 17, 13);
    });
    button(ctx, '‹', 20, 20, 50, 50, false, function () { cycleTheme(-1); }, null, 30);
    button(ctx, '›', W - 70, 20, 50, 50, false, function () { cycleTheme(1); }, null, 30);
    button(ctx, S.galleryPose ? 'Show idle' : 'Show action', W - 260, 20, 170, 46, false, function () { S.galleryPose ^= 1; }, null, 18);
    button(ctx, 'Back', 90, 20, 110, 46, true, function () { S.screen = 'title'; }, '#ffd166', 18);
  }
  function wrapDark(ctx, s, x, y, w, lh, px) {
    ctx.font = R.font(px, '600'); var words = s.split(' '), line = '';
    for (var i = 0; i < words.length; i++) { var t = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(t).width > w && line) { R.text(ctx, line, x, y, px, '#2b2233', 'left', null, '600'); y += lh; line = words[i]; } else line = t; }
    if (line) R.text(ctx, line, x, y, px, '#2b2233', 'left', null, '600');
  }
})(UI);
if (typeof module !== 'undefined') module.exports = UI;
