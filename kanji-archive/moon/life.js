// The life of the eye when nobody looks after it: where it looks, how wide its pupil is, and when it blinks. No drawing in here.
const N = 13, smooth = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, step = (a, b, t) => smooth((t - a) / (b - a));
const hash = n => { const s = Math.sin(n * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
// the two lids of a shut eye
export const SHUT = { w: 150, u: Array(N).fill(0), l: Array(N).fill(0), out: 0, press: 0 };
export const blink = t => { const q = t % 10; return 1 - step(6, 7.1, q) * (1 - step(7.3, 8.8, q)); };
export function idle(t) { const n = Math.floor(t / 2.6), at = i => { const h = hash(i + .5); return h < .4 ? [0, 0] : [(hash(i) - .5) * 90, (hash(i + .2) - .5) * 34]; }, a = at(n - 1), b = at(n), k = smooth((t - n * 2.6) / .24); return { gx: a[0] + (b[0] - a[0]) * k, gy: a[1] + (b[1] - a[1]) * k, pupil: 1 + .14 * Math.sin(t * .8) + .08 * Math.sin(t * 2.1) }; }
// the edges of the two lids at x metres from the middle
export function edge(p, x) {
  x = Math.abs(x); if (x >= p.w) { const c = p.u[N - 1] * Math.exp(-(x - p.w) / 45); return [c, c]; }
  const q = x / p.w * (N - 1), i = Math.min(N - 2, Math.floor(q)), f = q - i; return [p.u[i] + (p.u[i + 1] - p.u[i]) * f, p.l[i] + (p.l[i + 1] - p.l[i]) * f];
}
