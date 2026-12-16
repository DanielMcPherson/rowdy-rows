// Headless check of online play: two lockstep games joined by a fake network with random lag.
// node tools/nettest.js [matches]
var vm = require('vm'), fs = require('fs'), path = require('path');
var src = path.join(__dirname, '..', 'src');
['sim.js', 'ai.js', 'lockstep.js'].forEach(function (f) { vm.runInThisContext(fs.readFileSync(path.join(src, f), 'utf8'), { filename: f }); });
var N = +process.argv[2] || 6, ok = 0;
for (var m = 0; m < N; m++) {
  var seed = 1000 + m, now = 0, wire = [];          // wire: messages in flight {at, to, msg}
  var games = [LB.newGame({ seed: seed }), LB.newGame({ seed: seed })];
  var bots = [new LB.AI(0, { style: 'balanced', level: 'hard', seed: 5 + m }), new LB.AI(1, { style: 'rusher', level: 'hard', seed: 9 + m })];
  var ls = [0, 1].map(function (p) { return new LS.Lockstep(p, function (msg) { wire.push({ at: now + 0.02 + Math.random() * 0.25 * (m % 3), to: 1 - p, msg: JSON.parse(JSON.stringify(msg)) }); }); });
  // The bots decide on a scratch copy of their own game, then send the moves they made as commands.
  var stalls = 0, clock = [0, 0];
  while ((!games[0].over || !games[1].over) && now < 1200) {
    now += 0.01;
    wire.sort(function (a, b) { return a.at - b.at; });
    while (wire.length && wire[0].at <= now) { var w = wire.shift(); ls[w.to].receive(w.msg); }
    for (var p = 0; p < 2; p++) {
      if (games[p].over) continue;
      clock[p] += 0.01 * (p ? 1.03 : 1);       // slightly different frame clocks
      while (clock[p] >= LB.DT) {
        if (!ls[p].ready()) { stalls++; clock[p] = LB.DT; break; }
        clock[p] -= LB.DT;
        var g = games[p], before = g.events.length;
        // bot picks moves for its own side by trying them on the real game, then undoing is hard, so use LB.canPlay
        var realPlay = LB.play, mine = [];
        LB.play = function (gg, pp, card, row, col) { var why = LB.canPlay(gg, pp, card, row, col); if (!why) mine.push({ card: card, row: row, col: col }); return why || 'queued'; };
        bots[p].think(g);
        LB.play = realPlay;
        mine.forEach(function (c) { ls[p].queue(c); });
        ls[p].advance(g);
        g.events.length = 0;
      }
    }
  }
  var same = LS.hash(games[0]) === LS.hash(games[1]) && ls[0].desync < 0 && ls[1].desync < 0;
  if (same && games[0].over) ok++;
  console.log('match', m, 'over', games[0].over, games[1].over, 'winner', games[0].winner, games[1].winner, 't', games[0].t.toFixed(1), 'same', same, 'desync', ls[0].desync, ls[1].desync, 'stalls', stalls, 'placed', games[0].pieces.length + games[0].units.length);
}
console.log(ok + '/' + N + ' matches finished in step');
