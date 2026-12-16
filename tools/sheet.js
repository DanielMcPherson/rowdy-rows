// Render a character sheet PNG per theme (both teams, idle and action poses) to check the art.
// NODE_PATH=/tmp/nc/node_modules node tools/sheet.js tidepool out.png
const fs = require('fs'), path = require('path'), vm = require('vm');
const { createCanvas, Image } = require('@napi-rs/canvas');
const src = path.join(__dirname, '..', 'src');
global.ART = {}; global.LB = {};
vm.runInThisContext(fs.readFileSync(path.join(src, 'art.js'), 'utf8'));
vm.runInThisContext(fs.readFileSync(path.join(src, 'sim.js'), 'utf8'));
for (const f of fs.readdirSync(path.join(src, 'themes'))) vm.runInThisContext(fs.readFileSync(path.join(src, 'themes', f), 'utf8'), { filename: f });
const id = process.argv[2], out = process.argv[3];
const T = ART.themes[id];
const S = 120, cols = LB.ORDER.length;
const cv = createCanvas(cols * S, 4 * S + 30), x = cv.getContext('2d');
x.fillStyle = T.board.tileA; x.fillRect(0, 0, cv.width, cv.height);
function img(svg) { const i = new Image(); i.src = Buffer.from(svg); return i; }
LB.ORDER.forEach((k, ci) => {
  for (let side = 0; side < 2; side++) for (let pose = 0; pose < 2; pose++) {
    const row = side * 2 + pose;
    let svg;
    try { svg = ART.svg(T.cards[k].art(T.sides[side], !!pose)); } catch (e) { console.log('ERR', k, e.message); continue; }
    const i = img(svg);
    x.save();
    if (side === 1) { x.translate(ci * S + S, row * S); x.scale(-1, 1); x.drawImage(i, 0, 0, S, S); }
    else x.drawImage(i, ci * S, row * S, S, S);
    x.restore();
  }
  x.fillStyle = '#222'; x.font = '12px sans-serif'; x.fillText(T.cards[k].name, ci * S + 4, 4 * S + 18);
});
fs.writeFileSync(out, cv.toBuffer('image/png'));
console.log('wrote', out);
