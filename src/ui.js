// Lane Battle — screens, HUD, input and the match loop. Host-independent: main.js wires it to the page.
var UI = (typeof UI !== 'undefined') ? UI : {};
(function (UI) {
  var W = R.W, H = R.H;
  UI.relayout = function () { W = R.W; H = R.H; };
  UI.canFull = null;   // set by host on devices that can go full screen: function () {}
  UI.TITLE = 'Rowdy Rows';
  var S = UI.s = {
    screen: 'title', mode: 'cpu', level: 'normal', theme: 'tidepool', g: null, ai: [null, null], fx: R.newFx(),
    sel: ['shooter', 'shooter'], cur: [{ row: 2, col: 3 }, { row: 2, col: 11 }], paused: false, hover: null,
    toast: [null, null], acc: 0, alpha: 0, hits: [], help: false, galleryPose: 0, loading: false, now: 0, overT: 0, speed: 1,
    ls: null, netN: 0, netQ: [], net: { state: 'choose', msg: '', code: '', typed: '', stall: 0, again: false, menu: false, copied: 0, t: 0 },
  };
  UI.sound = null; // set by host: function (name) {}
  function snd(n) { if (UI.sound) UI.sound(n); }
  function T() { return ART.themes[S.theme]; }
  function human(p) { return S.mode === 'pvp' || (S.mode === 'cpu' && p === 0) || (S.mode === 'net' && p === NET.side); }
  function me() { return S.mode === 'net' ? NET.side : 0; }   // the side a lone player at this screen controls
  UI.human = human;

  // ---------- match ----------
  UI.newMatch = function (seed) {
    if (S.mode === 'net' && !S.ls) return;
    S.g = LB.newGame({ seed: seed || (Date.now() & 0x7fffffff) });
    S.ai = [null, null]; S.netQ = []; S.net.stall = 0; S.net.again = false; S.net.menu = false;
    if (S.mode === 'cpu') {
      // Hard picks one of the three strongest plans each match, so it can't be beaten the same way every time.
      var hardPlans = ['rusher', 'balanced', 'greedy'], st0 = S.level === 'hard' ? hardPlans[Math.floor(Math.random() * 3)] : 'balanced';
      S.ai[1] = new LB.AI(1, { style: st0, level: S.level, seed: 17 + Math.floor(Math.random() * 100000) });
    }
    if (S.mode === 'watch') { var st = ['balanced', 'turtle', 'greedy', 'rusher', 'sniper']; S.ai[0] = new LB.AI(0, { style: st[Math.floor(Math.random() * 5)], level: 'hard', seed: 3 + Math.floor(Math.random() * 1e5) });
      S.ai[1] = new LB.AI(1, { style: st[Math.floor(Math.random() * 5)], level: 'hard', seed: 11 + Math.floor(Math.random() * 1e5) }); }
    if (S.mode !== 'net') S.ls = null;
    S.fx = R.newFx(); S.sel = ['gen', 'gen']; S.cur = [{ row: 2, col: 1 }, { row: 2, col: LB.COLS - 2 }];
    S.paused = false; S.screen = 'play'; S.acc = 0; S.overT = 0;
  };

  UI.update = function (dt) {
    S.now += dt; UI.netTick(dt);
    if (S.screen !== 'play' || S.paused) { R.updateFx(S.fx, S.screen === 'play' ? 0 : dt); return; }
    var g = S.g;
    S.acc += Math.min(dt, 0.25) * S.speed;
    if (S.mode === 'net') S.acc = Math.min(S.acc, 0.5);
    var stalled = false;
    while (S.acc >= LB.DT) {
      if (S.mode === 'net' && !S.ls.ready()) { stalled = true; S.acc = LB.DT; break; }
      S.acc -= LB.DT;
      g.units.forEach(function (u) { u.px = u.x; }); g.shots.forEach(function (s) { s.px = s.x; });
      if (S.mode === 'net') S.ls.advance(g, netResult);
      else {
        for (var p = 0; p < 2; p++) if (S.ai[p]) S.ai[p].think(g);
        LB.step(g);
      }
      for (var i = 0; i < g.events.length; i++) { var e = g.events[i]; R.fxEvent(S.fx, e, T()); soundFor(e); }
      g.events.length = 0;
      if (g.over) { S.screen = 'over'; snd('win'); break; }
    }
    S.net.stall = stalled ? S.net.stall + dt : 0;
    S.alpha = stalled ? 1 : S.acc / LB.DT;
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
    if (S.mode === 'net') return netPlay(p, card, row, col);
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
      else if (code === 'KeyM' || code === 'ArrowDown') { var m = ['cpu', 'pvp', 'net', 'watch']; S.mode = m[(m.indexOf(S.mode) + 1) % 4]; }
      else if (code === 'KeyC') S.screen = 'gallery';
      return;
    }
    if (S.screen === 'gallery') { if (code === 'ArrowRight') cycleTheme(1); else if (code === 'ArrowLeft') cycleTheme(-1); else if (code === 'Escape' || code === 'Enter' || code === 'Backspace') S.screen = 'title'; else if (code === 'Space') S.galleryPose ^= 1; return; }
    if (S.screen === 'lobby') return lobbyKey(code);
    if (S.screen === 'over') { if (code === 'Enter' || code === 'KeyR') rematch(); else if (code === 'Escape') toMenu(); return; }
    if (S.screen !== 'play') return;
    if (S.mode === 'net') { if (code === 'Escape' || code === 'KeyP') { S.net.menu = !S.net.menu; return; } if (S.net.menu) { if (code === 'KeyQ') toMenu(); return; } }
    else if (code === 'Escape' || code === 'KeyP') { S.paused = !S.paused; return; }
    if (S.paused) { if (code === 'KeyQ') S.screen = 'title'; return; }
    if (S.mode === 'watch') { if (code === 'Equal' || code === 'NumpadAdd') S.speed = Math.min(4, S.speed * 2); if (code === 'Minus' || code === 'NumpadSubtract') S.speed = Math.max(0.5, S.speed / 2); return; }
    var p1 = me(), p2 = S.mode === 'pvp' ? 1 : me(); // playing alone, both key sets steer you
    var A = { KeyW: [p1, -1, 0], KeyS: [p1, 1, 0], KeyA: [p1, 0, -1], KeyD: [p1, 0, 1], ArrowUp: [p2, -1, 0], ArrowDown: [p2, 1, 0], ArrowLeft: [p2, 0, -1], ArrowRight: [p2, 0, 1] }[code];
    if (A) { UI.moveCur(A[0], A[1], A[2]); return; }
    if (code === 'KeyQ') UI.cycle(p1, -1); else if (code === 'KeyE') UI.cycle(p1, 1);
    else if (code === 'Space' || code === 'KeyF') UI.playAt(p1, S.cur[p1].row, S.cur[p1].col);
    else if (code === 'Comma' || code === 'BracketLeft') UI.cycle(p2, -1); else if (code === 'Period' || code === 'BracketRight') UI.cycle(p2, 1);
    else if (code === 'Enter' || code === 'NumpadEnter' || code === 'ShiftRight' || code === 'Slash') UI.playAt(p2, S.cur[p2].row, S.cur[p2].col);
    else {
      var digits = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'Equal'];
      var di = digits.indexOf(code); if (di >= 0) UI.pick(p1, LB.ORDER[di]);
      var np = ['Numpad1', 'Numpad2', 'Numpad3', 'Numpad4', 'Numpad5', 'Numpad6', 'Numpad7', 'Numpad8', 'Numpad9', 'Numpad0', 'NumpadDecimal', 'NumpadDivide'];
      var ni = np.indexOf(code); if (ni >= 0) UI.pick(p2, LB.ORDER[ni]);
    }
  };

  UI.pointer = function (x, y, type) {
    if (type === 'move') { S.hover = boardCell(x, y); return; }
    if (type !== 'down') return;
    for (var i = S.hits.length - 1; i >= 0; i--) { var h = S.hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { h.fn(); snd('click'); return; } }
    if (S.screen === 'title' && S.help) { S.help = false; return; }
    if (S.screen !== 'play' || S.paused || (S.mode === 'net' && S.net.menu)) return;
    var c = boardCell(x, y); if (!c) return;
    var p = c.col < LB.HOME ? 0 : (c.col >= LB.COLS - LB.HOME ? 1 : -1);
    if (S.mode === 'cpu' || S.mode === 'net') p = me(); // playing alone: every click is yours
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
  function startMatch() { if (S.mode === 'net') { S.screen = 'lobby'; S.net.state = 'choose'; S.net.msg = ''; return; } R.loadTheme(S.theme, function () { UI.newMatch(); }); }
  UI.startMatch = startMatch;

  // ---------- online play ----------
  UI.BUILD = (typeof BUILD !== 'undefined') ? BUILD : 'dev';
  function netSend(m) { m.n = S.netN; NET.send(m); }
  function netToast(p, why) { S.toast[p] = { m: (WHY[why] || function () { return 'Can\'t do that'; })(), t: 1.4 }; snd('nope'); }
  function netResult(p, c, why) {            // a move of ours has now been played in both games
    if (p !== NET.side) return;
    for (var i = 0; i < S.netQ.length; i++) { var q = S.netQ[i]; if (q.card === c.card && q.row === c.row && q.col === c.col) { S.netQ.splice(i, 1); break; } }
    if (why) netToast(p, why);
  }
  function netPlay(p, card, row, col) {      // send a move; it lands in both games a moment later
    if (!human(p) || !S.ls) return;
    var g = S.g, P = g.players[p], c = g.cards[card], pend = 0;
    S.netQ.forEach(function (q) { pend += q.cost; });
    var why = LB.canPlay(g, p, card, row, col);
    if (!why && S.netQ.some(function (q) { return q.card === card; })) why = 'cooldown';
    if (!why && P.energy - pend < LB.cost(g, p, card)) why = 'energy';
    if (!why && c.kind === 'piece' && S.netQ.some(function (q) { return q.row === row && q.col === col && g.cards[q.card].kind === 'piece'; })) why = 'taken';
    if (why) return netToast(p, why);
    S.netQ.push({ card: card, row: row, col: col, cost: LB.cost(g, p, card) });
    S.ls.queue({ card: card, row: row, col: col });
    snd('click');
  }
  function netStart() {                      // room maker starts a match for both browsers
    S.netN++;
    var seed = (Date.now() ^ Math.floor(Math.random() * 1e9)) & 0x7fffffff;
    S.ls = new LS.Lockstep(0, netSend);
    netSend({ k: 'start', seed: seed, theme: S.theme });
    R.loadTheme(S.theme, function () { UI.newMatch(seed); });
  }
  function netFail(msg) { NET.leave(); S.ls = null; S.paused = false; S.screen = 'lobby'; S.net.state = 'error'; S.net.msg = msg; }
  NET.onMsg = function (m) {
    if (!m || typeof m !== 'object') return;
    if (m.k === 'hello') {
      if (m.v !== UI.BUILD) return netFail('You and your friend have different versions of the game. Both of you reload the page, then try again.');
      if (NET.side === 0) netStart();
      return;
    }
    if (m.k === 'full') return netFail('That room already has two players.');
    if (m.k === 'start' && NET.side === 1 && ART.themes[m.theme]) {
      S.netN = m.n; S.theme = m.theme; S.ls = new LS.Lockstep(1, netSend);
      R.loadTheme(m.theme, function () { UI.newMatch(m.seed); });
      return;
    }
    if (m.k === 'again') { S.net.again = true; if (NET.side === 0 && S.screen === 'over') netStart(); return; }
    if ((m.k === 'in' || m.k === 'h') && S.ls && m.n === S.netN) S.ls.receive(m);
  };
  NET.onEvent = function (type, info) {
    var n = S.net; n.t = 0;
    if (type === 'hosting') { n.state = 'hosting'; n.code = info; }
    else if (type === 'connected') { n.state = 'connected'; NET.send({ k: 'hello', v: UI.BUILD }); }
    else if (type === 'closed') { if (S.mode === 'net' && (S.screen !== 'lobby' || n.state === 'connected')) netFail('Your friend left the game.'); }
    else if (type === 'error') netFail(info);
  };
  function toMenu() { if (S.mode === 'net') { NET.leave(); S.ls = null; } S.paused = false; S.screen = 'title'; }
  function rematch() {
    if (S.mode !== 'net') return UI.newMatch();
    if (NET.side === 0) netStart(); else { S.net.again = true; netSend({ k: 'again' }); }
  }
  function hostRoom() { S.net.state = 'starting'; S.net.msg = ''; S.net.t = 0; NET.host(); }
  function joinRoom(code) {
    var n = S.net; n.typed = code; n.code = code;
    if (code.length !== NET.CODE_LEN) return;
    n.state = 'connecting'; n.t = 0; NET.join(code);
  }
  function cleanCode(v) {
    v = String(v || ''); var m = /[?&]room=([A-Za-z0-9]+)/.exec(v); if (m) v = m[1];
    return v.toUpperCase().split('').filter(function (ch) { return NET.ALPH.indexOf(ch) >= 0; }).join('').slice(0, NET.CODE_LEN);
  }
  function typeCode() {
    if (typeof window === 'undefined' || !window.prompt) return;
    var v = cleanCode(window.prompt('Room code, or the invite link', S.net.typed));
    if (v) { S.net.typed = v; if (v.length === NET.CODE_LEN) joinRoom(v); }
  }
  function copyLink() {
    var link = NET.inviteLink(); if (!link) return;
    var done = function () { S.net.copied = 2.5; };
    try { navigator.clipboard.writeText(link).then(done, function () { window.prompt('Copy this link', link); }); }
    catch (e) { window.prompt('Copy this link', link); }
  }
  function lobbyBack() {
    var n = S.net; NET.leave();
    if (n.state === 'choose' || n.state === 'error') { S.screen = 'title'; n.state = 'choose'; }
    else n.state = 'choose';
  }
  function lobbyKey(code) {
    var n = S.net;
    if (code === 'Escape') return lobbyBack();
    if (n.state === 'joining') {
      if (code === 'Backspace') n.typed = n.typed.slice(0, -1);
      else if (code === 'Enter' || code === 'NumpadEnter') joinRoom(n.typed);
      else {
        var ch = code.indexOf('Key') === 0 ? code.slice(3) : code.indexOf('Digit') === 0 ? code.slice(5) : code.indexOf('Numpad') === 0 ? code.slice(6) : '';
        if (ch.length === 1 && NET.ALPH.indexOf(ch) >= 0 && n.typed.length < NET.CODE_LEN) n.typed += ch;
      }
    } else if (n.state === 'choose') {
      if (code === 'KeyH') hostRoom(); else if (code === 'KeyJ') { n.state = 'joining'; n.typed = ''; }
    } else if (n.state === 'error' && code === 'Enter') { n.state = 'choose'; }
  }
  UI.netTick = function (dt) {
    var n = S.net; n.t = (n.t || 0) + dt; if (n.copied > 0) n.copied -= dt;
    if (S.mode === 'net' && S.screen === 'lobby' && n.state === 'connecting' && n.t > 20)
      netFail('Couldn\'t connect to your friend\'s browser. Some networks block direct connections between browsers; trying a different network (for example a phone hotspot) usually helps.');
  };
  UI.joinFromLink = function (code) {
    code = cleanCode(code); if (code.length !== NET.CODE_LEN) return;
    S.mode = 'net'; S.screen = 'lobby'; joinRoom(code);
  };
  function wrapC(ctx, s, y, w, lh, px, col) {
    ctx.font = R.font(px, '600'); var words = s.split(' '), line = '', lines = [];
    for (var i = 0; i < words.length; i++) { var t = line ? line + ' ' + words[i] : words[i]; if (ctx.measureText(t).width > w && line) { lines.push(line); line = words[i]; } else line = t; }
    if (line) lines.push(line);
    lines.forEach(function (l, j) { R.text(ctx, l, W / 2, y + j * lh, px, col || '#fff', 'center', null, '600'); });
    return y + lines.length * lh;
  }
  function drawLobby(ctx, th, tid) {
    R.drawBoard(ctx, th, S.now);
    var o = panel(ctx, 780, 470, th.board.panel), n = S.net, cx = W / 2, y = o.y + 120, dots = '...'.slice(0, 1 + Math.floor(S.now * 2) % 3);
    R.text(ctx, 'Play online', cx, o.y + 52, 38, '#fff', 'center', 'rgba(0,0,0,.4)');
    if (n.state === 'choose') {
      y = wrapC(ctx, 'One of you makes a room and sends the code. The other picks Online, then Join a room, and types it in.', y, 640, 26, 18);
      wrapC(ctx, 'The room maker plays the left side, in the theme picked on the main menu (' + th.name + ').', y + 8, 640, 22, 15, 'rgba(255,255,255,.7)');
      button(ctx, 'Make a room', cx - 250, o.y + 260, 230, 72, true, hostRoom, '#7ae582', 26);
      button(ctx, 'Join a room', cx + 20, o.y + 260, 230, 72, true, function () { n.state = 'joining'; n.typed = ''; }, '#ffd166', 26);
    } else if (n.state === 'starting') {
      R.text(ctx, 'Setting up a room' + dots, cx, o.y + 200, 24, '#fff', 'center');
    } else if (n.state === 'hosting') {
      R.text(ctx, 'Your room code', cx, y, 18, 'rgba(255,255,255,.75)', 'center', null, '600');
      R.text(ctx, n.code.split('').join(' '), cx, y + 58, 72, th.sides[0].a, 'center', 'rgba(0,0,0,.5)', '800');
      y = wrapC(ctx, 'Send this code to your friend. They pick Online, then Join a room.' + (NET.inviteLink() ? ' Or send the link, which joins straight away.' : ''), y + 118, 640, 24, 17);
      if (NET.inviteLink()) button(ctx, n.copied > 0 ? 'Link copied' : 'Copy invite link', cx - 120, y + 6, 240, 50, false, copyLink, null, 20);
      R.text(ctx, 'Waiting for your friend' + dots, cx, o.y + 418, 17, '#ffd166', 'center');
    } else if (n.state === 'joining') {
      R.text(ctx, 'Type the room code', cx, y, 20, '#fff', 'center', null, '600');
      for (var i = 0; i < NET.CODE_LEN; i++) {
        var bx = cx - NET.CODE_LEN * 40 + i * 80 + 6;
        R.rr(ctx, bx, y + 26, 68, 84, 12); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = i === n.typed.length ? '#ffd166' : 'rgba(255,255,255,.35)'; ctx.stroke();
        if (n.typed[i]) R.text(ctx, n.typed[i], bx + 34, y + 70, 52, '#fff', 'center', null, '800');
      }
      addHit(cx - NET.CODE_LEN * 40, y + 26, NET.CODE_LEN * 80, 84, typeCode);   // tapping the boxes opens the phone's keyboard
      var full = n.typed.length === NET.CODE_LEN;
      button(ctx, 'Join', cx + 20, o.y + 290, 200, 60, full, full ? function () { joinRoom(n.typed); } : null, '#7ae582', 26);
      button(ctx, 'Type or paste', cx - 220, o.y + 290, 200, 60, false, typeCode, null, 20);
    } else if (n.state === 'connecting') {
      R.text(ctx, 'Joining room ' + n.code + dots, cx, o.y + 200, 24, '#fff', 'center');
    } else if (n.state === 'connected') {
      R.text(ctx, 'Connected! Starting the match' + dots, cx, o.y + 200, 24, '#7ae582', 'center');
    } else if (n.state === 'error') {
      wrapC(ctx, n.msg || 'Something went wrong.', o.y + 170, 640, 28, 20, '#ffb4a2');
      button(ctx, 'Try again', cx - 110, o.y + 300, 220, 60, true, function () { n.state = 'choose'; }, '#ffd166', 22);
    }
    button(ctx, n.state === 'choose' || n.state === 'error' ? 'Back' : 'Cancel', o.x + 24, o.y + 24, 110, 44, false, lobbyBack, null, 18);
  }
  function drawNetOverlay(ctx, th) {
    if (S.ls && S.ls.desync >= 0) R.text(ctx, 'The two games went out of step. Finish this one and start a rematch.', W / 2, 78, 15, '#ff9aa2', 'center', 'rgba(0,0,0,.6)');
    if (S.net.menu) {
      var o = panel(ctx, 460, 280, th.board.panel);
      R.text(ctx, 'Menu', W / 2, o.y + 50, 36, '#fff', 'center');
      R.text(ctx, 'The match keeps running while this is open.', W / 2, o.y + 96, 15, 'rgba(255,255,255,.7)', 'center', null, '600');
      button(ctx, 'Keep playing', W / 2 - 190, o.y + 140, 180, 56, true, function () { S.net.menu = false; }, '#ffd166', 20);
      button(ctx, 'Leave match', W / 2 + 10, o.y + 140, 180, 56, false, toMenu, null, 20);
      soundButton(ctx, o.y + 208);
    } else if (S.net.stall > 12) {
      var o2 = panel(ctx, 520, 250, th.board.panel);
      wrapC(ctx, 'Nothing has come from your friend\'s browser for a while. Their tab may be hidden, or the connection dropped.', o2.y + 60, 440, 24, 17);
      button(ctx, 'Keep waiting', W / 2 - 190, o2.y + 160, 180, 56, true, function () { S.net.stall = 1.5; }, '#ffd166', 20);
      button(ctx, 'Leave match', W / 2 + 10, o2.y + 160, 180, 56, false, toMenu, null, 20);
    } else if (S.net.stall > 1) {
      ctx.fillStyle = 'rgba(0,0,0,.35)'; R.rr(ctx, W / 2 - 200, R.BY + R.BH / 2 - 28, 400, 56, 14); ctx.fill();
      R.text(ctx, 'Waiting for your friend…', W / 2, R.BY + R.BH / 2, 22, '#fff', 'center');
    }
  }

  // ---------- drawing ----------
  function button(ctx, label, x, y, w, h, on, fn, col, px) {
    R.rr(ctx, x, y, w, h, 12); ctx.fillStyle = on ? (col || '#ffd166') : 'rgba(255,255,255,.12)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = on ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.35)'; ctx.stroke();
    R.text(ctx, label, x + w / 2, y + h / 2 + 1, px || 22, on ? '#2b2233' : '#fff', 'center');
    if (fn) addHit(x, y, w, h, fn);
  }
  UI.button = button;

  // Hit areas follow any scaling a screen is drawn with.
  var HK = { k: 1, ox: 0, oy: 0 };
  function addHit(x, y, w, h, fn) { S.hits.push({ x: HK.ox + x * HK.k, y: HK.oy + y * HK.k, w: w * HK.k, h: h * HK.k, fn: fn }); }
  // Draw a screen built for 1280 x 720 scaled down to fit a shorter (phone) screen.
  function fitted(ctx, draw) {
    if (H >= 720) return draw();
    var k = H / 720; HK = { k: k, ox: (W - 1280 * k) / 2, oy: 0 };
    ctx.save(); ctx.translate(HK.ox, 0); ctx.scale(k, k); draw(); ctx.restore();
    HK = { k: 1, ox: 0, oy: 0 };
  }
  UI.draw = function (ctx) {
    S.hits = []; HK = { k: 1, ox: 0, oy: 0 };
    var th = T(), tid = S.theme, ready = R.cache[tid] && R.cache[tid].__ready;
    if (!ready) { ctx.fillStyle = '#1b1b24'; ctx.fillRect(0, 0, W, H); R.text(ctx, 'Loading…', W / 2, H / 2, 32, '#fff', 'center'); return; }
    if (S.screen === 'title') return drawTitle(ctx, th, tid);
    if (S.screen === 'lobby') return drawLobby(ctx, th, tid);
    if (S.screen === 'gallery') { ctx.fillStyle = th.board.bg; ctx.fillRect(0, 0, W, H); return fitted(ctx, function () { drawGallery(ctx, th, tid); }); }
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
    if (S.mode === 'net' && S.screen === 'play') drawNetOverlay(ctx, th);
    if (S.screen === 'over') drawOver(ctx, th, tid, g);
  };

  function drawCursors(ctx, th, tid) {
    for (var p = 0; p < 2; p++) {
      if (!human(p) || S.paused) continue;
      var card = S.sel[p], c = S.g.cards[card], col = th.sides[p].m, cur = S.cur[p];
      if ((S.mode === 'cpu' || S.mode === 'net') && S.hover && p === me() && LB.inHome(p, S.hover.col)) cur = S.hover;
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
      R.text(ctx, side.name + (S.mode === 'cpu' && p === 1 ? ' (computer)' : S.mode === 'net' ? (p === NET.side ? ' (you)' : ' (friend)') : ''), x, 18, 18, side.m, al, 'rgba(0,0,0,.4)');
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
    button(ctx, '❚❚', W / 2 + 70, 10, 40, 40, false, function () { if (S.mode === 'net') S.net.menu = true; else S.paused = true; }, null, 16);
  }

  // Where a side's cards go. Wide screen: two trays of 6 x 2. Phone: one big row for a lone player, or two small trays.
  function trayLayout(p) {
    var lone = S.mode === 'cpu' || S.mode === 'net';
    if (!R.PHONE) return { show: true, tx: p === 0 ? 16 : W / 2 + 8, tw: W / 2 - 24, per: 6, cw: R.CARD_W, ch: R.CARD_H, gap: R.CARD_GAP, rgap: 6, label: 14, hint: true };
    if (lone) return { show: p === me(), tx: 20, tw: W - 40, per: 12, cw: 96, ch: 100, gap: 8, rgap: 6, label: 18, hint: false };
    return { show: true, tx: p === 0 ? 16 : W / 2 + 8, tw: W / 2 - 24, per: 6, cw: 96, ch: 50, gap: 8, rgap: 4, label: 15, hint: false };
  }
  function drawTray(ctx, th, tid, g, p) {
    var L = trayLayout(p); if (!L.show) return;
    var tx = L.tx, tw = L.tw, ty = R.TRAY_Y, side = th.sides[p];
    ctx.fillStyle = th.board.panel2; R.rr(ctx, tx - 6, ty - 28, tw + 12, H - ty + 22, 14); ctx.fill();
    var card = S.sel[p], c = g.cards[card], name = th.cards[card].name, P = g.players[p];
    var hint;
    if (!human(p)) hint = S.mode === 'net' ? 'Your friend' : 'Computer';
    else if (S.mode === 'pvp') hint = p === 0 ? 'W A S D move · Q E pick · Space place' : 'Arrows move · , . pick · Enter place';
    else hint = 'Click a card, then your area · keys 1–9 0 - = · Space';
    if (S.toast[p]) R.text(ctx, S.toast[p].m, tx + tw / 2, ty - 14, L.label + 2, '#ffd166', 'center', 'rgba(0,0,0,.5)');
    else if (human(p)) R.text(ctx, L.cw < 96 || (R.PHONE && L.per === 6) ? name : name + ' — ' + th.cards[card].line, tx + 4, ty - 14, L.label, '#fff', 'left', null, '600');
    else R.text(ctx, hint, tx + tw / 2, ty - 14, L.label, 'rgba(255,255,255,.6)', 'center');
    if (human(p) && !S.toast[p]) {} // hint shown on hover below
    LB.ORDER.forEach(function (k, i) {
      var col = i % L.per, row = Math.floor(i / L.per), x = tx + col * (L.cw + L.gap) + 2, y = ty + row * (L.ch + L.rgap), CW = L.cw, CH = L.ch;
      var cc = g.cards[k], cost = LB.cost(g, p, k), can = P.energy >= cost, cd = P.cd[k] / cc.cd, on = S.sel[p] === k && human(p);
      R.rr(ctx, x, y, CW, CH, 10);
      ctx.fillStyle = cc.kind === 'unit' ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.26)'; ctx.fill();
      if (on) { ctx.lineWidth = 4; ctx.strokeStyle = side.m; ctx.stroke(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#fff'; R.rr(ctx, x + 4, y + 4, CW - 8, CH - 8, 7); ctx.stroke(); }
      var sp = R.sprite(tid, k, p, false), ss = Math.min(72, CH * 0.9);
      R.drawSprite(ctx, sp, x + CW / 2, y + CH * 0.74, ss, p === 1, 0, can ? 1 : 0.45);
      if (cd > 0) { ctx.save(); R.rr(ctx, x, y, CW, CH, 10); ctx.clip(); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(x, y, CW, CH * cd); ctx.restore(); }
      R.text(ctx, String(cost), x + 8, y + CH - (CH < 70 ? 11 : 14), CH < 70 ? 16 : (R.PHONE ? 22 : 18), can ? '#fff' : '#ff9aa2', 'left', 'rgba(0,0,0,.65)');
      if (cc.kind === 'unit') { ctx.fillStyle = side.m; ctx.beginPath(); var ax = x + CW - 14, ay = y + CH - (CH < 70 ? 11 : 14), d = LB.dir(p); ctx.moveTo(ax - d * 6, ay - 7); ctx.lineTo(ax + d * 6, ay); ctx.lineTo(ax - d * 6, ay + 7); ctx.fill(); }
      if (p === me() && human(p) && !R.PHONE) R.text(ctx, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='][i], x + R.CARD_W - 10, y + 12, 12, 'rgba(255,255,255,.7)', 'center');
      if (human(p)) addHit(x, y, L.cw, L.ch, function () { S.sel[p] = k; });
    });
    if (human(p) && L.hint) R.text(ctx, hint, tx + tw / 2, H - 6, 11, 'rgba(255,255,255,.5)', 'center', null, '600');
  }

  function panel(ctx, w, h, col) {
    var x = (W - w) / 2, y = (H - h) / 2;
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, 0, W, H);
    R.rr(ctx, x, y, w, h, 22); ctx.fillStyle = col || '#1f2033'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.2)'; ctx.stroke();
    return { x: x, y: y };
  }
  function drawPause(ctx, th) {
    var o = panel(ctx, 420, 300, th.board.panel);
    R.text(ctx, 'Paused', W / 2, o.y + 52, 40, '#fff', 'center');
    button(ctx, 'Resume', W / 2 - 170, o.y + 104, 160, 56, true, function () { S.paused = false; }, '#ffd166');
    button(ctx, 'Main menu', W / 2 + 10, o.y + 104, 160, 56, false, toMenu);
    soundButton(ctx, o.y + 180);
    R.text(ctx, 'Esc or P to resume', W / 2, o.y + 270, 14, 'rgba(255,255,255,.6)', 'center');
  }
  function soundButton(ctx, y) {
    if (UI.toggleMute) button(ctx, UI.muted() ? 'Sound: off' : 'Sound: on', W / 2 - 90, y, 180, 46, false, UI.toggleMute, null, 18);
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
    if (S.mode === 'net' && S.net.again) R.text(ctx, NET.side === 1 ? 'Asked your friend for a rematch…' : 'Your friend wants a rematch!', W / 2, o.y + 30, 15, '#ffd166', 'center');
    button(ctx, 'Rematch', W / 2 - 170, o.y + 308, 160, 52, true, rematch, '#ffd166');
    button(ctx, 'Main menu', W / 2 + 10, o.y + 308, 160, 52, false, toMenu);
  }

  function drawTitle(ctx, th, tid) {
    R.drawBoard(ctx, th, S.now);
    ctx.fillStyle = 'rgba(10,10,20,.55)'; ctx.fillRect(0, 0, W, H);
    // the two sides facing off
    var lineup = ['gen', 'shooter', 'grunt', 'brute'], i, ph = R.PHONE;
    for (i = 0; i < lineup.length; i++) {
      var bob = Math.sin(S.now * 3 + i) * 3, lx = ph ? 64 + i * 82 : 110 + i * 88, ly = ph ? 150 : 340, ls = ph ? 96 : 104;
      R.drawSprite(ctx, R.sprite(tid, lineup[i], 0, false), lx, ly + bob, ls, false);
      R.drawSprite(ctx, R.sprite(tid, lineup[i], 1, false), W - lx, ly + bob, ls, true);
    }
    R.text(ctx, UI.TITLE, W / 2, ph ? 54 : 92, ph ? 76 : 84, '#fff', 'center', 'rgba(0,0,0,.55)', '800');
    R.text(ctx, th.name, W / 2, ph ? 112 : 158, ph ? 28 : 30, th.sides[0].a, 'center', 'rgba(0,0,0,.5)');
    R.text(ctx, th.sides[0].name + '  vs  ' + th.sides[1].name, W / 2, ph ? 146 : 196, 20, '#fff', 'center', 'rgba(0,0,0,.5)', '600');
    if (!ph) R.text(ctx, th.blurb, W / 2, 228, 16, 'rgba(255,255,255,.85)', 'center', null, '600');
    if (UI.canFull) button(ctx, 'Full screen', W - 196, 14, 180, 46, false, UI.canFull, null, 18);
    // options
    var y = ph ? 196 : 360;
    R.text(ctx, 'Play', 250, y + 28, 18, 'rgba(255,255,255,.7)', 'right');
    [['cpu', 'vs Computer'], ['pvp', '2 Players here'], ['net', 'Online'], ['watch', 'Watch 2 CPUs']].forEach(function (m, j) {
      button(ctx, m[1], 270 + j * 190, y, 176, 56, S.mode === m[0], function () { S.mode = m[0]; }, null, 20);
    });
    y += ph ? 72 : 74;
    R.text(ctx, 'Computer', 250, y + 26, 18, 'rgba(255,255,255,.7)', 'right');
    ['easy', 'normal', 'hard'].forEach(function (l, j) {
      button(ctx, l[0].toUpperCase() + l.slice(1), 270 + j * 170, y, 150, 52, S.level === l && S.mode === 'cpu', S.mode === 'cpu' ? function () { S.level = l; } : null);
    });
    y += ph ? 68 : 72;
    R.text(ctx, 'Theme', 250, y + 34, 18, 'rgba(255,255,255,.7)', 'right');
    ART.list.forEach(function (id, j) {
      var T2 = ART.themes[id], x = 270 + j * 190, on = id === S.theme;
      R.rr(ctx, x, y, 176, 70, 12); ctx.fillStyle = on ? T2.sides[0].m : 'rgba(255,255,255,.1)'; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.3)'; ctx.stroke();
      var c2 = R.cache[id];
      if (c2 && c2.__ready) { R.drawSprite(ctx, c2['gen:0:0'], x + 30, y + 66, 56, false); }
      R.text(ctx, T2.name, x + 108, y + 36, 15, '#fff', 'center', 'rgba(0,0,0,.4)');
      addHit(x, y, 176, 70, function () { S.theme = id; R.loadTheme(id); });
    });
    y += ph ? 90 : 96;
    button(ctx, S.mode === 'net' ? 'Play online' : 'Start!', W / 2 - 130, y, 260, 70, true, startMatch, '#7ae582', S.mode === 'net' ? 30 : 34);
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
      ['Online', 'Pick Online, then one player makes a room and sends the code or link, and the other joins with it. The room maker picks the theme and plays the left side.'],
      ['Controls', 'Mouse or touch: tap a card, then a square in your area (or any square in a row, for an attacker). Keyboard: player 1 uses W A S D, Q E and Space; player 2 uses the arrows, comma and full stop, and Enter. Esc pauses.'],
    ];
  };
  function drawHelp(ctx, th) {
    var ph = R.PHONE, o = ph ? panel(ctx, 1240, 576, th.board.panel) : panel(ctx, 980, 640, th.board.panel);
    R.text(ctx, 'How to play', W / 2, o.y + (ph ? 30 : 40), ph ? 30 : 34, '#fff', 'center');
    var y = o.y + (ph ? 68 : 86);
    UI.helpLines(th).forEach(function (l) {
      R.text(ctx, l[0], o.x + 40, y, 18, th.sides[0].a, 'left');
      y = wrap(ctx, l[1], o.x + 170, y, ph ? 1030 : 770, ph ? 21 : 22, ph ? 17 : 16) + (ph ? 25 : 32);
    });
    R.text(ctx, ph ? 'Tap anywhere to close' : 'Click anywhere to close', W / 2, o.y + (ph ? 560 : 616), 14, 'rgba(255,255,255,.6)', 'center');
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
