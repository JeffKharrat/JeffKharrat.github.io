// The plan of the hall: five rings round the nerve, each on its own terrace, one ring per JLPT layer. No three, no DOM.
// Angles run about Y from +Z: point = (sin a * r, cos a * r). Everything is seen from inside the ring, so "right" is a falling angle.
export const C = {
  R: 76, H: 33, WY: 8,       // wall, its height, height of its foot
  NERVE: 4.7,
  STEP: 1.34, SY: .3,        // coffin spacing on the rail, lowest point of the lowest row above its terrace
  HOOK: 3.10, TIER: 3.5, RAIL: .48, HALF: .76,
  WALK: 2.5, EDGE: 6,        // from the rack: the way it walks on, the edge of the terrace
  GATE: 10.5, N: 5,          // the way through the ring (with its portal), coffins in one bay
};
const { sin, cos, asin, tan, PI, max, min, floor, ceil, round } = Math, TAU = 2 * PI;
export const NAMES = ['N5', 'N4', 'N3', 'N2', 'N1'], RADII = [21, 32, 43, 54, 70.6], STEP_Y = 2;
export function layout(counts = [79, 166, 367, 367, 1157]) {
  const bays = [], features = [], slots = [], cols = [], layers = [];
  counts.forEach((count, l) => {
    const R = RADII[l], y = l * STEP_Y, n = C.N, gate = 2 * asin(C.GATE / 2 / R), room = TAU - gate; let L = n * C.STEP + .32; for (let i = 0; i < 4; i++) L = n * C.STEP + .3 + 2 * C.HALF * tan(asin(L / 2 / R));
    const a = 2 * asin(L / 2 / R); let m = floor(room / a), f = 0; for (; m > 0; m--) { f = max(0, round(m / 7) - 1); if (f) f = max(f, round((room - m * a) * R / 5)); const w = f ? (room - m * a) / f * R : 0; if (m * n < count / 4 || !f || w >= 2.7) break; }
    const over = room - m * a, fa = f ? over / f : 0, pad = f ? 0 : over / 2, base = max(1, floor(count / (m * n))), need = max(0, ceil((count - base * m * n) / n)), blocks = f + 1, block = j => min(blocks - 1, floor(j * blocks / m)), tiers = Array(m).fill(base);
    { const order = [...Array(m).keys()].sort((p, q) => (block(p) % 2 - block(q) % 2) || p - q); for (let i = 0; i < need; i++) tiers[order[i]]++; }
    /* a skyline in place of a flat wall: the racks rise and fall in a slow wave round the ring, low by the gate where Karatto comes in, the same number of places in all */
    if (count / (m * n) > 1.2) { const mean = count / (m * n), amp = Math.min(mean - .6, mean * .55), want = j => mean + amp * (Math.sin(j / m * TAU * (l > 2 ? 3 : 2) - PI / 2) * .8 + Math.sin(j / m * TAU * 7 + l) * .2), cap = Math.min(7, Math.ceil(mean + amp + .5));
      const w = [...Array(m).keys()].map(want); for (let j = 0; j < m; j++) tiers[j] = Math.max(1, Math.min(cap, Math.round(w[j])));
      let have = () => tiers.reduce((a, b) => a + b, 0) * n; while (have() < count) { let b = -1; for (let j = 0; j < m; j++) if (tiers[j] < cap && (b < 0 || w[j] - tiers[j] > w[b] - tiers[b])) b = j; if (b < 0) break; tiers[b]++; }
      while (have() - count >= n) { let b = -1; for (let j = 0; j < m; j++) if (tiers[j] > 1 && (b < 0 || tiers[j] - w[j] > tiers[b] - w[b])) b = j; if (b < 0) break; tiers[b]--; } }
    let at = -gate / 2 - pad, c = 0, k = 0; const S = [], Q = []; let prev = 0, run = 0; layers.push({ name: NAMES[l], n: l, R, y, walk: R - C.WALK, edge: l ? R - C.EDGE : 0, out: l < 4 ? RADII[l + 1] - C.EDGE : C.R + .6, gate, a: 0, tiers: max(...tiers), bays: m });
    for (let j = 0; j < m; j++) {
      if (block(j) !== prev) { features.push({ layer: l, a: at - fa / 2, w: 2 * R * sin(fa / 2), R, y, i: prev, tiers: max(tiers[j], tiers[j - 1]) }); at -= fa; prev = block(j); run++; }
      const an = at - a / 2, r = R * cos(a / 2), b = { layer: l, ring: j, a: an, n, L, tiers: tiers[j], x: sin(an) * r, z: cos(an) * r, y, nx: sin(an), nz: cos(an), tx: cos(an), tz: -sin(an), run: l + '.' + run, r }; bays.push(b); at -= a;
      for (let i = 0; i < n; i++) { const o = -(i - (n - 1) / 2) * C.STEP, x = b.x + b.tx * o - b.nx * C.RAIL, z = b.z + b.tz * o - b.nz * C.RAIL, col = { a: Math.atan2(x, z), s: 0, list: [], layer: l, c: c++, x, z }; col.a = col.a > 1e-6 ? col.a - TAU : col.a; for (let t = 0; t < tiers[j] && k < count; t++, k++) { col.list.push(k); S.push({ x, y: y + C.SY + t * C.TIER, z, ry: an + PI, railY: y + C.SY + C.HOOK + t * C.TIER, layer: l, tier: t, col: col.c, a: col.a }); } if (col.list.length) Q.push(col); } }
    if (S.length < count) throw Error('hall: too few places in layer ' + l + ': ' + S.length); slots.push(S); cols.push(Q); });
  const runs = []; for (const b of bays) (runs.at(-1)?.id === b.run ? runs.at(-1) : (runs.push({ id: b.run, layer: b.layer, bays: [] }), runs.at(-1))).bays.push(b);
  return { bays, runs, features, slots, cols, layers };
}
