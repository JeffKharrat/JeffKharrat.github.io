// The machine behind the wall. Every column is a separate mass with its own old motor: it gets the order late, sticks, breaks free, builds up speed, and settles a little off.
// The upper and lower column of the same place can touch, but never pass through each other.
export const AHEAD_OF = k => k > 0 ? .06 + .2 * k : 0; // seconds the orders are sent early, so that the lips still meet the voice
const SPAN = .8;                           // seconds of orders that are remembered
export function makeMachine(cols, width) {
  let seed = 77; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647, far = 264;
  for (const c of cols) { const worn = r() < .12; c.m = { late: r() * .27 + (worn ? .1 : 0) + Math.abs(c.x) / far * .1, w: worn ? 9.5 : 12 + r() * 5, grip: 1.2 + r() * 3.4 + (worn ? 2 : 0), y: 0, v: 0, held: false, out: 0, press: 0, slack: 0 }; }
  const pair = new Map(); cols.forEach((c, i) => { const q = pair.get(c.x) || {}; q[c.up > 0 ? 'u' : 'l'] = i; pair.set(c.x, q); });
  let past = [], time = 0, lastDt = null;
  const order = (i, t) => { let a = past[0], b = a; for (let j = past.length - 1; j >= 0; j--) if (past[j].t <= t) { a = past[j]; b = past[j + 1] || a; break; } const f = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0, A = a.w[i], B = b.w[i]; return [A.y + (B.y - A.y) * f, A.out + (B.out - A.out) * f, A.press + (B.press - A.press) * f]; };
  return (want, dt, k) => {
    if (dt === undefined || k <= 0) { past = []; time = 0; return want.map((q, i) => { const m = cols[i].m; m.y = q.y; m.v = 0; m.held = false; m.out = q.out; m.press = q.press; m.slack = 0; return { ...q, slack: 0 }; }); }
    if (!past.length) past.push({ t: 0, w: want });
    time += dt; past.push({ t: time, w: want }); while (past.length > 2 && past[1].t < time - SPAN) past.shift();
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n;
    for (let s = 1; s <= n; s++) {
      const t = time - dt + h * s, goal = cols.map((c, i) => order(i, t - c.m.late * k));
      cols.forEach((c, i) => {
        const m = c.m, [y, out, press] = goal[i], q = pair.get(c.x), open = Math.max(0, goal[q.u][0] - goal[q.l][0]), e = y - m.y;
        const grip = m.grip * k * Math.min(1, open / 30) + .05;                                  // near a closed mouth there is no slack left, so the lids do meet
        if (m.held && Math.abs(e) > grip) m.held = false;
        if (!m.held) {
          const rise = e > 0 ? .9 : 1.06, w = m.w / (.45 + .55 * k) * rise, a = Math.max(-2600, Math.min(2600, w * w * e - 1.7 * w * m.v));       // lifting is slower than letting down
          m.v += a * h; m.y += m.v * h; if (Math.abs(m.v) < 5 && Math.abs(e) < grip * .5) { m.held = true; m.v = 0; }
        }
        const g = 1 - Math.exp(-h * 9 / k); m.out += (out - m.out) * g; m.press += (press - m.press) * g;
        m.slack += (Math.max(0, Math.min(1, -m.v * c.up / 90)) * 1.7 * k - m.slack) * (1 - Math.exp(-h * 10));      // pulled toward the mouth, the cubes hang back and small gaps open between them
      });
      for (const { u, l } of pair.values()) { const a = cols[u].m, b = cols[l].m; if (a.y < b.y) { a.y = b.y = (a.y + b.y) / 2; a.v = b.v = (a.v + b.v) / 2; } }
    }
    return want.map((q, i) => { const m = cols[i].m; return { y: m.y, w: q.w, out: m.out, press: m.press, slack: m.slack }; });
  };
}
