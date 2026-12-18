// Online play transport: two browsers talk directly (WebRTC) through PeerJS.
// PeerJS's free public server only introduces the two browsers; the game itself goes peer to peer.
var NET = (function () {
  var N = { peer: null, conn: null, side: -1, code: '', onMsg: null, onEvent: null };
  var PREFIX = 'rowdyrows-';
  var ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';  // no I, O, 0 or 1, so codes are easy to read out
  N.ALPH = ALPH; N.CODE_LEN = 5;
  function ev(type, info) { if (N.onEvent) N.onEvent(type, info); }
  function newCode() { var s = ''; for (var i = 0; i < N.CODE_LEN; i++) s += ALPH[Math.floor(Math.random() * ALPH.length)]; return s; }
  N.available = function () { return typeof window !== 'undefined' && !!window.Peer; };

  function wire(c) {
    N.conn = c;
    c.on('open', function () { ev('connected'); });
    c.on('data', function (d) { if (N.onMsg) N.onMsg(d); });
    c.on('close', function () { if (N.conn === c) { N.conn = null; ev('closed'); } });
    c.on('error', function () { if (N.conn === c) { N.conn = null; ev('closed'); } });
  }
  function peerError(e, retry) {
    var t = e && e.type;
    if (t === 'unavailable-id' && retry) return retry();
    if (t === 'peer-unavailable') return ev('error', 'No room with that code. Check the code and try again.');
    if (t === 'browser-incompatible') return ev('error', 'This browser can\'t do online play.');
    if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return ev('error', 'Couldn\'t reach the matchmaking service. Check your connection.');
    if (N.conn) return;  // a late error after the game is connected doesn't matter
    ev('error', 'Connection problem (' + (t || 'unknown') + ').');
  }

  N.host = function () {
    N.leave(); N.side = 0;
    if (!N.available()) return ev('error', 'Online play couldn\'t load here.');
    var tries = 0;
    (function attempt() {
      N.code = newCode();
      var peer = N.peer = new window.Peer(PREFIX + N.code, { debug: 0 });
      peer.on('open', function () { ev('hosting', N.code); });
      peer.on('connection', function (c) {
        if (N.conn) { c.on('open', function () { c.send({ k: 'full' }); setTimeout(function () { c.close(); }, 500); }); return; }
        wire(c);
      });
      peer.on('error', function (e) { peerError(e, ++tries < 5 ? function () { peer.destroy(); attempt(); } : null); });
    })();
  };

  N.join = function (code) {
    N.leave(); N.side = 1; N.code = code;
    if (!N.available()) return ev('error', 'Online play couldn\'t load here.');
    var peer = N.peer = new window.Peer({ debug: 0 });
    peer.on('open', function () { wire(peer.connect(PREFIX + code, { reliable: true, serialization: 'json' })); });
    peer.on('error', function (e) { peerError(e); });
  };

  N.send = function (m) { if (N.conn && N.conn.open) { try { N.conn.send(m); } catch (e) {} } };
  N.leave = function () {
    var c = N.conn, p = N.peer; N.conn = null; N.peer = null;
    if (c) { try { c.close(); } catch (e) {} }
    if (p) { try { p.destroy(); } catch (e) {} }
  };
  N.HOME = 'https://danielmcpherson.github.io/rowdy-rows/';
  N.inviteLink = function () {
    if (typeof location === 'undefined') return '';
    // Inside the Android app the page is a local file, so invite links point at the web version.
    if (location.protocol === 'file:') return N.HOME + '?room=' + N.code;
    if (!/^https?:/.test(location.protocol)) return '';
    return location.origin + location.pathname + '?room=' + N.code;
  };
  return N;
})();
