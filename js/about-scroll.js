/* about-scroll.js — About · the path, as a scroll film in the site's cell language (replaces the planet system).
   The section pins one screen and scrolling rewinds the CV, newest first, back to Frame 0. Every stop is a 16-dot kanji
   drawn in big flat cells (one glyph pixel = one cell) beside its text. Between two stops the whole stage changes by cells,
   scrubbed by the scroll: each cell switches once, in the page wipe's order (column * .12 + height * .5 + random * .22, so
   it runs down the page like the wipe), the just-switched cells flat accent; scrolling back plays it backwards. The text
   panel changes in the same cells. A date readout and a playhead on the timeline rewind with it. The last state is one
   accent cell: the spark, Frame 0. No libraries. Kanji bitmaps: GNU Unifont (OFL 1.1), 16x15 cells. */
(() => {
  'use strict';
  const sec = document.getElementById('cvs');
  if (!sec) return;
  const $ = (s, el = sec) => el.querySelector(s);
  const tr = (k, fb) => (typeof window.__tr === 'function' && window.__tr(k)) || fb || '';
  const lang = () => document.documentElement.lang === 'ja' ? 'ja' : 'en';
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const hdr = document.getElementById('hdr');

  const STOPS = [
    { n: '01', lane: 'edu', from: [2025, 10], to: null, short: 'TUT', title: ['ab.tut2', 'Tokyo University of Technology'], url: 'https://www.teu.ac.jp/',
      role: ['run.rs', 'Research student, Kawashima Lab'], body: 'run.b4', tools: 'Maya · Python · FBX · Unreal Engine 5.6 · Control Rig', logo: 'media/logos/path-tut.png',
      k: '研', g: '000003fe7c881088108810883c8827ff64882488248825083d0802080408', w: { en: '研究 · kenkyū · research', ja: '研究' } },
    { n: '02', lane: 'work', from: [2023, 9], to: [2025, 7], short: 'Miraculous', title: [null, 'Miraculous Corp'], url: 'https://miraculous.com/',
      role: ['ab.gen', '3D generalist'], body: 'run.b3', tools: 'Maya 2024 · Unreal Engine 5.4 · Matrix rigging', logo: 'media/logos/path-mc.png',
      k: '奇', g: '010001003ffc02400420181800007ffe00081f88108810881f8800080038', w: { en: '奇跡 · kiseki · miracle', ja: '奇跡' } },
    { n: '03', lane: 'work', from: [2023, 1], to: [2023, 6], short: 'Zag', title: [null, 'Zag Studios'], url: 'https://www.linkedin.com/company/zagstudios/home/',
      role: ['ab.gen', '3D generalist'], body: 'run.b2', tools: 'Maya · Unreal Engine · Photoshop', logo: 'media/logos/path-zag.png',
      k: '始', g: '0820082008207e441242128f13f12200240024fe78820c821282208240fe', w: { en: '始まり · hajimari · the start', ja: '始まり' } },
    { n: '04', lane: 'work', from: [2022, 1], to: [2022, 6], short: 'Math', title: [null, 'Mathematic Studio'], url: 'https://mathematic.tv/',
      role: ['ab.gen', '3D generalist'], body: 'run.b1', tools: 'Maya · Unreal Engine', logo: 'media/logos/path-mth.png',
      k: '数', g: '2490149015107fbf0e22156224a248227fd4091411083a080614192260c1', w: { en: '数学 · sūgaku · mathematics', ja: '数学' } },
    { n: '05', lane: 'edu', from: [2020, 9], to: [2025, 6], short: 'ISART', title: ['ab.isart', 'ISART Digital, Paris'], url: 'https://www.isart.com/',
      role: ['ab.ms2', "Master's, 3D cinema"], body: 'run.b0', tools: 'Maya · Creature rig · Joint-based muscles · Team pipeline', logo: 'media/logos/path-isd.png',
      k: '学', g: '1104088800103ffe20022ffa003000c000807fff00800080008000800380', w: { en: '学び · manabi · learning', ja: '学び' } }
  ];
  const GW = 16, GH = 15, NS = STOPS.length, LAST = NS + 1;           // states: 0 empty, 1..NS the stops, LAST the spark
  const NOW = new Date(), nowY = NOW.getFullYear() + NOW.getMonth() / 12;
  const Y0 = 2020, Y1 = Math.max(2027, Math.floor(nowY) + 1);
  const ym = a => a ? a[0] + (a[1] - 1) / 12 : nowY;
  const pad2 = v => String(v).padStart(2, '0');
  const dates = s => s.from[0] + '.' + pad2(s.from[1]) + ' – ' + (s.to ? s.to[0] + '.' + pad2(s.to[1]) : tr('now', 'now'));
  const pos = y => (y - Y0) / (Y1 - Y0) * 100;
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const glyph = hex => { const r = []; for (let y = 0; y < GH; y++) r.push(parseInt(hex.substr(y * 4, 4), 16)); return (x, y) => x >= 0 && x < GW && y >= 0 && y < GH && (r[y] >> (15 - x)) & 1; };
  STOPS.forEach(s => { s.px = glyph(s.g); });
  const dateOf = k => k === 0 ? nowY : k <= NS ? ym(STOPS[k - 1].from) : Y0;   // where the playhead sits in each state

  /* scroll map, in stage heights from the moment the stage pins: the change into state k runs over [k - 1.5, k - 1]
     (the first one while the section scrolls in), state k holds over [k - 1, k - .5] */
  const M = .5;                                                          // the section is 6.6 stage heights: the spark holds over [5, 5.6]
  const stQ = k => k - 1 + .25;                                           // the middle of state k's hold

  const st = $('.cvs-st'), cv = $('.cvs-cv'), ctx = cv.getContext('2d'), pw = $('.cvs-pw'), tl = $('.cvs-tl'), dateEl = $('#cvs-date'), cnt = $('#cvs-n');

  /* ---------- the panels: one per state (none for the empty one) ---------- */
  const panels = [null];
  STOPS.forEach((s, i) => {
    const P = document.createElement('article'); P.className = 'cvs-p';
    P.innerHTML = '<p class="cvs-big" aria-hidden="true"></p><p class="label cvs-kw"></p>' +
      '<p class="label cvs-d"></p><h3 class="disp"><a target="_blank" rel="noopener"></a></h3>' +
      '<p class="label cvs-r"></p><p class="cvs-b"></p><ul class="cvs-tools"></ul><span class="cvs-logo" role="img"></span>';
    const t = (sel, key, fb) => { const el = P.querySelector(sel); if (key) el.dataset.i18n = key; el.textContent = key ? tr(key, fb) : fb; return el; };
    P.querySelector('.cvs-big').textContent = s.n;
    P.querySelector('.cvs-kw').textContent = s.w[lang()];
    P.querySelector('.cvs-d').textContent = dates(s);
    t('h3 a', s.title[0], s.title[1]).href = s.url;
    t('.cvs-r', s.role[0], s.role[1]); t('.cvs-b', s.body, '');
    const ul = P.querySelector('.cvs-tools');
    s.tools.split(' · ').forEach(x => { const li = document.createElement('li'); li.textContent = x; ul.appendChild(li); });
    const lg = P.querySelector('.cvs-logo'); lg.style.setProperty('--logo', 'url("' + s.logo + '")'); lg.setAttribute('aria-label', s.title[1]);
    pw.appendChild(P); panels.push(P);
  });
  const SP = document.createElement('article'); SP.className = 'cvs-p cvs-p--sp';
  SP.innerHTML = '<p class="cvs-big" aria-hidden="true">✦</p><h3 class="disp" data-i18n="run.sp"></h3>';
  SP.querySelector('h3').textContent = tr('run.sp', 'Frame 0');
  pw.appendChild(SP); panels.push(SP);

  /* ---------- the timeline: bars jump to their stop; the playhead follows the scroll ---------- */
  const track = document.createElement('div'); track.className = 'cvs-track'; tl.appendChild(track);
  for (let y = Y0; y <= Y1; y++) { const t = document.createElement('span'); t.className = 'cvs-yr'; t.style.left = pos(y) + '%'; if (y < Y1) t.textContent = "'" + String(y).slice(2); track.appendChild(t); }
  const lanes = {};
  ['edu', 'work'].forEach(id => { const r = document.createElement('div'); r.className = 'cvs-row'; track.appendChild(r); lanes[id] = r; });
  const head = document.createElement('span'); head.className = 'cvs-ph'; head.setAttribute('aria-hidden', 'true'); track.appendChild(head);
  const bars = STOPS.map((s, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cvs-bar';
    const a = ym(s.from), z = ym(s.to);
    b.style.left = pos(a) + '%'; b.style.width = (pos(z) - pos(a)) + '%';
    b.textContent = s.n; b.setAttribute('aria-label', s.n + ' ' + s.title[1]);
    b.addEventListener('click', () => jump(i + 1));
    lanes[s.lane].appendChild(b); return b;
  });
  function jump(k) {
    const r = sec.getBoundingClientRect(), top0 = (hdr ? hdr.getBoundingClientRect().bottom : 0);
    const y = r.top + scrollY - top0 + stQ(k) * st.offsetHeight;
    scrollTo({ top: y, behavior: still.matches ? 'auto' : 'smooth' });
  }
  document.querySelectorAll('li[data-run]').forEach(el => {
    const go = () => jump(+el.dataset.run + 1);
    el.addEventListener('click', go);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });

  /* ---------- the grid ---------- */
  let G = null;
  const rnd = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function layout() {
    const W = st.clientWidth, H = st.clientHeight, wide = innerWidth >= 1024, cols = innerWidth < 900 ? 2 : 4;
    const wipe = Math.ceil(innerWidth / (cols * 7));
    // the glyph must fit: on wide screens the left half of the stage, on phones the full width and about 40 % of the height
    const c = Math.max(8, Math.floor(wide ? Math.min(wipe, (W / 2) / (GW + 1), H / (GH + 2)) : Math.min(wipe, W / (GW + 2), H * .4 / GH)));
    const nx = Math.ceil(W / c), ny = Math.ceil(H / c);
    const gx = wide ? Math.floor((W / 2 / c - GW) / 2) : Math.floor((nx - GW) / 2);
    const hudH = wide ? 0 : $('.cvs-hud').offsetHeight;
    const gy = wide ? Math.floor((ny - GH) / 2) : Math.ceil(hudH / c);
    // one order per change: the page wipe's rule, its own random draw each time
    const orders = [];
    for (let k = 0; k < LAST; k++) {
      const R = rnd(7 + k * 131), v = new Float32Array(nx * ny); let max = 0;
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        const col = Math.min(cols - 1, Math.floor(x * c / (W / cols)));
        const o = col * .12 + (y / ny) * .5 + R() * .22; v[y * nx + x] = o; if (o > max) max = o;
      }
      for (let i = 0; i < v.length; i++) v[i] /= max;
      orders.push(v);
    }
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    st.style.setProperty('--c', c + 'px'); st.style.setProperty('--gb', ((gy + GH) * c) + 'px');
    G = { W, H, c, nx, ny, gx, gy, orders, wide };
  }
  // is cell (x, y) ink in state k
  const ink = (k, x, y) => k >= 1 && k <= NS ? STOPS[k - 1].px(x - G.gx, y - G.gy) : 0;
  const isSpark = (k, x, y) => k === LAST && x === G.gx + 7 && y === G.gy + 7;

  /* ---------- a frame: where the scroll is, what every cell shows ---------- */
  const EDGE = .07;
  let lastKey = '', blinkOn = true;
  function progress() {
    const r = sec.getBoundingClientRect(), top0 = hdr ? hdr.getBoundingClientRect().bottom : 0;
    return (top0 - r.top) / Math.max(1, st.offsetHeight);
  }
  function draw() {
    if (!G) layout();
    const u = progress();
    // which change is running (k -> k + 1) and how far, or which state holds
    let a, b, p, k = 0;
    while (k < LAST && u >= k - .5) k++;                                  // k = how many changes have started
    const t = (u - (k - 1.5)) / M;
    if (k === 0 || t >= 1) { a = b = k; p = 1 + EDGE; } else { a = k - 1; b = k; p = cl(t) * (1 + EDGE); }
    if (still.matches && a !== b) { const s = p > .5 ? b : a; a = b = s; }
    const key = a + ':' + b + ':' + p.toFixed(3) + ':' + blinkOn + ':' + G.c + ':' + lang();
    if (key === lastKey) return; lastKey = key;
    const { c, nx, ny, W, H } = G, v = G.orders[Math.max(0, b - 1)];
    const inkC = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();
    const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();
    ctx.clearRect(0, 0, W, H);
    const pr = a !== b ? pw.getBoundingClientRect() : null, sr = st.getBoundingClientRect();
    let path = '';
    const px0 = pr ? pr.left - sr.left : 0, py0 = pr ? pr.top - sr.top : 0;
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const i = y * nx + x, s = a === b ? 2 : CellDG.at(v[i], p);
      const k = s === 2 ? b : a;
      if (s === 1) { ctx.fillStyle = acc; ctx.fillRect(x * c, y * c, c, c); }
      else if (isSpark(k, x, y)) { if (blinkOn) { ctx.fillStyle = acc; ctx.fillRect(x * c, y * c, c, c); } }
      else if (ink(k, x, y)) { ctx.fillStyle = inkC; ctx.fillRect(x * c, y * c, c, c); }
      if (pr && s) {                                                     // the incoming panel shows in the switched cells
        const X = x * c - px0, Y = y * c - py0;
        if (X + c > 0 && Y + c > 0 && X < pr.width && Y < pr.height) path += 'M' + X + ' ' + Y + 'h' + c + 'v' + c + 'h' + -c + 'z';
      }
    }
    const showK = a === b ? b : p > .5 ? b : a;
    panels.forEach((P, k) => {
      if (!P) return;
      P.classList.toggle('on', k === a || k === b); P.setAttribute('aria-hidden', String(k !== showK));
      P.style.zIndex = k === b ? 2 : 1;
      P.style.clipPath = a !== b && k === b ? (path ? 'path("' + path + '")' : 'inset(0 0 100% 0)') : '';
    });
    // the readout and the playhead rewind with the change
    const d = a === b ? dateOf(b) : dateOf(a) + (dateOf(b) - dateOf(a)) * cl(p / (1 + EDGE));
    head.style.left = pos(cl(d, Y0, Y1)) + '%';
    if (showK === LAST && a === b) dateEl.textContent = tr('run.sp', 'Frame 0');
    else { const yy = Math.floor(d + 1e-6), mm = Math.min(12, Math.floor((d - yy) * 12 + 1e-6) + 1); dateEl.textContent = yy + '.' + pad2(mm); }
    cnt.textContent = showK >= 1 && showK <= NS ? STOPS[showK - 1].n + ' / ' + pad2(NS) : showK === LAST ? '✦' : '— / ' + pad2(NS);
    bars.forEach((x, i) => x.classList.toggle('on', i + 1 === showK));
    sec.classList.toggle('cvs--sp', showK === LAST);
  }
  let raf = 0;
  const kick = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; draw(); }); };
  addEventListener('scroll', kick, { passive: true });
  let rz = 0;
  addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { G = null; lastKey = ''; kick(); }, 100); });
  new MutationObserver(ms => {
    if (ms.some(m => m.attributeName === 'lang')) panels.forEach((P, k) => {
      if (!P || k === LAST) return; P.querySelector('.cvs-kw').textContent = STOPS[k - 1].w[lang()]; P.querySelector('.cvs-d').textContent = dates(STOPS[k - 1]);
    });
    lastKey = ''; kick();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'data-theme', 'data-accent', 'class'] });
  // the spark blinks (on / off, no fade) while it is on screen
  setInterval(() => { if (sec.classList.contains('cvs--sp') && !still.matches) { blinkOn = !blinkOn; kick(); } else if (!blinkOn) { blinkOn = true; kick(); } }, 600);
  document.addEventListener('viewchange', () => { G = null; lastKey = ''; kick(); });
  kick();
})();
