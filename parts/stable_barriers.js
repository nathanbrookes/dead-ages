// stable_barriers.js — STABLE (medieval stable_0, renaissance stable_1, both 3x2) and the two field barriers:
// cheval_0 (medieval cheval de frise, 1x1) and barbed_2 (industrial barbed-wire concertina, 1x1).
// Buffer colours are inverted: '#fff' = INK, '#000' = PAPER.  +u = down-right (shadow), +v = down-left (lit).
// Clarity rules: one long low mass + one dark roof; the lit face carries the stall doors and a horse looking
// out (the "stable" read), the shadow end is dark with a single paper feature; one prop, at most one thin element.
// Barriers are thin ink lines only (no paper fill) so units behind them stay visible.
var PART_RECIPES = Object.assign(window.PART_RECIPES || {}, (function () {
  const R = Math.round, INK = '#fff', PAP = '#000';
  // ---------------------------------------------------------------- patterns (prefix sb_)
  PATC.sb_roof = mkPat((i, j) => !(j % 6 === 5 && (i + ((j / 6 | 0) & 1) * 6) % 12 < 5));   // dark boards/thatch, sparse broken paper courses
  PATC.sb_tile = mkPat((i, j) => !(j % 4 === 3 && (i + ((j >> 2) & 1) * 3) % 6 < 2));    // dark tiles, paper ticks

  const big = S => S.k >= 1.5;
  // arched opening on the lit (+v) face, rise in px
  function archL(S, u0, u1, z0, z1, v, rise, pk = 'b16') {
    const um = (u0 + u1) / 2, r = (u1 - u0) / 2, pts = [[u0, v, z0], [u1, v, z0], [u1, v, z1]];
    for (let i = 1; i < 8; i++) { const t = Math.PI * i / 8; pts.push([um + r * Math.cos(t), v, z1 + rise * Math.sin(t)]); }
    pts.push([u0, v, z1]); S.poly(pts, pk);
  }
  // horse head looking out of a stall over its half door, in profile facing +u (down the wall, so the muzzle stays
  // clear of the sloping door top): the neck rises in the dark opening and the long head pokes out past the stall
  // post (ink halo where it crosses the pale wall). Two hand-pixelled sizes (k1 / k2); (u,v,z) is the bottom-left
  // corner of the neck.
  const HORSE2 = [
    '...o.o.........',
    '..ooooo........',
    '.oooo#oo.......',
    '.ooooooooo.....',
    'oooooooooooo...',
    'ooooo..ooooooo.',
    'ooooo....oooooo',
    'ooooo.....oooo#',
    'ooooo......ooo.',
    'ooooo..........',
    'ooooo..........',
    'ooooo..........',
  ];
  const HORSE1 = [
    '.o.o.....',
    'ooooo....',
    'oooo#oo..',
    'oo.oooooo',
    'oo....oo#',
    'oo.......',
  ];
  function horse(S, u, v, z) {
    const rows = S.k >= 1.5 ? HORSE2 : HORSE1, s = Math.max(1, R(S.k >= 1.5 ? S.k / 2 : S.k)), a = S.P(u, v, z);
    const w = rows[0].length, h = rows.length, X = R(a[0]), Y = R(a[1]) - h * s + (rows === HORSE2 ? 2 : 1) * s;   // neck foot tucked behind the door
    const at = (i, j) => (rows[j] || '')[i] || '.';
    S.x.fillStyle = INK;   // ink halo: invisible on the dark stall, an outline where the muzzle crosses the pale wall
    for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) if (at(i, j) === '.' && (at(i - 1, j) !== '.' || at(i + 1, j) !== '.' || at(i, j - 1) !== '.' || at(i, j + 1) !== '.') && j < h)
      S.x.fillRect(X + i * s, Y + j * s, s, s);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = at(i, j); if (c === '.') continue; S.x.fillStyle = c === '#' ? INK : PAP; S.x.fillRect(X + i * s, Y + j * s, s, s); }
  }
  // stable half door on the lit face: plain paper lower leaf (inset so its outline reads) under the dark open top
  function stall(S, a, b, v, zDoor) {
    S.faceL(a + 0.03, b - 0.03, 0, zDoor, v, 'b0');
  }

  // ================================================================ MEDIEVAL STABLE (3x2)
  // long low timber barn under a steep dark roof; three wide stall openings on the lit side with plain paper half
  // doors and a horse looking out of the middle one; hayloft hatch in the dark gable end, one hay bale by the end.
  const stable_0 = S => {
    const u0 = 0.32, u1 = 2.58, v0 = 0.45, v1 = 1.4, H = 13, DZ = 3.5;
    S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
    // three stall openings: dark tops, paper half doors; the horse looks out of the middle one
    const n = 3, sw = 0.5, gap = (u1 - u0 - n * sw) / (n + 1), st = i => u0 + gap + i * (sw + gap);
    for (let i = 0; i < n; i++) S.faceL(st(i), st(i) + sw, 0, 10.5, v1, 'b16');
    S.gableU(u0 - 0.08, v0 - 0.08, u1 + 0.08, v1 + 0.12, H, 8, { back: 'sb_roof', roof: 'sb_roof', end: 'b16' });
    S.lineF([u0 - 0.08, v1 + 0.12, H + 0.6], [u1 + 0.08, v1 + 0.12, H + 0.6], false);
    S.lineF([u1 + 0.08, v0 - 0.08, H + 0.6], [u1 + 0.08, v1 + 0.12, H + 0.6], false);
    horse(S, st(1) + 0.04, v1, DZ);
    for (let i = 0; i < n; i++) stall(S, st(i), st(i) + sw, v1, DZ);
    // hayloft hatch: paper square in the dark gable end
    const vm = (v0 + v1) / 2;
    S.faceR(vm - 0.17, vm + 0.17, H + 0.8, H + 4.6, u1 + 0.08, 'b0');
    // prop: hay bale against the shadow end
    S.box(u1 + 0.14, 0.95, u1 + 0.36, 1.35, 0, 4, { top: 'b0', left: 'b0', right: 'b16' });
    if (big(S)) S.lineF([u1 + 0.14, 1.35, 2], [u1 + 0.36, 1.35, 2]);
  };

  // ================================================================ RENAISSANCE STABLE (3x2)
  // pale plaster range with three arched stall doors (half doors, a horse looking out), dark hipped tile roof, a small
  // louvred cupola with a one-sided weathervane pennant, and a stone water trough at the shadow end.
  const stable_1 = S => {
    const u0 = 0.32, u1 = 2.56, v0 = 0.45, v1 = 1.4, H = 13;
    S.box(u0, v0, u1, v1, 0, H, { top: 'b0', left: 'b0', right: 'b16' });
    S.lineF([u0, v1, 1.5], [u1, v1, 1.5]);                                // stone plinth line
    S.lineF([u1, v0 + 0.04, 1.5], [u1, v1, 1.5], false);
    // three wide stall doors under shallow stone arches: dark tops, paper half doors, a horse in the middle one
    const n = 3, sw = 0.52, gap = (u1 - u0 - n * sw) / (n + 1), st = i => u0 + gap + i * (sw + gap);
    for (let i = 0; i < n; i++) archL(S, st(i), st(i) + sw, 0, 8.5, v1, 2);
    horse(S, st(1) + 0.04, v1, 3.5);
    for (let i = 0; i < n; i++) stall(S, st(i), st(i) + sw, v1, 3.5);
    // one paper window on the dark end wall
    { const vm = (v0 + v1) / 2; S.faceR(vm - 0.1, vm + 0.1, 6, 10, u1, 'b0'); }
    // hipped tile roof
    const e = 0.07, a0 = u0 - e, a1 = u1 + e, b0 = v0 - e, b1 = v1 + e, rh = 8, vm = (v0 + v1) / 2, hw = (b1 - b0) / 2;
    const A = [a0 + hw, vm, H + rh], B = [a1 - hw, vm, H + rh];
    S.poly([[a0, b0, H], [a1, b0, H], B, A], 'sb_tile');
    S.poly([[a0, b0, H], [a0, b1, H], A], 'sb_tile');
    S.poly([[a0, b1, H], [a1, b1, H], B, A], 'sb_tile');
    S.poly([[a1, b0, H], [a1, b1, H], B], 'b16');
    S.lineF([a0, b1, H + 0.6], [a1, b1, H + 0.6], false);
    S.lineF([a1, b0, H + 0.6], [a1, b1, H + 0.6], false);                // paper eave on the dark hip end
    // cupola: paper louvred lantern, dark cap, one thin vane with a pennant to one side (never a cross)
    const cu = (u0 + u1) / 2, cv = vm, cz = H + rh - 1;
    S.box(cu - 0.17, cv - 0.17, cu + 0.17, cv + 0.17, cz, cz + 5, { top: 'b0', left: 'b0', right: 'b16' });
    if (big(S)) S.lineF([cu, cv + 0.17, cz + 1.2], [cu, cv + 0.17, cz + 4]);   // one louvre slit (k2)
    S.pyr(cu - 0.22, cv - 0.22, cu + 0.22, cv + 0.22, cz + 5, 4, { l: 'sb_tile', r: 'b16' });
    { const p = S.P(cu, cv, cz + 9), X = R(p[0]), Y = R(p[1]), s = Math.max(1, R(S.k));
      S.x.fillStyle = INK; S.x.fillRect(X, Y - 6 * s, 1, 6 * s);
      S.x.fillRect(X + 1, Y - 6 * s, 3 * s, s); S.x.fillRect(X + 1, Y - 5 * s, 2 * s, s); }
    // prop: stone water trough along the shadow end
    S.box(u1 + 0.12, 0.7, u1 + 0.32, 1.28, 0, 3.5, { top: 'b0', left: 'b0', right: 'b0' });
    S.poly([[u1 + 0.16, 0.74, 3.5], [u1 + 0.28, 0.74, 3.5], [u1 + 0.28, 1.24, 3.5], [u1 + 0.16, 1.24, 3.5]], 'b16', false);   // dark water
  };

  // ================================================================ CHEVAL DE FRISE (1x1, medieval)
  // a log along u, run through by two crossed pairs of sharpened stakes. The stakes are drawn as a symmetric X in
  // screen space (an end-on X in world space would line one stake up with the log), then the log is laid over the
  // crossing so four spikes radiate from it. Ink lines + one small paper log.
  const cheval_0 = S => {
    const x = S.x, k = S.k, v = 0.5, zc = 5, us = [0.27, 0.73], arm = 6 * k, sx = 0.62;
    x.fillStyle = INK;
    for (const u of us) {
      const C = S.P(u, v, zc), cx = R(C[0]), cy = R(C[1]);
      for (const d of [1, -1]) {           // d=+1: foot lower-left, tip upper-right; d=-1 mirrored
        const A = [cx - d * sx * arm, cy + arm], B = [cx + d * sx * arm, cy - arm];
        L(A[0], A[1], B[0], B[1], x);
        if (big(S)) {                      // thicken the shaft, keep both sharpened ends 1px
          const f = 0.55, A2 = [cx - d * sx * arm * f, cy + arm * f], B2 = [cx + d * sx * arm * f, cy - arm * f];
          L(A2[0] + 1, A2[1], B2[0] + 1, B2[1], x);
        }
      }
    }
    // the log: paper rod with ink edges along u, end grain ring at the +u end
    const P0 = S.P(0.08, v, zc), P1 = S.P(0.92, v, zc), h = big(S) ? 2 : 1;
    const X0 = R(P0[0]), X1 = R(P1[0]);
    for (let X = X0; X <= X1; X++) {
      const Y = R(P0[1] + (P1[1] - P0[1]) * (X - X0) / (X1 - X0));
      x.fillStyle = INK; x.fillRect(X, Y - h - 1, 1, 2 * h + 3);
      if (X > X0) { x.fillStyle = PAP; x.fillRect(X, Y - h, 1, 2 * h + 1); }
    }
    { const X = X1, Y = R(P1[1]), r = h;          // end grain: paper disc as thick as the rod, ink ring
      x.fillStyle = INK; x.fillRect(X - r, Y - r - 1, 2 * r + 1, 2 * r + 3); x.fillRect(X - r - 1, Y - r, 2 * r + 3, 2 * r + 1);
      x.fillStyle = PAP; x.fillRect(X - r + 1, Y - r, 2 * r - 1, 2 * r + 1); x.fillRect(X - r, Y - r + 1, 2 * r + 1, 2 * r - 1);
      x.fillStyle = INK; if (big(S)) x.fillRect(X, Y, 1, 1); }
  };

  // ================================================================ BARBED WIRE (1x1, industrial)
  // concertina coil along u between short pickets on the tile edges. The coil makes whole turns per tile starting
  // and ending at u=0/u=1, so a line of tiles joins into one continuous coil. Thin ink only, no fill: see-through.
  const barbed_2 = S => {
    const K2 = big(S), v = 0.5, zc = 4.4, rv = K2 ? 0.28 : 0.2, ru = K2 ? 0.04 : 0.12, rz = 3.6, turns = K2 ? 3 : 2, N = 200, x = S.x;
    // rings stand across the axis (v-z plane); u runs exactly 0..1 so tiles join. k2: slight lean along u. k1 (fewer,
    // coarser pixels): the u wobble follows v so each ring opens into a round loop wider than the advance per turn.
    const pt = t => { const a = t * turns * 2 * Math.PI, c = Math.cos(a), sn = Math.sin(a);
      return [K2 ? t + ru * sn : t + ru * (1 - c), v + rv * c, zc + rz * sn]; };
    const segs = []; for (let i = 0; i < N; i++) segs.push([pt(i / N), pt((i + 1) / N)]);
    const back = segs.filter(([p, q]) => p[1] + q[1] < 2 * v), front = segs.filter(([p, q]) => p[1] + q[1] >= 2 * v);
    for (const [p, q] of back) S.lineF(p, q);
    // pickets: one thin stake at each tile edge (2px at k2 = one k1 pixel)
    const pw = K2 ? 2 : 1;
    for (const u of [0, 1]) { const a = S.P(u, v, 0), b = S.P(u, v, 9); x.fillStyle = INK; x.fillRect(R(a[0]) - (pw >> 1), R(b[1]), pw, R(a[1] - b[1]) + 1); }
    for (const [p, q] of front) S.lineF(p, q);
    // barbs: small ink crosses on the wire (k2 only; at k1 they would only thicken the coil)
    if (K2) for (let i = 0, nb = turns * 2; i < nb; i++) { const p = S.P(...pt((i + 0.3) / nb)), X = R(p[0]), Y = R(p[1]); x.fillStyle = INK;
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) x.fillRect(X + dx, Y + dy, 1, 1); }
  };

  return {
    stable_0: { w: 3, h: 2, maxZ: 26, top: 20, smoke: [], draw: stable_0 },
    stable_1: { w: 3, h: 2, maxZ: 36, top: 21, smoke: [], draw: stable_1 },
    cheval_0: { w: 1, h: 1, maxZ: 12, top: 8, smoke: [], draw: cheval_0 },
    barbed_2: { w: 1, h: 1, maxZ: 10, top: 9, smoke: [], draw: barbed_2 },
  };
})());
