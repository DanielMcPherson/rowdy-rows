// Make the home-screen icons (web/icon-192.png, web/icon-512.png): node tools/icon.js (needs @napi-rs/canvas)
const { createCanvas, Image } = require('@napi-rs/canvas');
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.join(__dirname, '..');
global.module = undefined;
['sim.js', 'art.js', 'themes/tidepool.js'].forEach(f => vm.runInThisContext(fs.readFileSync(path.join(root, 'src', f), 'utf8')));
const T = ART.themes.tidepool;
[192, 512].forEach(size => {
  const c = createCanvas(size, size), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, size); g.addColorStop(0, '#2a9d8f'); g.addColorStop(1, '#1d3557');
  x.fillStyle = g; x.fillRect(0, 0, size, size);
  const draw = (card, side, cx, flip, s) => { const im = new Image(); im.src = Buffer.from(ART.svg(T.cards[card].art(T.sides[side], false)));
    x.save(); x.translate(cx, size * 0.86); if (flip) x.scale(-1, 1); x.drawImage(im, -s / 2, -s * 0.92, s, s); x.restore(); };
  draw('grunt', 0, size * 0.32, false, size * 0.62);
  draw('grunt', 1, size * 0.68, true, size * 0.62);
  fs.writeFileSync(path.join(root, 'web', 'icon-' + size + '.png'), c.toBuffer('image/png'));
});
console.log('icons written');
