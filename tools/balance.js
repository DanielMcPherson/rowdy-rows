// Headless computer-vs-computer matches to check balance.
// node tools/balance.js [--games 40] [--level hard] [--params file.json]
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = path.join(__dirname, '..', 'src');
global.LB = {};
for (const f of ['sim.js', 'ai.js']) vm.runInThisContext(fs.readFileSync(path.join(src, f), 'utf8'), { filename: f });

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const games = +opt('games', 30), level = opt('level', 'hard');
const params = opt('params', null);
if (params) {
  const over = JSON.parse(fs.readFileSync(params, 'utf8'));
  for (const k in over) { if (LB.CARDS[k] || typeof LB[k] === 'object') Object.assign(LB.CARDS[k] || LB[k], over[k]); else LB[k] = over[k]; }
}
const sty = opt('style-json', null);
if (sty) { const o = JSON.parse(sty); for (const k in o) LB.AI_STYLES[k] = Object.assign({}, LB.AI_STYLES[k] || LB.AI_STYLES.balanced, o[k]); }
const styles = (opt('styles', Object.keys(LB.AI_STYLES).join(','))).split(',');

function match(s0, s1, seed) {
  const g = LB.newGame({ seed });
  const ai = [new LB.AI(0, { style: s0, level, seed: seed * 3 + 1 }), new LB.AI(1, { style: s1, level, seed: seed * 7 + 2 })];
  let firstBreach = null;
  while (!g.over) {
    ai[0].think(g); ai[1].think(g); LB.step(g);
    for (const e of g.events) if (e.e === 'breach' && firstBreach === null) firstBreach = g.t;
    g.events.length = 0;
  }
  return { winner: g.winner, t: g.t, reason: g.reason, firstBreach, base: g.players.map(P => P.base), stats: g.players.map(P => P.stats) };
}

const table = {}, usage = {}, lens = [], reasons = {}, pair = {};
let seed = 1;
for (const a of styles) for (const b of styles) {
  if (a === b) continue;
  for (let i = 0; i < games; i++) {
    const r = match(a, b, seed++);
    lens.push(r.t); reasons[r.reason] = (reasons[r.reason] || 0) + 1;
    const key = a; table[key] = table[key] || { w: 0, l: 0, d: 0 }; table[b] = table[b] || { w: 0, l: 0, d: 0 };
    const pk = a < b ? a + '|' + b : b + '|' + a, aw = (r.winner === 0) === (a < b); pair[pk] = pair[pk] || [0, 0, 0];
    if (r.winner < 0) pair[pk][2]++; else pair[pk][aw ? 0 : 1]++;
    if (r.winner === 0) { table[a].w++; table[b].l++; } else if (r.winner === 1) { table[b].w++; table[a].l++; } else { table[a].d++; table[b].d++; }
    for (const s of r.stats) for (const k in s.spentBy) usage[k] = (usage[k] || 0) + s.spentBy[k];
  }
}
lens.sort((x, y) => x - y);
const q = f => lens[Math.floor(f * (lens.length - 1))].toFixed(0);
console.log(`level ${level}, ${games} games per ordered pair, ${lens.length} games`);
console.log(`length s: min ${q(0)} p25 ${q(0.25)} median ${q(0.5)} p75 ${q(0.75)} max ${q(1)}  ends: ${JSON.stringify(reasons)}`);
console.log('style       win%   W   L   D');
for (const s of styles) { const T = table[s], n = T.w + T.l + T.d; console.log(`${s.padEnd(10)} ${(100 * T.w / n).toFixed(0).padStart(4)}% ${String(T.w).padStart(3)} ${String(T.l).padStart(3)} ${String(T.d).padStart(3)}`); }
for (const k in pair) console.log(`  ${k.padEnd(18)} ${pair[k].join(' / ')}`);
const tot = Object.values(usage).reduce((x, y) => x + y, 0);
console.log('energy share by card: ' + LB.ORDER.map(k => `${k} ${(100 * (usage[k] || 0) / tot).toFixed(0)}%`).join(', '));
if (opt('json', null)) fs.writeFileSync(opt('json'), JSON.stringify({ level, games, lens, table, usage, reasons }, null, 1));
