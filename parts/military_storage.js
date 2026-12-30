// military_storage.js — barracks_0..3 (3x3) and camp_0..3 (2x2, resource drop-off / storage)
// Medieval 1347 / Renaissance 1520 / Industrial 1880 / Modern 1985.
// Buffer colours are inverted: '#fff' = INK, '#000' = PAPER.
// Clarity pass: every building is ONE long mass + ONE roof + at most two signature features, lit walls are
// plain paper with a few deliberate marks, shadow walls are dark with paper details, at most one thin pole and
// at most two chunky props tucked in front. Walls sit well inside the footprint so neighbours stay separate.
// Barracks = long military hall + one banner/flag. Camp = shed / warehouse with a big door and a log/crate stack.
var PART_RECIPES = Object.assign(window.PART_RECIPES || {}, (function () {
  // ---------------------------------------------------------------- patterns (prefix ms_)
  PATC.ms_roller = mkPat((i, j) => j % 3 === 0);                                   // roller-door slats (light)
  PATC.ms_roof   = mkPat((i, j) => !(j % 4 === 3 && (i + ((j >> 2) & 1) * 6) % 12 < 7));  // dark roof tiles: broken paper courses every 4px

  const R = Math.round;
  const fine = S => S.k >= 0.9;
  const big = S => S.k >= 1.5;   // small details that only read at the in-game k=2 size
  // ---------------------------------------------------------------- small drawing helpers
  function disc(S, X, Y, r, ink) {
    S.x.fillStyle = ink ? '#fff' : '#000';
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + r * 0.6) S.x.fillRect(X + dx, Y + dy, 1, 1);
  }
  // round thing seen face-on: ink rim + paper face (inv swaps), optional centre dot. r in px at k=1
  function roundel(S, u, v, z, r, dot = true, inv = false) {
    const a = S.P(u, v, z), X = R(a[0]), Y = R(a[1]), rr = Math.max(1, R(r * S.k));
    disc(S, X, Y, rr, !inv);
    if (rr >= 2) disc(S, X, Y, rr - 1, inv);
    if (dot && rr >= 2) { S.x.fillStyle = inv ? '#000' : '#fff'; S.x.fillRect(X, Y, 1, 1); }
  }
  // log end: ink rim, paper face, growth-ring dot
  function logEnd(S, u, v, z, r) {
    const a = S.P(u, v, z), X = R(a[0]), Y = R(a[1]), rr = Math.max(1, R(r * S.k));
    disc(S, X, Y, rr, true); if (rr >= 2) disc(S, X, Y, rr - 1, false);
    if (rr >= 3) { S.x.fillStyle = '#fff'; S.x.fillRect(X, Y, 1, 1); }
  }
  // chunky crate: paper lit face with one diagonal brace, dark shadow face
  function crate(S, u, v, sz, z = 0, h) {
    const t = z + (h || sz * 18);
    S.box(u, v, u + sz, v + sz, z, t, { top: 'b0', left: 'b0', right: 'b16' });
    S.lineF([u, v + sz, z], [u + sz, v + sz, t]);
  }
  // barrel standing at (u,v): rounded paper body, dark right third, two ink hoops
  function keg(S, u, v, z = 0) {
    const a = S.P(u, v, z), X = R(a[0]), Y = R(a[1]), k = S.k, r = Math.max(2, R(2.6 * k)), h = Math.max(5, R(7 * k));
    const x = S.x;
    x.fillStyle = '#000'; x.fillRect(X - r - 1, Y - h - 1, 2 * r + 3, h + 3);
    x.fillStyle = '#fff'; x.fillRect(X - r, Y - h + 1, 2 * r + 1, h - 1); x.fillRect(X - r + 1, Y - h, 2 * r - 1, h + 1);
    x.fillStyle = '#000'; x.fillRect(X - r + 1, Y - h + 1, 2 * r - 1, h - 1);
    x.fillStyle = '#fff'; x.fillRect(X + R(r / 3), Y - h + 1, r - R(r / 3), h - 1);
    for (const yy of [Y - h + 2, Y - 2]) x.fillRect(X - r, yy, 2 * r + 1, 1);
  }
  // dark window on a lit face, paper glazing bar when big enough, ink sill
  function win(S, u0, u1, z0, z1, v, bar = true) {
    S.faceL(u0, u1, z0, z1, v, 'b16');
    if (bar && fine(S)) S.lineF([(u0 + u1) / 2, v, z0 + 1], [(u0 + u1) / 2, v, z1 - 1], false);
  }
  // window on a dark face: paper frame around a dark pane
  function winN(S, v0, v1, z0, z1, u) {
    S.faceR(v0 - 0.04, v1 + 0.04, z0 - 0.7, z1 + 0.7, u, 'b0'); S.faceR(v0, v1, z0, z1, u, 'b16');
  }
  // arched opening on a +v face (rise in px)
  function archL(S, u0, u1, z0, z1, v, rise, pk = 'b16') {
    const um = (u0 + u1) / 2, r = (u1 - u0) / 2, pts = [[u0, v, z0], [u1, v, z0], [u1, v, z1]];
    for (let i = 1; i < 8; i++) { const t = Math.PI * i / 8; pts.push([um + r * Math.cos(t), v, z1 + rise * Math.sin(t)]); }
    pts.push([u0, v, z1]); S.poly(pts, pk);
  }
  // single pole with a hanging war banner (medieval/renaissance): dark cloth, paper cross, swallow-tail
  function banner(S, u, v, z0, z1, w = 0.34, h = 11) {
    S.post(u, v, z0, z1);
    const t = z1 - 1.5, a = u + 0.03, b = u + 0.03 + w;
    S.poly([[a, v, t], [b, v, t], [b, v, t - h], [(a + b) / 2, v, t - h + 3], [a, v, t - h]], 'b16');
    if (S.k >= 0.6) S.lineF([a + 0.05, v, t - 4], [b - 0.05, v, t - 4], false);   // one paper band, no cross (a cross reads as a chapel)
  }
  // pole with a flying rectangular flag (industrial/modern): dark field, paper stripe
  function flag(S, u, v, z0, z1, w = 0.42, h = 8) {
    S.post(u, v, z0, z1);
    const t = z1 - 0.5, a = u + 0.04, b = u + 0.04 + w;
    S.poly([[a, v, t], [b, v, t - 1], [b, v, t - 1 - h], [a, v, t - h]], 'b16');
    S.lineF([a + 0.03, v, t - h / 2], [b - 0.03, v, t - h / 2 - 0.6], false);
  }

  // ================================================================ BARRACKS (3x3)
  // ---- MEDIEVAL: long timber hall on a dark stone sill, steep dark thatch, big door, war banner on the gable
  const barracks_0 = S => {
    const u0 = 0.45, u1 = 2.55, v0 = 0.55, v1 = 1.8, H = 15;
    S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
    // stone sill (small band only), two oak posts framing a big door; the rest of the wall stays clean paper
    S.faceL(u0, u1, 0, 2.5, v1, 'b16');                                              // dark stone sill
    S.lineF([u1, v0, 2.5], [u1, v1, 2.5], false);
    if (big(S)) for (const u of [1.2, 1.8]) S.lineF([u, v1, 2.5], [u, v1, H]);
    S.faceL(1.3, 1.7, 0, 9, v1, 'b16');
    if (fine(S)) S.lineF([1.5, v1, 0.5], [1.5, v1, 8.5], false);
    win(S, 0.72, 0.92, 7, 11, v1); win(S, 2.08, 2.28, 7, 11, v1);
    // one round shield over the door: the military emblem (in-game size only; at k1 it merges with the door)
    if (big(S)) roundel(S, 1.5, v1, 12, 2.2, true, true);
    winN(S, 1.05, 1.3, 6.5, 10, u1);
    // steep dark thatch, ridge along u; paper eave lines on the front and under the gable end
    S.gableU(u0 - 0.08, v0 - 0.08, u1 + 0.08, v1 + 0.1, H, 10, { back: 'ms_roof', roof: 'ms_roof', end: 'b16' });
    S.lineF([u0 - 0.08, v1 + 0.1, H + 0.6], [u1 + 0.08, v1 + 0.1, H + 0.6], false);
    S.lineF([u1 + 0.08, v0 - 0.08, H + 0.6], [u1 + 0.08, v1 + 0.1, H + 0.6], false);
    // the one pole: war banner on the back gable peak, flying over the ridge against the sky
    banner(S, u0 + 0.02, (v0 + v1) / 2, H + 10, H + 26, 0.38, 10);
    // prop: a water barrel tucked against the front wall
    keg(S, 2.35, 2.02);
  };

  // ---- RENAISSANCE: pale plaster garrison block, arcade of three arches, hipped tile roof, cupola with banner
  const barracks_1 = S => {
    const u0 = 0.4, u1 = 2.55, v0 = 0.45, v1 = 1.7, H = 17;
    S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
    S.lineF([u0, v1, 9], [u1, v1, 9]);                                                  // one string course
    S.lineF([u1, v0, 9], [u1, v1, 9], false);
    for (const u of [0.9, 1.475, 2.05]) { archL(S, u - 0.19, u + 0.19, 0, 4.5, v1, 3); win(S, u - 0.08, u + 0.08, 11.5, 15, v1, false); }
    winN(S, 0.8, 1.0, 11.5, 15, u1); winN(S, 1.15, 1.35, 11.5, 15, u1);
    // hipped tile roof with a paper eave
    S.box(u0 - 0.06, v0 - 0.06, u1 + 0.06, v1 + 0.06, H, H + 1.5, { top: 'b0', left: 'b0', right: 'b0' });
    const hw = (v1 - v0) / 2 + 0.06, vm = (v0 + v1) / 2, rz = H + 1.5, rh = 8, a0 = u0 - 0.06, a1 = u1 + 0.06;
    const A = [a0 + hw, vm, rz + rh], B = [a1 - hw, vm, rz + rh];
    S.poly([[a0, v0 - 0.06, rz], [a1, v0 - 0.06, rz], B, A], 'ms_roof');
    S.poly([[a0, v0 - 0.06, rz], [a0, v1 + 0.06, rz], A], 'ms_roof');
    S.poly([[a0, v1 + 0.06, rz], [a1, v1 + 0.06, rz], B, A], 'ms_roof');
    S.poly([[a1, v0 - 0.06, rz], [a1, v1 + 0.06, rz], B], 'b16');
    // cupola on the ridge: paper drum, dark dome, banner on top
    const cu = 1.475, cv = vm;
    S.box(cu - 0.15, cv - 0.15, cu + 0.15, cv + 0.15, rz + rh - 2, rz + rh + 5, { top: 'b0', left: 'b0', right: 'b16' });
    S.faceL(cu - 0.06, cu + 0.06, rz + rh + 0.5, rz + rh + 4, cv + 0.15, 'b16');
    S.pyr(cu - 0.2, cv - 0.2, cu + 0.2, cv + 0.2, rz + rh + 5, 5, { l: 'ms_roof', r: 'b16' });
    banner(S, cu, cv, rz + rh + 9, rz + rh + 21, 0.3, 8);
    // props: a powder keg and an ammunition crate, tucked against the front wall
    keg(S, 0.72, 1.98);
    crate(S, 2.12, 1.82, 0.3);
  };

  // ---- INDUSTRIAL: two-storey block with a stone string course, dark slate mansard, one tall chimney, flag on the roof
  const barracks_2 = S => {
    const u0 = 0.4, u1 = 2.55, v0 = 0.45, v1 = 1.6, H = 19;
    // chimneys first (they stand behind the roof ridge)
    {
      const u = 2.0;
      S.box(u, 0.8, u + 0.28, 1.08, 22, 38, { top: 'b16', left: 'b0', right: 'b16' });
      S.box(u - 0.04, 0.76, u + 0.32, 1.12, 38, 40, { top: 'b16', left: 'b0', right: 'b16' });
      S.lineF([u, 1.08, 35.5], [u + 0.28, 1.08, 35.5]);
    }
    S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
    if (big(S)) S.lineF([u0, v1, 2], [u1, v1, 2]);
    S.lineF([u0, v1, 10], [u1, v1, 10]); S.lineF([u1, v0, 10], [u1, v1, 10], false);   // pale stone string course
    winN(S, 0.85, 1.05, 12.5, 16, u1); winN(S, 1.2, 1.4, 12.5, 16, u1);
    // lit facade: four tall windows and one big arched door in the middle, nothing else
    for (const u of [0.8, 2.15]) { win(S, u - 0.12, u + 0.12, 3.5, 8, v1); win(S, u - 0.12, u + 0.12, 12, 16.5, v1); }
    archL(S, 1.27, 1.68, 0, 6.5, v1, 2.5);
    if (fine(S)) S.lineF([1.475, v1, 0.5], [1.475, v1, 8.5], false);
    // slate mansard: steep lower slope, dark flat top, paper eave on both visible sides
    const m = 0.16, zt = H + 7;
    S.poly([[u0, v0, H], [u1, v0, H], [u1 - m, v0 + m, zt], [u0 + m, v0 + m, zt]], 'b16');
    S.poly([[u0, v0, H], [u0, v1, H], [u0 + m, v1 - m, zt], [u0 + m, v0 + m, zt]], 'b16');
    S.poly([[u0 + m, v0 + m, zt], [u1 - m, v0 + m, zt], [u1 - m, v1 - m, zt], [u0 + m, v1 - m, zt]], 'b16');
    S.poly([[u0, v1, H], [u1, v1, H], [u1 - m, v1 - m, zt], [u0 + m, v1 - m, zt]], 'b16');
    S.poly([[u1, v0, H], [u1, v1, H], [u1 - m, v1 - m, zt], [u1 - m, v0 + m, zt]], 'b16');
    S.lineF([u0, v1, H + 0.6], [u1, v1, H + 0.6], false); S.lineF([u1, v0, H + 0.6], [u1, v1, H + 0.6], false);
    S.lineF([u0 + m, v1 - m, zt - 0.6], [u1 - m, v1 - m, zt - 0.6], false); S.lineF([u1 - m, v0 + m, zt - 0.6], [u1 - m, v1 - m, zt - 0.6], false); // curb
    if (big(S)) for (const u of [0.8, 2.15]) S.faceL(u - 0.08, u + 0.08, H + 2, H + 5, v1 - m * 0.5, 'b0');   // two small dormer lights
    // the one pole: flag rising from the middle of the mansard top
    flag(S, 0.62, 0.72, zt, zt + 16);
    // prop: one crate beside the door
    crate(S, 2.1, 1.8, 0.3);
  };

  // ---- MODERN: low concrete barracks block, flat roof, glass band, satellite dish, roof flag, sandbag wall + fuel drum
  const barracks_3 = S => {
    const u0 = 0.4, u1 = 2.55, v0 = 0.5, v1 = 1.85, H = 14;
    S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
    // roof parapet line (in-game size only; at k1 it doubles the roof outline)
    if (big(S)) S.box(u0 + 0.06, v0 + 0.06, u1 - 0.06, v1 - 0.06, H, H + 0.01, { top: 'b0', left: 'b0', right: 'b0' });
    // continuous glass band on the lit face, a few mullions
    S.faceL(u0 + 0.12, u1 - 0.12, 7, 11, v1, 'b16');
    if (fine(S)) for (const u of [0.95, 1.475, 2.0]) S.lineF([u, v1, 7], [u, v1, 11], false);
    S.faceR(v0 + 0.12, v1 - 0.12, 7, 11, u1, 'b0'); S.faceR(v0 + 0.16, v1 - 0.16, 7.6, 10.4, u1, 'b16');
    // entrance (the canopy slab only at in-game size)
    S.faceL(1.3, 1.65, 0, 5.5, v1, 'b16');
    if (big(S)) S.box(1.24, v1, 1.71, v1 + 0.16, 5.5, 6.5, { top: 'b0', left: 'b0', right: 'b16' });
    // rooftop satellite dish (the one chunky signature on the roof): short stem, solid dark bowl
    {
      S.box(2.0, 0.95, 2.1, 1.05, H, H + 3, { top: 'b16', left: 'b16', right: 'b16' });
      const a = S.P(2.05, 1.0, H + 5), X = R(a[0]), Y = R(a[1]), k = S.k, rx = Math.max(3, R(4.5 * k)), ry = Math.max(2, R(3 * k));
      for (let dy = -ry; dy <= ry; dy++) for (let dx = -rx; dx <= rx; dx++) {
        const d = (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry); if (d > 1) continue;
        const dl = ((dx + rx * 0.3) ** 2) / ((rx * 0.6) ** 2) + (dy * dy) / ((ry * 0.6) ** 2);
        S.x.fillStyle = big(S) && dl < 1 ? '#000' : '#fff'; S.x.fillRect(X + dx, Y + dy, 1, 1);
      }
    }
    // the one pole: flag on the front-left corner of the roof, clear against the sky
    flag(S, u0 + 0.22, v1 - 0.22, H, H + 17);
    // props: a low sandbag wall at the front-right, a fuel drum at the front-left
    S.box(1.95, 2.05, 2.45, 2.27, 0, 5, { top: 'b0', left: 'b0', right: 'b16' });
    S.lineF([1.95, 2.27, 2.5], [2.45, 2.27, 2.5]);
    if (big(S)) for (const [u, z0] of [[2.12, 0], [2.3, 0], [2.04, 2.5], [2.21, 2.5], [2.38, 2.5]]) S.lineF([u, 2.27, z0], [u, 2.27, z0 + 2.5]);
    keg(S, 0.85, 2.12);
  };

  // ================================================================ CAMP (drop-off / storage, 2x2)
  // ---- MEDIEVAL: open woodshed: thatched roof on a corner post over a big stack of logs, one barrel
  const camp_0 = S => {
    const u0 = 0.3, u1 = 1.62, v0 = 0.3, v1 = 1.35, H = 12;
    S.faceL(u0, u1, 0, H, v0 + 0.1, 'b16');                                            // dark back of the shed
    S.faceR(v0, v1, 0, H, u1, 'b16');                                                  // closed side (shadow)
    // log stack: dark mass with paper log ends on the open front
    S.box(u0 + 0.05, v0 + 0.15, u1 - 0.04, v1 - 0.1, 0, 10, { top: 'b16', left: 'b16', right: 'b16' });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 3 - r; i++) logEnd(S, u0 + 0.32 + i * 0.5 + r * 0.25, v1 - 0.1, 3.2 + r * 5.6, 2.6);
    // front corner post, roof
    S.post(u0 + 0.02, v1, 0, H);
    S.gableU(u0 - 0.1, v0 - 0.08, u1 + 0.1, v1 + 0.12, H, 9, { back: 'ms_roof', roof: 'ms_roof', end: 'b16' });
    S.lineF([u0 - 0.1, v1 + 0.12, H + 0.6], [u1 + 0.1, v1 + 0.12, H + 0.6], false);
    S.lineF([u1 + 0.1, v0 - 0.08, H + 0.6], [u1 + 0.1, v1 + 0.12, H + 0.6], false);
    // prop: one water barrel at the closed front-right corner, clear of the log ends
    keg(S, 1.86, 1.2);
  };

  // ---- RENAISSANCE: plastered storehouse, hipped tile roof, one big arched doorway, crate + barrel
  const camp_1 = S => {
    const u0 = 0.3, u1 = 1.65, v0 = 0.3, v1 = 1.3, H = 12;
    S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
    S.lineF([u0, v1, 1.5], [u1, v1, 1.5]);
    archL(S, 0.75, 1.4, 0, 6, v1, 3.5);
    if (fine(S)) S.lineF([1.075, v1, 0], [1.075, v1, 9], false);
    win(S, 0.45, 0.58, 5, 8.5, v1, false);
    winN(S, 0.7, 0.9, 5, 8, u1);
    // hipped roof with a paper eave
    const e = 0.07, a0 = u0 - e, a1 = u1 + e, b0 = v0 - e, b1 = v1 + e, hw = (b1 - b0) / 2, vm = (b0 + b1) / 2, rz = H, rh = 8;
    const A = [a0 + hw, vm, rz + rh], B = [a1 - hw, vm, rz + rh];
    S.poly([[a0, b0, rz], [a1, b0, rz], B, A], 'ms_roof');
    S.poly([[a0, b0, rz], [a0, b1, rz], A], 'ms_roof');
    S.poly([[a0, b1, rz], [a1, b1, rz], B, A], 'ms_roof');
    S.poly([[a1, b0, rz], [a1, b1, rz], B], 'b16');
    S.lineF([a0, b1, rz + 0.6], [a1, b1, rz + 0.6], false); S.lineF([a1, b0, rz + 0.6], [a1, b1, rz + 0.6], false);
    // props: crate stack front-right, a barrel front-left
    crate(S, 0.35, 1.5, 0.36);
    keg(S, 1.55, 1.62);
  };

  // ---- INDUSTRIAL: brick goods warehouse, gable to the front, big braced loading door, chimney, crates
  const camp_2 = S => {
    const u0 = 0.3, u1 = 1.55, v0 = 0.3, v1 = 1.35, H = 14;
    S.box(1.2, 0.45, 1.4, 0.65, 16, 28, { top: 'b16', left: 'b0', right: 'b16' });       // chimney behind the ridge
    S.box(1.16, 0.41, 1.44, 0.69, 28, 29.5, { top: 'b16', left: 'b0', right: 'b16' });
    S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
    S.faceL(u0, u1, 0, 2, v1, 'b16');                                                // dark brick plinth
    S.gableV(u0 - 0.06, v0 - 0.06, u1 + 0.06, v1 + 0.04, H, 9, { back: 'b16', roof: 'b16', end: 'b0' });
    const um = (u0 + u1) / 2;
    S.lineF([um, v0 - 0.06, H + 9], [um, v1 + 0.04, H + 9], false);                   // paper ridge
    S.lineF([u1 + 0.06, v0 - 0.06, H + 0.6], [u1 + 0.06, v1 + 0.04, H + 0.6], false);  // paper eave
    S.lineF([u0, v1 + 0.04, H], [u1, v1 + 0.04, H]);
    if (big(S)) roundel(S, um, v1 + 0.04, H + 3.5, 2, false);
    // big loading door, one X brace
    const d0 = 0.6, d1 = 1.25;
    S.faceL(d0 - 0.04, d1 + 0.04, 0, 10.5, v1, 'b0');
    S.faceL(d0, d1, 0, 10, v1, 'b16');
    S.lineF([(d0 + d1) / 2, v1, 0], [(d0 + d1) / 2, v1, 10], false);
    if (big(S)) { S.lineF([d0, v1, 0.5], [(d0 + d1) / 2, v1, 9.5], false); S.lineF([d1, v1, 0.5], [(d0 + d1) / 2, v1, 9.5], false); }
    winN(S, 0.55, 0.75, 5, 9, u1); winN(S, 0.95, 1.15, 5, 9, u1);
    // props: crate stack front-right, barrel front-left
    crate(S, 1.36, 1.5, 0.34);
    keg(S, 0.42, 1.62);
  };

  // ---- MODERN: corrugated steel depot, low roof, wide roller door, shipping container, pallet of boxes
  const camp_3 = S => {
    const u0 = 0.28, u1 = 1.3, v0 = 0.28, v1 = 1.4, H = 13;
    S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
    S.lineF([u1, v0, 9], [u1, v1, 9], false);
    S.gableU(u0 - 0.05, v0 - 0.05, u1 + 0.05, v1 + 0.05, H, 3, { back: 'b16', roof: 'b16', end: 'b16' });
    S.lineF([u0 - 0.05, v1 + 0.05, H + 0.6], [u1 + 0.05, v1 + 0.05, H + 0.6], false);
    S.lineF([u0 - 0.05, (v0 + v1) / 2, H + 2.4], [u1 + 0.05, (v0 + v1) / 2, H + 2.4], false);
    S.faceL(0.42, 1.16, 0, 9, v1, 'ms_roller');
    S.lineF([0.42, v1, 9], [1.16, v1, 9]);
    // shipping container along v on the right, door end lit
    {
      const a0 = 1.42, a1 = 1.76, b0 = 0.35, b1 = 1.35, z1 = 10;
      S.box(a0, b0, a1, b1, 0, z1, { top: 'b0', left: 'b0', right: 'corrugN' });
      S.lineF([(a0 + a1) / 2, b1, 0], [(a0 + a1) / 2, b1, z1]);
      S.lineF([a1, b0, z1 - 1], [a1, b1, z1 - 1], false);
    }
    // pallet of boxed goods front-left
    S.box(0.35, 1.58, 0.8, 1.86, 0, 1.5, { top: 'b0', left: 'b16', right: 'b16' });
    crate(S, 0.38, 1.6, 0.36, 1.5, 6);
  };

  return {
    barracks_0: { w: 3, h: 3, maxZ: 43, top: 25, smoke: [], draw: barracks_0 },
    barracks_1: { w: 3, h: 3, maxZ: 50, top: 26, smoke: [], draw: barracks_1 },
    barracks_2: { w: 3, h: 3, maxZ: 48, top: 26, smoke: [[2.14, 0.94, 41]], draw: barracks_2 },
    barracks_3: { w: 3, h: 3, maxZ: 34, top: 14, smoke: [], draw: barracks_3 },
    camp_0: { w: 2, h: 2, maxZ: 24, top: 21, smoke: [], draw: camp_0 },
    camp_1: { w: 2, h: 2, maxZ: 24, top: 20, smoke: [], draw: camp_1 },
    camp_2: { w: 2, h: 2, maxZ: 32, top: 23, smoke: [[1.3, 0.55, 30]], draw: camp_2 },
    camp_3: { w: 2, h: 2, maxZ: 20, top: 16, smoke: [], draw: camp_3 },
  };
})());
