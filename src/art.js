// Lane Battle — shared drawing helpers for the SVG character art.
// Every character is drawn in a 100x100 box, facing right, standing on y = 92.
var ART = (typeof ART !== 'undefined') ? ART : {};
(function (A) {
  A.O = '#2b2233';
  A.ol = function (w) { return 'stroke="' + A.O + '" stroke-width="' + (w || 3) + '" stroke-linejoin="round" stroke-linecap="round"'; };
  A.eye = function (x, y, r, px, py, lid) {
    px = px || r * 0.25; py = py || 0;
    var s = '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff" ' + A.ol(2.2) + '/>' +
      '<circle cx="' + (x + px) + '" cy="' + (y + py) + '" r="' + (r * 0.52) + '" fill="' + A.O + '"/>' +
      '<circle cx="' + (x + px - r * 0.18) + '" cy="' + (y + py - r * 0.25) + '" r="' + (r * 0.2) + '" fill="#fff"/>';
    if (lid) s += '<path d="M' + (x - r - 1) + ' ' + (y - r * 0.1) + ' A' + r + ' ' + r + ' 0 0 1 ' + (x + r + 1) + ' ' + (y - r * 0.1) + ' Z" fill="' + lid + '" ' + A.ol(2.2) + '/>';
    return s;
  };
  A.brow = function (x1, y1, x2, y2) { return '<path d="M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2 + '" ' + A.ol(3) + ' fill="none"/>'; };
  A.shadow = function (cx, w) { return '<ellipse cx="' + (cx || 50) + '" cy="93" rx="' + (w || 30) + '" ry="5" fill="#000" opacity=".2"/>'; };
  A.svg = function (inner) {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200">' + inner + '</svg>';
  };
  A.smile = function (x, y, w) { return '<path d="M' + (x - w) + ' ' + y + ' Q' + x + ' ' + (y + w * 0.9) + ' ' + (x + w) + ' ' + y + '" ' + A.ol(2.5) + ' fill="none"/>'; };
  A.grin = function (x, y, w) {
    return '<path d="M' + (x - w) + ' ' + y + ' Q' + x + ' ' + (y + w * 1.1) + ' ' + (x + w) + ' ' + y + ' Z" fill="#7a2230" ' + A.ol(2.2) + '/>' +
      '<path d="M' + (x - w * 0.7) + ' ' + (y + 0.5) + ' L' + (x + w * 0.7) + ' ' + (y + 0.5) + '" stroke="#fff" stroke-width="2.4"/>';
  };
  A.shine = function (x, y, rx, ry, rot) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="#fff" opacity=".45" transform="rotate(' + (rot || -30) + ' ' + x + ' ' + y + ')"/>'; };
  A.themes = A.themes || {};
  A.list = A.list || [];
  A.add = function (t) { A.themes[t.id] = t; A.list.push(t.id); };
})(ART);
if (typeof module !== 'undefined') module.exports = ART;
