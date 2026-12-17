/* home-polish.js — small finishing effects for the home page (no libraries). Preview only for now.
   1. Cell build-in: work tiles, cards and panels arrive through the site's cell propagation (js/cell-dg.js): ground cells hold
      the frame shut, a tree grows from the frame's edge nearest the cursor, a dirty wave runs down it and the evaluation wave
      clears each cell. The same language as the tile hover and the field click. Once per element, then the overlay is removed.
   2. Reading progress: a thin accent line on the header's bottom edge.
   Everything is additive: if this file fails or motion is reduced, the page is exactly as without it. */
(() => {
  'use strict';
  const D = document, root = D.documentElement;
  if (!window.requestAnimationFrame) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el) => (el || D).querySelector(s), $$ = (s, el) => Array.from((el || D).querySelectorAll(s));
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

  /* ---------- 3. the stage's layer control shows once the stage has the screen, not as a strip under the first view ---------- */
  safe('steps', () => {
    const rv = $('#reveal'), steps = $('#steps'); if (!rv || !steps) return;
    root.classList.add('pz-steps');
    let raf = 0, on = null;
    const upd = () => {
      raf = 0;
      const r = rv.getBoundingClientRect(), v = r.top < innerHeight * .4 && r.bottom > innerHeight * .6;
      if (v !== on) { on = v; root.classList.toggle('pz-steps-on', v); }
    };
    addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
    addEventListener('resize', upd); upd();
    steps.addEventListener('focusin', () => root.classList.add('pz-steps-on'));   // keyboard users can always reach it
  });

  /* ---------- 1. cell build-in ---------- */
  if (still || !window.IntersectionObserver) return;
  let px = innerWidth / 2, py = innerHeight * .45;      // the last pointer position: the build-in roots on the edge facing it
  addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; }, { passive: true });
  const colours = () => {
    const cs = getComputedStyle(root), g = n => cs.getPropertyValue(n).trim();
    return { ground: g('--ground') || '#0E1014', acc: g('--accent') || '#4A5BFF' };
  };
  const CELL = 14, DUR = 560;

  function cover(el) {
    const media = /^(IMG|VIDEO|CANVAS|IFRAME)$/.test(el.tagName);
    const host = media ? el.parentElement : el;
    if (!host) return null;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const w = media ? el.offsetWidth : host.clientWidth, h = media ? el.offsetHeight : host.clientHeight;
    if (w < 20 || h < 20) return null;
    const nx = Math.ceil(w / CELL), ny = Math.ceil(h / CELL), dpr = Math.min(2, devicePixelRatio || 1);
    const cv = D.createElement('canvas'); cv.className = 'pz-cov'; cv.setAttribute('aria-hidden', 'true');
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    Object.assign(cv.style, { left: (media ? el.offsetLeft : 0) + 'px', top: (media ? el.offsetTop : 0) + 'px', width: w + 'px', height: h + 'px' });
    host.appendChild(cv);
    const ctx = cv.getContext('2d');
    const c = colours();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = c.ground; ctx.fillRect(0, 0, w, h);
    return { cv, ctx, nx, ny, c, w, h, dpr, t0: 0, G: null, ms: 20 };
  }
  // the root: the cell on the frame's edge nearest the pointer, so the cursor reads as the input that set the frame off
  function rootOf(C) {
    const r = C.cv.getBoundingClientRect();
    const i = Math.max(0, Math.min(C.nx - 1, Math.floor((px - r.left) / CELL))), j = Math.max(0, Math.min(C.ny - 1, Math.floor((py - r.top) / CELL)));
    const dl = i, dr = C.nx - 1 - i, dt = j, db = C.ny - 1 - j, m = Math.min(dl, dr, dt, db);
    return m === dt ? [i, 0] : m === db ? [i, C.ny - 1] : m === dl ? [0, j] : [C.nx - 1, j];
  }
  function frame(C, now) {
    const DG = window.CellDG;
    if (!C.G) { C.G = DG.grow(C.nx, C.ny, [rootOf(C)], {}); C.ms = Math.max(6, Math.min(24, DUR / C.G.top)); }
    const { ctx, nx, c, w, h, dpr, G } = C, q = (now - C.t0) / C.ms, shut = DG.HOLD * .34;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = c.ground; ctx.globalAlpha = 1;      // ground cells hold the frame shut until their evaluation beat
    for (let k = 0; k < G.cost.length; k++) if (DG.ev(G, k, q) < shut) ctx.fillRect((k % nx) * CELL, ((k / nx) | 0) * CELL, CELL + .5, CELL + .5);
    return DG.paint(ctx, G, q, { x: 0, y: 0, cell: CELL, gap: 2, acc: c.acc, wire: .9 });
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
    if (!window.CellDG) return;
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
  new MutationObserver(() => { const c = colours(); live.forEach(C => { C.c = c; }); pending.forEach(C => { C.c = c; C.ctx.fillStyle = c.ground; C.ctx.fillRect(0, 0, C.w, C.h); }); })
    .observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] });
})();
