/* about-cells.js — About · the path, as a 2D board in the site's cell language (replaces the planet system).
   A timeline of the CV (two lanes, education and work, on a ruler of years) picks a stop; the stage under it shows the
   stop: a kanji plate (one character per stop, in Dela Gothic One) and the text panel. Changing stop never covers the stage: the stage itself
   changes by cells, like the theme switch. The kanji plate and the text are plain type; every cell of the change switches once, in the shared order of js/cell-dg.js (distance from
   where the input came from + a large random share), the just-switched cells flat accent for a short window, linear time.
   Cell size = the page wipe's (7 per grid column), and the cells sit on the same viewport grid as the wipe.
   Texts come from the site dictionary (window.__tr); the language switch re-renders. No libraries. */
(() => {
  'use strict';
  const sec = document.getElementById('cvx');
  if (!sec || !window.CellDG) return;
  const $ = (s, el = sec) => el.querySelector(s);
  const tr = (k, fb) => (typeof window.__tr === 'function' && window.__tr(k)) || fb || '';
  const lang = () => document.documentElement.lang === 'ja' ? 'ja' : 'en';
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  /* newest first, as on the page; from / to are [year, month] (to null = now) */
  const STOPS = [
    { n: '01', lane: 'edu', from: [2025, 10], to: null, short: 'TUT', title: ['ab.tut2', 'Tokyo University of Technology'], url: 'https://www.teu.ac.jp/',
      role: ['run.rs', 'Research student, Kawashima Lab'], body: 'run.b4', tools: 'Maya · Python · FBX · Unreal Engine 5.6 · Control Rig', logo: 'media/logos/path-tut.png',
      k: '研', w: { en: '研究 · kenkyū · research', ja: '研究' } },
    { n: '02', lane: 'work', from: [2023, 9], to: [2025, 7], short: 'Miraculous', title: [null, 'Miraculous Corp'], url: 'https://miraculous.com/',
      role: ['ab.gen', '3D generalist'], body: 'run.b3', tools: 'Maya 2024 · Unreal Engine 5.4 · Matrix rigging', logo: 'media/logos/path-mc.png',
      k: '奇', w: { en: '奇跡 · kiseki · miracle', ja: '奇跡' } },
    { n: '03', lane: 'work', from: [2023, 1], to: [2023, 6], short: 'Zag', title: [null, 'Zag Studios'], url: 'https://www.linkedin.com/company/zagstudios/home/',
      role: ['ab.gen', '3D generalist'], body: 'run.b2', tools: 'Maya · Unreal Engine · Photoshop', logo: 'media/logos/path-zag.png',
      k: '始', w: { en: '始まり · hajimari · the start', ja: '始まり' } },
    { n: '04', lane: 'work', from: [2022, 1], to: [2022, 6], short: 'Math', title: [null, 'Mathematic Studio'], url: 'https://mathematic.tv/',
      role: ['ab.gen', '3D generalist'], body: 'run.b1', tools: 'Maya · Unreal Engine', logo: 'media/logos/path-mth.png',
      k: '数', w: { en: '数学 · sūgaku · mathematics', ja: '数学' } },
    { n: '05', lane: 'edu', from: [2020, 9], to: [2025, 6], short: 'ISART', title: ['ab.isart', 'ISART Digital, Paris'], url: 'https://www.isart.com/',
      role: ['ab.ms2', "Master's, 3D cinema"], body: 'run.b0', tools: 'Maya · Creature rig · Joint-based muscles · Team pipeline', logo: 'media/logos/path-isd.png',
      k: '学', w: { en: '学び · manabi · learning', ja: '学び' } }
  ];
  const NOW = new Date(), nowY = NOW.getFullYear() + NOW.getMonth() / 12;
  const Y0 = 2020, Y1 = Math.max(2027, Math.floor(nowY) + 1);
  const ym = a => a ? a[0] + (a[1] - 1) / 12 : nowY;
  const pos = y => (y - Y0) / (Y1 - Y0) * 100;
  const pad2 = v => String(v).padStart(2, '0');
  const dates = s => s.from[0] + '.' + pad2(s.from[1]) + ' – ' + (s.to ? s.to[0] + '.' + pad2(s.to[1]) : tr('now', 'now'));

  const tl = $('#cvx-tl'), stage = $('#cvx-stage'), fx = $('#cvx-fx'), cnt = $('#cvx-n'), prevB = $('#cvx-prev'), nextB = $('#cvx-next');
  const fctx = fx.getContext('2d');
  let cur = -1, layer = null, anim = null, seen = false;

  /* ---------- timeline ---------- */
  const track = document.createElement('div'); track.className = 'cvx-track'; tl.appendChild(track);
  for (let y = Y0; y <= Y1; y++) {
    const t = document.createElement('span'); t.className = 'cvx-yr' + (y === Y1 ? ' cvx-yr--end' : ''); t.style.left = pos(y) + '%';
    if (y < Y1) t.textContent = y; track.appendChild(t);
  }
  const lanes = {};
  [['edu', 'ab.edu', 'Education'], ['work', 'ab.exp', 'Experience']].forEach(([id, key, fb]) => {
    const l = document.createElement('div'); l.className = 'cvx-lane';
    const h = document.createElement('span'); h.className = 'cvx-ln label'; h.dataset.i18n = key; h.textContent = tr(key, fb);
    const r = document.createElement('div'); r.className = 'cvx-row'; r.setAttribute('role', 'presentation');
    l.append(h, r); track.appendChild(l); lanes[id] = r;
  });
  const now = document.createElement('span'); now.className = 'cvx-now'; now.style.left = pos(nowY) + '%';
  const nowL = document.createElement('b'); nowL.className = 'label'; nowL.dataset.i18n = 'now'; nowL.textContent = tr('now', 'now'); now.appendChild(nowL); track.appendChild(now);
  const head = document.createElement('span'); head.className = 'cvx-ph'; head.setAttribute('aria-hidden', 'true'); head.appendChild(document.createElement('b')); track.appendChild(head);
  const tabs = STOPS.map((s, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cvx-bar'; b.id = 'cvx-tab-' + i;
    b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'cvx-stage'); b.setAttribute('aria-selected', 'false'); b.tabIndex = -1;
    const a = ym(s.from), z = ym(s.to);
    b.style.left = pos(a) + '%'; b.style.width = (pos(z) - pos(a)) + '%';
    b.innerHTML = '<span class="cvx-bn">' + s.n + '</span><span class="cvx-bt"></span>';
    b.querySelector('.cvx-bt').textContent = s.short;
    lanes[s.lane].appendChild(b);
    b.addEventListener('click', e => go(i, e.clientX || null, e.clientY || null, b));
    return b;
  });
  tl.setAttribute('role', 'tablist');
  tl.addEventListener('keydown', e => {
    const k = e.key, d = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 0;
    let n = d ? cur + d : k === 'Home' ? 0 : k === 'End' ? STOPS.length - 1 : null;
    if (n === null) return; e.preventDefault(); n = (n + STOPS.length) % STOPS.length;
    go(n, null, null, tabs[n]); tabs[n].focus();
  });
  /* the playhead: a hairline and the month under the pointer */
  track.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = track.getBoundingClientRect(), x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y = Y0 + x * (Y1 - Y0);
    const yy = Math.floor(y + 1e-6), mm = Math.min(12, Math.floor((y - yy) * 12) + 1);
    head.style.left = x * 100 + '%'; head.firstChild.textContent = yy + '.' + pad2(mm); head.classList.add('on');
  });
  track.addEventListener('pointerleave', () => head.classList.remove('on'));

  /* ---------- the stage: one layer per stop ---------- */
  function build(i) {
    const s = STOPS[i], L = document.createElement('div');
    L.className = 'cvx-l'; L.setAttribute('role', 'tabpanel'); L.setAttribute('aria-labelledby', 'cvx-tab-' + i);
    L.innerHTML =
      '<div class="cvx-plate"><p class="cvx-kj" aria-hidden="true"></p>' +
        '<p class="cvx-k label"><span class="cvx-kw"></span></p><div class="cvx-cal" aria-hidden="true"></div><p class="cvx-big" aria-hidden="true"></p></div>' +
      '<article class="cvx-txt">' +
        '<p class="label cvx-d"></p><h3 class="disp"><a target="_blank" rel="noopener"></a></h3>' +
        '<p class="label cvx-r"></p><p class="cvx-b"></p><ul class="cvx-tools"></ul>' +
        '<span class="cvx-logo" role="img"></span>' +
      '</article>';
    const t = (sel, key, fb) => { const el = L.querySelector(sel); if (key) el.dataset.i18n = key; el.textContent = key ? tr(key, fb) : fb; return el; };
    L.querySelector('.cvx-d').textContent = dates(s) + ' · ' + s.n + ' / ' + pad2(STOPS.length);
    const a = t('h3 a', s.title[0], s.title[1]); a.href = s.url;
    t('.cvx-r', s.role[0], s.role[1]); t('.cvx-b', s.body, '');
    L.querySelector('.cvx-kj').textContent = s.k;
    L.querySelector('.cvx-kw').textContent = s.w[lang()];
    L.querySelector('.cvx-big').textContent = s.n;
    const ul = L.querySelector('.cvx-tools');
    s.tools.split(' · ').forEach(x => { const li = document.createElement('li'); li.textContent = x; ul.appendChild(li); });
    const lg = L.querySelector('.cvx-logo'); lg.style.setProperty('--logo', 'url("' + s.logo + '")'); lg.setAttribute('aria-label', s.title[1]);
    /* the months of the stop, one square each, on a calendar of the whole path (a row per year) */
    const cal = L.querySelector('.cvx-cal'), a0 = ym(s.from), a1 = ym(s.to);
    for (let y = Y0; y <= NOW.getFullYear(); y++) {
      const row = document.createElement('span'); row.className = 'cvx-cy'; row.dataset.y = String(y).slice(2);
      for (let m = 0; m < 12; m++) {
        const v = y + m / 12, q = document.createElement('i');
        if (v >= a0 - 1e-6 && v < a1 - 1e-6) q.className = 'on'; else if (v > nowY) q.className = 'fu';
        row.appendChild(q);
      }
      cal.appendChild(row);
    }
    L._i = i;
    return L;
  }

  /* the cell grid: the page wipe's cell, on the viewport's grid */
  function grid() {
    const cols = innerWidth < 900 ? 2 : 4, c = Math.ceil(innerWidth / (cols * 7));
    const r = stage.getBoundingClientRect(), ox = -(((r.left % c) + c) % c);
    return { c, ox, nx: Math.ceil((r.width - ox) / c), ny: Math.ceil(r.height / c) + 1, w: r.width, h: r.height };
  }
  const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

  /* ---------- the switch: the new layer comes through in cells over the old one ---------- */
  function go(i, cx, cy, from) {
    if (i === cur && layer) return;
    const old = layer, L = build(i);
    tabs.forEach((b, k) => { const on = k === i; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
    if (from) { from.classList.remove('flash'); void from.offsetWidth; from.classList.add('flash'); }
    cnt.textContent = STOPS[i].n + ' / ' + pad2(STOPS.length);
    prevB.disabled = false; nextB.disabled = false;
    const dir = cur < 0 ? 0 : i > cur ? 1 : -1;
    cur = i; layer = L;
    if (anim) { cancelAnimationFrame(anim.raf); anim.done(); }
    stage.appendChild(L);
    keepTab(i);
    if (still.matches || (!old && !seen)) { if (old) old.remove(); fctx.clearRect(0, 0, fx.width, fx.height); return; }
    // where the change comes from, in stage cells: the click if it landed near the stage, else the tab above, else a side
    const g = grid(), sr = stage.getBoundingClientRect();
    let ox, oy;
    if (from && cx != null) { ox = (cx - sr.left - g.ox) / g.c; oy = Math.max(0, (cy - sr.top) / g.c); }
    else if (from) { const r = from.getBoundingClientRect(); ox = (r.left + r.width / 2 - sr.left - g.ox) / g.c; oy = 0; }
    else { ox = dir < 0 ? 0 : g.nx; oy = g.ny / 2; }
    const v = CellDG.order(g.nx, g.ny, { x: ox, y: oy });
    const dpr = Math.min(2, devicePixelRatio || 1);
    fx.width = Math.round(g.w * dpr); fx.height = Math.round(g.h * dpr); fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const acc = css('--accent'), DUR = 560, t0 = performance.now(), E = CellDG.EDGE;
    L.style.clipPath = 'inset(0 0 100% 0)';
    const done = () => { anim = null; L.style.clipPath = ''; fctx.clearRect(0, 0, g.w, g.h); stage.querySelectorAll('.cvx-l').forEach(x => { if (x !== layer) x.remove(); }); };
    anim = { done, raf: 0 };
    const frame = now => {
      const p = Math.min(1 + E, (now - t0) / DUR * (1 + E));
      let path = '';
      fctx.clearRect(0, 0, g.w, g.h); fctx.fillStyle = acc;
      for (let k = 0; k < v.length; k++) {
        const s = CellDG.at(v[k], p); if (!s) continue;
        const x = (k % g.nx) * g.c + g.ox, y = Math.floor(k / g.nx) * g.c;
        path += 'M' + x + ' ' + y + 'h' + g.c + 'v' + g.c + 'h' + -g.c + 'z';
        if (s === 1) fctx.fillRect(x, y, g.c, g.c);
      }
      L.style.clipPath = path ? 'path("' + path + '")' : 'inset(0 0 100% 0)';
      if (p < 1 + E) anim.raf = requestAnimationFrame(frame); else done();
    };
    anim.raf = requestAnimationFrame(frame);
  }
  function keepTab(i) {                                                 // phones: the timeline scrolls sideways to the stop, never the page
    if (tl.scrollWidth <= tl.clientWidth) return;
    const b = tabs[i], r = b.getBoundingClientRect(), tr0 = tl.getBoundingClientRect();
    const dx = r.width > tl.clientWidth * .8 ? r.left - tr0.left - 16 : r.left - tr0.left - (tl.clientWidth - r.width) / 2;   // a long bar: show its start (its label)
    tl.scrollTo({ left: tl.scrollLeft + dx, behavior: still.matches ? 'auto' : 'smooth' });
  }
  const step = d => go((cur + d + STOPS.length) % STOPS.length, null, null, null);
  prevB.addEventListener('click', () => step(-1));
  nextB.addEventListener('click', () => step(1));
  /* a sideways swipe on the stage moves one stop */
  let sw = null;
  stage.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && e.isPrimary) sw = [e.clientX, e.clientY, performance.now()]; });
  stage.addEventListener('pointerup', e => {
    if (!sw) return; const dx = e.clientX - sw[0], dy = e.clientY - sw[1], dt = performance.now() - sw[2]; sw = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3 && dt < 900) step(dx < 0 ? 1 : -1);
  });
  stage.addEventListener('pointercancel', () => { sw = null; });

  /* the CV list above the board opens a stop and brings the board into view */
  document.querySelectorAll('li[data-run]').forEach(el => {
    const open = () => { const i = +el.dataset.run; if (!STOPS[i]) return; sec.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); setTimeout(() => go(i, null, null, tabs[i]), still.matches ? 0 : 380); };
    el.addEventListener('click', open);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });

  /* first sight: the first stop builds in from nothing, from the top left */
  go(0);
  const first = layer; first.style.visibility = 'hidden';
  const io = new IntersectionObserver(es => {
    if (!es.some(e => e.isIntersecting)) return; io.disconnect(); seen = true;
    first.style.visibility = '';
    if (layer !== first) return;
    const keep = cur; layer = null; cur = -1; first.remove(); go(keep, null, null, tabs[keep]);
  }, { threshold: .3 });
  if (still.matches) { seen = true; first.style.visibility = ''; } else io.observe(stage);

  /* the language switch: the texts that are not in the dictionary */
  new MutationObserver(ms => {
    if (!layer) return;
    if (ms.some(m => m.attributeName === 'lang')) {
      layer.querySelector('.cvx-kw').textContent = STOPS[layer._i].w[lang()];
      layer.querySelector('.cvx-d').textContent = dates(STOPS[layer._i]) + ' · ' + STOPS[layer._i].n + ' / ' + pad2(STOPS.length);
    }
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
