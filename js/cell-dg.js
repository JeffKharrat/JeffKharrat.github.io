/* cell-dg.js — the site's cell propagation, shared by the cell field click, the work-tile hover, the build-in and the
   theme switch (no libraries). It follows the rules of the page-change wipe (wipe() in the page script):
     - each cell gets one arrival value: a coarse order (here the distance from where the input came from) plus a large
       share of plain per-cell randomness, so neighbours pop out of turn and the edge is a scatter of cells, never a shape;
     - a cell is binary: waiting, edge, done. The edge is a short window just after arrival, drawn as a flat accent cell;
     - time runs linearly through the order; no easing, no alpha steps, no outlines.
   API: CellDG.order(nx, ny, { x, y, r, noise }) -> Float32Array of arrivals in 0..1 (Infinity outside r);
        CellDG.at(v, p) -> 0 waiting, 1 edge, 2 done, for a clock p that runs 0 .. 1 + CellDG.EDGE. */
(() => {
  'use strict';
  const EDGE = .07;
  function order(nx, ny, o) {
    o = o || {};
    const N = nx * ny, v = new Float32Array(N), n = o.noise == null ? .4 : o.noise, rnd = o.rand || Math.random;
    const ox = o.x == null ? 0 : o.x, oy = o.y == null ? 0 : o.y, r = o.r || Infinity;
    let far = 0;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const d = Math.hypot(i + .5 - ox, j + .5 - oy);
      v[j * nx + i] = d > r ? -1 : d; if (d <= r && d > far) far = d;
    }
    let top = 0;
    for (let k = 0; k < N; k++) {
      if (v[k] < 0) { v[k] = Infinity; continue; }
      v[k] = v[k] / (far || 1) * (1 - n) + rnd() * n; if (v[k] > top) top = v[k];
    }
    if (top > 0) for (let k = 0; k < N; k++) if (v[k] !== Infinity) v[k] /= top;
    return v;
  }
  const at = (v, p) => p < v ? 0 : p - v < EDGE ? 1 : 2;
  window.CellDG = { order, at, EDGE };
})();
