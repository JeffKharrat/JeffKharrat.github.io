/* about-film.js — About · the path, as a chapter film (replaces the planet system).
   Wide screens: the section pins one screen and the vertical scroll drives a horizontal track of chapters (eased, so it
   glides); per chapter, the outlined name behind runs in parallax and leans with the speed, the media window opens from its
   middle as the chapter reaches the centre (its picture zooms back to 1), the text comes up line by line, the numbers count
   up once, the clip plays only while its chapter is centred. The rail on top keeps the years: the playhead and the date move
   with the scroll, its bars jump to a chapter. Arrow keys step chapters while the film has the screen.
   Phones and reduced motion: chapters one under the other, opened as they reach the screen. No libraries. */
(() => {
  'use strict';
  const sec = document.getElementById('cvh');
  if (!sec) return;
  const $ = (s, el = sec) => el.querySelector(s), $$ = (s, el = sec) => [...el.querySelectorAll(s)];
  const st = $('.cvh-st'), track = $('#cvh-track'), ruler = $('#cvh-ruler'), dateEl = $('#cvh-date'), cn = $('#cvh-cn'), cur = $('#cvh-cur');
  const hdr = document.getElementById('hdr');
  const panels = $$('.cvh-p'), chs = $$('.cvh-ch');
  const wide = matchMedia('(min-width:64rem)'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const NOW = new Date(), nowY = NOW.getFullYear() + NOW.getMonth() / 12;
  const ym = s => { if (!s) return nowY; const [y, m] = s.split('.').map(Number); return y + (m - 1) / 12; };
  const pad2 = v => String(v).padStart(2, '0');
  const Y0 = 2020, Y1 = Math.max(2027, Math.floor(nowY) + 1), pos = y => (y - Y0) / (Y1 - Y0) * 100;

  /* numbers that depend on today */
  $$('[data-n="auto-y"]').forEach(b => { b.dataset.n = String(Math.floor(nowY - ym('2020.09'))); });
  $$('[data-n="auto"]').forEach(b => { b.dataset.n = String(Math.round((nowY - ym('2025.10')) * 12)); });
  const counted = new WeakSet();
  function count(el) {
    if (counted.has(el)) return; counted.add(el);
    const to = +el.dataset.n, pre = el.dataset.pre || '';
    if (still.matches) { el.textContent = pre + to; return; }
    const t0 = performance.now(), D = 1100 + Math.min(900, to * 2);
    (function f(now) { const t = cl((now - t0) / D); el.textContent = pre + Math.round(to * (1 - Math.pow(2, -10 * t)) * (t < 1 ? 1 : 1)); if (t < 1) requestAnimationFrame(f); else el.textContent = pre + to; })(t0);
  }
  $$('[data-n]').forEach(b => { b.textContent = (b.dataset.pre || '') + '0'; });

  /* the rail: years, one bar per chapter, the playhead */
  for (let y = Y0; y < Y1; y++) { const t = document.createElement('span'); t.className = 'cvh-yr'; t.style.left = pos(y) + '%'; t.textContent = "'" + String(y).slice(2); ruler.appendChild(t); }
  const bars = chs.map((c, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cvh-bar'; b.tabIndex = -1; b.dataset.lane = c.dataset.lane;
    const a = ym(c.dataset.from), z = ym(c.dataset.to);
    b.style.left = pos(a) + '%'; b.style.width = (pos(z) - pos(a)) + '%';
    b.addEventListener('click', () => jump(panels.indexOf(c)));
    ruler.appendChild(b); return b;
  });
  const ph = document.createElement('span'); ph.className = 'cvh-ph'; ruler.appendChild(ph);
  const when = panels.map(p => p.classList.contains('cvh-in') ? ym('2020.01') : p.classList.contains('cvh-out') ? nowY : ym(p.dataset.from));

  /* ---------- the film ---------- */
  let film = false, sw = 0, span = 0, x = 0, target = 0, raf = 0, vel = 0, centres = [];
  const top0 = () => hdr ? hdr.getBoundingClientRect().bottom : 0;
  function setup() {
    film = wide.matches && !still.matches;
    sec.classList.toggle('cvh--film', film);
    if (!film) { sec.style.height = ''; track.style.transform = ''; panels.forEach(clear); io.disconnect(); panels.forEach(p => io.observe(p)); return; }
    io.disconnect();
    sw = st.clientWidth; sec.style.setProperty('--sw', sw + 'px');
    span = Math.max(0, track.scrollWidth - sw);
    sec.style.height = (span + st.clientHeight) + 'px';
    centres = panels.map(p => p.offsetLeft + p.offsetWidth / 2 - sw / 2);
    target = cl(top0() - sec.getBoundingClientRect().top, 0, span); x = target;
    kick();
  }
  function clear(p) {
    p.querySelectorAll('.cvh-bg,.cvh-num,.cvh-txt > *,.cvh-in-c > *,.cvh-out-c > *').forEach(e => { e.style.transform = ''; e.style.opacity = ''; });
    const m = p.querySelector('.cvh-m'); if (m) { m.style.removeProperty('--a'); m.style.removeProperty('--b'); m.querySelectorAll('img,video,.cvh-logo').forEach(e => { e.style.removeProperty('--z'); e.style.removeProperty('--mx'); }); }
  }
  function frame() {
    raf = 0;
    if (!film) return;
    target = cl(top0() - sec.getBoundingClientRect().top, 0, span);
    const d = target - x; x = Math.abs(d) < .3 ? target : x + d * .12; vel = d;
    track.style.transform = 'translate3d(' + (-x).toFixed(2) + 'px,0,0)';
    const lean = cl(-vel / sw * 14, -7, 7);
    panels.forEach((p, i) => {
      const lp = (centres[i] - x) / sw, al = Math.abs(lp);
      if (al > 1.6) return;
      const bg = p.querySelector('.cvh-bg');
      if (bg) bg.style.transform = 'translate3d(' + (lp * sw * .42).toFixed(1) + 'px,0,0) skewX(' + lean.toFixed(2) + 'deg)';
      const nb = p.querySelector('.cvh-num'); if (nb) nb.style.transform = 'translate3d(' + (lp * -60).toFixed(1) + 'px,0,0)';
      const m = p.querySelector('.cvh-m');
      if (m) {
        const r = ease(cl(1 - (al - .04) / .62));
        m.style.setProperty('--a', ((1 - r) * 16).toFixed(2) + '%'); m.style.setProperty('--b', ((1 - r) * 24).toFixed(2) + '%');
        const inner = m.querySelector('img,video,.cvh-logo');
        if (inner) { inner.style.setProperty('--z', (1 + (1 - r) * .28).toFixed(3)); inner.style.setProperty('--mx', (lp * -7).toFixed(2) + '%'); }
        const v = m.querySelector('video');
        if (v) {
          if (al < 1.3 && !v.src) { v.src = v.dataset.src; }
          if (al < .45) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause();
        }
      }
      const lines = p.querySelectorAll('.cvh-txt > *, .cvh-in-c > *, .cvh-out-c > *');
      lines.forEach((e, j) => {
        const q = ease(cl((1 - al * 1.7) * 1.5 - j * .07));
        e.style.opacity = q.toFixed(3); e.style.transform = 'translate3d(' + ((1 - q) * 36 * Math.sign(lp || 1)).toFixed(1) + 'px,' + ((1 - q) * 10).toFixed(1) + 'px,0)';
      });
      const ln = p.querySelector('.cvh-in-t i'); if (ln) ln.style.setProperty('--ln', cl(1 - al * 1.4).toFixed(3));
      if (al < .32) p.querySelectorAll('[data-n]').forEach(count);
    });
    // the rail: the date and the playhead follow the film, between the chapters' dates
    let k = 0; while (k < centres.length - 1 && x > centres[k + 1]) k++;
    const t = k >= centres.length - 1 ? 0 : cl((x - centres[k]) / (centres[k + 1] - centres[k]));
    const dY = when[k] + ((when[k + 1] ?? when[k]) - when[k]) * t;
    ph.style.left = pos(cl(dY, Y0, Y1)) + '%';
    const yy = Math.floor(dY + 1e-6), mm = Math.min(12, Math.floor((dY - yy) * 12 + 1e-6) + 1);
    dateEl.textContent = yy + '.' + pad2(mm);
    const near = t > .5 ? k + 1 : k, ci = chs.indexOf(panels[near]);
    cn.textContent = (ci >= 0 ? pad2(ci + 1) : near === 0 ? '00' : '06') + ' / ' + pad2(chs.length);
    bars.forEach((b, i) => b.classList.toggle('on', i === ci));
    if (x !== target) kick();
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function jump(i) {
    if (!film) { panels[i].scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' }); return; }
    const y = sec.getBoundingClientRect().top + scrollY - top0() + centres[i];
    scrollTo({ top: Math.round(y), behavior: 'smooth' });
  }
  addEventListener('scroll', () => { if (film) kick(); }, { passive: true });
  let rz = 0;
  const re = () => { clearTimeout(rz); rz = setTimeout(setup, 120); };
  addEventListener('resize', re); wide.addEventListener('change', re); still.addEventListener('change', re);
  document.addEventListener('viewchange', re);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(re);
  new MutationObserver(re).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  // arrow keys step chapters while the film has the screen
  addEventListener('keydown', e => {
    if (!film || e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    if (e.target.closest('input,textarea,select,[contenteditable],dialog')) return;
    const r = sec.getBoundingClientRect(); if (r.top > top0() + 2 || r.bottom < innerHeight - 2) return;
    e.preventDefault();
    let k = 0, best = Infinity; centres.forEach((c, i) => { const d = Math.abs(c - target); if (d < best) { best = d; k = i; } });
    jump(cl(k + (e.key === 'ArrowRight' ? 1 : -1), 0, panels.length - 1));
  });
  // the CV list above opens its chapter (its numbers count newest first: 0 TUT ... 4 ISART)
  document.querySelectorAll('li[data-run]').forEach(el => {
    const go = () => { const c = chs[chs.length - 1 - +el.dataset.run]; if (c) jump(panels.indexOf(c)); };
    el.addEventListener('click', go);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
  });
  // the cursor label over a media window that opens a project
  st.addEventListener('pointermove', e => {
    if (!film || e.pointerType !== 'mouse') return;
    const m = e.target.closest('a.cvh-m[data-route]'), r = st.getBoundingClientRect();
    cur.classList.toggle('on', !!m);
    if (m) cur.style.left = (e.clientX - r.left) + 'px', cur.style.top = (e.clientY - r.top) + 'px';
  });
  st.addEventListener('pointerleave', () => cur.classList.remove('on'));

  // clips skip their title card: they start, and loop back, at data-t seconds
  $$('video[data-t]').forEach(v => {
    const skip = () => { const t0 = +v.dataset.t; if (v.currentTime < t0 - .05) v.currentTime = t0; };
    v.addEventListener('loadedmetadata', skip); v.addEventListener('timeupdate', skip);
  });

  /* ---------- phones and reduced motion ---------- */
  const io = new IntersectionObserver(es => es.forEach(en => {
    const p = en.target, v = p.querySelector('video');
    if (en.isIntersecting) { p.classList.add('in'); p.querySelectorAll('[data-n]').forEach(count); if (v) { if (!v.src) v.src = v.dataset.src; if (!still.matches) v.play().catch(() => {}); } }
    else if (v && !v.paused) v.pause();
  }), { threshold: .25 });
  setup();
})();
