// houses_fix.js — HOUSE art for all four eras (Dead Ages), redrawn so that tightly packed houses read as
// separate buildings. Recipes: house_0..house_3 (2x2), same format as houses_farms.js (overrides it).
// Buffer colours are inverted: '#fff' = INK (dark on screen), '#000' = PAPER.
// Rules used here:
//  * every lot gets a clean paper yard; walls sit 0.34–0.42 tile in from the lot edges, so neighbours are
//    split by a strip of yard; props stay small and inside the yard (<= 0.2 from the lot edge);
//  * roofs are dark with a paper ridge, paper eave/gutter and paper verges, so a roof never fuses with the
//    dark roof or shadow wall of the house behind it; finally the whole sprite gets a thin paper halo
//    (1px per k) so its silhouette stays crisp wherever it overlaps the neighbour;
//  * no edge-to-edge mid-tone textures: lit (+v) walls are paper with a few deliberate lines, shadow (+u)
//    walls are near-solid ink.
var PART_RECIPES = Object.assign(window.PART_RECIPES || {}, (function () {
  const R = Math.round, INK = '#fff', PAP = '#000';

  // ---------------------------------------------------------------- patterns (prefixed hx_; drawn 1:1 in pixels)
  PATC.hx_brick = mkPat((i, j) => j % 7 === 6 && ((i + ((j / 7 | 0) & 1) * 6) % 12) < 3, 84);      // sparse brick dashes on paper
  PATC.hx_brickN = mkPat((i, j) => !(j % 6 === 5 && ((i + ((j / 6 | 0) & 1) * 5) % 10) < 4), 60);  // dark brick, paper mortar dashes
  PATC.hx_slate = mkPat((i, j) => !(j % 5 === 4 && ((i + ((j / 5 | 0) & 1) * 4) % 8) !== 0), 40);  // dark slate, paper courses
  PATC.hx_thatch = mkPat((i, j) => !(j % 4 === 1 && ((i * 5 + j * 3) % 11) < 2), 44);             // near-solid thatch, paper flecks
  PATC.hx_tile = mkPat((i, j) => !(j % 5 === 4 && ((i + ((j / 5 | 0) & 1) * 3) % 6) < 2), 30);      // dark tiles, staggered paper ticks

  // ---------------------------------------------------------------- helpers
  const fine = S => S.k >= 0.9, hi = S => S.k >= 1.6;
  function spr(S, u, v, z, rows, halo = true) {
    const a = S.P(u, v, z), k = S.k, w = rows[0].length, h = rows.length, X = a[0] - (w >> 1) * k, Y = a[1] - h * k, s = Math.max(1, Math.ceil(k));
    const at = (i, j, c) => { S.x.fillStyle = c; S.x.fillRect(R(X + i * k), R(Y + j * k), s, s); };
    if (halo) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (rows[j][i] === '#')
      for (const [di, dj] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const c = (rows[j + dj] || '')[i + di]; if (c === undefined || c === '.') at(i + di, j + dj, PAP); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = rows[j][i]; if (c === '#') at(i, j, INK); else if (c === 'o') at(i, j, PAP); }
  }
  function fl(S, u0, u1, z0, z1, v, pk, o = false) { S.poly([[u0, v, z0], [u1, v, z0], [u1, v, z1], [u0, v, z1]], pk, o); }
  function fr(S, v0, v1, z0, z1, u, pk, o = false) { S.poly([[u, v0, z0], [u, v1, z0], [u, v1, z1], [u, v0, z1]], pk, o); }
  function vl(S, u, v, z0, z1, ink = true) { S.lineF([u, v, z0], [u, v, z1], ink); }
  function hl(S, u0, u1, v, z, ink = true) { S.lineF([u0, v, z], [u1, v, z], ink); }
  function hr(S, v0, v1, u, z, ink = true) { S.lineF([u, v0, z], [u, v1, z], ink); }
  function dot(S, u, v, z, c = INK, n = 1) { const a = S.P(u, v, z), s = Math.max(1, R(S.k * n)); S.x.fillStyle = c; S.x.fillRect(R(a[0] - s / 2), R(a[1] - s / 2), s, s); }
  // lit-face window: ink pane, paper glazing bars
  function win(S, u0, u1, z0, z1, v, bar = 'v') {
    fl(S, u0, u1, z0, z1, v, 'b16');
    if (!fine(S)) return;
    if (bar === 'v' || bar === '+') vl(S, (u0 + u1) / 2, v, z0 + 1, z1 - 1, false);
    if (bar === 'h' || bar === '+') hl(S, u0 + 0.02, u1 - 0.02, v, (z0 + z1) / 2 + (bar === '+' ? 1 : 0), false);
  }
  // shadow-face window: paper pane with an ink bar
  function winN(S, v0, v1, z0, z1, u, bar = 'v') {
    fr(S, v0, v1, z0, z1, u, 'b0');
    if (!fine(S)) return;
    if (bar === 'v' || bar === '+') S.lineF([u, (v0 + v1) / 2, z0], [u, (v0 + v1) / 2, z1 - 0.5]);
    if (bar === 'h' || bar === '+') hr(S, v0, v1, u, (z0 + z1) / 2);
  }
  // capped stack: lit face pk, ink shadow face + top; returns the z of the cap top
  function stack(S, u, v, su, sv, z0, z1, lit = 'b0', right = 'b16') {
    S.box(u, v, u + su, v + sv, z0, z1, { top: 'b16', left: lit, right });
    S.box(u - 0.035, v - 0.035, u + su + 0.035, v + sv + 0.035, z1, z1 + 1.5, { top: 'b16', left: 'b0', right: 'b16' });
    return z1 + 1.5;
  }
  // chimney pot standing on z: a small ink cylinder with a paper gap either side (pixel-sized, not k-blocky)
  function pot(S, u, v, z) {
    const a = S.P(u, v, z), k = S.k, pw = Math.max(1, R(k * 1.2)), ph = Math.max(2, R(k * 2.4)), X = R(a[0] - pw / 2), Y = R(a[1]);
    S.x.fillStyle = PAP; S.x.fillRect(X - 1, Y - ph - 1, pw + 2, ph + 1);
    S.x.fillStyle = INK; S.x.fillRect(X, Y - ph, pw, ph);
  }
  // clean paper yard over the whole lot (hides grass), slightly inset so neighbouring yards keep a seam
  function yard(S) { S.poly([[0.05, 0.05, 0], [1.95, 0.05, 0], [1.95, 1.95, 0], [0.05, 1.95, 0]], 'b0', false); }
  // thin paper halo around the finished sprite so its silhouette stays crisp over a neighbour
  function halo(S) {
    const c = S.x.canvas, W = c.width, H = c.height, id = S.x.getImageData(0, 0, W, H), a = id.data, r = Math.max(1, R(S.k));
    let m = new Uint8Array(W * H); for (let i = 0; i < W * H; i++) m[i] = a[i * 4 + 3] > 100 ? 1 : 0;
    const o = m.slice();
    for (let it = 0; it < r; it++) {
      const n = m.slice();
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x; if (m[i]) continue;
        if ((x > 0 && m[i - 1]) || (x < W - 1 && m[i + 1]) || (y > 0 && m[i - W]) || (y < H - 1 && m[i + W])) n[i] = 1;
      }
      m = n;
    }
    for (let i = 0; i < W * H; i++) if (m[i] && !o[i]) { a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = 0; a[i * 4 + 3] = 255; }
    S.x.putImageData(id, 0, 0);
  }
  // gable roof with its ridge along u: dark slopes, then a paper ridge line, paper gutter along the front eave,
  // paper bargeboards on both verges so the roof edge never fuses with whatever is behind it
  function roofU(S, ru0, rv0, ru1, rv1, z, rh, roof, end) {
    const vm = (rv0 + rv1) / 2;
    S.gableU(ru0, rv0, ru1, rv1, z, rh, { back: 'b16', roof, end });
    const e = 0.05;
    S.lineF([ru0 + e, vm + 0.04, z + rh - 1], [ru1 - e, vm + 0.04, z + rh - 1], false);               // ridge
    S.lineF([ru0 + e, rv1 - 0.03, z + 0.9], [ru1 - e, rv1 - 0.03, z + 0.9], false);                   // gutter
    S.lineF([ru0 + e, vm + 0.06, z + rh - 1.3], [ru0 + e, rv1 - 0.04, z + 1], false);                 // left verge
    S.lineF([ru1, rv0 + 0.07, z + 1], [ru1, vm, z + rh - 1.3], false); S.lineF([ru1, vm, z + rh - 1.3], [ru1, rv1 - 0.07, z + 1], false); // right verge
    return vm;
  }

  // ================================================================ HOUSES
  const BARREL = ['.###.', '#ooo#', '#####', '#ooo#', '.###.'];

  // house_0 — MEDIEVAL timber cottage: whitewashed daub between dark oak timbers, deep thatch with a paper eave
  // roll and ridge, stone chimney; wattle hurdles along the front, stepping stones, a water butt and woodpile
  const house_0 = {
    w: 2, h: 2, maxZ: 34, top: 20, smoke: [[0.66, 0.97, 25.1]], draw: S => {
      yard(S);
      const u0 = 0.42, u1 = 1.58, v0 = 0.64, v1 = 1.3, H = 9;
      // stepping stones from the door to the gap in the hurdles
      if (fine(S)) for (const v of [1.5, 1.7]) spr(S, 1.0, v, 0, ['.##.', '#oo#', '.##.'], false);
      S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
      // lit wall: posts, a rail in each end bay, braces, plank door and two small windows
      for (const u of [0.8, 1.2]) vl(S, u, v1, 0, H);
      hl(S, u0, 0.8, v1, 4.5); hl(S, 1.2, u1, v1, 4.5);
      S.lineF([u0 + 0.03, v1, 4.5], [0.58, v1, H - 0.4]); S.lineF([u1 - 0.03, v1, 4.5], [1.42, v1, H - 0.4]);
      win(S, 0.56, 0.7, 5.6, 8, v1, 'v'); win(S, 1.3, 1.44, 5.6, 8, v1, 'v');
      fl(S, 0.91, 1.09, 0, 7, v1, 'b16'); if (fine(S)) vl(S, 1.0, v1, 0.5, 6.4, false);
      // shadow end wall: paper timbers + a small lit window
      vl(S, u1, (v0 + v1) / 2, 0.6, H, false); hr(S, v0, v1, u1, 4.5, false);
      winN(S, 0.75, 0.88, 5.6, 8, u1, 'v');
      // thatch
      const ru0 = u0 - 0.1, ru1 = u1 + 0.1, rv0 = v0 - 0.13, rv1 = v1 + 0.13, Z = H - 0.4, rh = 11;
      const vm = roofU(S, ru0, rv0, ru1, rv1, Z, rh, 'hx_thatch', 'b16');
      if (fine(S)) for (let u = ru0 + 0.2; u < ru1 - 0.12; u += 0.24) dot(S, u, vm + 0.04, Z + rh - 1);   // ridge pegs
      fr(S, vm - 0.06, vm + 0.06, Z + 3, Z + 5.5, ru1, 'b0');                                            // loft vent
      // stone chimney up through the ridge
      stack(S, 0.57, vm - 0.09, 0.18, 0.18, Z + 8.5, Z + rh + 4);
      if (fine(S)) hl(S, 0.57, 0.75, vm + 0.09, Z + rh + 1);
      // wattle hurdles either side of the stones
      for (const [a, b] of [[0.22, 0.82], [1.18, 1.78]]) {
        for (let u = a; u <= b + 0.001; u += 0.2) vl(S, u, 1.84, 0, 3.6);
        if (hi(S)) for (let u = a; u < b - 0.01; u += 0.1) { const t = R((u - a) / 0.1) % 2; S.lineF([u, 1.84, t ? 1.2 : 2.6], [u + 0.1, 1.84, t ? 2.6 : 1.2]); }
        hl(S, a, b, 1.84, 3);
      }
      // water butt by the right corner, small woodpile against the shadow wall
      spr(S, 1.74, 1.42, 0, BARREL);
      S.box(1.64, 0.74, 1.8, 1.06, 0, 3.5, { top: 'b0', left: 'b0', right: 'b16' });
      if (fine(S)) for (const [v, z] of [[0.82, 1.2], [0.98, 1.2], [0.9, 2.6]]) dot(S, 1.8, v, z, PAP);
      halo(S);
    }
  };

  // house_1 — RENAISSANCE stone townhouse: rusticated ground floor with an arched door, paper string course,
  // pedimented cross-windows, ink quoins, deep cornice, hipped tile roof with paper hips, twin chimneys;
  // a paved path to the door (the yard is kept empty so packed rows stay calm)
  const house_1 = {
    w: 2, h: 2, maxZ: 40, top: 28, smoke: [[0.76, 0.9, 33.3], [1.24, 0.9, 33.3]], draw: S => {
      yard(S);
      const u0 = 0.38, u1 = 1.62, v0 = 0.48, v1 = 1.32, H = 18;
      // paved path to the gate
      S.lineF([0.9, v1 + 0.1, 0], [0.9, 1.72, 0]); S.lineF([1.1, v1 + 0.1, 0], [1.1, 1.72, 0]);
      for (const v of (fine(S) ? [1.52, 1.72] : [1.72])) S.lineF([0.9, v, 0], [1.1, v, 0]);
      S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
      // rustication: two joint lines on the ground floor (both faces)
      for (const z of [2.8, 5.6]) { hl(S, u0, u1, v1, z); hr(S, v0, v1, u1, z, false); }
      // ground floor: arched door with keystone, two small barred windows
      S.poly([[0.89, v1, 0], [1.11, v1, 0], [1.11, v1, 5.4], [1.06, v1, 7], [0.94, v1, 7], [0.89, v1, 5.4]], 'b16', false);
      fl(S, 0.97, 1.03, 7, 8.2, v1, 'b0', true);
      for (const c of [0.62, 1.38]) win(S, c - 0.07, c + 0.07, 2.4, 6.2, v1, 'v');
      S.box(0.88, v1, 1.12, v1 + 0.08, 0, 0.9, { top: 'b0', left: 'b0', right: 'b16' });             // door step
      // string course (paper band, crisp on the dark side too)
      S.box(u0 - 0.03, v0 - 0.03, u1 + 0.03, v1 + 0.03, 8.4, 9.6, { top: 'b0', left: 'b0', right: 'b0' });
      // piano nobile: three cross-windows under pediments
      for (const c of [0.66, 1.0, 1.34]) {
        win(S, c - 0.08, c + 0.08, 11, 15.6, v1, '+');
        S.lineF([c - 0.11, v1, 16.3], [c, v1, 17.3]); S.lineF([c, v1, 17.3], [c + 0.11, v1, 16.3]);
      }
      // quoins: ink blocks on the lit left corner, paper blocks on the dark right corner
      for (let i = 0, z = 0.4; z < H - 0.5; z += 2.6, i++) {
        if (z > 7.6 && z < 9.8) continue;
        const zz = Math.min(z + 1.8, H - 0.3);
        fl(S, u0, u0 + (i % 2 ? 0.07 : 0.12), z, zz, v1, 'b16');
        fr(S, v1 - (i % 2 ? 0.07 : 0.12), v1, z, zz, u1, 'b0');
      }
      // shadow side: two paper windows upstairs, one below
      winN(S, 0.66, 0.8, 11, 15.6, u1, '+'); winN(S, 1.0, 1.14, 11, 15.6, u1, '+'); winN(S, 0.84, 0.98, 2.4, 6.2, u1, 'v');
      // cornice
      S.box(u0 - 0.06, v0 - 0.06, u1 + 0.06, v1 + 0.06, H, H + 1.8, { top: 'b0', left: 'b0', right: 'b0' });
      if (fine(S)) hl(S, u0, u1, v1, H - 0.8);
      // hipped tile roof
      const ru0 = u0 - 0.06, ru1 = u1 + 0.06, rv0 = v0 - 0.06, rv1 = v1 + 0.06, rz = H + 1.8, rh = 9, d = 0.36, vm = (rv0 + rv1) / 2;
      const A = [ru0 + d, vm, rz + rh], B = [ru1 - d, vm, rz + rh];
      S.poly([[ru0, rv0, rz], [ru1, rv0, rz], B, A], 'b16');
      S.poly([[ru0, rv1, rz], [ru1, rv1, rz], B, A], 'hx_tile');
      S.poly([[ru1, rv0, rz], [ru1, rv1, rz], B], 'b16');
      S.lineF(B, [ru1 - 0.02, rv1 - 0.02, rz + 0.4], false);                                            // front-right hip
      S.lineF([A[0] + 0.05, A[1] + 0.03, A[2] - 0.6], [ru0 + 0.07, rv1 - 0.02, rz + 0.6], false);       // front-left hip
      S.lineF([A[0], vm + 0.04, A[2] - 0.8], [B[0], vm + 0.04, B[2] - 0.8], false);                    // ridge
      S.lineF([ru0 + 0.06, rv1 - 0.03, rz + 0.8], [ru1 - 0.06, rv1 - 0.03, rz + 0.8], false);          // eave
      // twin chimneys standing on the ridge
      for (const a of [0.69, 1.17]) stack(S, a, vm - 0.07, 0.14, 0.14, rz + 7.4, rz + rh + 3);
      halo(S);
    }
  };

  // house_2 — INDUSTRIAL red-brick terrace house: sparse brick on the lit front, dark brick on the shadow end,
  // black sash windows, a door with a paper fanlight,
  // dark slate roof with paper ridge, gutter and verges, ONE party-wall stack with two pots at the right gable;
  // short iron railing along the front and a gas lamp in the yard corner
  const house_2 = {
    w: 2, h: 2, maxZ: 40, top: 22, smoke: [[1.52, 0.89, 32.1], [1.63, 0.79, 32.1]], draw: S => {
      yard(S);
      const u0 = 0.36, u1 = 1.64, v0 = 0.44, v1 = 1.22, H = 16;
      // path from the door to the gate
      S.lineF([0.46, v1 + 0.1, 0], [0.46, 1.84, 0]); S.lineF([0.66, v1 + 0.1, 0], [0.66, 1.84, 0]);
      // main block
      S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'hx_brick', right: 'hx_brickN' });
      fl(S, u0, u1, 0, 1, v1, 'b16');                                                                  // blue-brick plinth
      // sash: ink pane with a paper glazing bar
      const sash = (a, b, z0, z1) => win(S, a, b, z0, z1, v1, 'v');
      // ground floor: door (left) with a paper fanlight + step, two sashes
      fl(S, 0.48, 0.66, 0.9, 7.6, v1, 'b16'); if (fine(S)) hl(S, 0.48, 0.66, v1, 6.2, false);
      S.box(0.45, v1, 0.69, v1 + 0.09, 0, 0.9, { top: 'b0', left: 'b0', right: 'b16' });
      sash(0.9, 1.1, 2.4, 7.2); sash(1.34, 1.54, 2.4, 7.2);
      // upper floor: three sashes over the bays
      sash(0.48, 0.66, 10, 14.6); sash(0.9, 1.1, 10, 14.6); sash(1.34, 1.54, 10, 14.6);
      // shadow end: one paper sash per floor
      winN(S, 0.74, 0.92, 2.4, 7.2, u1, 'h'); winN(S, 0.74, 0.92, 10, 14.6, u1, 'h');
      // slate roof (ridge along u)
      const ru0 = u0 - 0.04, ru1 = u1 + 0.04, rv0 = v0 - 0.06, rv1 = v1 + 0.08, rh = 9;
      const vm = roofU(S, ru0, rv0, ru1, rv1, H, rh, 'hx_slate', 'hx_brickN');
      // ONE party-wall chimney stack flush with the right gable end (each house in a row gets exactly one,
      // which marks where one house ends and the next begins); paper cap with two ink pots on it
      const ca = ru1 - 0.22, cv = vm - 0.11;
      S.box(ca, cv, ca + 0.22, cv + 0.22, H + 6.6, H + rh + 3.5, { top: 'b16', left: 'hx_brick', right: 'hx_brickN' });
      S.box(ca - 0.035, cv - 0.035, ca + 0.255, cv + 0.255, H + rh + 3.5, H + rh + 4.7, { top: 'b0', left: 'b0', right: 'b16' });
      if (fine(S)) hl(S, ca, ca + 0.22, cv + 0.22, H + rh + 2, false);                                // paper band on the stack
      for (const [pu, pv] of [[ca + 0.06, cv + 0.16], [ca + 0.17, cv + 0.06]]) pot(S, pu, pv, H + rh + 4.7);
      // iron railing along the front, gate gap at the path
      const st = hi(S) ? 0.13 : 0.2;
      for (let u = 0.78; u <= 1.78 + 0.001; u += st) vl(S, u, 1.86, 0, 3);
      hl(S, 0.78, 1.78, 1.86, 2.5); hl(S, 0.78, 1.78, 1.86, 0.6);
      // gas lamp in the front-left corner of the yard
      vl(S, 0.26, 1.6, 0, 9.5); dot(S, 0.26, 1.6, 0.4, INK, 2);
      spr(S, 0.26, 1.6, 9.2, ['.#.', '###', '#o#', '###']);
      halo(S);
    }
  };

  // house_3 — MODERN concrete/glass house: glazed ground floor, cantilevered concrete upper storey with a
  // ribbon window, flat roofs with paper coping, garage with a panel door and a slabbed drive,
  // low hedge, mailbox, satellite dish and AC unit
  const house_3 = {
    w: 2, h: 2, maxZ: 30, top: 21, smoke: [], draw: S => {
      yard(S);
      const u0 = 0.34, u1 = 1.66, v0 = 0.4, v1 = 1.16, H = 10, uc = 1.14, vc = 1.3, H2 = 19;
      // drive edges + path
      S.lineF([1.22, v1 + 0.04, 0], [1.22, 1.84, 0]); S.lineF([1.6, v1 + 0.04, 0], [1.6, 1.84, 0]);
      if (fine(S)) for (const v of [1.42, 1.66]) S.lineF([1.24, v, 0], [1.58, v, 0]);                 // drive slabs
      S.lineF([0.98, v1 + 0.04, 0], [0.98, 1.8, 0]);
      // ground floor
      S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
      // full-height glazing with paper mullions, door, garage door
      fl(S, 0.42, 0.88, 0.4, 7.8, v1, 'b16');
      if (fine(S)) { vl(S, 0.573, v1, 0.4, 7.8, false); vl(S, 0.727, v1, 0.4, 7.8, false); }
      fl(S, 0.94, 1.06, 0, 7.8, v1, 'b16'); if (fine(S)) dot(S, 1.03, v1, 4, PAP);
      fl(S, 1.22, 1.6, 0, 7, v1, 'b16');
      if (fine(S)) for (const z of [2.4, 4.7]) hl(S, 1.24, 1.58, v1, z, false);
      // shadow side: paper window strip + downpipe
      winN(S, 0.56, 0.96, 3, 7.6, u1, 'v');
      vl(S, u1, v1 - 0.05, 0, H, false);
      // ground-floor flat roof with coping (to the right of the upper box)
      S.box(u0 - 0.03, v0 - 0.03, u1 + 0.03, v1 + 0.03, H, H + 1.2, { top: 'b0', left: 'b0', right: 'b16' });
      // cantilevered upper storey: shadow band under the overhang, concrete box, ribbon window
      fl(S, u0, uc, H + 1.2, H + 2, vc, 'b16');
      S.box(u0, v0, uc, vc, H + 1.2, H2, { top: 'b0', left: 'b0', right: 'b16' });
      fl(S, 0.42, 1.06, 13, 16.6, vc, 'b16');
      if (fine(S)) for (const u of [0.58, 0.74, 0.9]) vl(S, u, vc, 13, 16.6, false);
      winN(S, 0.56, 0.92, 13, 16.6, uc, 'h');
      S.box(u0 - 0.03, v0 - 0.03, uc + 0.03, vc + 0.03, H2, H2 + 1.2, { top: 'b0', left: 'b0', right: 'b16' });
      // roof kit: AC unit on the low roof, satellite dish on the upper roof
      S.box(1.3, 0.56, 1.52, 0.8, H + 1.2, H + 4.4, { top: 'b0', left: 'b0', right: 'b16' });
      if (fine(S)) { hl(S, 1.33, 1.49, 0.8, H + 2.4); hl(S, 1.33, 1.49, 0.8, H + 3.4); }
      S.post(0.56, 0.6, H2 + 1.2, H2 + 3.4);
      spr(S, 0.56, 0.6, H2 + 3.4, ['.###..', '#ooo#.', '#oo#.#', '.##...']);
      // low hedge along the front lawn, mailbox by the path
      S.box(0.22, 1.76, 0.84, 1.86, 0, 2.4, { top: 'b16', left: 'b16', right: 'b16' });
      if (fine(S)) for (let u = 0.3; u < 0.82; u += 0.16) dot(S, u, 1.81, 2.4, PAP);
      S.post(1.06, 1.84, 0, 4);
      S.box(1.0, 1.8, 1.12, 1.9, 4, 6.2, { top: 'b0', left: 'b0', right: 'b16' });
      halo(S);
    }
  };

  return { house_0, house_1, house_2, house_3 };
})());
