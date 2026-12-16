// Render screens of the game headlessly: [PHONE=1] node tools/shot.js <theme> <screen> <out.png> [seconds] [mode]
const { createCanvas, Image } = require('@napi-rs/canvas');
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
global.module = undefined;
['sim.js', 'lockstep.js', 'ai.js', 'art.js', 'themes/tidepool.js', 'themes/snowfort.js', 'themes/bugs.js', 'themes/clockwork.js', 'render.js', 'net.js', 'ui.js']
  .forEach(f => vm.runInThisContext(fs.readFileSync(path.join(root, 'src', f), 'utf8'), { filename: f }));
const ctxv = global;
const { R, UI, ART } = ctxv;
R.makeCanvas = (w, h) => createCanvas(w, h);
R.makeImage = (svg, done) => { const im = new Image(); im.src = Buffer.from(svg); setImmediate(() => done(im)); };
const [theme = 'tidepool', screen = 'play', out = '/tmp/shot.png', secs = '90', mode = 'watch'] = process.argv.slice(2);
UI.s.theme = theme;
if (process.env.PHONE) { R.setLayout(true); UI.relayout(); }   // PHONE=1 renders the phone layout
R.loadTheme(theme, () => {
  const cv = createCanvas(R.W, R.H), ctx = cv.getContext('2d');
  if (screen === 'play' || screen === 'over' || screen === 'pause') {
    UI.s.mode = mode; UI.newMatch(42);
    if (mode !== 'watch') UI.s.ai[0] = new ctxv.LB.AI(0, { style: 'balanced', level: 'hard', seed: 5 });
    for (let t = 0; t < +secs * 60 && UI.s.screen === 'play'; t++) UI.update(1 / 60);
    if (screen === 'pause') UI.s.paused = true;
    if (screen === 'over') while (UI.s.screen === 'play') UI.update(1 / 60);
    if (mode !== 'watch') UI.s.ai[0] = null;
  } else { UI.s.screen = screen === 'help' ? 'title' : screen; if (screen === 'help') UI.s.help = true; }
  UI.draw(ctx);
  fs.writeFileSync(out, cv.toBuffer('image/png'));
  console.log('wrote', out, UI.s.screen, 'events', UI.s.g ? UI.s.g.t.toFixed(1) : '');
});
