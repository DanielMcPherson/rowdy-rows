// Lane Battle — drawing. Works on any 2D canvas context (browser, or @napi-rs/canvas for screenshots).
var R = (typeof R !== 'undefined') ? R : {};
(function (R) {
  R.W = 1280; R.H = 720;
  R.CS = 76;                                  // cell size
  R.BX = (R.W - LB.COLS * R.CS) / 2;          // board left
  R.BY = 70;                                  // board top
  R.BH = LB.ROWS * R.CS;
  R.TRAY_Y = 486; R.CARD_W = 96; R.CARD_H = 100; R.CARD_GAP = 8;
  // Phone layout: a shorter screen (about the shape of a phone held sideways) with one big row of cards.
  R.PHONE = false;
  R.setLayout = function (phone) {
    R.PHONE = !!phone; R.H = phone ? 592 : 720; R.BY = phone ? 62 : 70; R.TRAY_Y = phone ? 478 : 486;
  };
  R.makeCanvas = null;   // set by host: function (w, h) -> canvas
  R.makeImage = null;    // set by host: function (svgString, onload) -> image

  // ---------- sprites ----------
  R.cache = {};          // themeId -> { key -> {img, white} }
  function spriteKey(card, side, pose) { return card + ':' + side + ':' + (pose ? 1 : 0); }
  R.loadTheme = function (id, done) {
    if (R.cache[id] && R.cache[id].__ready) { done && done(); return; }
    var T = ART.themes[id], store = R.cache[id] = {}, jobs = [];
    LB.ORDER.forEach(function (k) { [0, 1].forEach(function (side) { [0, 1].forEach(function (pose) {
      jobs.push({ key: spriteKey(k, side, pose), mirror: side === 1 && k === 'mine', svg: ART.svg(T.cards[k].art(T.sides[side], !!pose)) }); }); }); });
    [0, 1].forEach(function (side) { jobs.push({ key: 'base:' + side, svg: ART.svg(T.baseArt(T.sides[side])) }); });
    jobs.push({ key: 'energy', svg: ART.svg(T.energyIcon()) });
    var left = jobs.length;
    jobs.forEach(function (j) {
      R.makeImage(j.svg, function (img) {
        var S = 160, c = R.makeCanvas(S, S), x = c.getContext('2d');
        if (j.mirror) { x.translate(S, 0); x.scale(-1, 1); }   // drawn pre-mirrored so the flip for the right side reads the right way round
        x.drawImage(img, 0, 0, S, S);
        x.setTransform(1, 0, 0, 1, 0, 0);
        var w = R.makeCanvas(S, S), wx = w.getContext('2d');
        wx.drawImage(c, 0, 0); wx.globalCompositeOperation = 'source-in'; wx.fillStyle = '#ffffff'; wx.fillRect(0, 0, S, S);
        store[j.key] = { img: c, white: w };
        if (--left === 0) { store.__ready = true; done && done(); }
      });
    });
  };
  function spr(tid, card, side, pose) { var s = R.cache[tid]; return s && (s[spriteKey(card, side, pose)] || s[spriteKey(card, side, 0)]); }
  R.sprite = spr;
  function backOut(t) { var c = 1.9; t -= 1; return 1 + t * t * ((c + 1) * t + c); }
  R.backOut = backOut;

  // Draw sprite with feet at (x, y), size s, facing right (flip=false) or left.
  R.drawSprite = function (ctx, sp, x, y, s, flip, flash, alpha, squash, rot) {
    if (!sp) return;
    ctx.save();
    ctx.translate(x, y);
    if (rot) ctx.rotate(rot);
    if (flip) ctx.scale(-1, 1);
    if (squash) ctx.scale(1 + squash, 1 - squash);
    if (alpha !== undefined) ctx.globalAlpha = alpha;
    ctx.drawImage(sp.img, -s / 2, -s * 0.92, s, s);
    if (flash > 0) { ctx.globalAlpha = Math.min(1, flash) * 0.75; ctx.drawImage(sp.white, -s / 2, -s * 0.92, s, s); }
    ctx.restore();
  };

  // ---------- helpers ----------
  R.rr = function (ctx, x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  };
  R.font = function (px, weight) { return (weight || '700') + ' ' + px + 'px "Baloo 2", "Trebuchet MS", "Segoe UI", sans-serif'; };
  R.text = function (ctx, s, x, y, px, color, align, stroke, weight) {
    ctx.font = R.font(px, weight); ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
    if (stroke) { ctx.lineWidth = Math.max(3, px / 5); ctx.strokeStyle = stroke; ctx.lineJoin = 'round'; ctx.strokeText(s, x, y); }
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  };
  function cellX(col) { return R.BX + col * R.CS; }
  function rowY(row) { return R.BY + row * R.CS; }
  R.cellX = cellX; R.rowY = rowY;
  function hash(n) { n = Math.sin(n * 127.1) * 43758.5453; return n - Math.floor(n); }

  // ---------- board ----------
  R.drawBoard = function (ctx, T, now) {
    var B = T.board, CS = R.CS;
    ctx.fillStyle = B.bg; ctx.fillRect(0, 0, R.W, R.H);
    for (var r = 0; r < LB.ROWS; r++) for (var c = 0; c < LB.COLS; c++) {
      var mid = c >= LB.HOME && c < LB.COLS - LB.HOME, alt = (r + c) % 2;
      ctx.fillStyle = mid ? (alt ? B.midB : B.mid) : (alt ? B.tileB : B.tileA);
      ctx.fillRect(cellX(c), rowY(r), CS, CS);
    }
    // home tints
    [0, 1].forEach(function (p) {
      var x0 = p === 0 ? cellX(0) : cellX(LB.COLS - LB.HOME);
      ctx.fillStyle = T.sides[p].m; ctx.globalAlpha = 0.10; ctx.fillRect(x0, R.BY, LB.HOME * CS, R.BH); ctx.globalAlpha = 1;
      ctx.fillStyle = T.sides[p].m; ctx.fillRect(p === 0 ? cellX(LB.HOME) - 4 : cellX(LB.COLS - LB.HOME), R.BY, 4, R.BH);
    });
    // decoration
    ctx.save(); ctx.beginPath(); ctx.rect(R.BX, R.BY, LB.COLS * CS, R.BH); ctx.clip();
    var mx = cellX(LB.HOME), mw = (LB.COLS - 2 * LB.HOME) * CS, i;
    if (B.deco === 'tide') {
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
      for (i = 0; i < 9; i++) { var yy = R.BY + 20 + i * 42, ph = now * 1.2 + i; ctx.beginPath();
        for (var k = 0; k <= 20; k++) { var xx = mx + k * mw / 20; ctx.lineTo(xx, yy + Math.sin(ph + k * 0.6) * 4); } ctx.stroke(); }
      for (i = 0; i < 26; i++) { var sx = R.BX + hash(i) * LB.COLS * CS, sy = R.BY + hash(i + 50) * R.BH; if (sx > mx - 10 && sx < mx + mw + 10) continue;
        ctx.fillStyle = 'rgba(160,130,90,.35)'; ctx.beginPath(); ctx.arc(sx, sy, 2 + hash(i + 9) * 3, 0, 7); ctx.fill(); }
    } else if (B.deco === 'snow') {
      ctx.fillStyle = 'rgba(160,190,230,.35)';
      for (i = 0; i < 14; i++) { var px = R.BX + hash(i + 3) * LB.COLS * CS, py = R.BY + hash(i + 31) * R.BH; ctx.beginPath(); ctx.ellipse(px, py, 18, 5, 0, 0, 7); ctx.fill(); }
      ctx.strokeStyle = 'rgba(120,150,200,.25)'; ctx.lineWidth = 2;
      for (i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(mx + 10, R.BY + 30 + i * 60); ctx.lineTo(mx + mw - 10, R.BY + 50 + i * 60); ctx.stroke(); }
    } else if (B.deco === 'leaves') {
      for (i = 0; i < 60; i++) { var gx = R.BX + hash(i + 7) * LB.COLS * CS, gy = R.BY + hash(i + 77) * R.BH; if (gx > mx && gx < mx + mw) continue;
        ctx.strokeStyle = 'rgba(60,110,40,.45)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx - 3, gy - 9); ctx.moveTo(gx + 3, gy); ctx.lineTo(gx + 5, gy - 8); ctx.stroke(); }
      for (i = 0; i < 18; i++) { var dx = mx + hash(i + 200) * mw, dy = R.BY + hash(i + 300) * R.BH;
        ctx.fillStyle = 'rgba(120,90,50,.35)'; ctx.beginPath(); ctx.arc(dx, dy, 3 + hash(i) * 4, 0, 7); ctx.fill(); }
      for (i = 0; i < 8; i++) { var fx = R.BX + hash(i + 400) * LB.COLS * CS, fy = R.BY + hash(i + 500) * R.BH; if (fx > mx && fx < mx + mw) continue;
        ctx.fillStyle = ['#fff', '#ffd6e8', '#fff3a8'][i % 3]; for (var pp = 0; pp < 5; pp++) { ctx.beginPath(); ctx.arc(fx + Math.cos(pp * 1.26) * 4, fy + Math.sin(pp * 1.26) * 4, 3, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#f2b134'; ctx.beginPath(); ctx.arc(fx, fy, 2.5, 0, 7); ctx.fill(); }
    } else if (B.deco === 'bench') {
      ctx.strokeStyle = 'rgba(90,55,25,.25)'; ctx.lineWidth = 2;
      for (i = 0; i < 24; i++) { var by = R.BY + i * 16 + 6; ctx.beginPath(); ctx.moveTo(R.BX, by); ctx.bezierCurveTo(R.BX + 300, by + 6, R.BX + 700, by - 6, R.BX + LB.COLS * CS, by + 3); ctx.stroke(); }
      ctx.fillStyle = 'rgba(40,30,20,.5)';
      for (i = 0; i < 10; i++) { var nx = mx + 12 + hash(i + 600) * (mw - 24), ny = R.BY + 12 + hash(i + 700) * (R.BH - 24); ctx.beginPath(); ctx.arc(nx, ny, 3, 0, 7); ctx.fill(); }
      ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(mx + mw / 2, R.BY); ctx.lineTo(mx + mw / 2, R.BY + R.BH); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
    // grid lines
    ctx.strokeStyle = B.line; ctx.lineWidth = 1;
    for (r = 1; r < LB.ROWS; r++) { ctx.beginPath(); ctx.moveTo(R.BX, rowY(r)); ctx.lineTo(R.BX + LB.COLS * CS, rowY(r)); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 3; ctx.strokeRect(R.BX, R.BY, LB.COLS * CS, R.BH);
  };

  R.drawBases = function (ctx, T, tid, g, fx) {
    [0, 1].forEach(function (p) {
      var sp = R.cache[tid] && R.cache[tid]['base:' + p], s = 116;
      var x = p === 0 ? R.BX - 10 : R.BX + LB.COLS * R.CS + 10, y = R.BY + R.BH / 2 + 50;
      var shake = fx.baseShake[p] > 0 ? Math.sin(fx.now * 60) * 5 * fx.baseShake[p] : 0;
      R.drawSprite(ctx, sp, x + shake, y, s, p === 1, fx.baseShake[p] * 2);
    });
  };

  // ---------- pieces, units, shots ----------
  R.drawPlay = function (ctx, T, tid, g, alpha, fx) {
    var CS = R.CS, now = fx.now;
    for (var r = 0; r < LB.ROWS; r++) {
      var ground = rowY(r) + CS - 6;
      g.pieces.forEach(function (q) {
        if (q.row !== r) return;
        var pose = (q.type === 'mine') ? q.armed : (q.actT > 0);
        var sp = spr(tid, q.type, q.owner, pose), cx = cellX(q.col) + CS / 2, d = LB.dir(q.owner);
        var age = g.t - q.born, pop = backOut(Math.min(1, age / 0.35)), s = CS * 1.02 * (0.35 + 0.65 * pop);
        var squash = 0, dx = 0, rot = 0, alpha = 1;
        if (q.build > 0) {                                     // setting up: grows into place, a ring shows how long is left
          var f = 1 - q.build / q.buildMax;
          s *= 0.7 + 0.3 * f; alpha = 0.55 + 0.35 * f;
          squash = Math.sin(now * 14 + q.id) * 0.05;
          ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 4; ctx.beginPath();
          ctx.arc(cx, ground - CS * 0.42, CS * 0.42, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = T.sides[q.owner].m; ctx.lineWidth = 2; ctx.stroke();
        } else if (q.type === 'gen') {
          squash = Math.sin(now * 3 + q.id) * 0.035 - (q.actT > 0 ? Math.sin(q.actT / 0.6 * Math.PI) * 0.12 : 0);
        } else if (q.type === 'wall') {
          squash = 0;
        } else if (q.type === 'mine') {
          squash = q.armed ? Math.sin(now * 2 + q.id) * 0.02 : 0;
        } else {
          squash = Math.sin(now * 2.5 + q.id) * 0.025;
          if (q.actT > 0) { var k = q.actT / 0.3; dx = -d * 6 * k; squash = 0.08 * k; }   // recoil
        }
        if (q.hitT > 0) rot = Math.sin(q.hitT * 80) * 0.06;
        R.drawSprite(ctx, sp, cx + dx, ground, s, q.owner === 1, q.hitT / 0.15, alpha, squash, rot);
        if (q.hp < q.maxHp && !(q.build > 0)) R.hpBar(ctx, cx, ground + 2, q.hp / q.maxHp, T.sides[q.owner].m);
      });
      g.units.forEach(function (u) {
        if (u.row !== r) return;
        var c = g.cards[u.type], x = (u.px !== undefined ? u.px + (u.x - u.px) * alpha : u.x), d = LB.dir(u.owner);
        var px = R.BX + x * CS, py = ground, lift = 0, squash = 0, rot = 0;
        var spd = (c.speed || 1) * (u.slowT > 0 ? 0.5 : 1), ph = now * (6 + spd * 5) + u.id * 1.7;
        if (u.hop) { var f = Math.min(1, u.hop.t / c.hopT); lift = Math.sin(Math.PI * f) * CS * 0.85; rot = d * (f - 0.5) * 0.9; squash = -0.08 * Math.sin(Math.PI * f); }
        else if (u.state === 'walk') { lift = Math.abs(Math.sin(ph)) * 5; squash = -Math.cos(ph * 2) * 0.035; rot = Math.sin(ph) * 0.08; }
        else { squash = Math.sin(now * 4 + u.id) * 0.03; }                          // squaring up for a fight
        if (u.actT > 0) { var k = Math.sin(u.actT / 0.25 * Math.PI); px += d * 10 * k; rot += d * 0.18 * k; }
        if (u.hitT > 0) { px -= d * 4 * (u.hitT / 0.15); }
        var age = g.t - u.born, pop = backOut(Math.min(1, age / 0.3));
        var sz = CS * (u.type === 'brute' ? 1.25 : u.type === 'runner' ? 0.9 : 1.05) * (0.4 + 0.6 * pop);
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(px, py, sz * 0.3 * (1 - lift / CS * 0.4), 5, 0, 0, 7); ctx.fill();
        var sp = spr(tid, u.type, u.owner, u.actT > 0 || !!u.hop);
        R.drawSprite(ctx, sp, px, py - lift, sz, u.owner === 1, u.hitT / 0.15, 1, squash, rot);
        if (u.slowT > 0) { ctx.fillStyle = T.shot.lobber.c; ctx.globalAlpha = 0.85;
          for (var dd = 0; dd < 3; dd++) { ctx.beginPath(); ctx.arc(px - 12 + dd * 12, py - sz * 0.15 + Math.sin(now * 4 + dd) * 2, 4, 0, 7); ctx.fill(); }
          ctx.globalAlpha = 1; }
        if (u.hp < u.maxHp) R.hpBar(ctx, px, py + 2, u.hp / u.maxHp, T.sides[u.owner].m);
      });
    }
    g.shots.forEach(function (s) {
      var st = T.shot[s.kind] || T.shot.shooter, x = (s.px !== undefined ? s.px + (s.x - s.px) * alpha : s.x);
      var px = R.BX + x * CS, py = rowY(s.row) + CS * 0.55, rad = st.r * CS;
      if (s.lob) { var f = Math.min(1, s.t / s.T); py -= Math.sin(Math.PI * f) * CS * 1.3; rad *= 1 + 0.3 * Math.sin(Math.PI * f); }
      if (!s.lob) { ctx.fillStyle = st.c; for (var tr = 1; tr <= 3; tr++) { ctx.globalAlpha = 0.35 - tr * 0.09; ctx.beginPath(); ctx.arc(px - s.d * tr * rad * 1.3, py, rad * (1 - tr * 0.2), 0, 7); ctx.fill(); } ctx.globalAlpha = 1; }
      ctx.fillStyle = st.c; ctx.strokeStyle = st.s; ctx.lineWidth = 2.5;
      if (st.kind === 'jet' || st.kind === 'pellet') {
        ctx.beginPath(); ctx.ellipse(px, py, rad * 1.8, rad * 0.8, 0, 0, 7); ctx.fill(); ctx.stroke();
      } else if (st.kind === 'cork') {
        ctx.save(); ctx.translate(px, py); R.rr(ctx, -rad * 1.2, -rad * 0.8, rad * 2.4, rad * 1.6, 3); ctx.fill(); ctx.stroke(); ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(px, py, rad, 0, 7); ctx.fill(); ctx.stroke();
        if (st.kind === 'bubble' || st.kind === 'ball') { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(px - rad * 0.35, py - rad * 0.35, rad * 0.3, 0, 7); ctx.fill(); }
      }
    });
  };

  R.hpBar = function (ctx, x, y, f, col) {
    var w = 40; ctx.fillStyle = 'rgba(0,0,0,.55)'; R.rr(ctx, x - w / 2 - 1, y - 1, w + 2, 7, 3); ctx.fill();
    ctx.fillStyle = f > 0.5 ? col : (f > 0.25 ? '#ffb703' : '#ef233c'); R.rr(ctx, x - w / 2, y, Math.max(2, w * f), 5, 2.5); ctx.fill();
  };

  // ---------- effects ----------
  R.newFx = function () { return { parts: [], texts: [], rings: [], ghosts: [], orbs: [], baseShake: [0, 0], shake: 0, now: 0, bump: [0, 0] }; };
  R.fxEvent = function (fx, e, T) {
    var CS = R.CS, x = R.BX + e.x * CS, y = rowY(e.row || 0) + CS * 0.55, i;
    function burst(n, col, sp, life, size) { for (i = 0; i < n; i++) { var a = Math.random() * 6.28, v = sp * (0.4 + Math.random());
      fx.parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - sp * 0.3, life: life, max: life, col: col, size: size * (0.6 + Math.random() * 0.6) }); } }
    switch (e.e) {
      case 'energy': fx.texts.push({ x: x, y: y - 26, t: '+' + e.amt, col: '#fff', life: 1.1, icon: true, p: e.p });
        fx.orbs.push({ x0: x, y0: y - 20, t: -0.25, T: 0.75, p: e.p }); break;
      case 'ready': burst(8, '#fffbe0', 70, 0.4, 3); fx.rings.push({ x: x, y: y - 6, r: 6, max: 40, life: 0.35, col: T.sides[e.p].a }); break;
      case 'hit': burst(5, (T.shot[e.kind] || T.shot.shooter).c, 90, 0.3, 4); break;
      case 'bite': burst(3, '#fff', 60, 0.25, 3); break;
      case 'swing': burst(4, '#fff', 80, 0.25, 3); break;
      case 'splat': burst(10, T.shot.lobber.c, 110, 0.5, 6); fx.rings.push({ x: x, y: y, r: 8, max: 46, life: 0.4, col: T.shot.lobber.s }); break;
      case 'boom': burst(e.big ? 22 : 16, '#ffd166', 200, 0.6, 6); burst(10, '#fff', 120, 0.5, 5); fx.rings.push({ x: x, y: y, r: 10, max: e.big ? 80 : 64, life: 0.45, col: '#fff' }); fx.shake = Math.max(fx.shake, 0.25); break;
      case 'place': case 'send': burst(6, 'rgba(255,255,255,.9)', 50, 0.35, 5); break;
      case 'down': burst(10, T.sides[e.p].m, 100, 0.5, 5); burst(6, '#fff', 60, 0.4, 4);
        fx.ghosts.push({ card: e.card, p: e.p, x: x, y: rowY(e.row) + CS - 6, vx: -LB.dir(e.p) * 70, vy: -220, rot: 0, vr: -LB.dir(e.p) * 7, life: 0.7, max: 0.7, size: CS, fly: true }); break;
      case 'destroyed': burst(14, '#9a8f80', 120, 0.6, 6); burst(6, T.sides[e.p].m, 90, 0.5, 5);
        fx.ghosts.push({ card: e.card, p: e.p, x: x, y: rowY(e.row) + CS - 6, vx: 0, vy: 0, rot: 0, vr: 0, life: 0.45, max: 0.45, size: CS, fly: false }); break;
      case 'breach': fx.baseShake[1 - e.p] = 1; fx.shake = Math.max(fx.shake, 0.35);
        fx.texts.push({ x: e.p === 0 ? R.BX + LB.COLS * CS - 20 : R.BX + 20, y: y, t: '-' + e.amt, col: '#ff4d6d', life: 1.3, big: true }); break;
      case 'hop': burst(4, '#fff', 60, 0.3, 4); break;
      case 'armed': fx.rings.push({ x: x, y: y + 10, r: 4, max: 30, life: 0.4, col: T.sides[e.p].a }); break;
    }
  };
  R.updateFx = function (fx, dt) {
    fx.now += dt;
    fx.parts = fx.parts.filter(function (p) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; return p.life > 0; });
    fx.texts = fx.texts.filter(function (t) { t.life -= dt; t.y -= 32 * dt; return t.life > 0; });
    fx.rings = fx.rings.filter(function (r) { r.life -= dt; r.r += (r.max - r.r) * Math.min(1, dt * 12); return r.life > 0; });
    fx.baseShake = fx.baseShake.map(function (s) { return Math.max(0, s - dt * 2); });
    fx.shake = Math.max(0, fx.shake - dt);
    fx.ghosts = fx.ghosts.filter(function (h) { h.life -= dt; if (h.fly) { h.x += h.vx * dt; h.y += h.vy * dt; h.vy += 900 * dt; h.rot += h.vr * dt; } return h.life > 0; });
    fx.orbs = fx.orbs.filter(function (o) { o.t += dt; if (o.t >= o.T) { fx.bump[o.p] = 1; return false; } return true; });
    fx.bump = fx.bump.map(function (b) { return Math.max(0, b - dt * 4); });
  };
  R.drawOrbs = function (ctx, fx, tid) {
    var enImg = R.cache[tid] && R.cache[tid].energy;
    fx.orbs.forEach(function (o) {
      if (o.t < 0 || !enImg) return;
      var f = o.t / o.T, e = f * f * (3 - 2 * f), tgt = R.hudEnergyPos(o.p);
      var cx = o.x0 + (tgt[0] - o.x0) * e, cy = o.y0 + (tgt[1] - o.y0) * e - Math.sin(Math.PI * f) * 90, sz = 26 - 8 * f;
      ctx.globalAlpha = 0.9; ctx.drawImage(enImg.img, cx - sz / 2, cy - sz / 2, sz, sz); ctx.globalAlpha = 1;
    });
  };
  R.hudEnergyPos = function (p) { return p === 0 ? [34, 44] : [R.W - 126, 44]; };
  R.drawFx = function (ctx, fx, tid) {
    fx.ghosts.forEach(function (h) {
      var sp = spr(tid, h.card, h.p, true), k = h.life / h.max;
      if (h.fly) R.drawSprite(ctx, sp, h.x, h.y, h.size, h.p === 1, 0.6, k, 0, h.rot);
      else R.drawSprite(ctx, sp, h.x, h.y, h.size * (0.6 + 0.4 * k), h.p === 1, 0.3, k, -0.3 * (1 - k));
    });
    fx.rings.forEach(function (r) { ctx.strokeStyle = r.col; ctx.globalAlpha = Math.max(0, r.life * 2.5); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 7); ctx.stroke(); });
    ctx.globalAlpha = 1;
    fx.parts.forEach(function (p) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1;
    var en = R.cache[tid] && R.cache[tid].energy;
    fx.texts.forEach(function (t) {
      ctx.globalAlpha = Math.min(1, t.life * 2);
      if (t.icon && en) ctx.drawImage(en.img, t.x - 30, t.y - 11, 22, 22);
      R.text(ctx, t.t, t.x + (t.icon ? 4 : 0), t.y, t.big ? 34 : 18, t.col, 'center', 'rgba(0,0,0,.7)');
    });
    ctx.globalAlpha = 1;
  };
})(R);
if (typeof module !== 'undefined') module.exports = R;
