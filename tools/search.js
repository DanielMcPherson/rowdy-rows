// Random search over rule numbers: node tools/search.js <n configs> <games per pair> <seed> -> prints configs sorted by score
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const N = +process.argv[2] || 16, G = +process.argv[3] || 3; let s = +process.argv[4] || 1;
const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const space = () => ({ PASSIVE: { amount: pick([10, 14, 18]) }, gen: { yield: pick([15, 20, 25]), cost: pick([50, 75]) }, GEN_STEP: pick([25, 40, 60]),
  START_ENERGY: pick([150, 250]), shooter: { build: pick([0, 3, 5]) }, guard: { build: pick([0, 3]) }, BREACH_BOUNTY: pick([0, 30, 60]),
  runner: { cost: pick([30, 40]) }, grunt: { cost: pick([60, 75]) } });
const extra = process.argv[5] ? JSON.parse(process.argv[5]) : null;
const cfgs = []; for (let i = 0; i < N; i++) cfgs.push(extra && i === 0 ? extra : space());
const { spawn } = require('child_process');
let running = 0, idx = 0; const res = [];
function next() {
  if (idx >= cfgs.length) { if (running === 0) done(); return; }
  const i = idx++, f = path.join(os.tmpdir(), 'cfg' + i + '_' + process.pid + '.json'); fs.writeFileSync(f, JSON.stringify(cfgs[i]));
  running++; let out = '';
  const ch = spawn('node', [path.join(__dirname, 'balance.js'), '--games', String(G), '--level', 'hard', '--params', f]);
  ch.stdout.on('data', d => out += d); ch.on('close', () => { running--; res.push({ i, cfg: cfgs[i], out }); next(); });
}
for (let k = 0; k < os.cpus().length; k++) next();
function done() {
  res.forEach(r => { const w = {}; r.out.split('\n').forEach(l => { const m = l.match(/^(\w+)\s+(\d+)%/); if (m) w[m[1]] = +m[2]; });
    const med = (r.out.match(/median (\d+)/) || [])[1];
    r.w = w; r.med = +med; r.score = ['rusher', 'balanced', 'greedy'].reduce((a, k) => a + Math.abs((w[k] || 0) - 50), 0) + ['turtle', 'sniper'].reduce((a, k) => a + Math.max(0, Math.abs((w[k] || 0) - 50) - 15), 0); });
  res.sort((a, b) => a.score - b.score);
  res.forEach(r => console.log(r.score, JSON.stringify(r.w), 'med', r.med, JSON.stringify(r.cfg)));
}
