// Online play: lockstep. Both browsers run the same deterministic simulation (sim.js uses only
// exact arithmetic, so every browser gets the same result). Each side sends only its own moves,
// tagged with the tick they take effect on, DELAY ticks in the future. A tick runs once both
// sides' moves for it have arrived, so the two games stay in step without a server.
var LS = (typeof LS !== 'undefined') ? LS : {};
(function (LS) {
  LS.DELAY = 6;      // ticks of input delay (6 x 0.05s = 0.3s)
  LS.HASH_EVERY = 40;

  LS.hash = function (g) {
    var a = [g.t, g.nextId];
    for (var p = 0; p < 2; p++) a.push(g.players[p].energy, g.players[p].base);
    var s = 0, h = 0;
    g.units.forEach(function (u) { s += u.x * 7 + u.row; h += u.hp; });
    g.pieces.forEach(function (q) { s += q.col * 3 + q.row; h += q.hp; });
    a.push(g.units.length, g.pieces.length, g.shots.length, s, h);
    return a.join(',');
  };

  LS.Lockstep = function (local, send, delay) {
    this.local = local; this.send = send; this.D = delay || LS.DELAY;
    this.inputs = [{}, {}]; this.tick = 0; this.sent = -1; this.pending = [];
    this.mine = {}; this.theirs = {}; this.desync = -1; this.waiting = 0;
    for (var t = 0; t < this.D; t++) { this.inputs[0][t] = []; this.inputs[1][t] = []; }
  };
  var P = LS.Lockstep.prototype;
  P.queue = function (cmd) { this.pending.push(cmd); };
  P.receive = function (m) {
    if (m.k === 'in') {
      if (typeof m.t !== 'number' || !Array.isArray(m.c)) return;
      // keep only well-formed moves, so a bad message can't break either game
      this.inputs[1 - this.local][m.t] = m.c.filter(function (c) {
        return c && LB.ORDER.indexOf(c.card) >= 0 && (c.row | 0) === c.row && (c.col | 0) === c.col;
      }).map(function (c) { return { card: c.card, row: c.row, col: c.col }; });
    }
    else if (m.k === 'h') { this.theirs[m.t] = m.h; this.check(m.t); }
  };
  P.check = function (t) {
    if (this.mine[t] !== undefined && this.theirs[t] !== undefined) {
      if (this.mine[t] !== this.theirs[t] && this.desync < 0) this.desync = t;
      delete this.mine[t]; delete this.theirs[t];
    }
  };
  // Send this side's moves for tick+DELAY (once), then say whether the other side's moves for this tick are here.
  P.ready = function () {
    var t = this.tick;
    if (this.sent < t) {
      var tt = t + this.D;
      this.inputs[this.local][tt] = this.pending;
      this.send({ k: 'in', t: tt, c: this.pending });
      this.pending = []; this.sent = t;
    }
    return !!this.inputs[1 - this.local][t];
  };
  // Run one tick. onResult(p, cmd, why) reports each move ('' if it worked).
  P.advance = function (g, onResult) {
    var t = this.tick;
    for (var p = 0; p < 2; p++) {
      var cmds = this.inputs[p][t] || [];
      for (var i = 0; i < cmds.length; i++) {
        var c = cmds[i], why = LB.play(g, p, c.card, c.row, c.col);
        if (onResult) onResult(p, c, why);
      }
      delete this.inputs[p][t];
    }
    LB.step(g);
    this.tick++;
    if (this.tick % LS.HASH_EVERY === 0) {
      this.mine[this.tick] = LS.hash(g);
      this.send({ k: 'h', t: this.tick, h: this.mine[this.tick] });
      this.check(this.tick);
    }
  };
})(LS);
if (typeof module !== 'undefined') module.exports = LS;
