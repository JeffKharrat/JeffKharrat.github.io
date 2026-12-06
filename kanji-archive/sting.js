/* フルティガ / FRUTIGER INDUSTRIES logo sting, shown on the loading screen.
   FrutigerSting.mount(el, { reduce }) -> { ready: Promise (resolves once the lockup has landed, ~4.7 s), skip(), stop() }
   Boot text, registration marks, the ring draws, the rail shoots through, the F stamps in, the name decodes, a flash,
   then it holds with the rail ties drifting left until stop(). Pure SVG + one rAF loop, no dependencies. */
(function () {
'use strict';
const NS = 'http://www.w3.org/2000/svg';
const mk = (tag, at, parent) => { const e = document.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); if (parent) parent.appendChild(e); return e; };
const K = 2.2, CX = 420, CY = 450, LAND = 4.7;
const clamp = x => Math.max(0, Math.min(1, x)), seg = (t, a, b) => clamp((t - a) / (b - a));
const eo = x => 1 - Math.pow(1 - x, 4), step = (x, n) => Math.floor(x * n) / n;
const NAME = 'FRUTIGER', JP = 'フルティガ', IND = 'INDUSTRIES';
const GL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%$?!/<>', KA = 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモラリルレロワヲン';
const scr = (s, p, set, t) => [...s].map((c, i) => i < Math.floor(p * s.length + .001) ? c : set[(Math.floor(t * 30) * 7 + i * 13) % set.length]).join('');
const typed = (s, p) => s.slice(0, Math.floor(p * s.length)) + (p > 0 && p < 1 ? '▌' : '');
const DISP = 'Tektur, "Noto Sans JP", sans-serif', JPF = '"Noto Sans JP", sans-serif', MONO = '"M PLUS 1 Code", "Noto Sans JP", monospace';

function mount(host, o = {}) {
  let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const uid = 'fs' + Math.floor(Math.random() * 1e6);
  const sv = mk('svg', { viewBox: '0 0 1600 900', role: 'img', 'aria-label': 'FRUTIGER INDUSTRIES, フルティガ', class: 'sting' }, host);
  const defs = mk('defs', {}, sv);
  const fOr = mk('filter', { id: uid + 'o', 'color-interpolation-filters': 'sRGB' }, defs); mk('feColorMatrix', { type: 'matrix', values: '0 0 0 0 1  0 0 0 0 .18  0 0 0 0 .43  0 0 0 1 0' }, fOr);
  const fCy = mk('filter', { id: uid + 'c', 'color-interpolation-filters': 'sRGB' }, defs); mk('feColorMatrix', { type: 'matrix', values: '0 0 0 0 .18  0 0 0 0 .9  0 0 0 0 1  0 0 0 1 0' }, fCy);
  const clips = [0, 1, 2].map(i => { const cp = mk('clipPath', { id: uid + 'k' + i }, defs); return mk('rect', { x: 0, y: 0, width: 1600, height: 0 }, cp); });
  const bg = mk('rect', { width: 1600, height: 900, fill: '#060606' }, sv);
  const grid = mk('g', { stroke: '#ECEAE3', 'stroke-opacity': '.07', 'stroke-width': 1 }, sv), gl = [];
  for (let x = 100; x < 1600; x += 100) gl.push([mk('line', { x1: x, y1: 450, x2: x, y2: 450 }, grid), 1]);
  for (let y = 50; y < 900; y += 100) gl.push([mk('line', { x1: 800, y1: y, x2: 800, y2: y }, grid), 0]);
  const logo = mk('g', { id: uid + 'L' }, sv);
  const ring = mk('circle', { cx: CX, cy: CY, r: 74 * K, fill: 'none', stroke: '#ECEAE3', 'stroke-width': 20 * K, 'stroke-dasharray': '1023 1023', 'stroke-dashoffset': 1023, transform: `rotate(-90 ${CX} ${CY})` }, logo);
  const F = mk('g', {}, logo);
  mk('rect', { x: CX - 34 * K, y: CY - 50 * K, width: 18 * K, height: 66 * K, fill: '#ECEAE3' }, F); mk('rect', { x: CX - 34 * K, y: CY - 50 * K, width: 68 * K, height: 18 * K, fill: '#ECEAE3' }, F);
  const gap = mk('rect', { x: 0, y: CY - 9 * K, width: 0, height: 32 * K, fill: '#060606' }, logo);
  const rail = mk('rect', { x: 0, y: CY - 2 * K, width: 0, height: 18 * K, fill: '#D4FF2A' }, logo);
  const ties = mk('g', { fill: '#060606' }, logo), tieEls = [], P = 14 * K;
  for (let x = -P; x < 1600 + P; x += P) { if (x > CX - 106 * K && x < CX + 101 * K) continue; tieEls.push([x, mk('rect', { x, y: CY + 4 * K, width: 5 * K, height: 6 * K }, ties)]); }
  const wName = mk('text', { x: 664, y: 404, 'font-size': 172, fill: '#ECEAE3', style: `font-family:${DISP};font-weight:800` }, logo);
  const wJp = mk('text', { x: 668, y: 612, 'font-size': 96, fill: '#ECEAE3', style: `font-family:${JPF};font-weight:700` }, logo);
  const wInd = mk('text', { x: 1186, y: 604, 'font-size': 58, fill: '#8E8D86', 'letter-spacing': 3, style: `font-family:${DISP};font-weight:800` }, logo);
  const gOr = mk('use', { href: '#' + uid + 'L', filter: `url(#${uid}o)`, opacity: 0 }, sv), gCy = mk('use', { href: '#' + uid + 'L', filter: `url(#${uid}c)`, opacity: 0 }, sv);
  const sl = clips.map((r, i) => [mk('use', { href: '#' + uid + 'L', 'clip-path': `url(#${uid}k${i})`, opacity: 0 }, sv), r]);
  const hud = mk('g', { 'font-size': 19, fill: '#8E8D86', style: `font-family:${MONO};font-weight:400` }, sv);
  const regs = mk('g', { stroke: '#ECEAE3', 'stroke-width': 3, fill: 'none' }, hud), regG = [];
  for (const [x, y, sx, sy] of [[40, 40, 1, 1], [1560, 40, -1, 1], [40, 860, 1, -1], [1560, 860, -1, -1]]) { const g = mk('g', {}, regs); mk('path', { d: `M${x} ${y + sy * 34} V${y} H${x + sx * 34}` }, g); regG.push(g); }
  const cross = mk('g', {}, regs); mk('path', { d: `M${CX - 26} ${CY} H${CX + 26} M${CX} ${CY - 26} V${CY + 26}` }, cross); mk('circle', { cx: CX, cy: CY, r: 12 }, cross);
  const boot = mk('text', { x: 64, y: 96, fill: '#ECEAE3' }, hud), boot2 = mk('text', { x: 64, y: 126 }, hud);
  const tr = mk('text', { x: 1536, y: 96, 'text-anchor': 'end' }, hud), bl = mk('text', { x: 64, y: 828 }, hud), br = mk('text', { x: 1536, y: 828, 'text-anchor': 'end' }, hud);
  const tagBg = mk('rect', { x: 64, y: 770, width: 0, height: 30, fill: '#ECEAE3' }, hud), tag = mk('text', { x: 74, y: 792, fill: '#060606', style: 'font-weight:600' }, hud);
  const code = mk('g', { fill: '#45443F' }, hud); { let x = 1236; seed = 41; while (x < 1536) { const w = 1 + Math.floor(rnd() * 4) * 1.5; if (rnd() > .4) mk('rect', { x, y: 770, width: w, height: 30 }, code); x += w + 2; } }
  const flash = mk('rect', { width: 1600, height: 900, fill: '#ECEAE3', opacity: 0 }, sv);
  const set = (e, k, v) => e.setAttribute(k, v);

  function glitch(on, t, amt) {
    seed = 1 + Math.floor(t * 24) * 97;
    set(gOr, 'opacity', on ? .6 : 0); set(gCy, 'opacity', on ? .6 : 0);
    set(gOr, 'transform', on ? `translate(${-6 * amt - rnd() * 8} 0)` : ''); set(gCy, 'transform', on ? `translate(${6 * amt + rnd() * 8} 0)` : '');
    sl.forEach(([u, r]) => { if (!on) { set(u, 'opacity', 0); return; } set(r, 'y', 250 + rnd() * 420); set(r, 'height', 8 + rnd() * 60); set(u, 'opacity', 1); set(u, 'transform', `translate(${(rnd() - .5) * 140 * amt} 0)`); });
    set(logo, 'opacity', on && rnd() < .25 ? .35 : 1);
  }
  function frame(t) {
    boot.textContent = typed('FRUTIGER//ARCHIVAL SYSTEMS  記録保存部', seg(t, .05, .7));
    boot2.textContent = typed('[%] handshake 月面本社 ...... ok   [$] deck 01 ...... awake', seg(t, .5, 1.3));
    const r0 = eo(seg(t, .2, .7)); regG.forEach((g, i) => { const d = (1 - r0) * 40; set(g, 'opacity', r0 > 0 ? 1 : 0); set(g, 'transform', `translate(${(i % 2 ? 1 : -1) * d} ${(i > 1 ? 1 : -1) * d})`); });
    const gp = eo(seg(t, .3, 1.3)); gl.forEach(([l, v]) => { if (v) { set(l, 'y1', 450 - 450 * gp); set(l, 'y2', 450 + 450 * gp); } else { set(l, 'x1', 800 - 800 * gp); set(l, 'x2', 800 + 800 * gp); } });
    set(grid, 'opacity', 1 - seg(t, 4.3, 4.8) * .6);
    set(cross, 'opacity', t > .6 && t < 1.3 ? (Math.floor(t * 12) % 2 ? 1 : .3) : 0);
    set(ring, 'stroke-dashoffset', 1023 * (1 - step(eo(seg(t, 1.1, 2.0)), 18)));
    const rw = 1600 * eo(seg(t, 2.0, 2.45)); set(rail, 'width', rw); set(gap, 'width', rw);
    const drift = t > 4.6 ? ((t - 4.6) * 46) % P : 0;
    tieEls.forEach(([x, e]) => { const xx = x - drift; set(e, 'x', xx); set(e, 'opacity', xx < rw - 10 && !(xx > CX - 106 * K && xx < CX + 101 * K) ? 1 : 0); });
    const fp = seg(t, 2.5, 2.72), fs = fp <= 0 ? 0 : fp < 1 ? 1.5 - .5 * step(fp, 3) : 1;
    set(F, 'opacity', fp > 0 ? 1 : 0); set(F, 'transform', `translate(${CX} ${CY}) scale(${fs}) translate(${-CX} ${-CY})`);
    wName.textContent = t < 2.9 ? '' : scr(NAME, seg(t, 3.0, 3.8), GL, t);
    wJp.textContent = t < 3.3 ? '' : scr(JP, seg(t, 3.4, 4.0), KA, t);
    wInd.textContent = t < 3.6 ? '' : scr(IND, seg(t, 3.7, 4.2), GL, t);
    tr.textContent = t > 1.4 ? 'FI-ID 0001 · REV.A4 · 2141.03.11' : '';
    bl.textContent = t > 4.5 ? 'ARCHIVAL SYSTEMS DIVISION · MEMORY IS INFRASTRUCTURE · 記憶は基盤である' : '';
    br.textContent = t > 4.5 ? 'CYCLE ' + String(417 + Math.floor(Math.max(0, t - 4.6) * 3.1)).padStart(6, '0') : '';
    const tg = seg(t, 4.6, 4.9); set(tagBg, 'width', 260 * step(tg, 4)); tag.textContent = tg >= 1 ? '[$awake] DECK 01 ONLINE' : '';
    set(code, 'opacity', t > 4.6 ? 1 : 0);
    const gw = [[1.95, 2.08, .6], [2.68, 2.84, 1], [4.28, 4.52, 1.4]], hold = t > 5.5 && (t - 5.5) % 3.2 < .06;
    const g = gw.find(([a, b]) => t >= a && t < b); glitch(!!g || hold, t, g ? g[2] : .5);
    set(flash, 'opacity', t >= 4.3 && t < 4.38 ? 1 : 0); set(bg, 'fill', t >= 4.38 && t < 4.44 ? '#D4FF2A' : '#060606');
  }

  let t0 = performance.now(), raf = 0, off = 0, landed, stopped = false;
  const ready = new Promise(r => { landed = r; });
  const tick = now => { if (stopped) return; const t = (now - t0) / 1000 + off; frame(t); if (t >= LAND) landed(); raf = requestAnimationFrame(tick); };
  if (o.reduce) { frame(LAND + .4); landed(); } else raf = requestAnimationFrame(tick);
  return {
    ready,
    skip() { if (o.reduce || stopped) return; const t = (performance.now() - t0) / 1000 + off; if (t < LAND) off += LAND - t; },
    stop() { stopped = true; cancelAnimationFrame(raf); }
  };
}
window.FrutigerSting = { mount };
})();
