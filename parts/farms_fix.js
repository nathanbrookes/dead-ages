// farms_fix.js — FARM art for all four eras (Dead Ages), redrawn calm and readable.
// Recipes: farm_0..farm_3 (2x2), same format as houses_farms.js (overrides its farms).
// Buffer colours are inverted: '#fff' = INK (dark on screen), '#000' = PAPER.
// Rules used here:
//  * a farm is a walkable field: flat paper ground, crop rows as clean evenly spaced dotted lines;
//  * the plot is a closed rectangle inset 0.2 / 0.16 from the lot edge (low fence on the two BACK edges,
//    a plain ground line on the two FRONT edges), so neighbouring fields read as separate plots;
//  * exactly ONE signature feature, small, at the back corner (u+v small):
//      medieval scarecrow / renaissance tower mill / industrial windpump / modern grain silo. No other props.
var PART_RECIPES = Object.assign(window.PART_RECIPES || {}, (function () {
  const R = Math.round, INK = '#fff', PAP = '#000';
  const hi = S => S.k >= 1.6;   // hi = in-game (k2); otherwise title screen / zoomed out

  // hand-pixelled sprite anchored bottom-centre at P(u,v,z), scaled with k. '#' ink, 'o' paper, '.' clear.
  function spr(S, u, v, z, rows, halo = true) {
    const a = S.P(u, v, z), k = S.k, w = rows[0].length, h = rows.length, X = a[0] - (w >> 1) * k, Y = a[1] - h * k, s = Math.max(1, Math.ceil(k));
    const at = (i, j, c) => { S.x.fillStyle = c; S.x.fillRect(R(X + i * k), R(Y + j * k), s, s); };
    if (halo) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (rows[j][i] === '#')
      for (const [di, dj] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const c = (rows[j + dj] || '')[i + di]; if (c === undefined || c === '.') at(i + di, j + dj, PAP); }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const c = rows[j][i]; if (c === '#') at(i, j, INK); else if (c === 'o') at(i, j, PAP); }
  }
  const dot = (S, u, v, w = 1) => { const a = S.P(u, v, 0); S.x.fillStyle = INK; S.x.fillRect(R(a[0]), R(a[1]), w, 1); };

  // plot: back fence at E, front ground lines at F; crops live inside [A,B] on both axes
  const E = 0.2, F = 1.84, A = 0.34, B = 1.7;
  const inCorner = (u, v, cu, cv) => u < cu && v < cv;
  // crop row along u at v (k2: glyph every `step`; k1: single-pixel dots), skipping the signature corner
  function rowU(S, v, step, g, cu = 0, cv = 0) {
    for (let u = A; u <= B + 1e-6; u += hi(S) ? step : 0.2) {
      if (inCorner(u, v, cu, cv)) continue;
      if (hi(S)) spr(S, u, v, 0, g, false); else dot(S, u, v);
    }
  }
  function rowV(S, u, step, g, cu = 0, cv = 0) {
    for (let v = A; v <= B + 1e-6; v += hi(S) ? step : 0.2) {
      if (inCorner(u, v, cu, cv)) continue;
      if (hi(S)) spr(S, u, v, 0, g, false); else dot(S, u, v);
    }
  }
  // the plot: paper ground, front ground lines, a low fence along the two back edges
  // (k2: posts every ~`step` with `rails`; k1: three posts per side and only the top rail)
  function plot(S, step, rails, h) {
    S.poly([[0, 0, 0], [2, 0, 0], [2, 2, 0], [0, 2, 0]], 'b0', false);
    S.lineF([F, E, 0], [F, F, 0]); S.lineF([E, F, 0], [F, F, 0]);
    const n = hi(S) ? Math.max(1, R((F - E) / step)) : 2, d = (F - E) / n;
    if (!hi(S)) rails = [rails[rails.length - 1]];
    for (let i = 0; i <= n; i++) { const a = E + d * i; S.lineF([a, E, 0], [a, E, h]); if (i) S.lineF([E, a, 0], [E, a, h]); }
    for (const z of rails) { S.lineF([E, E, z], [F, E, z]); S.lineF([E, E, z], [E, F, z]); }
  }
  // tapered square tower (lit +v face paper, shadow +u face dark), base half-width b, top half-width t
  function taper(S, c, b, t, T, lit = 'b0') {
    S.poly([[c - b, c + b, 0], [c + b, c + b, 0], [c + t, c + t, T], [c - t, c + t, T]], lit);
    S.poly([[c + b, c - b, 0], [c + b, c + b, 0], [c + t, c + t, T], [c + t, c - t, T]], 'b16');
  }
  // clean cylinder: paper lit side, SOLID dark shadow side, bands = ink on the lit side / paper on the dark side
  function cylC(S, u, v, r, z0, z1, bands = []) {
    const x = S.x, k = S.k, HW = 12, HH = 6, a = S.P(u, v, z0), b = S.P(u, v, z1), rx = r * HW * k * 1.414, ry = r * HH * k * 1.414;
    for (let X = Math.floor(a[0] - rx); X <= Math.ceil(a[0] + rx); X++) {
      const t = (X + 0.5 - a[0]) / rx; if (Math.abs(t) > 1) continue; const e = Math.sqrt(1 - t * t) * ry;
      const yT = R(b[1] + e), yB = R(a[1] + e), dark = t > 0.4;
      for (let Y = yT; Y <= yB; Y++) {
        const band = bands.some(z => Math.abs(Y - (a[1] + e - (z - z0) * k)) < 0.6 * Math.max(1, k / 2));
        const edge = Y >= yB || Math.abs(t) > 1 - 1.2 / rx;
        x.fillStyle = edge ? INK : dark ? (band ? PAP : INK) : band ? INK : PAP; x.fillRect(X, Y, 1, 1);
      }
    }
    for (let Y = Math.floor(b[1] - ry); Y <= Math.ceil(b[1] + ry); Y++) for (let X = Math.floor(b[0] - rx); X <= Math.ceil(b[0] + rx); X++) {
      const dx = (X + 0.5 - b[0]) / rx, dy = (Y + 0.5 - b[1]) / ry, d = dx * dx + dy * dy; if (d > 1) continue;
      x.fillStyle = d > 0.7 ? INK : PAP; x.fillRect(X, Y, 1, 1);
    }
  }

  const WHEAT = ['#.#', '.#.'], SPROUT = ['#.#'], CABB = ['.#.', '###'], STOOK = ['.#.', '###'];

  // farm_0 — MEDIEVAL strip field: wattle fence on the back edges, three strips (wheat / ploughed / sprouts)
  // split by grass balks, a scarecrow at the back corner
  const farm_0 = {
    w: 2, h: 2, maxZ: 22, top: 3, smoke: [], draw: S => {
      plot(S, 0.41, [1.6, 3.2], 3.6);
      for (const bv of [0.94, 1.4]) S.lineF([A - 0.04, bv, 0], [B + 0.04, bv, 0]);           // balks
      for (const v of [0.44, 0.7]) rowU(S, v, 0.27, WHEAT, 0.84, 0.8);                      // wheat (back strip)
      for (const v of (hi(S) ? [1.08, 1.26] : [1.17])) for (let u = A; u <= B; u += hi(S) ? 0.09 : 0.2) dot(S, u, v, hi(S) ? 2 : 1);   // ploughed furrows
      for (const v of [1.56, 1.7]) rowU(S, v, 0.27, SPROUT);                                // young sprouts (front strip)
      // scarecrow: hat, sack head, cross-arm coat, single post
      spr(S, 0.5, 0.5, 0, [
        '...###...',
        '.#######.',
        '..#ooo#..',
        '..#o#o#..',
        '..#ooo#..',
        '#########',
        '#.#####.#',
        '..#o#o#..',
        '..#####..',
        '..#.#.#..',
        '....#....',
        '....#....',
        '....#....',
        '....#....',
        '...###...']);
    }
  };

  // farm_1 — RENAISSANCE enclosed field: post-and-rail fence, a neat grid of sheaves and cabbages,
  // a small whitewashed tower mill (paper tower, dark cap, four bold sails) at the back corner
  const farm_1 = {
    w: 2, h: 2, maxZ: 26, top: 3, smoke: [], draw: S => {
      plot(S, 0.41, [2, 4], 4.8);
      for (const v of [0.44, 0.7]) rowU(S, v, 0.3, STOOK, 0.92, 0.86);
      for (const v of [0.98, 1.24]) rowU(S, v, 0.3, STOOK);
      for (const v of [1.48, 1.7]) rowU(S, v, 0.3, CABB);
      // tower mill
      const c = 0.52, T = 12;
      taper(S, c, 0.2, 0.14, T);
      S.poly([[c - 0.05, c + 0.2, 0], [c + 0.05, c + 0.2, 0], [c + 0.045, c + 0.192, 5], [c - 0.045, c + 0.192, 5]], 'b16');   // door
      S.pyr(c - 0.17, c - 0.17, c + 0.17, c + 0.17, T, 6, { l: 'b16', r: 'b16' });          // dark cap
      S.lineF([c - 0.17, c + 0.17, T], [c + 0.17, c + 0.17, T], false);                      // paper eave line
      // four bold sails (2-px blades, paper halo) crossing at the hub on the cap front
      {
        const h = S.P(c, c + 0.12, T + 3), x = S.x, k = S.k, s = Math.max(1, Math.ceil(k)), N = 8, pts = [];
        for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]])
          for (let t = 1; t <= N; t++) { pts.push([t * dx, t * dy]); if (t >= 3) pts.push([t * dx - dx, t * dy]); }
        for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) pts.push([i, j]);
        const px = (i, j, col) => { x.fillStyle = col; x.fillRect(R(h[0] + i * k), R(h[1] + j * k), s, s); };
        for (const [i, j] of pts) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) px(i + a, j + b, PAP);
        for (const [i, j] of pts) px(i, j, INK);
      }
    }
  };

  // farm_2 — INDUSTRIAL drilled field: wire fence, machine-drilled ridges running along v,
  // a steel windpump (tapered tower, tail vane, fan wheel) at the back corner
  const farm_2 = {
    w: 2, h: 2, maxZ: 36, top: 3, smoke: [], draw: S => {
      plot(S, 0.6, [2, 4], 4.6);
      for (let u = 0.42; u <= B + 1e-6; u += hi(S) ? 0.256 : 0.32) {
        const cv = u < 0.9 ? 0.96 : 0;
        if (hi(S)) {
          S.lineF([u, Math.max(A, cv), 0], [u, B, 0]);
          for (let v = Math.max(A, cv) + 0.12; v <= B; v += 0.3) spr(S, u + 0.1, v, 0, SPROUT, false);
        } else rowV(S, u, 0.2, null, 0.9, cv);
      }
      const c = 0.5, T = 23;
      taper(S, c, 0.17, 0.04, T);
      if (hi(S)) {                                                     // lattice bracing on the lit face (in game only)
        const ww = z => 0.17 - 0.13 * z / T;
        for (const [z0, z1] of [[1, 11], [11, 20]]) {
          S.lineF([c - ww(z0) + 0.03, c + ww(z0), z0], [c + ww(z1) - 0.02, c + ww(z1), z1]);
          S.lineF([c + ww(z0) - 0.03, c + ww(z0), z0], [c - ww(z1) + 0.02, c + ww(z1), z1]);
          S.lineF([c - ww(z1), c + ww(z1), z1], [c + ww(z1), c + ww(z1), z1]);
        }
      }
      S.poly([[c, c, T + 2], [c - 0.3, c, T + 4.5], [c - 0.3, c, T - 0.5]], 'b16');   // tail vane
      {                                                                                   // fan wheel
        const a = S.P(c, c + 0.06, T + 2), x = S.x, k = S.k, rr = 6 * k;
        x.fillStyle = PAP; x.beginPath(); x.arc(a[0], a[1], rr + k, 0, 7); x.fill();
        x.fillStyle = INK; const n = Math.ceil(rr * 8), lw = Math.max(1, R(k));
        for (let i = 0; i < n; i++) { const th = i / n * 6.2832; x.fillRect(R(a[0] + Math.cos(th) * rr - 0.5), R(a[1] + Math.sin(th) * rr - 0.5), lw, lw); }
        const sp = hi(S) ? 4 : 2;
        for (let i = 0; i < sp; i++) { const th = i / sp * 3.1416; L(a[0] - Math.cos(th) * rr, a[1] - Math.sin(th) * rr, a[0] + Math.cos(th) * rr, a[1] + Math.sin(th) * rr, x); }
        x.fillRect(R(a[0] - k), R(a[1] - k), R(3 * k) || 1, R(3 * k) || 1);
      }
    }
  };

  // farm_3 — MODERN field: one low wire fence line, long straight drill rows along u,
  // a grain silo (plinth, two bands, dome, vent cap) at the back corner
  const farm_3 = {
    w: 2, h: 2, maxZ: 32, top: 3, smoke: [], draw: S => {
      plot(S, 0.82, [3], 3.6);
      for (let v = 0.44; v <= B + 1e-6; v += hi(S) ? 0.21 : 0.3) {
        const u0 = v < 0.92 ? 0.96 : A;
        if (hi(S)) for (let u = u0; u < B; u += 0.2) S.lineF([u, v, 0], [Math.min(B, u + 0.13), v, 0]);
        else for (let u = u0; u <= B + 1e-6; u += 0.2) dot(S, u, v, 2);
      }
      const c = 0.54;
      cylC(S, c, c, 0.3, 0, 2);
      cylC(S, c, c, 0.25, 2, 22, [9, 15]);
      S.dome(c, c, 0.25, 22);
      S.box(c - 0.03, c - 0.03, c + 0.03, c + 0.03, 25, 28, { top: 'b16', left: 'b0', right: 'b16' });
    }
  };

  return { farm_0, farm_1, farm_2, farm_3 };
})());
