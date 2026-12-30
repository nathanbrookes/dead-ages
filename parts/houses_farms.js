// houses_farms.js — HOUSE and FARM art for all four eras (Dead Ages).
// Recipes: house_0..house_3, farm_0..farm_3 (all 2x2).
// Buffer colours are inverted: '#fff' = INK (dark on screen), '#000' = PAPER.
// Style: lit (+v) faces are paper with a few deliberate ink features, shadow (+u) faces are ink with paper
// details, roofs are dark. No mid-tone dithers. Every house is long along u so the lit facade is the wide face,
// features are few and big (windows >= 2x3px), and every repeated mark is >= 3px apart so nothing merges.
var PART_RECIPES = Object.assign(window.PART_RECIPES || {}, (function () {
  const R = Math.round, INK = '#fff', PAP = '#000';

  // ---------------------------------------------------------------- patterns (prefixed hf_)
  PATC.hf_roller = mkPat((i, j) => j % 3 === 0);                                       // roller door slats
  PATC.hf_brickL = mkPat((i, j) => j % 4 === 3 && (i + ((j >> 2) & 1) * 3) % 6 !== 0);  // airy brick: courses broken at the joints
  PATC.hf_slateN = mkPat((i, j) => !(j % 4 === 3 && (i + ((j >> 2) & 1) * 3) % 6 !== 0)); // dark slate, paper courses every 4px

  // ---------------------------------------------------------------- helpers
  const fine = S => S.k >= 0.9;
  const K = S => Math.max(1, 0.85 / S.k);   // spread repeated marks apart when rendered small (menu icons)
  // hand-pixelled sprite anchored bottom-centre at P(u,v,z). '#' ink, 'o' paper, '.' clear; ink gets a paper halo.
  function spr(S, u, v, z, rows, halo = true) {
    const a = S.P(u, v, z), k = S.k, w = rows[0].length, h = rows.length, X = a[0] - (w >> 1) * k, Y = a[1] - h * k, s = Math.max(1, Math.ceil(k));
    const at = (i, j, c) => { S.x.fillStyle = c; S.x.fillRect(R(X + i * k), R(Y + j * k), s, s); };
    if (halo) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (rows[j][i] === '#')
      for (const [di, dj] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const c = (rows[j + dj] || '')[i + di]; if (c === undefined || c === '.') at(i + di, j + dj, PAP); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = rows[j][i]; if (c === '#') at(i, j, INK); else if (c === 'o') at(i, j, PAP); }
  }
  // outline-free rectangles on the lit (+v) and shadow (+u) faces
  function fl(S, u0, u1, z0, z1, v, pk) { S.poly([[u0, v, z0], [u1, v, z0], [u1, v, z1], [u0, v, z1]], pk, false); }
  function fr(S, v0, v1, z0, z1, u, pk) { S.poly([[u, v0, z0], [u, v1, z0], [u, v1, z1], [u, v0, z1]], pk, false); }
  function vl(S, u, v, z0, z1, ink = true) { S.lineF([u, v, z0], [u, v, z1], ink); }
  function hl(S, u0, u1, v, z, ink = true) { S.lineF([u0, v, z], [u1, v, z], ink); }
  function hr(S, v0, v1, u, z, ink = true) { S.lineF([u, v0, z], [u, v1, z], ink); }
  // lit-face window: black pane with paper glazing bar(s)
  function win(S, u0, u1, z0, z1, v, bar = 'v') {
    fl(S, u0, u1, z0, z1, v, 'b16');
    if (!fine(S)) return;
    if (bar === 'v' || bar === '+') vl(S, (u0 + u1) / 2, v, z0 + 1, z1 - 1, false);
    if (bar === 'h' || bar === '+') hl(S, u0 + 0.02, u1 - 0.02, v, (z0 + z1) / 2 + (bar === '+' ? 1 : 0), false);
  }
  // shadow-face window: paper pane (glass catching the sky) with an ink bar
  function winN(S, v0, v1, z0, z1, u, bar = 'v') {
    fr(S, v0, v1, z0, z1, u, 'b0');
    if (!fine(S)) return;
    if (bar === 'v' || bar === '+') S.lineF([u, (v0 + v1) / 2, z0], [u, (v0 + v1) / 2, z1 - 0.5]);
    if (bar === 'h' || bar === '+') hr(S, v0, v1, u, (z0 + z1) / 2);
  }
  // screen-space ring centred on P(u,v,z); radius px at k=1; optional spokes; fill = PAP or INK
  function wheel(S, u, v, z, r, spokes = 0, fill = PAP) {
    const a = S.P(u, v, z), rr = Math.max(1.5, r * S.k), x = S.x;
    x.fillStyle = fill; x.beginPath(); x.arc(a[0], a[1], rr, 0, 7); x.fill();
    x.fillStyle = INK; const n = Math.ceil(rr * 8);
    for (let i = 0; i < n; i++) { const t = i / n * 6.2832; x.fillRect(R(a[0] + Math.cos(t) * rr - 0.5), R(a[1] + Math.sin(t) * rr - 0.5), 1, 1); }
    if (spokes && fine(S)) for (let i = 0; i < spokes; i++) { const t = i / spokes * 3.1416; L(a[0] - Math.cos(t) * rr, a[1] - Math.sin(t) * rr, a[0] + Math.cos(t) * rr, a[1] + Math.sin(t) * rr, x); }
  }
  // capped chimney stack: paper lit face, ink shadow face and top
  function stack(S, u, v, su, sv, z0, z1, lit = 'b0') {
    S.box(u, v, u + su, v + sv, z0, z1, { top: 'b16', left: lit, right: 'b16' });
    S.box(u - 0.04, v - 0.04, u + su + 0.04, v + sv + 0.04, z1, z1 + 1.5, { top: 'b16', left: 'b0', right: 'b16' });
  }
  // a row of crop glyphs along u at v (bottom-centre anchored, no halo); at small k only single dots, further apart
  function crops(S, v, u0, u1, step, rows) {
    if (!fine(S)) { S.x.fillStyle = INK; for (let u = u0; u < u1; u += step * 1.6 * K(S)) { const a = S.P(u, v, 0); S.x.fillRect(R(a[0]), R(a[1]) - 1, 1, 1); } return; }
    for (let u = u0; u < u1; u += step) spr(S, u, v, 0, rows, false);
  }
  // fence along the two back edges: posts every `step`, rails at heights `rails`
  function backFence(S, step, rails, h, from = 0.06) {
    for (let a = 0.06; a < 1.97; a += step * K(S)) { if (a >= from) vl(S, a, 0.06, 0, h); if (a > 0.07 && a >= from) vl(S, 0.06, a, 0, h); }
    for (const z of rails) { S.lineF([from, 0.06, z], [1.96, 0.06, z]); S.lineF([0.06, from, z], [0.06, 1.96, z]); }
  }

  // ================================================================ HOUSES
  const BARREL = ['.###.', '#ooo#', '#####', '#ooo#', '#####', '.###.'];

  // house_0 — MEDIEVAL 1347 long cottage: whitewashed daub between dark oak timbers, deep dark thatch with a
  // paper eave and verge, stone chimney, woodpile, chopping block, water barrel
  const house_0 = {
    w: 2, h: 2, maxZ: 34, top: 21, smoke: [[0.6, 1.1, 30]], draw: S => {
      const u0 = 0.32, u1 = 1.68, v0 = 0.74, v1 = 1.46, H = 10;
      S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
      // lit wall: timber frame — two posts, sill rails, corner braces; door in the middle bay, a window in each end bay
      hl(S, u0, u1, v1, 1);                                                        // sole plate
      for (const u of [0.8, 1.2]) vl(S, u, v1, 0, H);
      hl(S, u0, 0.8, v1, 4); hl(S, 1.2, u1, v1, 4);
      S.lineF([u0 + 0.03, v1, H - 0.5], [0.42, v1, 4]); S.lineF([u1 - 0.03, v1, H - 0.5], [1.58, v1, 4]);
      win(S, 0.52, 0.7, 5.5, 8.5, v1, 'v'); win(S, 1.3, 1.48, 5.5, 8.5, v1, 'v');
      fl(S, 0.89, 1.11, 1, 8, v1, 'b16');                                        // plank door
      // shadow end wall: paper timbers and one lit window
      vl(S, u1, 1.1, 1, H, false); hr(S, v0, v1, u1, 4, false);
      winN(S, 0.82, 1.0, 5.5, 8.5, u1, 'v');
      // thatch: ridge along u, overhanging, solid dark; paper eave roll, ridge roll and gable verge show its thickness
      const g0 = u0 - 0.12, g1 = u1 + 0.12, gv0 = v0 - 0.16, gv1 = v1 + 0.16, rh = 12, vm = (gv0 + gv1) / 2, Z = H - 0.5;
      S.gableU(g0, gv0, g1, gv1, Z, rh, { back: 'b16', roof: 'b16', end: 'b16' });
      S.lineF([g0 + 0.06, gv1 - 0.04, Z + 1.2], [g1 - 0.06, gv1 - 0.04, Z + 1.2], false);
      S.lineF([g0 + 0.06, vm + 0.05, Z + rh - 1.2], [g1 - 0.06, vm + 0.05, Z + rh - 1.2], false);
      if (fine(S)) for (let u = g0 + 0.22; u < g1 - 0.1; u += 0.28) { const p = S.P(u, vm + 0.05, Z + rh - 1.2); S.x.fillStyle = INK; S.x.fillRect(R(p[0]), R(p[1]), 1, 1); }
      S.lineF([g1, gv0 + 0.1, Z + 1.4], [g1, vm, Z + rh - 1.5], false); S.lineF([g1, vm, Z + rh - 1.5], [g1, gv1 - 0.1, Z + 1.4], false);
      fr(S, vm - 0.08, vm + 0.08, Z + 3, Z + 6, g1, 'b0');                     // loft hatch
      // stone chimney rising through the ridge
      stack(S, 0.5, vm - 0.11, 0.2, 0.2, Z + 7, Z + rh + 6);
      if (fine(S)) hl(S, 0.5, 0.7, vm + 0.09, Z + rh + 2.5);
      // woodpile at the left end (ink log ends), chopping block + axe, barrel by the door
      S.box(0.04, 1.04, 0.26, 1.62, 0, 4.5, { top: 'b0', left: 'b0', right: 'b16' });
      if (fine(S)) for (const [uu, z] of [[0.1, 1.6], [0.2, 1.6], [0.15, 3.5]]) { const a = S.P(uu, 1.62, z); S.x.fillStyle = INK; S.x.fillRect(R(a[0]) - 1, R(a[1]) - 1, 2, 2); }
      spr(S, 0.4, 1.88, 0, ['...#', '..#.', '##..', '##..']);
      spr(S, 1.5, 1.8, 0, BARREL);
    }
  };

  // house_1 — RENAISSANCE 1520 town house: plaster palazzo front with a three-arch ground floor, string course,
  // pedimented cross-windows, ink quoins, cornice, hipped tile roof, pedimented dormer, twin chimneys, bay tree
  const house_1 = {
    w: 2, h: 2, maxZ: 48, top: 33, smoke: [[0.58, 1.05, 42], [1.5, 1.05, 42]], draw: S => {
      const u0 = 0.26, u1 = 1.74, v0 = 0.6, v1 = 1.5, H = 21;
      S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
      const C = [0.69, 1.05, 1.41];                                               // bay centres
      // ground floor arcade: three round-headed openings, the middle one the door
      for (const c of C) S.poly([[c - 0.11, v1, 0], [c + 0.11, v1, 0], [c + 0.11, v1, 5.6], [c + 0.05, v1, 7.4], [c - 0.05, v1, 7.4], [c - 0.11, v1, 5.6]], 'b16', false);
      if (fine(S)) for (const c of [C[0], C[2]]) hl(S, c - 0.11, c + 0.11, v1, 3, false);   // low balustrade in the side arches
      // string course
      S.box(u0 - 0.04, v0 - 0.04, u1 + 0.04, v1 + 0.04, 9.4, 11, { top: 'b0', left: 'b0', right: 'b0' });
      // piano nobile: cross-windows under little pediments
      for (const c of C) {
        win(S, c - 0.09, c + 0.09, 12.5, 18, v1, '+');
        S.lineF([c - 0.13, v1, 19], [c, v1, 20.4]); S.lineF([c, v1, 20.4], [c + 0.13, v1, 19]);
      }
      // quoins: ink blocks up the lit corner, paper blocks on the dark corner
      for (let i = 0, z = 1; z < H - 1; z += 3, i++) {
        if (z > 8.5 && z < 11) continue;
        fl(S, u0, u0 + (i % 2 ? 0.09 : 0.16), z, z + 2, v1, 'b16'); fr(S, v1 - (i % 2 ? 0.09 : 0.16), v1, z, z + 2, u1, 'b0');
      }
      // shadow side: paper windows
      winN(S, 0.82, 1.0, 12.5, 18, u1, '+'); winN(S, 1.1, 1.28, 12.5, 18, u1, '+'); winN(S, 0.96, 1.14, 2.5, 7, u1, 'v');
      // cornice
      S.box(u0 - 0.07, v0 - 0.07, u1 + 0.07, v1 + 0.07, H, H + 2, { top: 'b0', left: 'b0', right: 'b0' });
      // hipped tile roof: dark slopes with paper tile courses on the front, paper hips and ridge
      const ru0 = u0 - 0.07, ru1 = u1 + 0.07, rv0 = v0 - 0.07, rv1 = v1 + 0.07, rz = H + 2, rh = 10, d = 0.38, vm = (rv0 + rv1) / 2;
      const A = [ru0 + d, vm, rz + rh], B = [ru1 - d, vm, rz + rh];
      S.poly([[ru0, rv0, rz], [ru1, rv0, rz], B, A], 'b16');
      S.poly([[ru0, rv1, rz], [ru1, rv1, rz], B, A], 'hf_slateN');
      S.poly([[ru1, rv0, rz], [ru1, rv1, rz], B], 'b16');
      S.lineF(B, [ru1, rv1, rz], false); S.lineF(A, [ru0, rv1, rz], false); S.lineF(A, B, false);
      // twin chimneys at the ends of the ridge
      stack(S, 0.49, vm - 0.09, 0.18, 0.18, rz + 5, rz + 16); stack(S, 1.41, vm - 0.09, 0.18, 0.18, rz + 5, rz + 16);
      // pedimented dormer on the front slope
      const sl = vv => rz + rh * (rv1 - vv) / (rv1 - vm), df = 1.38, zb = sl(df), zt = zb + 4.5, pr = zt + 3;
      S.poly([[0.89, df, zb], [1.21, df, zb], [1.21, df, zt], [0.89, df, zt]], 'b0');
      win(S, 0.97, 1.13, zb + 0.8, zt - 0.6, df, 'v');
      S.poly([[1.24, df, zt], [1.05, df, pr], [1.05, vm + 0.08, pr], [1.24, vm + 0.08, zt]], 'b16');
      S.poly([[0.86, df, zt], [1.24, df, zt], [1.05, df, pr]], 'b0');
      // door step, potted bay tree on the corner
      S.box(0.92, v1, 1.18, v1 + 0.14, 0, 1.4, { top: 'b0', left: 'b0', right: 'b16' });
      spr(S, 1.84, 1.84, 0, ['..###..', '.##o##.', '##o####', '.#####.', '..###..', '...#...', '..###..', '..#o#..', '..###..']);
    }
  };

  // house_2 — INDUSTRIAL 1880 red-brick terrace pair: stone lintels and sills, black sash windows, front doors
  // with fanlights, dark slate roof, a party-wall stack with three pots and an end stack with two, gas lamp
  const house_2 = {
    w: 2, h: 2, maxZ: 44, top: 27, smoke: [[0.95, 1.05, 37], [1.05, 1.05, 37], [1.6, 1.05, 37]], draw: S => {
      const u0 = 0.2, u1 = 1.8, v0 = 0.62, v1 = 1.48, H = 19;
      S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'hf_brickL', right: 'brickN' });
      fl(S, u0, u1, 0, 1.4, v1, 'b16');                                           // blue-brick plinth
      // sash window with a paper stone lintel above and sill below
      const sash = (a, b, z0, z1) => {
        fl(S, a - 0.04, b + 0.04, z1, z1 + 1.3, v1, 'b0'); fl(S, a - 0.04, b + 0.04, z0 - 1.3, z0, v1, 'b0');
        win(S, a, b, z0, z1, v1, 'h');
      };
      const bays = [[0.3, 0.48], [0.64, 0.86], [1.14, 1.36], [1.52, 1.7]];
      // ground floor: door, window | window, door (mirrored pair); doors get a paper fanlight bar
      for (const [a, b] of [bays[0], bays[3]]) { fl(S, a - 0.04, b + 0.04, 1.4, 9.6, v1, 'b0'); fl(S, a, b, 1.4, 8.4, v1, 'b16'); if (fine(S)) hl(S, a, b, v1, 7, false); }
      sash(...bays[1], 3.4, 8.3); sash(...bays[2], 3.4, 8.3);
      // upper floor: four sashes in line with the bays below
      for (const [a, b] of bays) sash(a, b, 12.4, 17);
      vl(S, 1.0, v1, 1.4, H);                                                     // party-wall downpipe
      // shadow end wall: paper sashes
      winN(S, 0.94, 1.14, 12.4, 17, u1, 'h'); winN(S, 0.94, 1.14, 3.4, 8.3, u1, 'h');
      // dark slate roof, ridge along u, brick gable end with a paper verge
      const gv0 = v0 - 0.06, gv1 = v1 + 0.06, vm = (gv0 + gv1) / 2, rh = 8;
      S.gableU(u0 - 0.04, gv0, u1 + 0.04, gv1, H, rh, { back: 'b16', roof: 'hf_slateN', end: 'brickN' });
      S.lineF([u0 - 0.04, vm, H + rh], [u1 + 0.04, vm, H + rh], false);
      S.lineF([u1 + 0.04, gv0 + 0.04, H + 0.6], [u1 + 0.04, vm, H + rh - 0.6], false); S.lineF([u1 + 0.04, vm, H + rh - 0.6], [u1 + 0.04, gv1 - 0.04, H + 0.6], false);
      // chimney stacks with pots
      const stk = (a, b, n) => {
        S.box(a, vm - 0.12, b, vm + 0.12, H + 4, H + 13, { top: 'b16', left: 'hf_brickL', right: 'brickN' });
        S.box(a - 0.03, vm - 0.15, b + 0.03, vm + 0.15, H + 13, H + 14.5, { top: 'b16', left: 'b0', right: 'b16' });
        spr(S, (a + b) / 2, vm, H + 14.5, n === 3 ? ['#.#.#', '#.#.#', '#.#.#'] : ['#.#', '#.#', '#.#']);
      };
      stk(0.88, 1.12, 3); stk(1.48, 1.72, 2);
      // cast-iron gas lamp on the left corner, clear of the facade
      S.post(0.1, 1.9, 0, 15);
      spr(S, 0.1, 1.9, 14, ['..#..', '.###.', '#ooo#', '#ooo#', '.###.', '..#..']);
    }
  };

  // house_3 — MODERN 1985 suburban ranch: flat roof with a deep fascia, roller garage door, picture window,
  // AC unit, satellite dish, TV antenna; a hatchback on the drive, mailbox, shrubs
  const house_3 = {
    w: 2, h: 2, maxZ: 38, top: 14, smoke: [], draw: S => {
      const u0 = 0.16, u1 = 1.84, v0 = 0.3, v1 = 1.08, H = 11;
      // driveway in front of the garage, path to the door
      S.poly([[0.2, v1, 0], [0.88, v1, 0], [0.88, 1.98, 0], [0.2, 1.98, 0]], 'b0');
      S.lineF([1.0, v1, 0], [1.0, 1.98, 0]); S.lineF([1.14, v1, 0], [1.14, 1.98, 0]);
      S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
      // roller garage door, front door, wide picture window with paper mullions
      fl(S, 0.26, 0.82, 0, 8, v1, 'hf_roller'); hl(S, 0.24, 0.84, v1, 8); vl(S, 0.26, v1, 0, 8); vl(S, 0.82, v1, 0, 8);
      fl(S, 0.99, 1.15, 0, 8, v1, 'b16'); if (fine(S)) vl(S, 1.04, v1, 1, 7, false);
      fl(S, 1.26, 1.76, 3, 9, v1, 'b16');
      if (fine(S)) { vl(S, 1.51, v1, 3, 9, false); hl(S, 1.26, 1.76, v1, 7, false); }
      hl(S, 1.24, 1.78, v1, 2.2);
      // shadow side: big paper window + downpipe
      winN(S, 0.46, 0.86, 3.5, 8.5, u1, 'v');
      vl(S, u1, 0.98, 0, H, false);
      // flat roof with a deep fascia
      S.box(u0 - 0.06, v0 - 0.06, u1 + 0.06, v1 + 0.06, H, H + 2.5, { top: 'b0', left: 'b0', right: 'b16' });
      const T = H + 2.5;
      // roof kit: TV antenna, AC unit with fan grille, satellite dish
      vl(S, 0.4, 0.46, T, T + 18);
      for (const [z, w] of [[T + 17, 0.18], [T + 14.5, 0.14], [T + 12, 0.1]]) S.lineF([0.4 - w, 0.46 + w, z], [0.4 + w, 0.46 - w, z]);
      S.box(1.3, 0.44, 1.62, 0.74, T, T + 4, { top: 'b0', left: 'b0', right: 'b16' });
      if (fine(S)) { const c = S.P(1.46, 0.59, T + 4); S.x.fillStyle = INK; S.x.fillRect(R(c[0]) - 2, R(c[1]), 5, 1); S.x.fillRect(R(c[0]), R(c[1]) - 1, 1, 3); }
      if (fine(S)) for (const z of [T + 1.3, T + 2.6]) hl(S, 1.32, 1.6, 0.74, z);
      S.post(0.92, 0.6, T, T + 3);
      spr(S, 0.92, 0.6, T + 3, ['.####..', '#oooo#.', '#ooo#.#', '.###...']);
      // hatchback parked side-on in the drive: paper body, ink side windows, ink wheels
      const cu0 = 0.22, cu1 = 0.86, cv0 = 1.48, cv1 = 1.8;
      S.box(cu0, cv0, cu1, cv1, 1, 4, { top: 'b0', left: 'b0', right: 'b16' });
      S.poly([[0.34, cv1 - 0.03, 4], [0.7, cv1 - 0.03, 4], [0.64, cv1 - 0.03, 6.8], [0.4, cv1 - 0.03, 6.8]], 'b0');
      S.poly([[0.4, cv0 + 0.03, 6.8], [0.64, cv0 + 0.03, 6.8], [0.64, cv1 - 0.03, 6.8], [0.4, cv1 - 0.03, 6.8]], 'b0');
      S.poly([[0.7, cv0 + 0.03, 4], [0.7, cv1 - 0.03, 4], [0.64, cv1 - 0.03, 6.8], [0.64, cv0 + 0.03, 6.8]], 'b16');
      if (fine(S)) { fl(S, 0.42, 0.5, 4.6, 6.2, cv1 - 0.03, 'b16'); fl(S, 0.55, 0.64, 4.6, 6.2, cv1 - 0.03, 'b16'); hl(S, cu0, cu1, cv1, 2.6); }
      for (const wu of [0.36, 0.72]) { const a = S.P(wu, cv1, 1); S.x.fillStyle = PAP; S.x.fillRect(R(a[0]) - 2, R(a[1]) - 2, 4, 4); S.x.fillStyle = INK; S.x.fillRect(R(a[0]) - 1, R(a[1]) - 1, 2, 2); }
      // mailbox + shrubs on the lawn
      S.post(1.62, 1.9, 0, 4.5);
      S.box(1.54, 1.84, 1.7, 1.96, 4.5, 7, { top: 'b0', left: 'b0', right: 'b16' });
      spr(S, 1.36, 1.3, 0, ['..###..', '.#o#o#.', '#o#####', '.#####.']);
      spr(S, 1.74, 1.3, 0, ['.###.', '#o###', '.###.']);
    }
  };

  // ================================================================ FARMS (walkable: flat field, tall props only at the back corner)
  const WHEAT = ['#.#', '.#.', '.#.'], SPROUT = ['#.#', '.#.'], CABB = ['.#.', '###'], STOOK = ['.#.', '###', '#.#'];

  // farm_0 — MEDIEVAL 1347 open strip field: three strips farmed differently, split by grass balks,
  // wattle hurdles on the back edges, scarecrow with a crow at the back corner
  const farm_0 = {
    w: 2, h: 2, maxZ: 22, top: 3, smoke: [], draw: S => {
      S.ground('b0');
      // wattle hurdles: posts + woven top rail (zigzag)
      backFence(S, 0.3, [3], 4, 0.06);
      if (fine(S)) for (let a = 0.16; a < 1.9; a += 0.15) { const z = (R(a / 0.15) % 2) ? 1.5 : 2.3; S.lineF([a, 0.06, z], [a + 0.15, 0.06, 3.8 - z]); S.lineF([0.06, a, z], [0.06, a + 0.15, 3.8 - z]); }
      // balks between strips (pairs of lines = grass path)
      for (const bv of [0.78, 1.38]) { S.lineF([0.12, bv - 0.04, 0], [1.94, bv - 0.04, 0]); S.lineF([0.12, bv + 0.04, 0], [1.94, bv + 0.04, 0]); }
      // strip 1: ripe wheat (beside the scarecrow)
      for (const v of [0.4, 0.66]) crops(S, v, v < 0.5 ? 0.86 : 0.7, 1.92, 0.3, WHEAT);
      // strip 2: freshly ploughed, furrows across the strip
      for (let u = 0.26; u < 1.94; u += 0.34 * K(S)) S.lineF([u, 0.88, 0], [u, 1.28, 0]);
      // strip 3: young sprouts
      for (const v of [1.56, 1.84]) crops(S, v, v < 1.7 ? 0.3 : 0.45, 1.9, 0.3, SPROUT);
      // scarecrow
      spr(S, 0.44, 0.44, 0, [
        '....###....',
        '..#######..',
        '...#ooo#...',
        '...#o#o#...',
        '...#ooo#.#.',
        '###########',
        '#.#######.#',
        '..##o#o##..',
        '..#######..',
        '..#.#.#.#..',
        '.....#.....',
        '.....#.....',
        '.....#.....',
        '.....#.....',
        '....###....']);
    }
  };

  // farm_1 — RENAISSANCE 1520 enclosed field: post-and-rail fence, post mill at the back corner,
  // haystacks on the back edges, neat rows of sheaves and cabbages
  const farm_1 = {
    w: 2, h: 2, maxZ: 40, top: 3, smoke: [], draw: S => {
      S.ground('b0');
      backFence(S, 0.38, [2, 4.2], 5.2, 0.7);
      // post mill: trestle, weatherboarded buck, gable roof
      const mu = 0.42, mv = 0.42;
      S.lineF([mu - 0.28, mv, 0], [mu, mv, 9]); S.lineF([mu, mv + 0.28, 0], [mu, mv, 9]); S.lineF([mu + 0.28, mv, 0], [mu, mv, 9]);
      vl(S, mu, mv, 0, 10);
      S.box(mu - 0.17, mv - 0.17, mu + 0.17, mv + 0.17, 10, 22, { top: 'b0', left: 'b0', right: 'planksN' });
      if (fine(S)) { for (const z of [13, 16, 19]) hl(S, mu - 0.17, mu + 0.17, mv + 0.17, z); }
      S.gableV(mu - 0.2, mv - 0.2, mu + 0.2, mv + 0.2, 22, 6, { back: 'b16', roof: 'b16', end: 'b0' });
      // lattice sails (screen-space X): ink stocks, paper sail cloth framed in ink
      {
        const h = S.P(mu, mv + 0.2, 18), x = S.x, k = S.k, s = Math.max(1, Math.ceil(k)), cx = h[0], cy = h[1];
        const px = (i, j, c) => { x.fillStyle = c; x.fillRect(R(cx + i * k), R(cy + j * k), s, s); };
        for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
          const sx = -dy;
          for (let t = 1; t <= 12; t++) for (let o = -1; o <= 4; o++) if (o <= 0 || t >= 4) px(t * dx + o * sx, t * dy, PAP);
          for (let t = 1; t <= 11; t++) {
            px(t * dx, t * dy, INK);
            if (t >= 4) for (let o = 1; o <= 3; o++) px(t * dx + o * sx, t * dy, (o === 3 || t === 4 || t === 11 || t % 3 === 1) ? INK : PAP);
          }
        }
        px(0, 0, INK); px(-1, 0, INK); px(1, 0, INK); px(0, -1, INK); px(0, 1, INK);
      }
      // haystacks on the back edges
      const hay = ['....#....', '...###...', '..#oo##..', '.#o#oo##.', '.#oo#o###', '#o#oo#o##', '#oo#oo###', '#o#oo#o##', '#########'];
      spr(S, 1.3, 0.24, 0, hay); spr(S, 0.24, 1.3, 0, hay);
      // neat rows: sheaves (stooks) then cabbages
      for (const v of [0.98, 1.3]) crops(S, v, v < 1.1 ? 0.62 : 0.56, 1.92, 0.3, STOOK);
      for (const v of [1.62, 1.9]) crops(S, v, 0.3, 1.92, 0.28, CABB);
      crops(S, 0.7, 0.98, 1.92, 0.3, STOOK);
    }
  };

  // farm_2 — INDUSTRIAL 1880: wire fence, steel windpump, galvanised trough, iron plough, machine-drilled ridges
  const farm_2 = {
    w: 2, h: 2, maxZ: 40, top: 3, smoke: [], draw: S => {
      S.ground('b0');
      backFence(S, 0.32, [2.2, 4.4], 5.5, 0.6);
      // machine-drilled ridges run along v, one plant per ridge every 0.3
      for (let u = 0.8; u < 1.95; u += 0.3 * K(S)) {
        S.lineF([u, 0.62, 0], [u, 1.94, 0]);
        if (fine(S)) for (let v = 0.76; v < 1.9; v += 0.3) spr(S, u + 0.12, v, 0, SPROUT, false);
      }
      for (let u = 0.2; u < 0.75; u += 0.3 * K(S)) {
        S.lineF([u, 0.95, 0], [u, 1.94, 0]);
        if (fine(S)) for (let v = 1.08; v < 1.9; v += 0.3) spr(S, u + 0.12, v, 0, SPROUT, false);
      }
      // steel lattice windpump at the back corner
      const wu = 0.34, wv = 0.34, T = 27, x = S.x;
      const feet = [S.P(0.14, 0.54, 0), S.P(0.54, 0.54, 0), S.P(0.54, 0.14, 0)], Tp = S.P(wu, wv, T);
      const at = (p, f) => [p[0] + (Tp[0] - p[0]) * f, p[1] + (Tp[1] - p[1]) * f];
      x.fillStyle = INK;
      for (const p of feet) { const q = at(p, 0.94); L(p[0], p[1], q[0], q[1], x); }
      for (const f of [0.3, 0.58, 0.82]) { const a = at(feet[0], f), b = at(feet[1], f), c = at(feet[2], f); L(a[0], a[1], b[0], b[1], x); L(b[0], b[1], c[0], c[1], x); }
      if (fine(S)) { const a = at(feet[0], 0), b = at(feet[1], 0.3), c = at(feet[0], 0.3), d = at(feet[1], 0); L(a[0], a[1], b[0], b[1], x); L(c[0], c[1], d[0], d[1], x); }
      S.poly([[wu, wv, T + 1], [wu, wv - 0.5, T + 4], [wu, wv - 0.5, T - 1]], 'b16');
      wheel(S, wu, wv + 0.06, T + 2, 6.5, 6);
      wheel(S, wu, wv + 0.06, T + 2, 1.5, 0, INK);
      // pipe into a galvanised trough (dark water)
      S.lineF([wu + 0.12, wv + 0.12, 1.5], [0.72, 0.3, 3]);
      S.box(0.72, 0.14, 1.34, 0.36, 0, 4, { top: 'b16', left: 'corrug', right: 'b16' });
      S.lineF([0.75, 0.33, 4], [1.31, 0.33, 4], false);
      // iron plough on the headland
      spr(S, 1.62, 0.3, 0, ['#........', '.#.......', '..#......', '...######', '...#oo#.#', '....##...']);
      wheel(S, 1.86, 0.2, 2, 2.2, 0);
    }
  };

  // farm_3 — MODERN 1985 irrigated field: corrugated grain silo with caged ladder, auger, pump house,
  // straight crop drills under two sprinkler pipelines with spray arcs
  const farm_3 = {
    w: 2, h: 2, maxZ: 44, top: 3, smoke: [], draw: S => {
      S.ground('b0');
      // concrete pad edge
      S.lineF([0.1, 0.84, 0], [0.88, 0.84, 0]); S.lineF([0.88, 0.1, 0], [0.88, 0.84, 0]);
      // straight crop drills: plant marks only, rows 0.32 apart
      for (let v = 1.0; v < 1.95; v += 0.32 * K(S)) crops(S, v, 0.2, 1.94, 0.24, CABB);
      for (let v = 0.36; v < 0.95; v += 0.32 * K(S)) crops(S, v, 1.05, 1.94, 0.24, CABB);
      // silo
      S.cyl(0.44, 0.42, 0.3, 0, 31, { bands: [8, 16, 24] });
      S.dome(0.44, 0.42, 0.3, 31);
      vl(S, 0.44, 0.42, 35, 39);
      if (fine(S)) { const a = S.P(0.3, 0.64, 0); S.x.fillStyle = INK; S.x.fillRect(R(a[0]), R(a[1]) - 30, 1, 30); S.x.fillRect(R(a[0]) + 2, R(a[1]) - 30, 1, 30); for (let z = 2; z < 30; z += 3) S.x.fillRect(R(a[0]), R(a[1]) - z, 3, 1); }
      // auger + pump house
      S.seg([0.66, 0.5, 29], [1.02, 0.3, 4]);
      S.box(0.98, 0.1, 1.32, 0.32, 0, 6, { top: 'b0', left: 'b0', right: 'b16' });
      fl(S, 1.04, 1.13, 0, 4.5, 0.32, 'b16');
      // two sprinkler pipelines on A-frame stands, spray arcs above each head
      for (const pv of [1.12, 1.76]) {
        for (const su of [0.3, 1.0, 1.7]) { S.lineF([su - 0.07, pv + 0.07, 0], [su, pv, 4]); S.lineF([su + 0.07, pv - 0.07, 0], [su, pv, 4]); }
        S.seg([0.1, pv, 4.5], [1.94, pv, 4.5]);
        for (let su = 0.62; su < 1.95; su += 0.62) {
          vl(S, su, pv, 4.5, 7);
          if (fine(S)) { const a = S.P(su, pv, 7); S.x.fillStyle = INK; for (const t of [-5, -3, 3, 5]) S.x.fillRect(R(a[0] + t), R(a[1] - 1 + t * t * 0.14), 1, 1); }
        }
      }
    }
  };

  return { house_0, house_1, house_2, house_3, farm_0, farm_1, farm_2, farm_3 };
})());
