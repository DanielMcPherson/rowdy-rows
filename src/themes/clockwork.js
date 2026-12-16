// Theme: Tinker's Tussle — two toymakers set their wind-up armies loose across the workbench.
(function (A) {
  var O = A.O, ol = A.ol, eye = A.eye;
  var BR = '#d9a441', BRD = '#9a6b1f', ST = '#b8c2cc', STD = '#6b7785';
  function gear(cx, cy, r, teeth, fill) {
    var d = '';
    for (var i = 0; i < teeth * 2; i++) { var a = Math.PI * i / teeth, rr = i % 2 ? r : r * 1.22;
      var a0 = a - Math.PI / teeth / 2, a1 = a + Math.PI / teeth / 2;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a0) * rr).toFixed(1) + ' ' + (cy + Math.sin(a0) * rr).toFixed(1) + ' L' + (cx + Math.cos(a1) * rr).toFixed(1) + ' ' + (cy + Math.sin(a1) * rr).toFixed(1) + ' '; }
    return '<path d="' + d + 'Z" fill="' + fill + '" ' + ol(2.5) + '/><circle cx="' + cx + '" cy="' + cy + '" r="' + (r * 0.35) + '" fill="' + O + '"/>';
  }
  function key(x, y, s) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')"><path d="M0 0 L-10 0" ' + ol(5) + '/><path d="M0 0 L-10 0" stroke="' + BR + '" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M-10 -9 C-20 -12 -20 -2 -14 0 C-20 2 -20 12 -10 9 Z" fill="' + BR + '" ' + ol(2.2) + '/></g>'; }
  function rivets(pts) { return pts.map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.8" fill="' + O + '"/>'; }).join(''); }
  A.add({
    id: 'clockwork',
    name: "Tinker's Tussle",
    blurb: 'Two toymakers set their wind-up armies loose across the workbench. Kettle Boilers build up steam to power every toy.',
    energy: 'steam',
    base: 'Toy Chest',
    sides: [
      { name: 'Brass Works', m: '#f08a24', d: '#a8540c', l: '#ffd29e', a: '#ffe066', ui: '#f08a24' },
      { name: 'Silver Works', m: '#2ec4b6', d: '#167a73', l: '#b4f0ea', a: '#ff6f91', ui: '#2ec4b6' },
    ],
    board: { bg: '#2b1d14', tileA: '#c79a6b', tileB: '#b98c5e', mid: '#8a6a4f', midB: '#7d5f45', line: 'rgba(43,29,20,.25)',
      deco: 'bench', ink: '#fff3e0', panel: '#241811', panel2: '#3a281c' },
    shot: { shooter: { c: '#e3b77a', s: '#8a5a2a', r: 0.12, kind: 'cork' }, ranged: { c: '#ffe066', s: '#c48a1a', r: 0.09, kind: 'pellet' },
      lobber: { c: '#4a4a52', s: '#2b2233', r: 0.18, kind: 'soot' } },
    energyIcon: function () { return '<path d="M30 80 C14 80 10 60 24 54 C20 38 40 28 50 38 C56 22 80 26 80 44 C94 46 94 80 76 80 Z" fill="#f4f6fa" ' + ol(4) + '/><path d="M32 66 C40 58 52 60 58 66" fill="none" stroke="#c9d1dc" stroke-width="5" stroke-linecap="round"/>'; },
    baseArt: function (c) {
      return '<rect x="8" y="38" width="84" height="58" rx="6" fill="#8a5a3c" ' + ol(4) + '/>' +
        '<path d="M8 34 C8 18 92 18 92 34 L92 44 L8 44 Z" fill="#a8743f" ' + ol(4) + '/>' +
        '<rect x="42" y="40" width="16" height="14" rx="3" fill="' + BR + '" ' + ol(2.5) + '/><circle cx="50" cy="47" r="2.5" fill="' + O + '"/>' +
        '<path d="M14 60 H86 M14 80 H86" stroke="' + c.m + '" stroke-width="6"/>' + gear(26, 70, 6, 8, BR) + gear(76, 70, 6, 8, BR);
    },
    cards: {
      gen: { name: 'Kettle Boiler', line: 'Bubbles away on a little burner and builds up steam.',
        art: function (c, act) {
          return A.shadow(50, 30) + '<path d="M30 92 L34 80 L66 80 L70 92 Z" fill="' + STD + '" ' + ol(2.5) + '/>' +
            '<path d="M38 80 q4 -6 8 0 q4 -6 8 0 q4 -6 8 0" fill="#ff9a3c" ' + ol(1.8) + '/>' +
            '<path d="M22 74 C18 50 34 36 50 36 C66 36 82 50 78 74 Z" fill="' + c.m + '" ' + ol(3.5) + '/>' +
            '<path d="M76 60 C88 56 92 44 96 36" fill="none" ' + ol(7) + '/><path d="M76 60 C88 56 92 44 96 36" fill="none" stroke="' + c.m + '" stroke-width="3" stroke-linecap="round"/>' +
            '<path d="M24 52 C12 50 10 66 22 68" fill="none" ' + ol(5) + '/>' +
            '<rect x="42" y="28" width="16" height="9" rx="3" fill="' + c.d + '" ' + ol(2.5) + '/>' +
            '<path d="M28 60 C34 48 44 44 52 44" fill="none" stroke="' + c.l + '" stroke-width="5" stroke-linecap="round"/>' +
            eye(44, 60, 5, 1, 0) + eye(58, 60, 5, 1, 0) + A.smile(51, 67, 4) +
            (act ? '<path d="M96 30 C90 22 98 14 94 6 M88 26 C84 18 90 12 88 6" fill="none" stroke="#f4f6fa" stroke-width="5" stroke-linecap="round"/>' +
              '<circle cx="50" cy="20" r="8" fill="#f4f6fa" ' + ol(2) + '/><circle cx="60" cy="12" r="6" fill="#f4f6fa" ' + ol(2) + '/>' : '');
        } },
      wall: { name: 'Anvil Block', line: 'A solid iron anvil. Takes a long time to dent.',
        art: function (c) {
          return A.shadow(50, 36) + '<path d="M26 92 L32 74 L68 74 L74 92 Z" fill="#5a6370" ' + ol(3) + '/>' +
            '<path d="M38 74 L40 56 L60 56 L62 74 Z" fill="#6b7785" ' + ol(3) + '/>' +
            '<path d="M8 40 C8 32 14 30 22 30 L84 30 C90 30 94 34 94 40 L94 56 L20 56 C14 56 8 52 8 46 Z" fill="#7c8896" ' + ol(3.5) + '/>' +
            '<path d="M8 40 C2 40 0 36 4 34 L8 34" fill="#7c8896" ' + ol(2.5) + '/>' +
            '<path d="M22 36 L86 36" stroke="#a9b3bf" stroke-width="4" stroke-linecap="round"/>' +
            '<path d="M44 46 q5 -4 10 0 M60 46 q5 -4 10 0" fill="none" ' + ol(2.5) + '/>' + '<rect x="40" y="64" width="20" height="5" rx="2" fill="' + c.m + '"/>';
        } },
      shooter: { name: 'Cork Cannon', line: 'Pops corks down the row with a satisfying thunk.',
        art: function (c, act) {
          var bx = act ? -4 : 0;
          return A.shadow(48, 30) + '<path d="M22 92 L30 70 L58 70 L66 92 Z" fill="#8a5a3c" ' + ol(3) + '/>' + gear(44, 80, 7, 8, BR) +
            '<g transform="translate(' + bx + ' 0)"><path d="M24 56 C24 44 34 40 44 40 L80 40 L84 36 L90 36 L90 64 L84 64 L80 60 L44 62 C34 62 24 66 24 56 Z" fill="' + c.m + '" ' + ol(3.5) + '/>' +
            '<path d="M44 46 L78 46" stroke="' + c.l + '" stroke-width="4" stroke-linecap="round"/>' + rivets([[50, 56], [60, 56], [70, 56]]) +
            eye(38, 50, 5.5, 2, 0) + '</g>' + key(22, 52, 0.8) +
            (act ? '<rect x="90" y="44" width="10" height="12" rx="3" fill="#e3b77a" ' + ol(2) + '/>' : '<rect x="86" y="44" width="6" height="12" rx="2" fill="#e3b77a" ' + ol(2) + '/>');
        } },
      guard: { name: 'Jack-in-the-Box', line: 'Springs out and punches anything that gets close.',
        art: function (c, act) {
          var box = '<rect x="22" y="60" width="44" height="32" rx="3" fill="' + c.m + '" ' + ol(3.5) + '/><path d="M22 70 H66" stroke="' + c.d + '" stroke-width="3"/>' +
            '<path d="M38 66 l6 -4 l6 4 l-6 4 z M30 82 l4 -3 l4 3 l-4 3 z M52 82 l4 -3 l4 3 l-4 3 z" fill="' + c.a + '" ' + ol(1.5) + '/>' + key(22, 78, 0.8);
          if (!act) return A.shadow(46, 28) + box + '<path d="M20 60 L44 50 L68 60" fill="' + c.l + '" ' + ol(3) + '/>' + '<path d="M44 52 l0 -6" ' + ol(2) + '/><circle cx="44" cy="46" r="3" fill="' + c.a + '" ' + ol(1.6) + '/>';
          return A.shadow(46, 28) + box + '<path d="M66 60 L84 44" fill="' + c.l + '" ' + ol(3) + '/>' +
            '<path d="M44 60 l-8 -6 l14 -4 l-12 -6 l14 -4 l-12 -6" fill="none" ' + ol(3) + '/>' +
            '<circle cx="46" cy="26" r="12" fill="#fff2dc" ' + ol(3) + '/><path d="M34 22 L46 8 L58 22 Z" fill="' + c.a + '" ' + ol(2.5) + '/>' +
            eye(44, 26, 3.5, 1, 0) + eye(52, 26, 3.5, 1, 0) + A.grin(49, 32, 4) +
            '<path d="M56 34 L80 30" ' + ol(6) + '/><path d="M56 34 L80 30" stroke="' + c.l + '" stroke-width="2.5"/>' +
            '<circle cx="86" cy="30" r="9" fill="#ff4d4d" ' + ol(3) + '/><path d="M82 26 q3 -3 6 0" fill="none" stroke="#fff" stroke-width="2"/>';
        } },
      lobber: { name: 'Bellows Mortar', line: 'Puffs clouds of soot that gum up the gears. Anything hit moves at half speed.',
        art: function (c, act) {
          var squeeze = act ? 6 : 0;
          return A.shadow(50, 34) + '<rect x="20" y="78" width="60" height="14" rx="3" fill="#8a5a3c" ' + ol(3) + '/>' + gear(30, 85, 5, 6, BR) + gear(70, 85, 5, 6, BR) +
            '<path d="M24 76 L46 ' + (54 + squeeze) + ' L46 ' + (76) + ' Z" fill="' + c.d + '" ' + ol(2.5) + '/>' +
            '<path d="M24 76 C18 ' + (60 + squeeze) + ' 30 ' + (44 + squeeze) + ' 46 ' + (48 + squeeze) + ' C58 50 62 60 60 70 L46 76 Z" fill="' + c.m + '" ' + ol(3) + '/>' +
            '<path d="M30 70 C30 62 38 ' + (56 + squeeze) + ' 46 ' + (58 + squeeze) + '" fill="none" stroke="' + c.l + '" stroke-width="3" stroke-linecap="round"/>' +
            '<path d="M58 62 L84 40 L90 46 L62 70 Z" fill="' + ST + '" ' + ol(3) + '/>' +
            eye(40, 66, 4.5, 1, 0) + eye(50, 66, 4.5, 1, 0) +
            (act ? '<circle cx="90" cy="34" r="8" fill="#4a4a52" ' + ol(2) + '/><circle cx="96" cy="26" r="5" fill="#6a6a72" ' + ol(1.6) + '/>' : '');
        } },
      mine: { name: 'Mousetrap', line: 'Once it is set, it snaps hard on the first toy that steps on it.',
        art: function (c, act) {
          var base = '<path d="M14 82 L86 82 L90 90 L10 90 Z" fill="#d9a86a" ' + ol(3) + '/><path d="M20 86 H80" stroke="#b98a4a" stroke-width="2"/>';
          if (!act) return base + '<path d="M28 82 L72 82" ' + ol(3) + '/><path d="M60 70 h8 l-8 8 h8" fill="none" stroke="#7a5a30" stroke-width="2.5" stroke-linejoin="round"/>';
          return base + '<path d="M28 80 L28 60 L72 60 L72 80" fill="none" stroke="' + ST + '" stroke-width="4"/><path d="M28 80 L28 60 L72 60 L72 80" fill="none" ' + ol(1.5) + '/>' +
            '<circle cx="50" cy="80" r="5" fill="' + c.m + '" ' + ol(2) + '/><path d="M44 78 l-6 -8 M56 78 l6 -8" ' + ol(2) + '/>' +
            '<rect x="56" y="76" width="16" height="6" rx="2" fill="#ffd166" ' + ol(2) + '/>';
        } },
      runner: { name: 'Wind-up Mouse', line: 'Cheap and quick. Zips across the bench on tiny wheels.',
        art: function (c, act) {
          return A.shadow(50, 30) + '<path d="M18 70 C6 72 4 60 10 56" fill="none" ' + ol(3) + '/>' +
            '<path d="M18 80 C14 60 34 48 56 52 C74 56 84 66 86 76 L18 80 Z" fill="' + ST + '" ' + ol(3) + '/>' +
            '<path d="M24 74 C30 62 44 58 56 60" fill="none" stroke="#e1e7ee" stroke-width="4" stroke-linecap="round"/>' +
            '<circle cx="58" cy="50" r="9" fill="' + c.l + '" ' + ol(2.5) + '/>' + eye(72, 66, 4.5, 1.5, 0) +
            '<circle cx="88" cy="76" r="3.5" fill="' + c.m + '" ' + ol(2) + '/>' + key(28, 56, 0.9) +
            '<circle cx="34" cy="84" r="6" fill="' + c.m + '" ' + ol(2.5) + '/><circle cx="66" cy="84" r="6" fill="' + c.m + '" ' + ol(2.5) + '/>' +
            '<path d="M86 80 l8 4 M86 78 l9 -2" ' + ol(1.5) + '/>';
        } },
      grunt: { name: 'Tin Soldier', line: 'Marches steadily and jabs with its bayonet.',
        art: function (c, act) {
          var gx = act ? 8 : 0;
          return A.shadow(50, 26) + '<rect x="38" y="72" width="8" height="18" fill="' + O + '"/><rect x="52" y="72" width="8" height="18" fill="' + O + '"/>' +
            '<rect x="36" y="44" width="28" height="30" rx="4" fill="' + c.m + '" ' + ol(3) + '/>' +
            '<path d="M36 52 L64 64 M64 52 L36 64" stroke="#fff" stroke-width="3"/>' + rivets([[50, 48], [50, 70]]) +
            '<rect x="38" y="20" width="24" height="24" rx="10" fill="#f5d7b8" ' + ol(3) + '/>' +
            '<path d="M36 24 C36 4 64 4 64 24 Z" fill="' + O + '"/><rect x="34" y="22" width="32" height="5" rx="2" fill="' + BR + '" ' + ol(1.8) + '/>' +
            '<circle cx="62" cy="10" r="4" fill="' + c.a + '" ' + ol(1.6) + '/>' +
            eye(48, 32, 3.5, 1, 0) + eye(57, 32, 3.5, 1, 0) + '<path d="M50 40 h8" ' + ol(2) + '/>' +
            '<path d="M' + (56 + gx) + ' 60 L' + (96 + gx) + ' 46" ' + ol(5) + '/><path d="M' + (56 + gx) + ' 60 L' + (96 + gx) + ' 46" stroke="#8a5a3c" stroke-width="2" stroke-linecap="round"/>' +
            '<path d="M' + (94 + gx) + ' 47 L' + (100 + gx) + ' 44" stroke="' + ST + '" stroke-width="3"/>' + key(36, 58, 0.8);
        } },
      brute: { name: 'Steam Tractor', line: 'A clanking iron tractor. Slow, heavy and it crushes defences.',
        art: function (c, act) {
          return A.shadow(50, 42) + '<path d="M16 72 L16 46 L50 46 L54 30 L76 30 L78 46 L90 52 L90 72 Z" fill="' + c.m + '" ' + ol(3.5) + '/>' +
            '<rect x="58" y="34" width="14" height="10" rx="2" fill="#bfe9ff" ' + ol(2) + '/>' +
            '<path d="M22 54 L48 54" stroke="' + c.l + '" stroke-width="4" stroke-linecap="round"/>' +
            '<rect x="24" y="22" width="8" height="24" fill="' + STD + '" ' + ol(2.5) + '/>' +
            (act ? '<circle cx="28" cy="12" r="8" fill="#f4f6fa" ' + ol(2) + '/><circle cx="18" cy="6" r="5" fill="#f4f6fa" ' + ol(1.6) + '/>' : '<circle cx="28" cy="14" r="5" fill="#f4f6fa" ' + ol(1.6) + '/>') +
            gear(32, 78, 14, 10, STD) + gear(74, 82, 9, 8, STD) +
            '<path d="M90 56 L98 56 L98 70 L90 72" fill="' + ST + '" ' + ol(2.5) + '/>' +
            eye(80, 58, 4, 1.5, 0) + A.brow(76, 52, 84, 54) + rivets([[20, 50], [20, 66], [86, 64]]);
        } },
      ranged: { name: 'Pop-gun Robot', line: 'Stops at a distance and pops pellets at whatever is ahead.',
        art: function (c, act) {
          return A.shadow(50, 26) + '<rect x="36" y="70" width="8" height="20" fill="' + STD + '" ' + ol(2) + '/><rect x="52" y="70" width="8" height="20" fill="' + STD + '" ' + ol(2) + '/>' +
            '<rect x="30" y="42" width="36" height="30" rx="4" fill="' + ST + '" ' + ol(3) + '/>' +
            '<rect x="38" y="50" width="20" height="12" rx="2" fill="' + c.m + '" ' + ol(2) + '/>' +
            '<rect x="34" y="16" width="30" height="24" rx="5" fill="' + ST + '" ' + ol(3) + '/>' +
            '<rect x="40" y="22" width="20" height="10" rx="4" fill="#2b2233"/><circle cx="46" cy="27" r="3" fill="' + c.a + '"/><circle cx="55" cy="27" r="3" fill="' + c.a + '"/>' +
            '<path d="M49 16 L49 8" ' + ol(2) + '/><circle cx="49" cy="7" r="3" fill="#ff4d4d" ' + ol(1.5) + '/>' +
            '<rect x="60" y="50" width="' + (act ? 30 : 26) + '" height="8" rx="3" fill="' + c.d + '" ' + ol(2.5) + '/>' + (act ? '<circle cx="96" cy="54" r="4" fill="#ffe066" ' + ol(1.6) + '/>' : '') +
            key(32, 56, 0.8);
        } },
      hopper: { name: 'Pogo Bot', line: 'Bounces clean over the first thing in the way, then bounces on.',
        art: function (c, act) {
          var sq = act ? 0 : 6;
          return A.shadow(50, 20) + '<path d="M50 92 L50 ' + (60 + sq) + '" ' + ol(5) + '/>' +
            '<path d="M44 ' + (84) + ' l12 -4 l-12 -4 l12 -4 l-12 -4" fill="none" stroke="' + ST + '" stroke-width="3"/>' +
            '<path d="M34 ' + (62 + sq) + ' L66 ' + (62 + sq) + '" ' + ol(5) + '/>' +
            '<circle cx="50" cy="' + (40 + sq) + '" r="20" fill="' + c.m + '" ' + ol(3.5) + '/>' +
            '<path d="M36 ' + (34 + sq) + ' C40 ' + (24 + sq) + ' 52 ' + (22 + sq) + ' 58 ' + (26 + sq) + '" fill="none" stroke="' + c.l + '" stroke-width="4" stroke-linecap="round"/>' +
            eye(52, 40 + sq, 6, 2, 0) + A.grin(56, 50 + sq, 5) + gear(30, 30 + sq, 5, 6, BR);
        } },
      bomber: { name: 'Overwound Toy', line: 'Wound far too tight. Bursts in a shower of springs on the first thing it meets.',
        art: function (c, act) {
          // A round tin drum toy, wound so tight its springs are poking out of the lid.
          var wob = act ? 'rotate(-7 50 62)' : '';
          var spring = function (x, y, h, lean) { var d = 'M' + x + ' ' + y; for (var i = 0; i < 4; i++) d += ' q' + (6 + lean) + ' ' + (-h / 8) + ' 0 ' + (-h / 4) + ' q' + (-6 + lean) + ' ' + (-h / 8) + ' 0 ' + (-h / 4); return d; };
          var sp = act ? [spring(40, 40, 30, -2), spring(52, 38, 36, 1), spring(63, 41, 28, 3)] : [spring(46, 40, 12, -1), spring(57, 40, 10, 1)];
          return A.shadow(50, 26) + '<g transform="' + wob + '">' +
            sp.map(function (d) { return '<path d="' + d + '" fill="none" ' + ol(4.5) + '/><path d="' + d + '" fill="none" stroke="#d9dde6" stroke-width="2"/>'; }).join('') +
            '<path d="M38 86 L36 92 M62 86 L64 92" ' + ol(4) + '/>' +
            '<ellipse cx="50" cy="64" rx="25" ry="24" fill="' + c.m + '" ' + ol(3.5) + '/>' +
            '<path d="M26 58 Q50 66 74 58" stroke="' + c.a + '" stroke-width="4" fill="none"/>' +
            '<path d="M27 72 Q50 80 73 72" stroke="' + c.a + '" stroke-width="4" fill="none"/>' +
            '<ellipse cx="50" cy="42" rx="17" ry="5" fill="' + c.d + '" ' + ol(2.5) + '/>' +
            A.shine(36, 54, 6, 3) +
            (act ? eye(44, 62, 5.5, 0, -1) + eye(57, 62, 5.5, 0, -1) + '<ellipse cx="51" cy="75" rx="4" ry="5" fill="#7a2230" ' + ol(1.8) + '/>'
                 : eye(44, 62, 5, 1.5, 0.5, c.l) + eye(57, 62, 5, 1.5, 0.5, c.l) + '<path d="M45 74 q3 -3 6 0 q3 3 6 0" fill="none" ' + ol(2.2) + '/>') +
            '<path d="M70 50 q4 4 0 8 q-4 -4 0 -8 Z" fill="#8fd3ff" ' + ol(1.6) + '/>' + '</g>' +
            key(26, 64, 1.15) +
            (act ? '<path d="M80 36 l7 -7 M84 50 l11 0 M76 26 l3 -10 M20 34 l-6 -6" stroke="#ff4d4d" stroke-width="3" stroke-linecap="round"/>' : '');
        } },
    },
  });
})(ART);
