/* home-polish.js — small finishing effects for the home page (no libraries). Preview only for now.
   1. Cell build-in: work tiles, cards and panels arrive behind a cell front (ground cells clear along a diagonal,
      an accent edge leads), the same language as the tile hover reveal. Once per element, then the overlay is removed.
   2. Reading progress: a thin accent line on the header's bottom edge.
   Everything is additive: if this file fails or motion is reduced, the page is exactly as without it. */
(() => {
  'use strict';
  const D = document, root = D.documentElement;
  if (!window.requestAnimationFrame) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el) => (el || D).querySelector(s), $$ = (s, el) => Array.from((el || D).querySelectorAll(s));
  const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  const safe = (n, fn) => { try { fn(); } catch (e) { console.warn('home-polish ' + n, e); } };

  /* ---------- 2. reading progress ---------- */
  safe('progress', () => {
    const hdr = $('#hdr'); if (!hdr) return;
    const bar = D.createElement('i'); bar.className = 'pz-prog'; bar.setAttribute('aria-hidden', 'true'); hdr.appendChild(bar);
    let raf = 0;
    const upd = () => {
      raf = 0;
      const max = root.scrollHeight - innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0).toFixed(4) + ')';
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    addEventListener('resize', upd); upd();
  });

  /* ---------- 1. cell build-in ---------- */
  if (still || !window.IntersectionObserver) return;
  const colours = () => {
    const cs = getComputedStyle(root), g = n => cs.getPropertyValue(n).trim();
    return { ground: g('--ground') || '#0E1014', acc: g('--accent') || '#4A5BFF' };
  };
  const CELL = 14, DUR = 640;

  function cover(el) {
    const media = /^(IMG|VIDEO|CANVAS|IFRAME)$/.test(el.tagName);
    const host = media ? el.parentElement : el;
    if (!host) return null;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const w = media ? el.offsetWidth : host.clientWidth, h = media ? el.offsetHeight : host.clientHeight;
    if (w < 20 || h < 20) return null;
    const nx = Math.ceil(w / CELL), ny = Math.ceil(h / CELL);
    const cv = D.createElement('canvas'); cv.className = 'pz-cov'; cv.setAttribute('aria-hidden', 'true');
    cv.width = nx; cv.height = ny;
    Object.assign(cv.style, { left: (media ? el.offsetLeft : 0) + 'px', top: (media ? el.offsetTop : 0) + 'px', width: nx * CELL + 'px', height: ny * CELL + 'px' });
    host.appendChild(cv);
    const ctx = cv.getContext('2d');
    const c = colours();
    ctx.fillStyle = c.ground; ctx.fillRect(0, 0, nx, ny);
    // each cell's arrival: a diagonal from the top left, roughened so the edge reads as cells, not a line
    const d = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) d[j * nx + i] = (i / nx) * .62 + (j / ny) * .38 + hash(i, j) * .2;
    return { cv, ctx, nx, ny, d, c, t0: 0 };
  }
  function frame(C, now) {
    const t = Math.min(1, (now - C.t0) / DUR), F = t * 1.42 - .12;
    const { ctx, nx, ny, d, c } = C;
    ctx.clearRect(0, 0, nx, ny);
    for (let k = 0; k < d.length; k++) {
      const v = d[k];
      if (v > F) { ctx.globalAlpha = 1; ctx.fillStyle = c.ground; }
      else if (v > F - .06) { ctx.globalAlpha = 1; ctx.fillStyle = c.acc; }
      else if (v > F - .11) { ctx.globalAlpha = .3; ctx.fillStyle = c.acc; }
      else continue;
      ctx.fillRect(k % nx, (k / nx) | 0, 1, 1);
    }
    ctx.globalAlpha = 1;
    return t < 1;
  }
  const live = new Set(); let raf = 0;
  function loop(now) {
    raf = 0;
    for (const C of Array.from(live)) {
      if (now < C.t0) continue;
      if (!frame(C, now)) { C.cv.remove(); live.delete(C); }
    }
    if (live.size) raf = requestAnimationFrame(loop);
  }
  const pending = new Map();
  const io = new IntersectionObserver(es => {
    const now = performance.now(); let n = 0;
    es.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
      .forEach(e => {
        const C = pending.get(e.target); if (!C) return;
        pending.delete(e.target); io.unobserve(e.target);
        C.t0 = now + 40 + n++ * 85; live.add(C);
      });
    if (live.size && !raf) raf = requestAnimationFrame(loop);
  }, { threshold: .12 });

  const SEL = ['#feat .ft-m', '#latest-cards .card > .fill', '.kwin .tile', '.cam-v', '.rwin', '.hire', '.c-stat', '.c-find'];
  function arm() {
    const home = $('#home'); if (!home || home.hidden) return;
    for (const el of $$(SEL.join(','))) {
      if (el.dataset.pz || !el.offsetParent) continue;
      el.dataset.pz = '1';
      const C = cover(el); if (!C) continue;
      pending.set(el, C); io.observe(el);
    }
  }
  // the work tiles are built by the page script: wait for them, and give up quietly if they never come
  let tries = 0;
  (function wait() {
    if ($('#feat .ft-m') || tries++ > 40) safe('arm', arm); else setTimeout(wait, 50);
  })();
  // a theme or accent switch mid-reveal: the cells take the new ground at once
  new MutationObserver(() => { const c = colours(); live.forEach(C => { C.c = c; }); pending.forEach(C => { C.c = c; C.ctx.fillStyle = c.ground; C.ctx.fillRect(0, 0, C.nx, C.ny); }); })
    .observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] });
})();
