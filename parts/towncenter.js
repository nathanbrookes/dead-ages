// Town centre recipes: tc_0 (Medieval keep + great hall), tc_1 (Renaissance palazzo),
// tc_2 (Victorian city hall), tc_3 (Modern command HQ).  Buffer colours: '#fff' = ink, '#000' = paper.
// Style pass "silhouette first": one main mass + one roof + at most two signature features per era,
// plain paper lit (+v) walls with a few deliberate ink marks, solid dark shadow (+u) walls with a few
// paper marks, one thin pole at most, and everything inset from the footprint edge.
var PART_RECIPES = Object.assign(window.PART_RECIPES || {}, (function () {
  // ---- patterns (12x12, true = ink) -----------------------------------------------------------
  PATC.tcStoneD = mkPat((i, j) => !(j % 6 === 5 && (i + ((j / 6) | 0) * 5) % 12 > 1));        // very dark stone, sparse courses
  PATC.tcRoofN = mkPat((i, j) => !(j % 4 === 3 && (i + (j >> 2) * 3) % 6 < 2));              // dark roof, sparse tile marks
  PATC.tcTile = mkPat((i, j) => !(j % 4 === 3 && (i + (j >> 2) * 2) % 4 !== 0));            // dark barrel tiles, paper courses

  // ---- helpers ---------------------------------------------------------------------------------
  // side 'L' = lit face at fixed v=c (a runs along u); 'R' = shadow face at fixed u=c (a runs along v)
  const fp = (side, c) => side === 'L' ? (a, z) => [a, c, z] : (a, z) => [c, a, z];
  function face(S, side, c, a0, a1, z0, z1, pk, ol = true) { const p = fp(side, c); S.poly([p(a0, z0), p(a1, z0), p(a1, z1), p(a0, z1)], pk, ol); }
  function line(S, side, c, a0, a1, z, ink = true) { const p = fp(side, c); S.lineF(p(a0, z), p(a1, z), ink); }
  // opening with a round head (z1 = springing line)
  function arch(S, side, c, a0, a1, z0, z1, pk = 'b16', ol = true) {
    const p = fp(side, c), r = (a1 - a0) / 2, m = a0 + r, rz = r * 12;
    const q = [p(a0, z0), p(a1, z0), p(a1, z1)];
    for (let i = 1; i < 10; i++) { const t = i / 10 * Math.PI; q.push(p(m + Math.cos(t) * r, z1 + Math.sin(t) * rz)); }
    q.push(p(a0, z1)); S.poly(q, pk, ol);
  }
  // window: on the lit face a dark pane (+ paper glazing bar in game); on a dark face a paper pane (+ ink bar)
  function win(S, side, c, a0, a1, z0, z1, onDark = side === 'R') {
    face(S, side, c, a0, a1, z0, z1, onDark ? 'paper' : 'b16', !onDark);
    if (S.k >= 1.5 && a1 - a0 > 0.12) { const p = fp(side, c), m = (a0 + a1) / 2; S.lineF(p(m, z0 + 0.6), p(m, z1 - 0.6), onDark); }
  }
  // disc of radius r px on a wall face
  function disc(S, side, c, am, zm, r, pk = 'paper', ol = false) {
    const p = fp(side, c), q = []; for (let i = 0; i < 20; i++) { const t = i / 20 * Math.PI * 2; q.push(p(am + Math.cos(t) * r / 13.4, zm + Math.sin(t) * r)); }
    S.poly(q, pk, ol);
  }
  // clock face: dark rim, paper dial, two ink hands
  function clock(S, side, c, am, zm, r) {
    const p = fp(side, c);
    if (S.k < 1.5) {                                                                     // title size: a crisp 5px ring + hand, pixelled by hand
      const a = S.P(...p(am, zm)), X = Math.round(a[0]) - 2, Y = Math.round(a[1]) - 2, x = S.x;
      x.fillStyle = '#000'; x.fillRect(X - 1, Y - 1, 7, 7);
      x.fillStyle = '#fff'; x.fillRect(X + 1, Y, 3, 1); x.fillRect(X + 1, Y + 4, 3, 1); x.fillRect(X, Y + 1, 1, 3); x.fillRect(X + 4, Y + 1, 1, 3); x.fillRect(X + 2, Y + 1, 1, 2);
      return;
    }
    disc(S, side, c, am, zm, r + 1, 'b16'); disc(S, side, c, am, zm, r, 'paper');
    S.lineF(p(am, zm), p(am, zm + r * 0.75)); S.lineF(p(am, zm), p(am + r * 0.6 / 13.4, zm - r * 0.25));
  }
  // texture only where it has room to read: at k=1 (title screen) a pattern packs twice as tight, so use solid ink
  const tex = (S, pk, solid = 'b16') => S.k >= 1.5 ? pk : solid;
  // ground pad: a plain slab inset from the footprint so neighbours stay separate
  // (no outline on its back edges, so they never draw a line between the masses standing on it)
  function pad(S, e = 0.14, pk = 'paper') {
    const f = 3 - e;
    S.poly([[e, e, 1], [f, e, 1], [f, f, 1], [e, f, 1]], pk, false);
    S.poly([[e, f, 0], [f, f, 0], [f, f, 1], [e, f, 1]], 'paper'); S.poly([[f, e, 0], [f, f, 0], [f, f, 1], [f, e, 1]], 'b16');
  }
  // crenellations around a rectangle top at height z (merlons depth-sorted)
  function crenel(S, u0, v0, u1, v1, z, hm, s, g, t, sides, lit = 'paper') {
    const m = [];
    const run = (len, f) => { const n = Math.max(1, Math.round((len + g) / (s + g))), st = (len - n * s) / Math.max(1, n - 1); for (let i = 0; i < n; i++) f(i * (s + st)); };
    if (sides.includes('n')) run(u1 - u0, a => m.push([u0 + a, v0, u0 + a + s, v0 + t]));
    if (sides.includes('w')) run(v1 - v0, a => m.push([u0, v0 + a, u0 + t, v0 + a + s]));
    if (sides.includes('s')) run(u1 - u0, a => m.push([u0 + a, v1 - t, u0 + a + s, v1]));
    if (sides.includes('e')) run(v1 - v0, a => m.push([u1 - t, v0 + a, u1, v0 + a + s]));
    m.sort((p, q) => (p[0] + p[1]) - (q[0] + q[1]));
    for (const b of m) S.box(b[0], b[1], b[2], b[3], z, z + hm, { top: lit, left: lit, right: 'b16' });
  }
  // dark cupola dome on height z (radius r tiles): solid ink half-ellipse, paper rim, paper highlight on the lit side
  function cupola(S, u, v, r, z) {
    const a = S.P(u, v, z), k = S.k, rx = r * 12 * k * 1.414, ry = rx * 0.95, x = S.x;
    x.fillStyle = '#000'; x.beginPath(); x.ellipse(a[0], a[1], rx + 1, ry + 1, 0, Math.PI, 2 * Math.PI); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(a[0], a[1], rx, ry, 0, Math.PI, 2 * Math.PI); x.fill();
    x.fillRect(Math.round(a[0] - rx), Math.round(a[1]), Math.round(2 * rx) + 1, 1);
    if (k >= 1.5) { x.fillStyle = '#000'; for (let t = 0.62; t < 1.05; t += 0.04) { const q = Math.PI + t; x.fillRect(Math.round(a[0] + Math.cos(q) * rx * 0.7), Math.round(a[1] + Math.sin(q) * ry * 0.7), 2, 2); } }
    else { x.fillStyle = '#000'; x.fillRect(Math.round(a[0] - rx * 0.5), Math.round(a[1] - ry * 0.6), 1, 2); }
  }
  // thin pole: 1 game px of ink with a paper halo at every scale (S.post is 2px wide at k=1)
  function pole(S, u, v, z0, z1) {
    const a = S.P(u, v, z0), b = S.P(u, v, z1), w = S.k >= 1.5 ? 2 : 1, X = Math.round(a[0]) - (w >> 1), Y = Math.round(b[1]), H = Math.round(a[1] - b[1]) + 1;
    S.x.fillStyle = '#000'; S.x.fillRect(X - 1, Y - 1, w + 2, H + 1); S.x.fillStyle = '#fff'; S.x.fillRect(X, Y, w, H);
  }
  // flag on a pole: dark swallow-tail cloth with a paper stripe
  function flag(S, u, v, z0, z1, len = 0.55, ht = 6) {
    pole(S, u, v, z0, z1);
    S.poly([[u, v, z1], [u + len, v - 0.05, z1 - 0.8], [u + len * 0.75, v - 0.04, z1 - ht * 0.55], [u + len, v - 0.05, z1 - ht], [u, v, z1 - ht + 0.5]], 'b16');
    if (S.k >= 1.5) S.lineF([u + 0.06, v, z1 - ht * 0.5], [u + len * 0.62, v - 0.035, z1 - ht * 0.55], false);
  }
  // gable roof with the ridge along u; mid() runs between the back slope and the front slope (chimneys)
  function roofU(S, u0, v0, u1, v1, z, rh, lit, back, mid) {
    const vm = (v0 + v1) / 2;
    S.poly([[u0, v0, z], [u1, v0, z], [u1, vm, z + rh], [u0, vm, z + rh]], back);
    if (mid) mid(vm);
    S.poly([[u0, vm, z + rh], [u1, vm, z + rh], [u1, v1, z], [u0, v1, z]], lit);
    S.poly([[u1, v0, z], [u1, v1, z], [u1, vm, z + rh]], 'b16');
    S.lineF([u0 + 0.05, vm + 0.02, z + rh - 0.8], [u1 - 0.03, vm + 0.02, z + rh - 0.8], false);      // ridge
    S.lineF([u0 + 0.05, v1 - 0.03, z + 0.9], [u1 - 0.05, v1 - 0.03, z + 0.9], false);                // eave
    S.lineF([u1, v0 + 0.06, z + 0.8], [u1, vm, z + rh - 1], false); S.lineF([u1, vm, z + rh - 1], [u1, v1 - 0.06, z + 0.8], false); // verge
  }
  // low hipped roof, ridge along u
  function hipU(S, u0, v0, u1, v1, z, rh, pl, pr) {
    const d = (v1 - v0) / 2, vm = v0 + d, a = Math.min(u0 + d, (u0 + u1) / 2), b = Math.max(u1 - d, (u0 + u1) / 2);
    S.poly([[u0, v0, z], [u1, v0, z], [b, vm, z + rh], [a, vm, z + rh]], pr);
    S.poly([[u0, v1, z], [u1, v1, z], [b, vm, z + rh], [a, vm, z + rh]], pl);
    S.poly([[u1, v0, z], [u1, v1, z], [b, vm, z + rh]], pr);
    S.lineF([b, vm, z + rh - 0.5], [u1 - 0.05, v1 - 0.03, z + 0.6], false);
    S.lineF([a + 0.04, vm, z + rh - 0.6], [b - 0.02, vm, z + rh - 0.6], false);
  }
  // mansard: steep slopes rising h, inset d, flat top
  function mansard(S, u0, v0, u1, v1, z, h, d, pl, pr, top) {
    const A = u0 + d, B = u1 - d, C = v0 + d, D = v1 - d;
    S.poly([[A, C, z + h], [B, C, z + h], [B, D, z + h], [A, D, z + h]], top);
    S.poly([[u0, v1, z], [u1, v1, z], [B, D, z + h], [A, D, z + h]], pl);
    S.poly([[u1, v0, z], [u1, v1, z], [B, D, z + h], [B, C, z + h]], pr);
    S.lineF([B, D, z + h - 0.3], [u1 - 0.03, v1 - 0.03, z + 0.4], false);
  }
  // steep four-sided spire / pyramid cap
  function spire(S, u0, v0, u1, v1, z, h, pl, pr) {
    const A = [(u0 + u1) / 2, (v0 + v1) / 2, z + h];
    S.poly([[u0, v1, z], [u1, v1, z], A], pl);
    S.poly([[u1, v1, z], [u1, v0, z], A], pr);
    S.lineF([u1, v1, z + 0.5], [A[0], A[1], A[2] - 1], false);
  }
  // capped chimney stack standing at z0
  function stack(S, u0, v0, u1, v1, z0, z1, lit = 'paper', dark = 'b16') {
    S.box(u0, v0, u1, v1, z0, z1, { top: 'b16', left: lit, right: dark });
    S.box(u0 - 0.04, v0 - 0.04, u1 + 0.04, v1 + 0.04, z1, z1 + 1.6, { top: 'b16', left: 'paper', right: 'b16' });
  }

  // =============================================================================================
  // tc_0  MEDIEVAL 1347 : one tall stone keep (crenellated, one flag) on the left, one timber great
  //                       hall with a dark roof and a stone chimney on the right
  // =============================================================================================
  function tc0(S) {
    const hi = S.k >= 1.5;
    pad(S);
    // --- keep ---
    const K0 = 0.34, K1 = 1.2, C0 = 1.36, C1 = 2.22, KZ = 39;
    S.box(K0, C0, K1, C1, 1, KZ, { top: 'b16', left: 'paper', right: tex(S, 'tcStoneD') });
    line(S, 'L', C1, K0, K1, 4);                                                        // plinth
    arch(S, 'L', C1, 0.62, 0.92, 1, 7);                                                 // gate
    for (const u of [0.5, 1.0]) face(S, 'L', C1, u, u + 0.06, 15, 21, 'b16', false);    // arrow slits
    arch(S, 'L', C1, 0.66, 0.88, 26, 30.5);                                             // hall window
    if (hi) face(S, 'R', K1, 1.62, 1.82, 22.5, 31.5, 'b16', false);                      // clear the stone courses round the slit
    face(S, 'R', K1, 1.68, 1.76, 24, 30, 'paper', false);                               // shadow-side slit
    // parapet (overhanging) + merlons; at title size the back merlons are solid ink so the top reads as one crown
    const P0 = K0 - 0.07, P1 = K1 + 0.07, Q0 = C0 - 0.07, Q1 = C1 + 0.07, PZ = KZ + 3.5;
    if (hi) for (let u = K0 + 0.12; u < K1; u += 0.2) S.lineF([u, C1, KZ - 2], [u, C1, KZ]);   // corbels
    S.box(P0, Q0, P1, Q1, KZ, PZ, { top: 'b16', left: 'paper', right: 'b16' });
    const ms = hi ? 0.24 : 0.3, mg = hi ? 0.18 : 0.42, mt = hi ? 0.12 : 0.16;            // title size: fewer, chunkier merlons
    crenel(S, P0, Q0, P1, Q1, PZ, 4, ms, mg, mt, 'nw', hi ? 'paper' : 'b16');
    flag(S, (K0 + K1) / 2, (C0 + C1) / 2, PZ, 62, 0.62, 7);
    crenel(S, P0, Q0, P1, Q1, PZ, 4, ms, mg, mt, 'se');
    // --- great hall: one gabled block, ridge along u ---
    const U0 = 1.56, U1 = 2.62, V0 = 0.44, V1 = 1.4, HZ = 12;
    S.box(U0, V0, U1, V1, 1, HZ, { top: 'b16', left: 'paper', right: 'b16' });
    // lit wall: a base line, door, two windows; in game two timber posts + one rail
    line(S, 'L', V1, U0, U1, 3);
    if (hi) { for (const u of [1.88, 2.3]) S.lineF([u, V1, 3], [u, V1, HZ]); line(S, 'L', V1, U0, U1, 9.5); }
    face(S, 'L', V1, 1.98, 2.2, 1, 9.5, 'b16');                                          // door
    win(S, 'L', V1, 1.68, 1.8, 5, 8); win(S, 'L', V1, 2.38, 2.5, 5, 8);
    // shadow end: base line + one lit window (+ two paper posts in game)
    if (hi) for (const v of [0.68, 1.16]) S.lineF([U1, v, 3], [U1, v, HZ - 0.5], false);
    line(S, 'R', U1, V0 + 0.03, V1 - 0.03, 3, false);
    win(S, 'R', U1, 0.84, 1.0, 5, 8);
    // steep dark roof with the chimney rising through the back slope
    const R0 = U0 - 0.08, R1 = U1 + 0.08, W0 = V0 - 0.1, W1 = V1 + 0.12, RH = 13;
    roofU(S, R0, W0, R1, W1, HZ, RH, tex(S, 'tcRoofN'), 'b16', () => stack(S, 2.26, 0.58, 2.44, 0.76, HZ + 6, 34, 'paper', 'b16'));
  }

  // =============================================================================================
  // tc_1  RENAISSANCE 1520 : pale stucco palazzo with an arched loggia and a low dark tile roof;
  //                          ONE clock tower behind it, topped by a belfry and a dome
  // =============================================================================================
  function tc1(S) {
    const hi = S.k >= 1.5;
    pad(S);
    // --- clock tower (back left) ---
    const T0 = 1.74, T1 = 2.64, A0 = 0.36, A1 = 1.26, TZ = 40;
    const rim = hi ? 'paper' : 'b16';                                                      // stone bands: solid ink at title size
    S.box(T0, A0, T1, A1, 1, TZ, { top: 'b16', left: 'paper', right: 'b16' });
    clock(S, 'L', A1, (T0 + T1) / 2, 34, hi ? 3.6 : 3.2);
    S.box(T0 - 0.05, A0 - 0.05, T1 + 0.05, A1 + 0.05, TZ, TZ + 1.5, { top: 'b16', left: rim, right: 'b16' });
    // belfry: open arches (one per face at title size)
    S.box(T0, A0, T1, A1, TZ + 1.5, TZ + 10, { top: 'b16', left: 'paper', right: 'b16' });
    if (!hi) arch(S, 'L', A1, T0 + 0.3, T0 + 0.6, TZ + 3, TZ + 6, 'b16', false);
    else for (const a of [0.16, 0.5]) { arch(S, 'L', A1, T0 + a, T0 + a + 0.24, TZ + 3, TZ + 6.2, 'b16', false); arch(S, 'R', T1, A0 + a, A0 + a + 0.24, TZ + 3, TZ + 6.2, 'paper', false); }
    S.box(T0 - 0.05, A0 - 0.05, T1 + 0.05, A1 + 0.05, TZ + 10, TZ + 11.5, { top: 'b16', left: rim, right: 'b16' });
    // drum, dome, finial (the one pole)
    const cu = (T0 + T1) / 2, cv = (A0 + A1) / 2;
    S.box(cu - 0.26, cv - 0.26, cu + 0.26, cv + 0.26, TZ + 11.5, TZ + 14, { top: 'b16', left: 'paper', right: 'b16' });   // drum
    cupola(S, cu, cv, 0.34, TZ + 14);
    pole(S, cu, cv, TZ + 19, TZ + 25);
    if (hi) { const a = S.P(cu, cv, TZ + 23); S.x.fillStyle = '#fff'; S.x.fillRect(Math.round(a[0]) - 2, Math.round(a[1]), 6, 1); }
    // --- palazzo: one long block ---
    const U0 = 0.34, U1 = 2.66, V0 = 1.44, V1 = 2.56, PZ = 20;
    S.box(U0, V0, U1, V1, 1, PZ, { top: 'b16', left: 'paper', right: 'b16' });
    // lit facade: loggia of four arches, one string course, four upper windows (caps in game only)
    for (let i = 0; i < 4; i++) { const a = U0 + 0.2 + i * 0.56; arch(S, 'L', V1, a, a + 0.36, 1, 6); }
    line(S, 'L', V1, U0, U1, 10);
    for (let i = 0; i < 4; i++) {
      const c = U0 + 0.38 + i * 0.56;
      win(S, 'L', V1, c - 0.08, c + 0.08, 12.5, 17);
      if (hi) S.lineF([c - 0.13, V1, 18.2], [c + 0.13, V1, 18.2]);
    }
    // shadow end: two paper arches (+ two paper windows in game)
    for (const v of [1.62, 2.1]) { arch(S, 'R', U1, v, v + 0.3, 1, 6, 'paper', false); if (hi) win(S, 'R', U1, v + 0.07, v + 0.23, 12.5, 17); }
    if (hi) line(S, 'R', U1, V0 + 0.03, V1 - 0.03, 10, false);
    // cornice + low hipped tile roof
    S.box(U0 - 0.06, V0 - 0.06, U1 + 0.06, V1 + 0.06, PZ, PZ + 1.8, { top: 'b16', left: 'paper', right: 'b16' });
    hipU(S, U0 - 0.06, V0 - 0.06, U1 + 0.06, V1 + 0.06, PZ + 1.8, 6, tex(S, 'tcTile'), 'b16');
  }

  // =============================================================================================
  // tc_2  INDUSTRIAL 1880 : dark brick city hall with pale stone trim and a slate mansard;
  //                         ONE tall clock tower on the front corner (entrance), one dark chimney stack on the left
  // =============================================================================================
  function tc2(S) {
    const hi = S.k >= 1.5;
    pad(S);
    // --- main block: solid dark brick, pale stone base, string course, corner quoins and window frames ---
    const U0 = 0.32, U1 = 2.68, V0 = 0.92, V1 = 2.14, BZ = 18;
    S.box(U0, V0, U1, V1, 1, BZ, { top: 'b16', left: 'b16', right: 'b16' });
    // stone dressings: base course on both faces, front quoin; string course in game only
    face(S, 'L', V1, U0, U1, 1, 3, 'paper', false); face(S, 'R', U1, V0, V1, 1, 3, 'paper', false);
    face(S, 'L', V1, U1 - 0.07, U1, 3, BZ, 'paper', false);                                 // front quoin (splits lit / shadow)
    if (hi) { face(S, 'L', V1, U0, U1, 9.5, 10.5, 'paper', false); face(S, 'R', U1, V0, V1, 9.5, 10.5, 'paper', false); }
    // lit face: two bays each side of the tower; title size = one tall arched paper window per bay,
    // in game = two storeys (paper frame + dark pane below, arched paper window above)
    for (const u of [0.5, 0.9, 1.3]) {
      if (!hi) { arch(S, 'L', V1, u, u + 0.16, 5, 13.5, 'paper', false); continue; }
      face(S, 'L', V1, u - 0.02, u + 0.2, 4, 8.6, 'paper', false); face(S, 'L', V1, u + 0.02, u + 0.16, 4.6, 8, 'b16', false);
      arch(S, 'L', V1, u, u + 0.18, 12, 14.6, 'paper', false);
    }
    // shadow face: solid brick (two paper windows in game only)
    if (hi) for (const v of [1.06, 1.44]) { win(S, 'R', U1, v, v + 0.16, 4.5, 8.2); arch(S, 'R', U1, v, v + 0.16, 12, 14.6, 'paper', false); }
    // cornice + slate mansard (dark, with a paper kerb line; slate courses in game)
    S.box(U0 - 0.06, V0 - 0.06, U1 + 0.06, V1 + 0.06, BZ, BZ + 1.6, { top: 'b16', left: 'paper', right: 'paper' });
    const MZ = BZ + 1.6, MH = 7, D = 0.24;
    mansard(S, U0 - 0.06, V0 - 0.06, U1 + 0.06, V1 + 0.06, MZ, MH, D, 'b16', 'b16', 'b16');
    if (hi) for (const f of [0.35, 0.7]) S.lineF([U0 - 0.06 + D * f + 0.02, V1 + 0.06 - D * f, MZ + MH * f], [U1 + 0.06 - D * f - 0.03, V1 + 0.06 - D * f, MZ + MH * f], false);
    S.lineF([U0 + D - 0.02, V1 + 0.06 - D, MZ + MH - 0.4], [U1 + 0.06 - D, V1 + 0.06 - D, MZ + MH - 0.4], false);
    // one chimney stack on the left end of the roof, clear of the tower
    stack(S, 0.36, 1.62, 0.6, 1.82, MZ + 3, 38, 'b16', 'b16');                              // dark brick stack, pale cap
    // --- clock tower rising from the entrance ---
    const A0 = 1.84, A1 = 2.5, B0 = 1.6, B1 = 2.34, TZ = 34;
    S.box(A0, B0, A1, B1, 1, TZ, { top: 'b16', left: 'b16', right: 'b16' });
    face(S, 'L', B1, A0, A1, 1, 3, 'paper', false); face(S, 'R', A1, B0, B1, 1, 3, 'paper', false);
    face(S, 'L', B1, A1 - 0.07, A1, 3, TZ, 'paper', false);                                 // front quoin
    if (hi) {
      face(S, 'L', B1, A0, A1, 9.5, 10.5, 'paper', false); face(S, 'R', A1, B0, B1, 9.5, 10.5, 'paper', false);
      face(S, 'L', B1, A0, A0 + 0.07, 3, TZ, 'paper', false); face(S, 'R', A1, B0, B0 + 0.07, 3, TZ, 'paper', false);
      arch(S, 'L', B1, 1.99, 2.35, 3, 7.6, 'paper', false); arch(S, 'L', B1, 2.05, 2.29, 3, 7.6, 'b16', false);   // stone-framed door
      face(S, 'R', A1, 1.9, 2.04, 16, 26, 'paper', false);
    } else arch(S, 'L', B1, 2.04, 2.3, 3, 7.4, 'paper', false);                             // door = one paper arch
    arch(S, 'L', B1, 2.1, 2.24, 15, 25, 'paper', false);                                  // tall stair window
    // pale stone clock stage with a big dial
    S.box(A0 - 0.06, B0 - 0.06, A1 + 0.06, B1 + 0.06, TZ, TZ + 1.5, { top: 'b16', left: 'paper', right: 'paper' });
    S.box(A0, B0, A1, B1, TZ + 1.5, TZ + 12, { top: 'b16', left: 'paper', right: 'b16' });
    clock(S, 'L', B1, (A0 + A1) / 2, TZ + 6.8, hi ? 4 : 3.4);
    if (hi) disc(S, 'R', A1, (B0 + B1) / 2, TZ + 6.8, 3.2, 'paper');
    S.box(A0 - 0.07, B0 - 0.07, A1 + 0.07, B1 + 0.07, TZ + 12, TZ + 13.5, { top: 'b16', left: 'paper', right: 'paper' });
    // steep slate cap + finial (the one pole)
    spire(S, A0 - 0.03, B0 - 0.03, A1 + 0.03, B1 + 0.03, TZ + 13.5, 14, 'b16', 'b16');
    pole(S, (A0 + A1) / 2, (B0 + B1) / 2, TZ + 26, 63);
    // entrance steps (in game only: at title size a 1px slab is just a stray line)
    if (hi) S.box(1.8, B1, 2.54, 2.58, 1, 2.2, { top: 'paper', left: 'paper', right: 'b16' });
  }

  // =============================================================================================
  // tc_3  MODERN 1985 : one concrete HQ block wrapped in dark glass bands, rooftop helipad,
  //                     ONE radio mast
  // =============================================================================================
  function tc3(S) {
    const hi = S.k >= 1.5;
    pad(S);
    const U0 = 0.3, U1 = 2.7, V0 = 0.34, V1 = 2.56, HZ = 33;
    S.box(U0, V0, U1, V1, 1, HZ, { top: 'paper', left: 'paper', right: 'b16' });
    // glass bands: dark on the lit face (paper mullions in game), paper-edged on the shadow face
    for (const z of [11, 18, 25]) {
      face(S, 'L', V1, U0 + 0.1, U1 - 0.1, z, z + 4, 'b16');
      if (hi) for (let u = U0 + 0.4; u < U1 - 0.2; u += 0.3) S.lineF([u, V1, z + 0.6], [u, V1, z + 3.4], false);
      if (hi) line(S, 'R', U1, V0 + 0.1, V1 - 0.1, z - 0.6, false); line(S, 'R', U1, V0 + 0.1, V1 - 0.1, z + 4.6, false);
    }
    // glass lobby under a deep canopy
    face(S, 'L', V1, 0.9, 2.1, 1, 7, 'b16');
    if (hi) for (let u = 1.2; u < 2.05; u += 0.3) S.lineF([u, V1, 1.5], [u, V1, 6.5], false);
    if (hi) S.box(0.8, V1, 2.2, V1 + 0.2, 7, 8.4, { top: 'b16', left: 'paper', right: 'b16' });
    else line(S, 'L', V1, 0.84, 2.16, 8);                                                  // title size: canopy = one eave line
    if (hi) line(S, 'R', U1, V0 + 0.1, V1 - 0.1, 7, false);
    // parapet, flat roof, helipad
    S.box(U0 - 0.03, V0 - 0.03, U1 + 0.03, V1 + 0.03, HZ, HZ + 1.5, { top: 'b16', left: 'paper', right: 'b16' });
    S.poly([[U0 + 0.08, V0 + 0.08, HZ + 1.5], [U1 - 0.08, V0 + 0.08, HZ + 1.5], [U1 - 0.08, V1 - 0.08, HZ + 1.5], [U0 + 0.08, V1 - 0.08, HZ + 1.5]], 'paper', false);
    const hc = [1.62, 1.58], R = 0.72, RZ = HZ + 1.5;
    const ring = (r, pk) => { const q = []; for (let i = 0; i < 28; i++) { const t = i / 28 * Math.PI * 2; q.push([hc[0] + Math.cos(t) * r, hc[1] + Math.sin(t) * r, RZ]); } S.poly(q, pk, false); };
    ring(R, 'b16'); ring(R - 0.1, 'paper');
    { const a = S.P(hc[0], hc[1], RZ), X = Math.round(a[0]), Y = Math.round(a[1]), k = S.k, s = Math.max(1, Math.round(1.5 * k));
      const hw = Math.round(3 * k), hh = Math.round(3 * k);
      S.x.fillStyle = '#fff'; S.x.fillRect(X - hw, Y - hh, s, 2 * hh + 1); S.x.fillRect(X + hw - s + 1, Y - hh, s, 2 * hh + 1); S.x.fillRect(X - hw, Y, 2 * hw + 1, Math.max(1, Math.round(k))); }
    // radio mast on the back corner (the one pole) with a small beacon
    const mu = 0.62, mv = 0.66;
    S.box(mu - 0.1, mv - 0.1, mu + 0.1, mv + 0.1, RZ, RZ + 3, { top: 'b16', left: 'paper', right: 'b16' });
    pole(S, mu, mv, RZ + 3, 60);
    { const a = S.P(mu, mv, 60); S.x.fillStyle = '#fff'; S.x.fillRect(Math.round(a[0]) - 1, Math.round(a[1]) - 1, 3 + (S.k > 1 ? 1 : 0), 2); }
  }

  return {
    tc_0: { w: 3, h: 3, maxZ: 66, top: 43, smoke: [[2.35, 0.67, 36]], draw: tc0 },
    tc_1: { w: 3, h: 3, maxZ: 66, top: 28, smoke: [], draw: tc1 },
    tc_2: { w: 3, h: 3, maxZ: 66, top: 27, smoke: [[0.48, 1.72, 40]], draw: tc2 },
    tc_3: { w: 3, h: 3, maxZ: 66, top: 35, smoke: [], draw: tc3 },
  };
})());
