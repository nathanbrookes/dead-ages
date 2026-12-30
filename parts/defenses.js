// Dead Ages - defensive buildings: watchtower (1347), cannon bastion (1520), gatling nest (1880),
// missile pad (1985) and the modern tank factory.  Ink '#fff' / paper '#000' in the buffer.
// Clarity pass: one main mass + one roof + at most two signature features each; lit (+v) faces are plain paper with a
// few deliberate ink marks, shadow (+u) faces solid ink with a few paper marks; walls inset from the footprint edge so
// neighbours read as separate; at most one thin pole and two chunky props per building.
var PART_RECIPES = Object.assign(window.PART_RECIPES || {}, (function () {
  const R = Math.round;
  // ---- helpers ----
  const px = (S, X, Y, ink = true, w = 1, h = 1) => { S.x.fillStyle = ink ? '#fff' : '#000'; S.x.fillRect(R(X), R(Y), w, h); };
  function ring(S, cu, cv, r, z, ink = true) {
    const n = 40; for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832;
      S.lineF([cu + r * Math.cos(a), cv + r * Math.sin(a), z], [cu + r * Math.cos(b), cv + r * Math.sin(b), z], ink); }
  }
  // clean 1-bit vertical cylinder: paper on the lit left, solid ink on the shadow right, 1px ink outline, flat paper
  // top (o.open: dark mouth), o.bands: ink rings at those z, o.collar: solid ink band of that height under the top
  function drum(S, u, v, r, z0, z1, o = {}) {
    const a = S.P(u, v, z0), b = S.P(u, v, z1), k = S.k, x = S.x, rx = Math.max(1.5, r * 12 * k * 1.414), ry = Math.max(1, r * 6 * k * 1.414);
    const X0 = Math.floor(a[0] - rx), X1 = Math.ceil(a[0] + rx), sh = o.shade ?? 0.3;
    const cols = []; for (let X = X0; X <= X1; X++) { const t = (X + 0.5 - a[0]) / rx; if (Math.abs(t) <= 1) cols.push([X, t]); }
    cols.forEach(([X, t], i) => {
      const e = Math.sqrt(1 - t * t) * ry, yT = R(b[1] + e), yB = R(a[1] + e), edge = i === 0 || i === cols.length - 1;
      for (let Y = yT; Y <= yB; Y++) {
        const zz = (a[1] + e - Y) / k + z0;
        const band = (o.bands || []).some(z => Math.abs(zz - z) < 0.5 / k) || (o.collar && zz > z1 - o.collar);
        x.fillStyle = edge || Y === yB || band || t > sh ? '#fff' : '#000'; x.fillRect(X, Y, 1, 1);
      }
    });
    const ins = (X, Y) => { const dx = (X + 0.5 - b[0]) / rx, dy = (Y + 0.5 - b[1]) / ry; return dx * dx + dy * dy <= 1; };
    for (let Y = Math.floor(b[1] - ry) - 1; Y <= Math.ceil(b[1] + ry) + 1; Y++) for (let X = X0; X <= X1; X++) {
      if (!ins(X, Y)) continue; const rim = !ins(X - 1, Y) || !ins(X + 1, Y) || !ins(X, Y - 1) || !ins(X, Y + 1);
      const dx = (X + 0.5 - b[0]) / rx, dy = (Y + 0.5 - b[1]) / ry;
      x.fillStyle = rim || (o.open && dx * dx + dy * dy < 0.45) ? '#fff' : '#000'; x.fillRect(X, Y, 1, 1);
    }
  }
  // pixel stamp scaled by k: rows of '#' ink / '.' paper / ' ' clear, centred on X with its bottom row at Y
  function stamp(S, X, Y, rows) {
    const s = Math.max(1, R(S.k)), h = rows.length, w = rows[0].length, x0 = R(X - w * s / 2), y0 = R(Y) - h * s + 1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = rows[j][i]; if (c !== ' ') { S.x.fillStyle = c === '#' ? '#fff' : '#000'; S.x.fillRect(x0 + i * s, y0 + j * s, s, s); } }
  }
  // swallow-tailed pennant on a single pole (screen space)
  function pennant(S, u, v, z, pole) {
    const a = S.P(u, v, z), X = R(a[0]), Y = R(a[1]), ph = Math.max(4, R(pole * S.k));
    px(S, X - 1, Y - ph - 1, false, 3, ph + 2); px(S, X, Y - ph, true, 1, ph + 1);
    stamp(S, X + 1 + 3.5 * Math.max(1, R(S.k)), Y - ph + 4 * Math.max(1, R(S.k)) - 1, ['#######', '#....# ', '#...#  ', '#....# ', '#######']);
  }

  return {
    // =============================================================== MEDIEVAL WATCHTOWER
    // stone keep-base, an overhanging timber fighting gallery (open front, pale back wall so the archer reads) and a
    // steep dark shingle pyramid with a pennant.  Silhouette: narrow shaft -> wide box -> spike.
    watchtower_0: { w: 2, h: 2, maxZ: 70, top: 44, archerZ: 22, smoke: [], draw: S => {
      const big = S.k >= 2;               // k=2 (in game) gets the small marks; k=1 stays plain
      const b0 = 0.56, b1 = 1.44, ZB = 19;                 // stone shaft
      const g0 = 0.26, g1 = 1.74, F = 22, PT = 27, Rz = 44, A = 60, T = 0.09;
      // --- stone shaft: plain pale wall, dark shadow face, plinth course, arched door, one slit each face
      S.box(b0, b0, b1, b1, 0, ZB, { top: 'b16', left: 'b0', right: 'b16' });
      S.lineF([b0, b1, 2.5], [b1, b1, 2.5]); S.lineF([b1, b0, 2.5], [b1, b1, 2.5], false);
      S.poly([[0.86, b1, 0], [1.12, b1, 0], [1.12, b1, 6], [0.99, b1, 8], [0.86, b1, 6]], 'b16');
      S.faceL(0.92, 1.06, 11, 15, b1, 'b16');
      S.faceR(0.9, 1.08, 10.5, 14.5, b1, 'b0');
      // corbel brackets under the gallery (two chunky struts per face)
      for (const u of [0.66, 1.3]) S.poly([[u - 0.05, b1, ZB - 5], [u + 0.05, b1, ZB - 5], [u + 0.05, g1, F - 3], [u - 0.05, g1, F - 3]], 'b16', false);
      for (const v of [0.7, 1.3]) S.poly([[b1, v - 0.05, ZB - 5], [b1, v + 0.05, ZB - 5], [g1, v + 0.05, F - 3], [g1, v - 0.05, F - 3]], 'b16', false);
      // --- gallery floor: dark joist band, pale deck
      S.box(g0, g0, g1, g1, F - 3, F, { top: 'b0', left: 'b16', right: 'b16' });
      // closed back walls up to the eaves: pale inner faces
      S.box(g0, g0, g1, g0 + T, F, Rz, { top: 'b16', left: 'b0', right: 'b0' });
      S.box(g0, g0 + T, g0 + T, g1, F, Rz, { top: 'b16', left: 'b0', right: 'b0' });
      // side posts
      S.box(g1 - 0.1, g0, g1, g0 + 0.1, F, Rz, { top: 'b16', left: 'b0', right: 'b16' });
      S.box(g0, g1 - 0.1, g0 + 0.1, g1, F, Rz, { top: 'b16', left: 'b0', right: 'b16' });
      // front parapets: shadow side dark with paper slits, lit side pale with ink slits
      S.box(g1 - T, g0 + 0.1, g1, g1, F, PT, { top: 'b16', left: 'b16', right: 'b16' });
      if (big) for (const v of [0.62, 1.12]) S.faceR(v, v + 0.16, F + 1.2, PT - 1.2, g1, 'b0');
      S.box(g0 + 0.1, g1 - T, g1, g1, F, PT, { top: 'b16', left: 'b0', right: 'b16' });
      if (big) for (const u of [0.62, 1.12]) S.faceL(u, u + 0.16, F + 1.2, PT - 1.2, g1, 'b16');
      // front corner post
      S.box(g1 - 0.1, g1 - 0.1, g1, g1, F, Rz, { top: 'b16', left: 'b0', right: 'b16' });
      // --- steep pyramid roof: tiled lit plane, solid shadow plane, paper eave + hip
      const e0 = 0.2, e1 = 1.8, ap = [1, 1, A];
      S.poly([[e0, e0, Rz], [e1, e0, Rz], ap], 'b16'); S.poly([[e0, e0, Rz], [e0, e1, Rz], ap], 'b16');
      S.poly([[e0, e1, Rz], [e1, e1, Rz], ap], 'roofD');
      S.poly([[e1, e0, Rz], [e1, e1, Rz], ap], 'b16');
      S.poly([[e0, e1, Rz], [e1, e1, Rz], [e1, e1, Rz - 2], [e0, e1, Rz - 2]], 'b16');
      S.poly([[e1, e0, Rz], [e1, e1, Rz], [e1, e1, Rz - 2], [e1, e0, Rz - 2]], 'b16');
      S.lineF([e0 + 0.04, e1, Rz - 0.6], [e1, e1, Rz - 0.6], false); S.lineF([e1, e0 + 0.04, Rz - 0.6], [e1, e1, Rz - 0.6], false);
      S.lineF([e1, e1, Rz], [1, 1, A], false);
      // one pole: pennant on the finial
      pennant(S, 1, 1, A - 1, 9);
    } },

    // =============================================================== RENAISSANCE BASTION
    // pale battered scarp (salient towards the viewer) carrying one round gun tower with a corbelled crown and a flat
    // gun platform.  Silhouette: low wide trapezoid + drum.
    cannon_1: { w: 2, h: 2, maxZ: 40, top: 22, turretZ: 22, smoke: [], draw: S => {
      const H = 9, bA = 0.24, bB = 1.74, tA = 0.42, tB = 1.58, C = 1, TZ = 22;
      const at = z => bB + (tB - bB) * z / H, bt = z => bA + (tA - bA) * z / H;
      // scarp: terrace, lit face, shadow face
      S.poly([[tA, tA, H], [tB, tA, H], [tB, tB, H], [tA, tB, H]], 'b0');
      S.poly([[bA, bB, 0], [bB, bB, 0], [tB, tB, H], [tA, tB, H]], 'b0');
      S.poly([[bB, bA, 0], [bB, bB, 0], [tB, tB, H], [tB, tA, H]], 'b16');
      // cordon (rounded moulding) at the top of the scarp
      S.lineF([tA, tB, H - 1.2], [tB, tB, H - 1.2]); S.lineF([tB, tA, H - 1.2], [tB, tB, H - 1.2], false);
      // one gun embrasure per face
      { const z = 3, e = at(z), e2 = at(z + 3); S.poly([[0.88, e, z], [1.12, e, z], [1.1, e2, z + 3], [0.9, e2, z + 3]], 'b16');
        S.poly([[e, 0.88, z], [e, 1.12, z], [e2, 1.1, z + 3], [e2, 0.9, z + 3]], 'b0', false); }
      // drum tower: shaft, then a wider corbelled crown whose flat top is the gun platform
      drum(S, C, C, 0.46, H, TZ - 3);
      { const an = 2.1, u = C + 0.46 * Math.cos(an), v = C + 0.46 * Math.sin(an); S.faceL(u - 0.06, u + 0.08, H + 3, H + 7, v + 0.02, 'b16'); }
      drum(S, C, C, 0.56, TZ - 3, TZ, { shade: 0.2 });
      // one pole: pennant at the back of the crown
      pennant(S, C - 0.4, C - 0.4, TZ, 12);
    } },

    // =============================================================== INDUSTRIAL GATLING NEST
    // squat blockhouse with a long firing slit, a gun pit sunk into the roof and the iron pedestal in the middle
    // (plinth/coping lines only at k=2).  Silhouette: low square block with a dark hole in the top.
    gatling_2: { w: 2, h: 2, maxZ: 24, top: 9, turretZ: 11, smoke: [], draw: S => {
      const a = 0.36, b = 1.64, BZ = 9, t = 0.2, FZ = BZ - 3.5, C = 1, big = S.k >= 2;
      // the blockhouse: pale lit face, dark brick shadow face
      S.box(a, a, b, b, 0, BZ, { top: 'b0', left: 'b0', right: 'b16' });
      // stone trim: plinth and coping lines; long firing slit and a low door on the lit face, paper slit on the shadow face
      if (big) { S.faceL(a, b, 0, 1.4, b, 'b16'); S.lineF([b, a + 0.04, 1.4], [b, b, 1.4], false); S.lineF([a, b, BZ - 1.4], [b, b, BZ - 1.4]); S.lineF([b, a + 0.04, BZ - 1.4], [b, b, BZ - 1.4], false); }
      S.faceL(0.52, 1.08, 3.6, 5.2, b, 'b16');
      S.faceL(1.22, 1.46, 0, 5, b, 'b16');
      if (big) S.faceR(0.6, 1.32, 3.6, 5.2, b, 'b0'); else S.lineF([b, 0.62, 4.4], [b, 1.3, 4.4], false);
      // the gun pit sunk into the roof: dark floor, pale far wall, dark left wall (clipped to the opening)
      { const q0 = a + t, q1 = b - t, op = [[q0, q0, BZ], [q1, q0, BZ], [q1, q1, BZ], [q0, q1, BZ]].map(p => S.P(...p)), x = S.x;
        x.save(); x.beginPath(); op.forEach(([X, Y], i) => i ? x.lineTo(X, Y) : x.moveTo(X, Y)); x.closePath(); x.clip();
        S.poly([[q0, q0, FZ], [q1, q0, FZ], [q1, q1, FZ], [q0, q1, FZ]], 'b16', false);
        S.faceR(q0, q1, FZ, BZ, q0, 'b16');
        S.faceL(q0, q1, FZ, BZ, q0, 'b0');
        x.restore(); x.fillStyle = '#fff'; op.forEach((p, i) => { const q = op[(i + 1) % 4]; L(p[0], p[1], q[0], q[1], x); }); }
      // iron pedestal rising out of the pit: flat top for the game's gatling
      drum(S, C, C, 0.14, FZ, 11, { shade: 0.1 });
    } },

    // =============================================================== MODERN MISSILE PAD
    // concrete pad with a hazard kerb, one tall blast wall at the back (pale, two panel joints, a radar dish) and the
    // launcher turntable in the middle.  Silhouette: flat slab + one tall slab behind.
    missile_3: { w: 2, h: 2, maxZ: 34, top: 15, turretZ: 10, smoke: [], draw: S => {
      const Z = 2.5, C = 1, WZ = Z + 13, big = S.k >= 2;
      S.box(0.24, 0.24, 1.74, 1.74, 0, Z, { top: 'b0', left: 'b0', right: 'b16' });
      S.faceL(0.24, 1.74, 0, Z, 1.74, big ? 'hazard' : 'b16');
      // blast wall along the back-right edge: pale lit face, dark top/end, two panel joints, dark footing
      S.box(0.3, 0.28, 1.7, 0.46, Z, WZ, { top: 'b16', left: 'b0', right: 'b16' });
      if (big) S.faceL(0.3, 1.7, Z, Z + 1.5, 0.46, 'b16');
      for (const u of [0.77, 1.23]) S.lineF([u, 0.46, Z + 1.5], [u, 0.46, WZ]);
      // one pole: radar dish on a short mast at the wall's right end
      { const p = S.P(1.5, 0.37, WZ), X = p[0], Y = p[1], s = Math.max(1, R(S.k));
        px(S, X - 1, Y - 5 * s, false, 3, 5 * s); px(S, X, Y - 5 * s, true, 1, 5 * s);
        stamp(S, X, Y - 5 * s, ['  ####  ', ' #....# ', '#......#', ' #....# ', '  ####  ', '   ##   ']); }
      // launch circle painted on the pad
      if (big) ring(S, C, C, 0.62, Z, true);
      // turntable: wide plinth + slewing drum, flat top for the game's launcher
      drum(S, C, C, 0.36, Z, Z + 3, { shade: 0.2 });
      drum(S, C, C, 0.25, Z + 3, 10);
    } },

    // =============================================================== MODERN TANK FACTORY
    // one long assembly hall under a dark barrel vault, a huge roller door on the lit side, and two tall
    // stacks behind.  Silhouette: hump + two spikes.
    factory_3: { w: 3, h: 3, maxZ: 60, top: 21, smoke: [[0.72, 0.56, 57], [1.32, 0.5, 49]], draw: S => {
      const u0 = 0.36, u1 = 2.46, v0 = 0.98, v1 = 2.42, ZW = 12, HR = 9, N = 14, big = S.k >= 2;
      const vc = (v0 + v1) / 2, hv = (v1 - v0) / 2, zAt = v => ZW + HR * Math.sqrt(Math.max(0, 1 - ((v - vc) / hv) ** 2));
      const vs = []; for (let i = 0; i <= N; i++) vs.push(v0 + (v1 - v0) * i / N);
      // --- two stacks behind the hall (one cap band each, open tops)
      drum(S, 0.72, 0.56, 0.22, 0, 56, { collar: 3, open: 1 });
      drum(S, 1.32, 0.5, 0.19, 0, 48, { collar: 3, open: 1 });
      // --- barrel vault: solid dark, paper ribs, paper crown line
      for (let i = 0; i < N; i++) { const a = vs[i], b = vs[i + 1];
        S.poly([[u0, a, zAt(a)], [u1, a, zAt(a)], [u1, b, zAt(b)], [u0, b, zAt(b)]], 'b16', false); }
      const rib = u => { for (let i = 0; i < N; i++) S.lineF([u, vs[i], zAt(vs[i])], [u, vs[i + 1], zAt(vs[i + 1])], false); };
      for (const u of (big ? [1.06, 1.76] : [1.4])) rib(u);
      // back verge so the hump reads against whatever stands behind
      rib(u0);
      // --- long lit wall: plain pale sheeting, eave line, one roller door, two windows
      S.faceL(u0, u1, 0, ZW, v1, 'b0');
      S.lineF([u0, v1, ZW - 1], [u1, v1, ZW - 1]);
      const d0 = 1.24, d1 = 1.74, DZ = 8;
      S.faceL(d0, d1, 0, DZ, v1, 'b16');
      if (big) for (const z of [DZ - 1.2, DZ - 2.6]) S.lineF([d0 + 0.03, v1, z], [d1 - 0.03, v1, z], false);   // shutter slats
      for (const u of [0.66, 2.04]) S.faceL(u, u + 0.16, 5, 8, v1, 'b16');
      // --- arched gable end (+u, shadow): solid dark, paper verge, springing line and one louvre
      const end = [[u1, v0, 0], [u1, v1, 0]]; for (let i = N; i >= 0; i--) end.push([u1, vs[i], zAt(vs[i])]);
      S.poly(end, 'b16');
      for (let i = 0; i < N; i++) S.lineF([u1, vs[i], zAt(vs[i])], [u1, vs[i + 1], zAt(vs[i + 1])], false);
      S.lineF([u1, v0 + 0.04, ZW - 1], [u1, v1 - 0.04, ZW - 1], false);
      S.faceR(vc - 0.24, vc + 0.24, ZW + 1.5, ZW + 5, u1, 'b0');
      S.faceR(1.3, 1.52, 0, 6, u1, 'b0'); S.faceR(1.35, 1.47, 0, 5, u1, 'b16');
    } },
  };
})());
