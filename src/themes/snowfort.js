// Theme: Snow Fort Showdown — two neighbourhood crews hold a snow day war.
(function (A) {
  var O = A.O, ol = A.ol, eye = A.eye;
  var SKIN = ['#f6c9a3', '#c98d62', '#8a5a3c', '#e8b48a'];
  // A kid in a puffy coat. o: {x, y, s (scale), skin, arm: 'down'|'up'|'throw'|'fwd', hat: 'beanie'|'helmet'|'none', mouth}
  function kid(c, o) {
    o = o || {}; var x = o.x || 50, y = o.y || 0, s = o.s || 1, sk = SKIN[o.skin || 0];
    var t = 'translate(' + x + ' ' + y + ') scale(' + s + ') translate(-50 0)';
    var arm = { down: 'M60 62 C66 68 68 74 66 80', up: 'M60 60 C68 50 70 40 66 32', throw: 'M58 58 C70 54 78 46 82 36', fwd: 'M60 60 C70 62 78 62 84 60', back: 'M40 60 C30 58 24 52 22 44' }[o.arm || 'down'];
    var hand = { down: [66, 81], up: [66, 30], throw: [83, 34], fwd: [86, 60], back: [21, 42] }[o.arm || 'down'];
    var hat = o.hat === 'helmet' ? '<path d="M34 32 C34 14 66 14 66 32 Z" fill="' + c.d + '" ' + ol(2.5) + '/><path d="M40 22 L60 22" stroke="' + c.a + '" stroke-width="3"/>'
      : o.hat === 'none' ? '<path d="M36 30 C38 18 62 18 64 30 C58 24 44 24 36 30 Z" fill="#5a3a2a" ' + ol(2) + '/>'
      : '<path d="M35 32 C34 16 66 16 65 32 Z" fill="' + c.m + '" ' + ol(2.5) + '/><rect x="33" y="29" width="34" height="7" rx="3" fill="' + c.l + '" ' + ol(2.2) + '/><circle cx="50" cy="14" r="5" fill="' + c.a + '" ' + ol(2.2) + '/>';
    return '<g transform="' + t + '">' +
      '<path d="M42 78 L40 90 L50 91 L50 78 Z M54 78 L56 91 L64 90 L60 78 Z" fill="#3a3550" ' + ol(2.5) + '/>' +
      '<path d="M38 90 h14 M54 90 h12" ' + ol(4) + '/>' +
      '<path d="M34 56 C34 46 66 46 66 56 L68 78 C58 84 42 84 32 78 Z" fill="' + c.m + '" ' + ol(3) + '/>' +
      '<path d="M50 50 L50 80" stroke="' + c.d + '" stroke-width="2"/>' +
      '<path d="M36 50 C44 56 56 56 64 50 L62 46 C54 50 46 50 38 46 Z" fill="' + c.a + '" ' + ol(2.2) + '/>' +
      '<path d="M60 50 L66 62 L60 64 Z" fill="' + c.a + '" ' + ol(2) + '/>' +
      '<path d="' + arm + '" fill="none" stroke="' + O + '" stroke-width="10" stroke-linecap="round"/><path d="' + arm + '" fill="none" stroke="' + c.m + '" stroke-width="5.5" stroke-linecap="round"/>' +
      '<circle cx="' + hand[0] + '" cy="' + hand[1] + '" r="5" fill="' + c.a + '" ' + ol(2.2) + '/>' +
      '<circle cx="50" cy="37" r="16" fill="' + sk + '" ' + ol(3) + '/>' +
      '<ellipse cx="42" cy="45" rx="3.6" ry="2.4" fill="#ff7b8a" opacity=".55"/><ellipse cx="62" cy="45" rx="3.6" ry="2.4" fill="#ff7b8a" opacity=".55"/>' +
      '<g transform="translate(0 -5)">' + hat + '</g>' +
      '<ellipse cx="48" cy="39" rx="2.6" ry="3.4" fill="' + O + '"/><ellipse cx="57.5" cy="39" rx="2.6" ry="3.4" fill="' + O + '"/>' +
      '<circle cx="47.3" cy="37.8" r="1.1" fill="#fff"/><circle cx="56.8" cy="37.8" r="1.1" fill="#fff"/>' +
      (o.mouth ? '<g transform="translate(0 3)">' + o.mouth + '</g>' : A.smile(53, 47, 3.5)) + '</g>';
  }
  function snowball(x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fdfdff" ' + ol(2.2) + '/><path d="M' + (x - r * 0.5) + ' ' + (y + r * 0.3) + ' q' + r * 0.5 + ' ' + r * 0.4 + ' ' + r + ' 0" fill="none" stroke="#b9c8e0" stroke-width="2"/>'; }
  A.add({
    id: 'snowfort',
    name: 'Snow Fort Showdown',
    blurb: 'Snow day! Two neighbourhood crews defend their forts. Snowball Packers keep the crew stocked with snowballs.',
    energy: 'snowballs',
    base: 'Snow Fort',
    sides: [
      { name: 'Mitten Gang', m: '#e63946', d: '#a4161a', l: '#ffb3b8', a: '#ffd166', ui: '#e63946' },
      { name: 'Scarf Squad', m: '#3a86ff', d: '#1d4ed8', l: '#b8d4ff', a: '#7ae582', ui: '#3a86ff' },
    ],
    board: { bg: '#2d4a6b', tileA: '#f4f8ff', tileB: '#e3ecf8', mid: '#cfe3f5', midB: '#bcd6ee', line: 'rgba(45,74,107,.18)',
      deco: 'snow', ink: '#ffffff', panel: '#243c58', panel2: '#2f5072' },
    shot: { shooter: { c: '#ffffff', s: '#9fb6d6', r: 0.12, kind: 'ball' }, ranged: { c: '#ffffff', s: '#9fb6d6', r: 0.08, kind: 'ball' },
      lobber: { c: '#d6ecff', s: '#7aa6d6', r: 0.18, kind: 'slush' } },
    energyIcon: function () { return snowball(50, 54, 34) + A.shine(38, 40, 9, 5); },
    baseArt: function (c) {
      return '<path d="M6 96 L10 40 L24 40 L24 30 L36 30 L36 40 L64 40 L64 30 L76 30 L76 40 L90 40 L94 96 Z" fill="#f4f8ff" ' + ol(4) + '/>' +
        '<path d="M14 60 h72 M12 78 h76 M30 40 v20 M52 60 v18 M70 40 v20 M38 78 v18 M64 78 v18" stroke="#b9c8e0" stroke-width="3"/>' +
        '<path d="M50 40 L50 6" ' + ol(3) + '/><path d="M50 8 L74 14 L50 22 Z" fill="' + c.m + '" ' + ol(2.5) + '/>';
    },
    cards: {
      gen: { name: 'Snowball Packer', line: 'Packs a steady pile of snowballs for the crew.',
        art: function (c, act) {
          return A.shadow(50, 32) + '<path d="M66 70 L88 70 L84 92 L70 92 Z" fill="' + c.d + '" ' + ol(2.5) + '/>' +
            snowball(72, 66, 6) + snowball(82, 64, 6) + (act ? snowball(77, 56, 6) : '') +
            kid(c, { x: 42, arm: act ? 'fwd' : 'down', skin: 1, mouth: A.grin(53, 44, 4) }) + (act ? snowball(86, 58, 5) : '');
        } },
      wall: { name: 'Snow Wall', line: 'Packed snow blocks. Slowly chipped away.',
        art: function () {
          return A.shadow(50, 40) +
            '<path d="M10 92 L12 30 L88 30 L90 92 Z" fill="#f4f8ff" ' + ol(3.5) + '/>' +
            '<path d="M11 52 H89 M11 72 H89 M36 30 V52 M64 30 V52 M24 52 V72 M50 52 V72 M76 52 V72 M36 72 V92 M64 72 V92" stroke="#b9c8e0" stroke-width="3"/>' +
            '<path d="M14 30 C20 22 30 24 34 28 C40 20 54 22 58 28 C66 20 80 22 86 30 Z" fill="#fff" ' + ol(2.5) + '/>' +
            '<path d="M24 32 l3 10 l3 -10 M56 32 l2 8 l2 -8 M74 32 l3 12 l3 -12" fill="#cfeaff" ' + ol(1.6) + '/>' +
            '<path d="M40 60 q5 -4 10 0 M56 60 q5 -4 10 0" fill="none" ' + ol(2.5) + '/><path d="M46 66 q6 3 12 0" fill="none" ' + ol(2.2) + '/>';
        } },
      shooter: { name: 'Snowball Slinger', line: 'Hurls snowballs down the row.',
        art: function (c, act) {
          return A.shadow(50, 26) + '<path d="M18 92 C16 82 30 78 36 84 C40 78 50 82 48 92 Z" fill="#fff" ' + ol(2.2) + '/>' +
            kid(c, { x: 48, arm: act ? 'fwd' : 'throw', skin: 0, mouth: act ? A.grin(53, 44, 4) : A.smile(53, 44, 3) }) + (act ? '' : snowball(83, 32, 6));
        } },
      guard: { name: 'Broom Snowman', line: 'Stands guard and whacks anything that gets close.',
        art: function (c, act) {
          var br = act ? 'M50 54 L94 46' : 'M54 60 L70 20';
          var bh = act ? '<path d="M88 36 L100 40 L98 58 L86 54 Z" fill="#d9a441" ' + ol(2.2) + '/>' : '<path d="M62 22 L80 8 L84 18 L70 28 Z" fill="#d9a441" ' + ol(2.2) + '/>';
          return A.shadow(50, 32) + '<circle cx="48" cy="74" r="20" fill="#fdfdff" ' + ol(3) + '/><circle cx="48" cy="44" r="15" fill="#fdfdff" ' + ol(3) + '/>' +
            '<circle cx="48" cy="68" r="2.5" fill="' + O + '"/><circle cx="48" cy="78" r="2.5" fill="' + O + '"/>' +
            '<path d="M34 54 C42 60 54 60 62 54 L60 50 C54 54 42 54 36 50 Z" fill="' + c.m + '" ' + ol(2.2) + '/><path d="M56 56 L60 70 L54 70 Z" fill="' + c.m + '" ' + ol(2) + '/>' +
            '<path d="M' + br.slice(1) + '" ' + ol(7) + '/><path d="M' + br.slice(1) + '" stroke="#8a5a3c" stroke-width="3" stroke-linecap="round"/>' + bh +
            '<path d="M34 32 L62 32 L60 26 L58 14 L38 14 L36 26 Z" fill="' + c.d + '" ' + ol(2.5) + '/><path d="M37 26 h22" stroke="' + c.a + '" stroke-width="3"/>' +
            eye(43, 40, 3.5, 1, 0) + eye(53, 40, 3.5, 1, 0) + (act ? A.brow(39, 34, 46, 37) + A.brow(57, 34, 50, 37) : '') +
            '<path d="M50 45 L64 48 L50 49 Z" fill="#ff8c1a" ' + ol(1.8) + '/>' + '<path d="M42 52 q5 3 10 0" fill="none" ' + ol(2) + '/>';
        } },
      lobber: { name: 'Slush Catapult', line: 'Flings buckets of slush. Anything splashed moves at half speed.',
        art: function (c, act) {
          var arm = act ? 'M48 70 L80 26' : 'M48 70 L18 50';
          var cup = act ? '<path d="M74 18 C78 12 92 14 90 24 L80 30 Z" fill="#8a5a3c" ' + ol(2.2) + '/>' : '<path d="M8 42 C6 52 18 58 24 50 L18 44 Z" fill="#8a5a3c" ' + ol(2.2) + '/><circle cx="14" cy="44" r="7" fill="#d6ecff" ' + ol(2) + '/>';
          return A.shadow(50, 36) + '<path d="M16 78 L84 78 L80 86 L20 86 Z" fill="#a8743f" ' + ol(3) + '/>' +
            '<circle cx="26" cy="88" r="6" fill="#5a3a2a" ' + ol(2.2) + '/><circle cx="74" cy="88" r="6" fill="#5a3a2a" ' + ol(2.2) + '/>' +
            '<path d="M40 78 L48 64 L56 78" fill="none" ' + ol(5) + '/><path d="M40 78 L48 64 L56 78" fill="none" stroke="#c08a50" stroke-width="2"/>' +
            '<path d="' + arm + '" ' + ol(7) + '/><path d="' + arm + '" stroke="#c08a50" stroke-width="3" stroke-linecap="round"/>' + cup +
            '<rect x="30" y="68" width="36" height="8" rx="2" fill="' + c.m + '" ' + ol(2) + '/>' + eye(40, 72, 3, 1, 0) + eye(56, 72, 3, 1, 0);
        } },
      mine: { name: 'Ice Patch', line: 'A hidden patch of ice. Once it sets, the first thing across it wipes out hard.',
        art: function (c, act) {
          if (!act) return '<ellipse cx="50" cy="86" rx="32" ry="8" fill="#e6f0fb" ' + ol(2.2) + '/><path d="M30 86 q10 -4 20 0 t20 0" fill="none" stroke="#b9c8e0" stroke-width="2.5"/>' +
            '<path d="M60 70 h8 l-8 8 h8" fill="none" stroke="#7aa6d6" stroke-width="2.5" stroke-linejoin="round"/>';
          return '<ellipse cx="50" cy="84" rx="40" ry="11" fill="#bfe6ff" ' + ol(3) + '/>' +
            '<path d="M22 80 L40 86 L34 78 M58 78 L74 86 M50 88 L62 80" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
            '<path d="M24 76 l4 -14 l4 14 M66 76 l3 -10 l3 10 M44 74 l3 -12 l3 12" fill="#dff4ff" ' + ol(2) + '/>' +
            eye(42, 82, 3.2, 1, 0) + eye(56, 82, 3.2, 1, 0) + A.shine(70, 82, 8, 2, 0);
        } },
      runner: { name: 'Sled Rider', line: 'Cheap and fast. Zooms down the row on a sled.',
        art: function (c, act) {
          return A.shadow(50, 34) + '<path d="M12 84 L84 84 C92 84 96 78 92 74" fill="none" ' + ol(4) + '/>' +
            '<path d="M16 72 L82 72 L80 80 L18 80 Z" fill="' + c.d + '" ' + ol(2.5) + '/>' +
            '<path d="M24 80 L22 84 M70 80 L72 84" ' + ol(3) + '/>' +
            kid(c, { x: 50, y: 10, s: 0.82, arm: 'fwd', skin: 2, hat: 'beanie', mouth: A.grin(53, 44, 4) }) +
            '<path d="M4 60 h10 M2 68 h12" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".9"/>';
        } },
      grunt: { name: 'Puffy Coat Brawler', line: 'So bundled up nothing hurts. Shoves through defences.',
        art: function (c, act) {
          return A.shadow(50, 30) + '<g transform="translate(50 92) scale(1.12 1.04) translate(-50 -92)">' +
            kid(c, { x: 48, arm: act ? 'fwd' : 'down', skin: 3, mouth: A.brow(43, 31, 49, 34) + A.brow(60, 31, 54, 34) + A.grin(53, 45, 4) }) + '</g>' +
            '<path d="M26 58 C26 70 30 78 36 80" fill="none" stroke="' + c.l + '" stroke-width="3" opacity=".7"/>';
        } },
      brute: { name: 'Snow Golem', line: 'A walking snow giant. Slow, huge and it flattens defences.',
        art: function (c, act) {
          var arm = act ? 'M70 48 C84 44 94 50 96 58' : 'M70 50 C80 58 84 68 82 76';
          return A.shadow(50, 40) + '<path d="M22 92 C14 70 20 46 50 44 C80 46 86 70 78 92 Z" fill="#f4f8ff" ' + ol(3.5) + '/>' +
            '<path d="M30 92 L30 84 M70 92 L70 84" ' + ol(3) + '/>' +
            '<path d="' + arm + '" ' + ol(14) + '/><path d="' + arm + '" stroke="#f4f8ff" stroke-width="9" stroke-linecap="round"/>' +
            '<path d="M30 50 C20 60 14 70 16 80" ' + ol(14) + '/><path d="M30 50 C20 60 14 70 16 80" stroke="#f4f8ff" stroke-width="9" stroke-linecap="round"/>' +
            '<circle cx="54" cy="30" r="20" fill="#fdfdff" ' + ol(3.5) + '/>' +
            '<path d="M34 46 C46 54 62 54 72 46 L70 40 C60 46 46 46 36 40 Z" fill="' + c.m + '" ' + ol(2.5) + '/>' +
            '<path d="M36 18 C40 6 66 4 72 16 L70 22 L38 22 Z" fill="' + c.d + '" ' + ol(2.5) + '/>' +
            '<circle cx="48" cy="28" r="3.5" fill="' + O + '"/><circle cx="62" cy="28" r="3.5" fill="' + O + '"/>' + A.brow(44, 22, 52, 25) + A.brow(66, 22, 58, 25) +
            '<path d="M56 32 L74 36 L56 37 Z" fill="#ff8c1a" ' + ol(1.8) + '/>' +
            '<circle cx="46" cy="40" r="1.8" fill="' + O + '"/><circle cx="52" cy="42" r="1.8" fill="' + O + '"/><circle cx="58" cy="42" r="1.8" fill="' + O + '"/><circle cx="64" cy="40" r="1.8" fill="' + O + '"/>' +
            '<circle cx="50" cy="64" r="3" fill="' + c.a + '" ' + ol(1.6) + '/><circle cx="50" cy="76" r="3" fill="' + c.a + '" ' + ol(1.6) + '/>';
        } },
      ranged: { name: 'Slingshot Kid', line: 'Stops at a distance and pings snow pellets at whatever is ahead.',
        art: function (c, act) {
          return A.shadow(50, 26) + kid(c, { x: 44, arm: 'fwd', skin: 1, hat: 'helmet' }) +
            '<path d="M86 50 L86 66 M82 50 L86 58 L90 50" fill="none" ' + ol(3) + '/>' +
            '<path d="M82 50 L' + (act ? 82 : 70) + ' 60 L90 50" fill="none" stroke="#7a2230" stroke-width="1.8"/>' + (act ? snowball(94, 54, 3.5) : '');
        } },
      hopper: { name: 'Ski Jumper', line: 'Jumps clean over the first thing in the way, then skis on.',
        art: function (c, act) {
          var r = act ? -18 : 0;
          return A.shadow(50, 30) + '<g transform="rotate(' + r + ' 50 80)">' +
            '<path d="M6 90 L92 90 C98 90 100 86 98 82" fill="none" ' + ol(4) + '/><path d="M8 90 L90 90" stroke="' + c.a + '" stroke-width="2"/>' +
            kid(c, { x: 50, y: 4, s: 0.9, arm: 'back', skin: 0, hat: 'helmet', mouth: A.grin(53, 44, 4) }) +
            '<path d="M20 44 L14 88 M80 50 L86 88" ' + ol(2.5) + '/></g>' +
            '<rect x="38" y="' + (act ? 18 : 24) + '" width="22" height="7" rx="3" fill="#7ae5ff" ' + ol(2) + '/>';
        } },
      bomber: { name: 'Toboggan Crasher', line: 'Barrels into the first thing it meets and bursts in a blast of snow.',
        art: function (c, act) {
          return A.shadow(50, 36) + '<path d="M8 74 C4 64 10 58 16 62 L16 84 L86 84 L86 74" fill="#c08a50" ' + ol(3) + '/>' +
            '<path d="M14 84 L88 84" ' + ol(4) + '/>' +
            kid(c, { x: 54, y: 16, s: 0.7, arm: 'up', skin: 2, mouth: '<ellipse cx="53" cy="46" rx="3.5" ry="4.5" fill="#7a2230" ' + ol(1.6) + '/>' }) +
            '<path d="M30 46 C28 36 38 30 46 36" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' +
            (act ? '<path d="M86 56 l10 -6 M88 66 l12 0 M86 76 l10 6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>' : '') +
            snowball(78, 72, 9) + snowball(68, 76, 7);
        } },
    },
  });
})(ART);
