/* cell-dg.js — the site's cell propagation, shared by the cell field, the work-tile hover and the build-in (no libraries).
   It works like a rig's dependency graph: an input changes, a dirty flag runs down every connection, then evaluation
   follows down the same connections and each node computes its new value. Here the input is the cursor.
   From the cell it touches, a tree grows over the cell grid: shortest paths on jittered edge costs, cheaper when a path
   keeps going straight, so it grows in runs like joint chains and branches where the costs split.
   Two waves then run down that tree:
     dirty     an accent outline cell, with a wire back to its parent cell, and a joint square where the tree branches;
     evaluate  the cell fills solid for a beat, steps down, and resolves into whatever it shows next (clip, page, field).
   A cell's arrival is its path cost, so a dead-end branch arrives late and the edge is never a circle.
   API: CellDG.grow(nx, ny, roots, opts) -> graph; CellDG.paint(ctx, graph, p, geo) -> still moving?; CellDG.ev(graph, k, p). */
(() => {
  'use strict';
  const LAG = 2.4, HOLD = 2.6;         // in path-cost units: evaluation trails dirty by LAG; the solid beat lasts HOLD

  function grow(nx, ny, roots, o) {
    o = o || {};
    const N = nx * ny, rnd = o.rand || Math.random;
    const max = o.max || Infinity, straight = o.straight == null ? .6 : o.straight, jit = o.jitter == null ? 1.5 : o.jitter;
    const cost = new Float64Array(N).fill(Infinity), par = new Int32Array(N).fill(-1), kids = new Uint8Array(N);
    const noise = new Float32Array(N * 2);           // one value per edge: [2k] to the right of k, [2k+1] below k
    for (let k = 0; k < noise.length; k++) noise[k] = rnd();
    let hc = new Float64Array(256), hk = new Int32Array(256), n = 0;   // binary min-heap on cost
    const push = (c, k) => {
      if (n === hc.length) { const a = new Float64Array(n * 2), b = new Int32Array(n * 2); a.set(hc); b.set(hk); hc = a; hk = b; }
      let i = n++;
      while (i) { const q = (i - 1) >> 1; if (hc[q] <= c) break; hc[i] = hc[q]; hk[i] = hk[q]; i = q; }
      hc[i] = c; hk[i] = k;
    };
    const pop = () => {
      const k = hk[0], c = hc[0], lc = hc[--n], lk = hk[n];
      let i = 0;
      for (;;) {
        let m = 2 * i + 1; if (m >= n) break;
        if (m + 1 < n && hc[m + 1] < hc[m]) m++;
        if (hc[m] >= lc) break;
        hc[i] = hc[m]; hk[i] = hk[m]; i = m;
      }
      hc[i] = lc; hk[i] = lk;
      return [c, k];
    };
    for (const r of roots) {
      const i = Math.max(0, Math.min(nx - 1, r[0] | 0)), j = Math.max(0, Math.min(ny - 1, r[1] | 0)), k = j * nx + i;
      cost[k] = 0; push(0, k);
    }
    let top = 0;
    while (n) {
      const [c, u] = pop(); if (c > cost[u]) continue;
      if (c > top) top = c;
      const i = u % nx, din = par[u] >= 0 ? u - par[u] : 0;
      for (let d = 0; d < 4; d++) {
        let v, e;
        if (d === 0) { if (i + 1 >= nx) continue; v = u + 1; e = 2 * u; }
        else if (d === 1) { if (i < 1) continue; v = u - 1; e = 2 * v; }
        else if (d === 2) { v = u + nx; if (v >= N) continue; e = 2 * u + 1; }
        else { v = u - nx; if (v < 0) continue; e = 2 * v + 1; }
        let w = 1 + jit * noise[e];
        if (v - u === din) w *= 1 - straight;
        const nc = c + w;
        if (nc < cost[v] && nc <= max) { cost[v] = nc; par[v] = u; push(nc, v); }
      }
    }
    for (let k = 0; k < N; k++) if (par[k] >= 0 && kids[par[k]] < 255) kids[par[k]]++;
    // the weight of a node: how much of the tree hangs under it. Main chains evaluate bright, twigs barely, leaves not at all
    const ord = [], under = new Float32Array(N), wt = new Float32Array(N);
    for (let k = 0; k < N; k++) if (cost[k] < Infinity) ord.push(k);
    ord.sort((a, b) => cost[b] - cost[a]);
    for (const k of ord) if (par[k] >= 0) under[par[k]] += under[k] + 1;
    const L = Math.log(1 + (o.chain || 14));
    for (const k of ord) wt[k] = Math.min(1, Math.log(1 + under[k]) / L);
    return { nx, ny, cost, par, kids, wt, top, end: top + LAG + HOLD };
  }

  // time since evaluation reached cell k (negative: not yet); p is the clock in path-cost units
  const ev = (G, k, p) => p - G.cost[k] - LAG;

  /* geo: { x, y, cell, gap, acc, a (alpha scale), wire (alpha) } — cell (i, j) of the graph sits at x + i*cell, y + j*cell.
     Draws only the two waves; the caller draws what each cell resolves into (use ev() >= 0 to switch it). */
  function paint(ctx, G, p, g) {
    const { nx, cost, par, kids } = G, cell = g.cell, gap = g.gap, s = cell - 2 * gap, A = g.a == null ? 1 : g.a;
    const W = g.wire == null ? .85 : g.wire, x0 = g.x, y0 = g.y, half = cell / 2;
    ctx.fillStyle = g.acc; ctx.strokeStyle = g.acc; ctx.lineWidth = 1;
    // wires: parent centre to child centre, drawn out as the dirty flag travels, gone once the child has evaluated
    ctx.globalAlpha = W * A; ctx.beginPath();
    for (let k = 0; k < cost.length; k++) {
      const q = par[k]; if (q < 0) continue;
      const eD = p - cost[k] + 1, eE = p - cost[k] - LAG;   // the wire leaves the parent one unit before the child lights
      if (eD < 0 || eE >= HOLD) continue;
      const f = Math.min(1, eD), ax = x0 + (q % nx) * cell + half, ay = y0 + ((q / nx) | 0) * cell + half;
      const bx = x0 + (k % nx) * cell + half, by = y0 + ((k / nx) | 0) * cell + half;
      const sx = Math.round(ax) + .5, sy = Math.round(ay) + .5;
      ctx.moveTo(sx, sy); ctx.lineTo(Math.round(ax + (bx - ax) * f) + .5, Math.round(ay + (by - ay) * f) + .5);
    }
    ctx.stroke();
    // cells: dirty outline, then the solid evaluation beat in three steps; joints where the tree branches
    let curA = -1;
    const al = a => { a = Math.round(a * A * 20) / 20; if (a !== curA) { ctx.globalAlpha = a; curA = a; } return a >= .05; };
    const js = Math.max(2, Math.round(s * .38));
    for (let k = 0; k < cost.length; k++) {
      const c = cost[k]; if (c === Infinity) continue;
      const eD = p - c; if (eD < 0) continue;
      const eE = eD - LAG; if (eE >= HOLD) continue;
      const x = Math.round(x0 + (k % nx) * cell + gap), y = Math.round(y0 + ((k / nx) | 0) * cell + gap);
      if (eE < 0) {
        if (al(eD < .6 ? 1 : .8)) ctx.strokeRect(x + .5, y + .5, s - 1, s - 1);
        if ((kids[k] >= 2 || par[k] < 0) && al(1)) { const o = Math.round((s - js) / 2); ctx.fillRect(x + o, y + o, js, js); }
      } else if (G.wt[k] > .05 && al((1 - Math.floor(eE / HOLD * 3) / 3 * .72) * (.2 + .8 * G.wt[k]))) ctx.fillRect(x, y, s, s);
    }
    ctx.globalAlpha = 1;
    return p < G.end;
  }

  window.CellDG = { grow, paint, ev, LAG, HOLD };
})();
