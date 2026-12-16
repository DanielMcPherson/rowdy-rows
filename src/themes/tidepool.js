// Theme: Tidepool Tussle — two reef colonies fight over a tide pool.
(function (A) {
  var O = A.O, ol = A.ol, eye = A.eye;
  A.add({
    id: 'tidepool',
    name: 'Tidepool Tussle',
    blurb: 'Two reef colonies fight over a sunlit tide pool. Glow Kelp soaks up sunlight and puffs out shimmer.',
    energy: 'shimmer',
    base: 'Grotto',
    sides: [
      { name: 'Coral Crew', m: '#ff7a59', d: '#c9442f', l: '#ffc2a6', a: '#ffd166', ui: '#ff7a59' },
      { name: 'Kelp Clan', m: '#3fb8af', d: '#1f7a83', l: '#a8ece3', a: '#b8f26b', ui: '#3fb8af' },
    ],
    board: { bg: '#0f4c5c', tileA: '#e9d8a6', tileB: '#dcc791', mid: '#8fd3d8', midB: '#7cc6cc', line: 'rgba(15,76,92,.25)',
      deco: 'tide', ink: '#fdf6e3', panel: '#0b3a46', panel2: '#12505f' },
    shot: { shooter: { c: '#e8fbff', s: '#6cc6d6', r: 0.13, kind: 'bubble' }, ranged: { c: '#9fe7ff', s: '#2a8fb0', r: 0.1, kind: 'jet' },
      lobber: { c: '#2b2233', s: '#5a4a7a', r: 0.17, kind: 'blob' } },
    energyIcon: function () {
      return '<path d="M50 10 C62 32 78 46 78 62 A28 28 0 0 1 22 62 C22 46 38 32 50 10 Z" fill="#7ff0e6" ' + ol(4) + '/>' +
        '<path d="M50 26 C57 40 66 50 66 61 A16 16 0 0 1 40 66" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>';
    },
    baseArt: function (c) {
      return '<path d="M8 96 C4 60 20 22 50 18 C80 22 96 60 92 96 Z" fill="#7d6b5d" ' + ol(4) + '/>' +
        '<path d="M28 96 C28 66 38 50 50 50 C62 50 72 66 72 96 Z" fill="#1b2a3a" ' + ol(3) + '/>' +
        '<circle cx="30" cy="36" r="6" fill="' + c.m + '" ' + ol(2) + '/><circle cx="70" cy="40" r="5" fill="' + c.a + '" ' + ol(2) + '/>' +
        '<path d="M14 70 q6 -8 12 0" fill="none" stroke="' + c.l + '" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M44 30 l6 -10 l6 10 z" fill="' + c.m + '" ' + ol(2) + '/>';
    },
    cards: {
      gen: { name: 'Glow Kelp', line: 'Soaks up sunlight and puffs out shimmer.',
        art: function (c, act) {
          var glow = act ? '#fffbe0' : c.a;
          return A.shadow(50, 26) +
            '<path d="M24 92 C20 78 34 74 50 76 C66 74 82 78 76 92 Z" fill="#8a7f72" ' + ol() + '/>' +
            '<path d="M50 78 C40 60 60 48 48 30 C42 20 50 12 54 8" fill="none" stroke="' + O + '" stroke-width="13" stroke-linecap="round"/>' +
            '<path d="M50 78 C40 60 60 48 48 30 C42 20 50 12 54 8" fill="none" stroke="#5aa832" stroke-width="8" stroke-linecap="round"/>' +
            '<path d="M42 78 C30 66 34 54 26 44" fill="none" stroke="' + O + '" stroke-width="10" stroke-linecap="round"/>' +
            '<path d="M42 78 C30 66 34 54 26 44" fill="none" stroke="#6fbf3b" stroke-width="5" stroke-linecap="round"/>' +
            '<path d="M58 78 C70 66 66 56 76 46" fill="none" stroke="' + O + '" stroke-width="10" stroke-linecap="round"/>' +
            '<path d="M58 78 C70 66 66 56 76 46" fill="none" stroke="#6fbf3b" stroke-width="5" stroke-linecap="round"/>' +
            (act ? '<circle cx="54" cy="10" r="14" fill="#fffbe0" opacity=".5"/><circle cx="26" cy="42" r="11" fill="#fffbe0" opacity=".45"/><circle cx="76" cy="44" r="11" fill="#fffbe0" opacity=".45"/>' : '') +
            '<circle cx="54" cy="10" r="8" fill="' + glow + '" ' + ol(2.5) + '/><circle cx="26" cy="42" r="6.5" fill="' + glow + '" ' + ol(2.5) + '/><circle cx="76" cy="45" r="6.5" fill="' + glow + '" ' + ol(2.5) + '/>' +
            '<circle cx="51" cy="7" r="2.5" fill="#fff"/>' +
            '<path d="M38 60 q12 -8 24 0 l0 10 q-12 6 -24 0 z" fill="' + c.m + '" ' + ol(2.5) + '/>' +
            eye(45, 62, 4.2, 1, 0) + eye(56, 62, 4.2, 1, 0) + A.smile(50, 67, 3);
        } },
      wall: { name: 'Barnacle Rock', line: 'A big lump of rock. Gets nibbled away slowly.',
        art: function (c) {
          return A.shadow(50, 38) +
            '<path d="M12 92 C6 70 14 40 36 30 C52 22 74 26 86 44 C96 60 92 82 88 92 Z" fill="#8c8478" ' + ol(3.5) + '/>' +
            '<path d="M22 84 C18 66 24 48 38 40" fill="none" stroke="#a9a194" stroke-width="7" stroke-linecap="round"/>' +
            [[30, 38, 7], [64, 32, 8], [80, 56, 7], [22, 64, 6], [72, 80, 6]].map(function (b) {
              return '<path d="M' + (b[0] - b[2]) + ' ' + (b[1] + b[2] * 0.6) + ' L' + (b[0] - b[2] * 0.4) + ' ' + (b[1] - b[2] * 0.8) + ' L' + (b[0] + b[2] * 0.4) + ' ' + (b[1] - b[2] * 0.8) + ' L' + (b[0] + b[2]) + ' ' + (b[1] + b[2] * 0.6) + ' Z" fill="#f2ead8" ' + ol(2.2) + '/>' +
                '<path d="M' + (b[0] - b[2] * 0.3) + ' ' + (b[1] - b[2] * 0.6) + ' L' + b[0] + ' ' + (b[1] + 1) + ' L' + (b[0] + b[2] * 0.3) + ' ' + (b[1] - b[2] * 0.6) + '" fill="' + c.m + '" ' + ol(1.6) + '/>';
            }).join('') +
            '<path d="M40 60 q8 -6 16 0" fill="none" ' + ol(3) + '/><path d="M58 60 q8 -6 16 0" fill="none" ' + ol(3) + '/>' +
            '<path d="M50 74 q8 3 14 0" fill="none" ' + ol(2.5) + '/>';
        } },
      shooter: { name: 'Pistol Shrimp', line: 'Snaps its big claw to fire stinging bubbles down the row.',
        art: function (c, act) {
          var claw = act ? '<path d="M62 40 C80 26 98 34 96 46 C94 54 84 52 76 50 L96 58 C92 68 72 66 62 56 Z" fill="' + c.m + '" ' + ol() + '/><circle cx="99" cy="51" r="5" fill="#e8fbff" opacity=".9"/>'
            : '<path d="M62 40 C80 26 98 34 96 46 C95 50 86 52 78 52 C88 54 92 60 86 64 C76 70 64 62 60 54 Z" fill="' + c.m + '" ' + ol() + '/>';
          return A.shadow(48, 30) +
            '<path d="M14 70 C6 66 4 56 12 52 L22 60 Z" fill="' + c.d + '" ' + ol(2.5) + '/>' +
            '<path d="M18 62 C20 46 34 38 50 40 C64 42 70 54 66 66 C60 80 36 82 24 74 Z" fill="' + c.m + '" ' + ol() + '/>' +
            '<path d="M30 46 q4 12 0 26 M40 42 q4 14 0 32 M50 42 q4 14 0 30" fill="none" stroke="' + c.d + '" stroke-width="2.5" opacity=".7"/>' +
            '<path d="M34 78 l-4 14 M44 80 l-2 12 M54 78 l2 13" ' + ol(2.5) + '/>' +
            claw +
            '<path d="M58 40 C60 24 70 14 84 12" fill="none" ' + ol(2) + '/><path d="M56 40 C54 22 60 10 70 4" fill="none" ' + ol(2) + '/>' +
            eye(56, 46, 6.5, 2, -1) + A.shine(34, 50, 8, 3);
        } },
      guard: { name: 'Giant Clam', line: 'Sits tight and chomps anything that comes close.',
        art: function (c, act) {
          var top = act ? 'M14 60 C12 30 40 14 66 20 C84 24 92 36 90 46 L52 58 Z' : 'M12 64 C12 40 34 30 52 30 C72 30 90 42 90 60 Z';
          return A.shadow(50, 40) +
            '<path d="M10 64 C10 84 30 92 52 92 C76 92 92 84 90 62 Z" fill="' + c.m + '" ' + ol(3.5) + '/>' +
            '<path d="M24 66 C26 78 30 86 34 90 M42 64 C42 78 44 86 46 92 M60 64 C60 78 60 86 58 92 M76 64 C76 76 72 84 70 90" fill="none" stroke="' + c.d + '" stroke-width="3"/>' +
            (act ? '<path d="M18 62 C30 52 62 50 88 58 L86 64 C62 58 34 60 18 66 Z" fill="#c23b5a" ' + ol(2) + '/>' +
              '<path d="M24 60 l4 -6 l4 6 M40 56 l4 -6 l4 6 M58 54 l4 -6 l4 6 M74 56 l4 -6 l4 6" fill="#fff" ' + ol(1.6) + '/>' : '<path d="M14 62 L88 60" ' + ol(3) + '/>') +
            '<path d="' + top + '" fill="' + c.l + '" ' + ol(3.5) + '/>' +
            (act ? eye(46, 30, 5.5, 2, -1) + eye(62, 28, 5.5, 2, -1) + A.brow(40, 22, 50, 26) + A.brow(57, 22, 67, 19)
              : eye(40, 46, 5.5, 2, 0) + eye(58, 46, 5.5, 2, 0) + '<path d="M34 41 q6 -4 12 0 M52 41 q6 -4 12 0" fill="none" ' + ol(2) + '/>') +
            '<path d="M70 ' + (act ? 26 : 40) + ' q6 4 10 12" fill="none" stroke="#fff" stroke-width="3" opacity=".6" stroke-linecap="round"/>';
        } },
      lobber: { name: 'Ink Octopus', line: 'Lobs sticky ink blobs. Anything splashed moves at half speed.',
        art: function (c, act) {
          var arm = act ? 'M66 54 C80 46 88 30 84 18 C82 12 76 14 78 22' : 'M66 58 C80 60 88 52 88 44';
          return A.shadow(50, 32) +
            '<path d="M26 70 C14 76 10 88 18 92 M36 74 C30 84 28 92 36 93 M50 76 C50 86 52 93 60 92 M62 72 C70 82 78 88 86 86" fill="none" stroke="' + O + '" stroke-width="11" stroke-linecap="round"/>' +
            '<path d="M26 70 C14 76 10 88 18 92 M36 74 C30 84 28 92 36 93 M50 76 C50 86 52 93 60 92 M62 72 C70 82 78 88 86 86" fill="none" stroke="' + c.m + '" stroke-width="6" stroke-linecap="round"/>' +
            '<path d="' + arm + '" fill="none" stroke="' + O + '" stroke-width="11" stroke-linecap="round"/><path d="' + arm + '" fill="none" stroke="' + c.m + '" stroke-width="6" stroke-linecap="round"/>' +
            (act ? '<circle cx="80" cy="14" r="8" fill="#2b2233"/><circle cx="77" cy="11" r="2.5" fill="#6a5a8a"/>' : '') +
            '<path d="M20 52 C16 26 34 10 52 10 C72 10 84 28 80 52 C78 70 64 78 50 78 C34 78 22 70 20 52 Z" fill="' + c.m + '" ' + ol(3.5) + '/>' +
            '<circle cx="34" cy="28" r="4" fill="' + c.l + '"/><circle cx="66" cy="24" r="3" fill="' + c.l + '"/><circle cx="72" cy="40" r="3.5" fill="' + c.l + '"/>' +
            eye(42, 46, 7, 2, 1) + eye(62, 46, 7, 2, 1) +
            '<ellipse cx="54" cy="62" rx="5" ry="4" fill="' + c.d + '" ' + ol(2) + '/>' + A.shine(34, 22, 8, 4);
        } },
      mine: { name: 'Sea Urchin', line: 'Hides in the sand. Once its spines are up, the first thing to step on it gets stung hard.',
        art: function (c, act) {
          if (!act) return '<ellipse cx="50" cy="86" rx="30" ry="9" fill="#d9c48d" ' + ol(2.5) + '/>' +
            '<path d="M30 84 C34 72 66 72 70 84 Z" fill="' + c.d + '" ' + ol(2.5) + '/>' +
            '<path d="M38 76 l-3 -6 M46 74 l-1 -7 M54 74 l1 -7 M62 76 l3 -6" ' + ol(2) + '/>' +
            '<path d="M42 80 q3 -2 6 0 M52 80 q3 -2 6 0" fill="none" ' + ol(1.8) + '/>' +
            '<path d="M66 52 h9 l-9 10 h9" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/>';
          var sp = '';
          for (var i = 0; i < 16; i++) { var a = Math.PI * 2 * i / 16, r1 = 22, r2 = 40;
            sp += '<path d="M' + (50 + Math.cos(a) * r1).toFixed(1) + ' ' + (62 + Math.sin(a) * r1).toFixed(1) + ' L' + (50 + Math.cos(a) * r2).toFixed(1) + ' ' + (62 + Math.sin(a) * r2 * 0.85).toFixed(1) + '" stroke="' + O + '" stroke-width="5" stroke-linecap="round"/>' +
              '<path d="M' + (50 + Math.cos(a) * r1).toFixed(1) + ' ' + (62 + Math.sin(a) * r1).toFixed(1) + ' L' + (50 + Math.cos(a) * (r2 - 1)).toFixed(1) + ' ' + (62 + Math.sin(a) * (r2 - 1) * 0.85).toFixed(1) + '" stroke="' + c.l + '" stroke-width="2" stroke-linecap="round"/>'; }
          return A.shadow(50, 30) + sp + '<circle cx="50" cy="62" r="24" fill="' + c.d + '" ' + ol(3) + '/>' + eye(42, 60, 5, 1, 0) + eye(58, 60, 5, 1, 0) +
            A.brow(36, 52, 46, 55) + A.brow(64, 52, 54, 55) + '<path d="M44 72 q6 -4 12 0" fill="none" ' + ol(2.5) + '/>';
        } },
      runner: { name: 'Sand Crab', line: 'Cheap and quick. Scuttles sideways straight for the grotto.',
        art: function (c, act) {
          var cl = act ? -8 : 0;
          return A.shadow(50, 26) +
            '<path d="M28 78 l-12 14 M34 80 l-8 13 M66 80 l8 13 M72 78 l12 14" ' + ol(3) + '/>' +
            '<path d="M70 62 C82 ' + (52 + cl) + ' 92 ' + (54 + cl) + ' 92 ' + (62 + cl) + ' C90 ' + (68 + cl) + ' 82 68 76 66 Z" fill="' + c.m + '" ' + ol(2.5) + '/>' +
            '<path d="M30 62 C18 56 8 58 8 66 C10 72 18 72 24 68 Z" fill="' + c.m + '" ' + ol(2.5) + '/>' +
            '<path d="M24 74 C22 56 36 50 50 50 C66 50 78 56 76 74 C74 84 26 84 24 74 Z" fill="' + c.m + '" ' + ol(3) + '/>' +
            '<path d="M42 52 l-2 -14 M58 52 l2 -14" ' + ol(3) + '/>' + eye(40, 36, 6, 2, 0) + eye(60, 36, 6, 2, 0) +
            A.grin(52, 68, 8) + A.shine(36, 58, 7, 3);
        } },
      grunt: { name: 'Lobster Brawler', line: 'Tough and steady. Punches through whatever is in the way.',
        art: function (c, act) {
          var px = act ? 10 : 0;
          return A.shadow(48, 32) +
            '<path d="M8 60 C4 52 8 44 14 46 L22 58 Z" fill="' + c.d + '" ' + ol(2.5) + '/>' +
            '<path d="M14 58 C14 46 28 40 44 42 C58 44 64 56 60 68 C56 80 30 84 18 76 Z" fill="' + c.m + '" ' + ol() + '/>' +
            '<path d="M26 44 q4 18 0 34 M36 42 q4 18 0 38" fill="none" stroke="' + c.d + '" stroke-width="2.5" opacity=".7"/>' +
            '<path d="M30 80 l-4 12 M42 80 l0 12 M52 78 l4 13" ' + ol(2.5) + '/>' +
            '<path d="M56 52 L' + (72 + px) + ' 46" ' + ol(9) + '/><path d="M56 52 L' + (72 + px) + ' 46" stroke="' + c.m + '" stroke-width="4" stroke-linecap="round"/>' +
            '<path d="M' + (68 + px) + ' 34 C' + (88 + px) + ' 26 ' + (98 + px) + ' 44 ' + (90 + px) + ' 54 C' + (84 + px) + ' 62 ' + (68 + px) + ' 58 ' + (66 + px) + ' 48 Z" fill="' + c.m + '" ' + ol() + '/>' +
            '<path d="M' + (76 + px) + ' 46 L' + (94 + px) + ' 44" ' + ol(2.5) + '/>' +
            '<path d="M54 64 L68 70 C78 72 82 80 74 84 C66 86 60 78 58 72" fill="' + c.m + '" ' + ol(2.5) + '/>' +
            '<path d="M50 42 C56 26 70 18 84 16 M46 42 C48 24 56 14 64 8" fill="none" ' + ol(2) + '/>' +
            eye(48, 48, 6, 2, 0) + A.brow(42, 40, 54, 44) + A.grin(48, 62, 6);
        } },
      brute: { name: 'Hermit Hulk', line: 'Hauls a huge shell. Slow, very hard to stop, and cracks defences open.',
        art: function (c, act) {
          var sh = '<path d="M8 76 C2 50 20 20 46 16 C68 14 80 30 76 50 C72 66 56 70 46 62 C38 56 42 44 50 44" fill="' + c.m + '" ' + ol(3.5) + '/>' +
            '<path d="M8 76 C2 50 20 20 46 16 C68 14 80 30 76 50 C72 66 56 70 46 62 C38 56 42 44 50 44 C60 46 62 56 56 58" fill="none" stroke="' + c.d + '" stroke-width="3"/>' +
            '<path d="M14 78 L74 78 C78 84 70 90 60 90 L24 90 C14 90 10 84 14 78 Z" fill="' + c.d + '" ' + ol(3) + '/>' +
            '<circle cx="28" cy="40" r="4" fill="' + c.a + '" ' + ol(1.8) + '/><circle cx="20" cy="58" r="3" fill="' + c.a + '" ' + ol(1.8) + '/><circle cx="56" cy="26" r="3.5" fill="' + c.a + '" ' + ol(1.8) + '/>';
          var cx = act ? 6 : 0;
          return A.shadow(48, 40) + sh +
            '<path d="M70 62 C74 54 84 54 86 62 C88 72 84 80 76 80 C70 80 66 72 70 62 Z" fill="#e8846a" ' + ol(3) + '/>' +
            '<path d="M80 70 C' + (90 + cx) + ' 60 ' + (100 + cx) + ' 66 ' + (98 + cx) + ' 76 C' + (96 + cx) + ' 84 ' + (86 + cx) + ' 84 82 78 Z" fill="#e8846a" ' + ol(3) + '/>' +
            '<path d="M76 58 l2 -12 M82 58 l6 -10" ' + ol(2.5) + '/>' + eye(78, 46, 5, 1.5, 0) + eye(88, 48, 5, 1.5, 0) +
            '<path d="M74 82 l-4 10 M82 82 l2 10" ' + ol(3) + '/>' + A.shine(30, 30, 9, 4);
        } },
      ranged: { name: 'Archerfish', line: 'Stops just out of reach and spits water jets at whatever is ahead.',
        art: function (c, act) {
          return A.shadow(48, 26) +
            '<path d="M18 52 L4 38 L6 66 Z" fill="' + c.d + '" ' + ol(2.5) + '/>' +
            '<path d="M14 52 C18 34 44 26 62 32 C76 36 86 46 86 52 C86 58 76 68 62 72 C44 78 18 70 14 52 Z" fill="' + c.l + '" ' + ol(3) + '/>' +
            '<path d="M34 34 C38 46 38 60 34 72 M50 30 C54 44 54 62 50 74" fill="none" stroke="' + c.d + '" stroke-width="5" opacity=".8"/>' +
            '<path d="M40 30 C46 18 60 18 64 30 Z" fill="' + c.m + '" ' + ol(2.5) + '/>' +
            '<path d="M44 72 C46 82 56 84 58 74 Z" fill="' + c.m + '" ' + ol(2.5) + '/>' +
            eye(68, 46, 6.5, 2, -1) +
            '<path d="M82 52 C' + (act ? '88 50 92 52 92 54' : '86 54 86 56 82 57') + '" fill="#fff" ' + ol(2.2) + '/>' +
            (act ? '<path d="M92 53 l8 -3" stroke="#9fe7ff" stroke-width="4" stroke-linecap="round"/>' : '') +
            '<path d="M40 92 q4 -10 10 -14 M54 92 q2 -8 6 -12" fill="none" stroke="#9fe7ff" stroke-width="3" stroke-linecap="round" opacity=".7"/>';
        } },
      hopper: { name: 'Flying Fish', line: 'Leaps clean over the first thing in its way, then swims on.',
        art: function (c, act) {
          var w = act ? 'M42 48 C34 20 54 8 72 10 C64 22 60 36 56 50 Z' : 'M42 50 C30 36 40 22 60 20 C58 32 56 42 56 52 Z';
          return A.shadow(50, 26) +
            '<path d="M18 58 L4 46 L10 60 L2 72 Z" fill="' + c.d + '" ' + ol(2.5) + '/>' +
            '<path d="' + w + '" fill="' + c.l + '" ' + ol(2.5) + '/>' +
            '<path d="M14 60 C22 44 48 40 70 46 C84 50 92 56 92 60 C90 66 80 72 64 74 C42 76 22 72 14 60 Z" fill="' + c.m + '" ' + ol(3) + '/>' +
            '<path d="M20 62 C40 68 64 68 88 60" fill="none" stroke="' + c.l + '" stroke-width="5" stroke-linecap="round"/>' +
            '<path d="M44 74 l-6 14 M58 74 l-2 14" ' + ol(3) + '/>' +
            eye(74, 54, 6, 2, 0) + A.smile(86, 62, 3) + A.shine(40, 50, 8, 3, -10);
        } },
      bomber: { name: 'Puffer Popper', line: 'Rolls up to the first thing it meets and bursts in a spiky blast.',
        art: function (c, act) {
          var r = act ? 34 : 26, sp = '';
          for (var i = 0; i < 14; i++) { var a = Math.PI * 2 * i / 14;
            sp += '<path d="M' + (50 + Math.cos(a) * (r - 2)).toFixed(1) + ' ' + (58 + Math.sin(a) * (r - 2)).toFixed(1) + ' L' + (50 + Math.cos(a) * (r + 8)).toFixed(1) + ' ' + (58 + Math.sin(a) * (r + 8)).toFixed(1) + '" ' + ol(3) + '/>'; }
          return A.shadow(50, 26) + sp +
            '<circle cx="50" cy="58" r="' + r + '" fill="' + c.a + '" ' + ol(3.5) + '/>' +
            '<path d="M' + (50 - r * 0.8) + ' ' + (58 + r * 0.3) + ' Q50 ' + (58 + r * 1.1) + ' ' + (50 + r * 0.8) + ' ' + (58 + r * 0.3) + ' Q50 ' + (58 + r * 0.7) + ' ' + (50 - r * 0.8) + ' ' + (58 + r * 0.3) + ' Z" fill="#fff6dc"/>' +
            '<path d="M' + (50 - r) + ' 58 L' + (50 - r - 12) + ' 48 L' + (50 - r - 10) + ' 66 Z" fill="' + c.m + '" ' + ol(2.5) + '/>' +
            eye(58, 50, 6.5, 2, 0) + eye(70, 52, 5, 1.5, 0) +
            '<ellipse cx="' + (50 + r * 0.85) + '" cy="62" rx="4" ry="' + (act ? 5 : 3) + '" fill="#7a2230" ' + ol(2) + '/>' +
            '<circle cx="36" cy="46" r="3" fill="' + c.m + '"/><circle cx="44" cy="70" r="3" fill="' + c.m + '"/><circle cx="30" cy="62" r="2.5" fill="' + c.m + '"/>' + A.shine(40, 42, 8, 4);
        } },
    },
  });
})(ART);
