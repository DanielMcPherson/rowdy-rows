// Theme: Anthill Uprising — two backyard colonies fight over the flower bed.
(function (A) {
  var O = A.O, ol = A.ol, eye = A.eye;
  function legs(xs, y, len, dx) { return xs.map(function (x) { return '<path d="M' + x + ' ' + y + ' L' + (x + (dx || -4)) + ' ' + (y + len * 0.5) + ' L' + (x + (dx || -4) * 1.6) + ' ' + (y + len) + '" fill="none" ' + ol(3) + '/>'; }).join(''); }
  function antennae(x, y, l) { return '<path d="M' + x + ' ' + y + ' C' + (x + 4) + ' ' + (y - l * 0.6) + ' ' + (x + l * 0.5) + ' ' + (y - l) + ' ' + (x + l * 0.8) + ' ' + (y - l * 0.9) + ' M' + (x - 4) + ' ' + y + ' C' + (x - 4) + ' ' + (y - l * 0.7) + ' ' + (x + 2) + ' ' + (y - l * 1.1) + ' ' + (x + l * 0.3) + ' ' + (y - l * 1.1) + '" fill="none" ' + ol(2.2) + '/>'; }
  function ant(c, o) {
    o = o || {}; var s = o.s || 1, t = 'translate(50 92) scale(' + s + ') translate(-50 -92)';
    return '<g transform="' + t + '">' + legs([34, 46, 58], 66, 24, -5) +
      '<ellipse cx="26" cy="62" rx="17" ry="14" fill="' + c.d + '" ' + ol(3) + '/>' + A.shine(22, 56, 6, 3) +
      '<ellipse cx="48" cy="64" rx="10" ry="8" fill="' + c.m + '" ' + ol(3) + '/>' +
      antennae(70, 40, 18) +
      '<circle cx="68" cy="50" r="15" fill="' + c.m + '" ' + ol(3) + '/>' + (o.helmet ? '<path d="M54 46 C54 30 82 30 82 46 Z" fill="' + c.a + '" ' + ol(2.5) + '/>' : '') +
      eye(68, 48, 5, 2, 0) + eye(78, 49, 4.5, 1.5, 0) + (o.mouth || '<path d="M80 58 l6 2 M80 60 l5 4" ' + ol(2.4) + '/>') + '</g>';
  }
  A.add({
    id: 'bugs',
    name: 'Anthill Uprising',
    blurb: 'Two backyard colonies clash across the flower bed. Ants keep herds of aphids that drip sweet honeydew.',
    energy: 'honeydew',
    base: 'Anthill',
    sides: [
      { name: 'Ember Colony', m: '#e85d3a', d: '#9e2a1a', l: '#ffb08f', a: '#ffcf3d', ui: '#e85d3a' },
      { name: 'Indigo Colony', m: '#6c63ff', d: '#3b2fa8', l: '#c7c2ff', a: '#53d8b7', ui: '#6c63ff' },
    ],
    board: { bg: '#3d2c1e', tileA: '#9fcf63', tileB: '#8fc255', mid: '#c9a46a', midB: '#bb965c', line: 'rgba(61,44,30,.2)',
      deco: 'leaves', ink: '#fff7e0', panel: '#33251a', panel2: '#4a3626' },
    shot: { shooter: { c: '#fff3a8', s: '#ff9a3c', r: 0.12, kind: 'puff' }, ranged: { c: '#c6e86b', s: '#6e8a2a', r: 0.11, kind: 'puff' },
      lobber: { c: '#ffffff', s: '#c9d6e0', r: 0.18, kind: 'foam' } },
    energyIcon: function () { return '<path d="M50 12 C60 30 76 44 76 62 A26 26 0 0 1 24 62 C24 44 40 30 50 12 Z" fill="#ffcf3d" ' + ol(4) + '/><path d="M42 50 C38 58 40 68 48 72" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>'; },
    baseArt: function (c) {
      return '<path d="M4 96 C14 60 32 30 50 26 C68 30 86 60 96 96 Z" fill="#b07a45" ' + ol(4) + '/>' +
        '<path d="M20 80 q6 -4 12 0 M60 60 q6 -4 12 0 M36 50 q5 -3 10 0 M70 84 q6 -4 12 0" fill="none" stroke="#8a5a30" stroke-width="3" stroke-linecap="round"/>' +
        '<ellipse cx="50" cy="40" rx="9" ry="7" fill="#2b2233"/><ellipse cx="34" cy="74" rx="7" ry="6" fill="#2b2233"/>' +
        '<path d="M50 26 L50 6" ' + ol(3) + '/><path d="M50 6 C62 4 70 12 66 18 C60 14 54 16 50 18 Z" fill="' + c.m + '" ' + ol(2.5) + '/>';
    },
    cards: {
      gen: { name: 'Aphid Ranch', line: 'A stem full of aphids that drip honeydew for the colony.',
        art: function (c, act) {
          var aph = function (x, y, r) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + (r * 0.8) + '" fill="#9be15d" ' + ol(2) + '/><circle cx="' + (x + r * 0.6) + '" cy="' + (y - r * 0.2) + '" r="1.6" fill="' + O + '"/>'; };
          return A.shadow(50, 28) + '<path d="M50 92 C46 70 56 50 50 20" fill="none" ' + ol(8) + '/><path d="M50 92 C46 70 56 50 50 20" fill="none" stroke="#4f9a2f" stroke-width="4" stroke-linecap="round"/>' +
            '<path d="M50 60 C36 50 20 54 14 62 C26 70 40 68 50 60 Z" fill="#6fbf3b" ' + ol(2.5) + '/><path d="M52 44 C66 32 82 36 88 44 C76 54 62 52 52 44 Z" fill="#6fbf3b" ' + ol(2.5) + '/>' +
            '<path d="M50 22 C46 12 52 6 58 8 C60 16 56 20 50 22 Z" fill="' + c.a + '" ' + ol(2) + '/>' +
            aph(30, 58, 6) + aph(42, 56, 5) + aph(64, 42, 6) + aph(76, 42, 5) + aph(52, 32, 5) +
            '<path d="M60 70 C64 76 70 76 72 72" fill="none" stroke="' + c.m + '" stroke-width="3"/>' +
            (act ? '<path d="M30 64 C34 70 34 74 30 76 C26 74 26 70 30 64 Z M66 48 C70 54 70 58 66 60 C62 58 62 54 66 48 Z" fill="#ffcf3d" ' + ol(1.8) + '/>' : '') +
            '<g transform="translate(14 54) scale(.42)">' + ant(c, { mouth: A.smile(82, 58, 3) }) + '</g>';
        } },
      wall: { name: 'Acorn Bunker', line: 'A hollow acorn, tough as a nut. Slowly chewed away.',
        art: function (c) {
          return A.shadow(50, 34) + '<path d="M18 50 C16 80 34 94 50 94 C66 94 84 80 82 50 Z" fill="#c98a45" ' + ol(3.5) + '/>' +
            '<path d="M26 56 C26 76 36 86 46 88" fill="none" stroke="#e3ab6a" stroke-width="6" stroke-linecap="round"/>' +
            '<path d="M12 52 C10 30 30 20 50 20 C70 20 90 30 88 52 Z" fill="#7a5233" ' + ol(3.5) + '/>' +
            '<path d="M20 40 l60 0 M16 48 l68 0 M28 30 l44 0" stroke="#5a3a22" stroke-width="2.5"/>' +
            '<path d="M50 20 L52 8" ' + ol(5) + '/><path d="M50 20 L52 8" stroke="#7a5233" stroke-width="2" stroke-linecap="round"/>' +
            '<rect x="34" y="62" width="32" height="8" rx="3" fill="#3b2416" ' + ol(2) + '/>' +
            '<circle cx="42" cy="66" r="2" fill="#ffcf3d"/><circle cx="58" cy="66" r="2" fill="#ffcf3d"/>' +
            '<path d="M36 22 l4 -8 l4 8" fill="' + c.m + '" ' + ol(1.6) + '/>';
        } },
      shooter: { name: 'Bombardier Beetle', line: 'Sprays a hot, popping puff down the row.',
        art: function (c, act) {
          return A.shadow(48, 30) + legs([36, 50, 62], 70, 20, -4) +
            '<path d="M12 62 C12 40 34 32 54 36 C70 40 74 56 70 66 C66 76 30 80 16 74 Z" fill="' + c.d + '" ' + ol(3) + '/>' +
            '<path d="M16 60 C24 44 46 40 62 46" fill="none" stroke="' + c.m + '" stroke-width="7" stroke-linecap="round"/>' +
            '<path d="M44 38 C46 50 46 62 42 74" fill="none" stroke="' + O + '" stroke-width="2"/>' +
            '<circle cx="74" cy="56" r="12" fill="' + c.m + '" ' + ol(3) + '/>' + antennae(80, 46, 14) + eye(76, 54, 5, 2, 0) +
            '<path d="M84 62 l6 0" ' + ol(2.5) + '/>' +
            (act ? '<circle cx="94" cy="58" r="7" fill="#fff3a8" ' + ol(2) + '/><circle cx="100" cy="52" r="4" fill="#ff9a3c"/>' : '') +
            '<path d="M14 64 C8 64 6 58 10 56" fill="none" ' + ol(2.5) + '/>';
        } },
      guard: { name: 'Mantis Sentry', line: 'Waits perfectly still, then strikes anything that comes close.',
        art: function (c, act) {
          var arm = act ? 'M60 38 L84 40 L96 52' : 'M60 40 L70 24 L76 36';
          return A.shadow(50, 30) + '<path d="M34 64 L24 92 M44 66 L44 92 M54 64 L62 92" ' + ol(3) + '/>' +
            '<path d="M14 70 C12 58 30 54 46 58 C52 60 54 66 48 70 C38 76 18 78 14 70 Z" fill="#7bd15a" ' + ol(3) + '/>' +
            '<path d="M46 62 C50 50 54 40 58 30" fill="none" ' + ol(10) + '/><path d="M46 62 C50 50 54 40 58 30" fill="none" stroke="#7bd15a" stroke-width="5.5" stroke-linecap="round"/>' +
            '<path d="' + arm + '" fill="none" ' + ol(8) + '/><path d="' + arm + '" fill="none" stroke="#5cae40" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<path d="M48 18 L72 22 L60 34 Z" fill="#7bd15a" ' + ol(3) + '/>' +
            '<circle cx="52" cy="20" r="6" fill="' + c.a + '" ' + ol(2) + '/><circle cx="70" cy="22" r="6" fill="' + c.a + '" ' + ol(2) + '/>' +
            '<circle cx="53" cy="20" r="2.5" fill="' + O + '"/><circle cx="71" cy="22" r="2.5" fill="' + O + '"/>' +
            '<path d="M56 14 C54 4 62 0 70 2 M62 14 C66 6 74 6 80 10" fill="none" ' + ol(2) + '/>' +
            '<path d="M18 66 l20 -4" stroke="' + c.m + '" stroke-width="4" stroke-linecap="round"/>';
        } },
      lobber: { name: 'Spittlebug', line: 'Lobs sticky foam. Anything splashed moves at half speed.',
        art: function (c, act) {
          return A.shadow(50, 34) + '<path d="M14 92 C6 76 18 60 32 66 C34 52 54 50 60 62 C72 54 92 66 86 82 C92 88 88 94 80 92 Z" fill="#ffffff" ' + ol(3) + '/>' +
            '<circle cx="30" cy="78" r="4" fill="none" stroke="#c9d6e0" stroke-width="2"/><circle cx="66" cy="74" r="5" fill="none" stroke="#c9d6e0" stroke-width="2"/><circle cx="50" cy="84" r="3" fill="none" stroke="#c9d6e0" stroke-width="2"/>' +
            '<path d="M36 60 C36 42 56 36 66 44 C74 50 72 62 64 66 C54 70 38 68 36 60 Z" fill="' + c.m + '" ' + ol(3) + '/>' +
            '<path d="M40 50 C48 42 60 42 66 48" fill="none" stroke="' + c.l + '" stroke-width="4" stroke-linecap="round"/>' +
            eye(60, 54, 5.5, 2, -1) + (act ? '<circle cx="80" cy="40" r="8" fill="#fff" ' + ol(2) + '/><circle cx="88" cy="32" r="4" fill="#fff" ' + ol(1.6) + '/><ellipse cx="72" cy="58" rx="3" ry="3.5" fill="#7a2230" ' + ol(1.6) + '/>' : A.smile(70, 60, 3));
        } },
      mine: { name: 'Antlion Pit', line: 'A sand trap. Once it is dug, the first thing to step in gets snapped.',
        art: function (c, act) {
          if (!act) return '<ellipse cx="50" cy="86" rx="30" ry="8" fill="#d9b77a" ' + ol(2.2) + '/><path d="M36 86 q14 -6 28 0" fill="none" stroke="#a07a40" stroke-width="2.5"/>' +
            '<path d="M60 70 h8 l-8 8 h8" fill="none" stroke="#7a5a30" stroke-width="2.5" stroke-linejoin="round"/>';
          return '<ellipse cx="50" cy="82" rx="42" ry="14" fill="#d9b77a" ' + ol(3) + '/><ellipse cx="50" cy="84" rx="26" ry="8" fill="#a07a40"/>' +
            '<path d="M26 78 q10 6 24 6 M74 78 q-10 6 -24 6" fill="none" stroke="#8a6030" stroke-width="2"/>' +
            '<path d="M36 80 C30 70 40 64 46 74 M64 80 C70 70 60 64 54 74" fill="' + c.d + '" ' + ol(2.5) + '/>' +
            eye(44, 82, 3.5, 1, 0) + eye(56, 82, 3.5, 1, 0);
        } },
      runner: { name: 'Scout Ant', line: 'Cheap and quick. Races for the other anthill.',
        art: function (c, act) { return A.shadow(50, 30) + '<g transform="translate(0 6) scale(1 .94)">' + ant(c, { s: 0.85, mouth: A.grin(80, 58, 4) }) + '</g>' + '<path d="M4 60 h10 M2 70 h10" stroke="' + c.l + '" stroke-width="3" stroke-linecap="round"/>'; } },
      grunt: { name: 'Soldier Ant', line: 'Tough jaws, thick armour. Bites through whatever is in the way.',
        art: function (c, act) {
          return A.shadow(50, 32) + ant(c, { s: 1.05, helmet: true, mouth: '<path d="M80 56 C' + (act ? '96 50 98 56 90 60' : '92 54 94 60 86 62') + ' M80 62 C' + (act ? '96 68 96 72 88 70' : '90 66 90 70 84 68') + '" fill="none" ' + ol(3) + '/>' }) +
            A.brow(62, 40, 72, 44);
        } },
      brute: { name: 'Rhino Beetle', line: 'Slow, enormous and armoured. Smashes defences apart.',
        art: function (c, act) {
          var h = act ? 'M74 44 C86 34 92 20 98 10 C94 26 90 40 82 52' : 'M74 46 C84 38 88 26 92 16 C90 30 88 42 82 52';
          return A.shadow(50, 42) + legs([30, 46, 62], 70, 22, -4) +
            '<path d="M8 64 C6 36 34 22 58 28 C78 32 84 52 78 66 C72 82 26 86 12 78 Z" fill="' + c.d + '" ' + ol(3.5) + '/>' +
            '<path d="M14 58 C22 38 44 32 64 38" fill="none" stroke="' + c.m + '" stroke-width="9" stroke-linecap="round"/>' +
            '<path d="M42 28 C46 48 46 66 40 80" fill="none" stroke="' + O + '" stroke-width="2.5"/>' +
            '<path d="' + h + ' Z" fill="' + c.a + '" ' + ol(3) + '/>' +
            '<path d="M64 46 C68 36 80 38 82 48 C84 58 78 66 70 66 C62 64 60 54 64 46 Z" fill="' + c.m + '" ' + ol(3) + '/>' +
            eye(72, 52, 4.5, 1.5, 0) + A.brow(68, 46, 76, 48) + A.shine(30, 40, 10, 4);
        } },
      ranged: { name: 'Stink Bug', line: 'Stops at a distance and puffs stink clouds at whatever is ahead.',
        art: function (c, act) {
          return A.shadow(48, 30) + legs([34, 48, 60], 70, 20, -4) +
            '<path d="M14 70 L48 30 L76 52 L64 78 L24 80 Z" fill="' + c.m + '" ' + ol(3) + '/>' +
            '<path d="M48 30 L44 78 M30 58 L64 56" stroke="' + c.d + '" stroke-width="3"/>' +
            '<path d="M70 50 C76 44 86 48 86 56 C86 62 78 64 72 62 Z" fill="' + c.d + '" ' + ol(3) + '/>' + antennae(82, 46, 14) +
            eye(78, 54, 4.5, 1.5, 0) +
            (act ? '<circle cx="94" cy="56" r="6" fill="#c6e86b" ' + ol(2) + '/><circle cx="98" cy="48" r="3.5" fill="#c6e86b" ' + ol(1.6) + '/>' : '') +
            '<path d="M8 74 q-4 -6 2 -10 M4 84 q-4 -6 2 -10" fill="none" stroke="#9ab64a" stroke-width="3" stroke-linecap="round"/>';
        } },
      hopper: { name: 'Grasshopper', line: 'Springs clean over the first thing in the way, then hops on.',
        art: function (c, act) {
          var leg = act ? 'M36 62 L20 40 L10 92' : 'M36 62 L22 44 L26 90';
          return A.shadow(50, 30) + '<path d="' + leg + '" fill="none" ' + ol(7) + '/><path d="' + leg + '" fill="none" stroke="' + c.d + '" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
            '<path d="M14 66 C14 54 40 46 66 50 C78 52 84 60 80 68 C74 76 24 78 14 66 Z" fill="#8bd04f" ' + ol(3) + '/>' +
            '<path d="M22 60 C40 50 60 50 76 56" fill="none" stroke="' + c.m + '" stroke-width="6" stroke-linecap="round"/>' +
            '<path d="M58 70 L60 90 M68 70 L74 90" ' + ol(3) + '/>' +
            '<path d="M70 46 C74 36 88 36 90 48 C92 58 84 64 76 62 Z" fill="#8bd04f" ' + ol(3) + '/>' + antennae(84, 40, 20) +
            eye(80, 50, 5, 2, 0) + A.smile(88, 56, 2.5);
        } },
      bomber: { name: 'Boomer Ant', line: 'Charges the first thing it meets and bursts in a sticky blast.',
        art: function (c, act) {
          var r = act ? 22 : 17;
          return A.shadow(50, 30) + legs([46, 56], 70, 22, -5) +
            '<circle cx="' + (32 - (r - 17) * 0.4) + '" cy="' + (60 - (r - 17) * 0.4) + '" r="' + r + '" fill="' + c.a + '" ' + ol(3) + '/>' +
            '<path d="M22 54 l4 4 M30 46 l2 6 M24 66 l6 0" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>' +
            '<ellipse cx="52" cy="62" rx="9" ry="7" fill="' + c.m + '" ' + ol(3) + '/>' + antennae(72, 42, 16) +
            '<circle cx="70" cy="52" r="13" fill="' + c.m + '" ' + ol(3) + '/>' + eye(70, 50, 5, 2, 0) + eye(79, 51, 4, 1.5, 0) +
            A.brow(65, 43, 74, 46) + A.grin(78, 60, 5);
        } },
    },
  });
})(ART);
