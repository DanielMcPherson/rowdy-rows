// Browser host: canvas scaling, images, sound, input and the frame loop.
(function () {
  var cv = document.getElementById('game'), ctx = cv.getContext('2d');
  var scale = 1, ox = 0, oy = 0;
  R.makeCanvas = function (w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  R.makeImage = function (svg, done) {
    var img = new Image();
    img.onload = function () { done(img); };
    img.onerror = function () { done(R.makeCanvas(1, 1)); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };
  var rot = document.getElementById('rotate');
  function fit() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = window.innerWidth, h = window.innerHeight;
    // Phones (and short windows) get the phone layout: a shorter screen with bigger cards.
    var phone = Math.min(w, h) < 560;
    if (phone !== R.PHONE) { R.setLayout(phone); UI.relayout(); }
    if (rot) rot.style.display = (h > w && w < 600) ? 'flex' : 'none';
    scale = Math.min(w / R.W, h / R.H);
    var cw = Math.floor(R.W * scale), ch = Math.floor(R.H * scale);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    cv.width = Math.floor(cw * dpr); cv.height = Math.floor(ch * dpr);
    cv.style.left = Math.floor((w - cw) / 2) + 'px'; cv.style.top = Math.floor((h - ch) / 2) + 'px';
    ox = (w - cw) / 2; oy = (h - ch) / 2;
    ctx.setTransform(cv.width / R.W, 0, 0, cv.height / R.H, 0, 0);
  }
  window.addEventListener('resize', fit); fit();
  window.addEventListener('orientationchange', function () { setTimeout(fit, 300); });
  // Full screen, where the browser allows it (Android phones and tablets; not iPhone Safari).
  var de = document.documentElement, fsReq = de.requestFullscreen || de.webkitRequestFullscreen;
  var touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  function goFull() {
    try {
      var r = fsReq.call(de);
      var lock = function () { try { var o = screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'); if (o && o.catch) o.catch(function () {}); } catch (e) {} };
      if (r && r.then) r.then(lock, function () {}); else lock();
    } catch (e) {}
  }
  function fsChange() { UI.canFull = (fsReq && touch && location.protocol !== 'file:' && !(document.fullscreenElement || document.webkitFullscreenElement)) ? goFull : null; setTimeout(fit, 200); }
  document.addEventListener('fullscreenchange', fsChange); document.addEventListener('webkitfullscreenchange', fsChange); fsChange();

  // --- tiny synth ---
  var ac = null, muted = false;
  try { muted = localStorage.getItem('rowdy-muted') === '1'; } catch (e) {}
  function audio() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
  function tone(f, f2, dur, type, vol, delay) {
    if (!ac || muted) return; var t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol || 0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq) {
    if (!ac || muted) return; var n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq || 1200;
    g.gain.value = vol || 0.15; s.connect(f); f.connect(g); g.connect(ac.destination); s.start();
  }
  var SFX = {
    click: function () { tone(660, 880, 0.05, 'square', 0.03); },
    nope: function () { tone(220, 160, 0.12, 'square', 0.04); },
    place: function () { tone(330, 520, 0.09, 'triangle', 0.08); },
    send: function () { tone(440, 660, 0.08, 'sawtooth', 0.03); tone(660, 880, 0.06, 'square', 0.02, 0.05); },
    shoot: function () { tone(900, 300, 0.06, 'square', 0.015); },
    hit: function () { noise(0.05, 0.05, 2500); },
    bite: function () { noise(0.04, 0.04, 900); },
    energy: function () { tone(880, 0, 0.08, 'sine', 0.05); tone(1320, 0, 0.12, 'sine', 0.04, 0.06); },
    boom: function () { noise(0.5, 0.3, 500); tone(120, 40, 0.4, 'sine', 0.2); },
    splat: function () { noise(0.15, 0.08, 700); },
    hop: function () { tone(300, 700, 0.12, 'triangle', 0.05); },
    down: function () { tone(500, 200, 0.15, 'triangle', 0.04); },
    destroyed: function () { noise(0.25, 0.12, 800); },
    breach: function () { tone(200, 100, 0.25, 'sawtooth', 0.08); tone(150, 70, 0.3, 'square', 0.05, 0.1); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0, 0.18, 'triangle', 0.08, i * 0.12); }); },
  };
  UI.sound = function (n) { if (SFX[n]) SFX[n](); };
  UI.muted = function () { return muted; };
  UI.toggleMute = function () { muted = !muted; try { localStorage.setItem('rowdy-muted', muted ? '1' : '0'); } catch (x) {} };

  // --- input ---
  var keysWanted = ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Slash', 'Quote', 'Backspace'];
  window.addEventListener('keydown', function (e) {
    audio();
    if (e.code === 'KeyM' && UI.s.screen !== 'title' && UI.s.screen !== 'lobby') { muted = !muted; try { localStorage.setItem('rowdy-muted', muted ? '1' : '0'); } catch (x) {} return; }
    if (keysWanted.indexOf(e.code) >= 0) e.preventDefault();
    if (e.repeat && ['Space', 'Enter', 'KeyF'].indexOf(e.code) >= 0) return;
    UI.key(e.code);
  });
  function pos(e) { return { x: (e.clientX - ox) / scale, y: (e.clientY - oy) / scale }; }
  cv.addEventListener('pointerdown', function (e) { audio(); var p = pos(e); UI.pointer(p.x, p.y, 'down'); e.preventDefault(); });
  cv.addEventListener('pointermove', function (e) { var p = pos(e); UI.pointer(p.x, p.y, 'move'); });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  window.addEventListener('blur', function () { if (UI.s.screen === 'play' && UI.s.mode !== 'net') UI.s.paused = true; });
  window.addEventListener('pagehide', function () { NET.leave(); });
  // An invite link (?room=CODE) joins that room straight away.
  try { var room = new URLSearchParams(location.search).get('room'); if (room) UI.joinFromLink(room); } catch (e) {}

  // --- loop ---
  ART.list.forEach(function (id) { R.loadTheme(id); });
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    UI.update(dt); UI.draw(ctx);
    if (muted && UI.s.screen === 'play') R.text(ctx, 'muted (M)', R.W - 12, R.H - 8, 11, 'rgba(255,255,255,.5)', 'right');
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
