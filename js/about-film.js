/* about-film.js — About · the path, as a chapter film (replaces the planet system).
   Wide screens: the section pins one screen and the vertical scroll drives a horizontal track of chapters. The track settles
   on each chapter for a stretch of scroll, then travels to the next; the scroll itself is eased, so it glides. Per chapter,
   the outlined name behind runs in parallax and leans with the speed, the media window opens from its middle (its picture
   zooms back to 1), the text comes up line by line, the clip plays only while its chapter is centred.
   The timeline on top keeps the years, in two lanes (study, work): the playhead and the date move with the scroll, a bar
   fills as the playhead crosses it, and a click on a bar jumps to its chapter. Arrow keys step chapters.
   Phones and reduced motion: chapters one under the other, opened as they reach the screen, under the same timeline.
   No libraries. */
(() => {
  'use strict';
  const sec = document.getElementById('cvh');
  if (!sec) return;
  const $ = (s, el = sec) => el.querySelector(s), $$ = (s, el = sec) => [...el.querySelectorAll(s)];
  const st = $('.cvh-st'), track = $('#cvh-track'), ruler = $('#cvh-ruler'), rail = $('#cvh-rail'), dateEl = $('#cvh-date'), cn = $('#cvh-cn'), cur = $('#cvh-cur');
  const hdr = document.getElementById('hdr');
  const panels = $$('.cvh-p'), chs = $$('.cvh-ch');
  const wide = matchMedia('(min-width:64rem)'), still = matchMedia('(prefers-reduced-motion: reduce)');
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const NOW = new Date(), nowY = NOW.getFullYear() + NOW.getMonth() / 12;
  const ym = s => { if (!s) return nowY; const [y, m] = s.split('.').map(Number); return y + (m - 1) / 12; };
  const pad2 = v => String(v).padStart(2, '0');
  const Y0 = 2020, Y1 = nowY + .25, pos = y => (y - Y0) / (Y1 - Y0) * 100;   // the axis ends just after today

  /* the timeline: years, one named bar per chapter, the playhead */
  for (let y = Y0; y < Y1 - .12; y++) { const t = document.createElement('span'); t.className = 'cvh-yr'; t.setAttribute('aria-hidden', 'true'); t.style.left = pos(y) + '%'; t.textContent = "'" + String(y).slice(2); ruler.appendChild(t); }
  const bars = chs.map(c => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cvh-bar' + (c.dataset.to ? '' : ' open'); b.dataset.lane = c.dataset.lane;
    b.innerHTML = '<i></i><span class="l"></span><span class="s"></span>';
    b.children[2].textContent = c.dataset.short;
    const a = ym(c.dataset.from), z = ym(c.dataset.to);
    b.style.left = pos(a) + '%'; b.style.width = (pos(z) - pos(a)) + '%';
    b.addEventListener('click', () => jump(panels.indexOf(c)));
    ruler.appendChild(b); return { el: b, fill: b.firstChild, a, z };
  });
  const ja = () => document.documentElement.lang === 'ja';
  function names() {
    chs.forEach((c, i) => {
      const n = ja() && c.dataset.nameJa || c.dataset.name;
      bars[i].el.children[1].textContent = n;
      bars[i].el.setAttribute('aria-label', n + ', ' + c.dataset.from + ' – ' + c.dataset.to);
    });
  }
  const ph = document.createElement('span'); ph.className = 'cvh-ph'; ruler.appendChild(ph);
  const when = panels.map(p => p.classList.contains('cvh-in') ? ym('2020.01') : p.classList.contains('cvh-out') ? nowY : ym(p.dataset.from));

  /* the timeline at a place in the path: chapter k, t of the way to the next one; near = the chapter on screen */
  let rulerW = 0;
  function tick(k, t, near) {
    const dY = when[k] + ((when[k + 1] ?? when[k]) - when[k]) * t;
    ph.style.transform = 'translateX(' + (pos(cl(dY, Y0, Y1)) / 100 * rulerW).toFixed(1) + 'px)';
    const yy = Math.floor(dY + 1e-6), mm = Math.min(12, Math.floor((dY - yy) * 12 + 1e-6) + 1);
    dateEl.textContent = yy + '.' + pad2(mm);
    const ci = chs.indexOf(panels[near]);
    cn.textContent = near === panels.length - 1 ? (ja() ? '次へ' : 'Next') : pad2(ci + 1) + ' / ' + pad2(chs.length);
    bars.forEach((b, i) => {
      b.fill.style.transform = 'scaleX(' + cl((dY - b.a) / (b.z - b.a)).toFixed(4) + ')';
      if (b.el.classList.toggle('on', i === ci)) b.el.setAttribute('aria-current', 'step'); else b.el.removeAttribute('aria-current');
    });
  }

  /* ---------- the film ---------- */
  // s = eased scroll inside the section, x = where the track is. rest[i]..go[i] holds chapter i; go[i]..rest[i+1] travels.
  let film = false, shown = false, sw = 0, len = 0, x = 0, s = 0, raf = 0, last = 0, centres = [], stops = [], rest = [], go = [];
  const parts = panels.map(p => ({
    bg: p.querySelector('.cvh-bg'), num: p.querySelector('.cvh-num'), m: p.querySelector('.cvh-m'),
    inner: p.querySelector('.cvh-m :is(img,video,.cvh-logo)'), v: p.querySelector('video'), ln: p.querySelector('.cvh-in-t i'),
    lines: [...p.querySelectorAll('.cvh-txt > *, .cvh-in-c > *, .cvh-out-c > *')]
  }));
  const top0 = () => hdr ? hdr.getBoundingClientRect().bottom : 0;
  const want = () => cl(top0() - sec.getBoundingClientRect().top, 0, len);
  const smooth = t => t * t * (3 - 2 * t);
  function at(v) {   // scroll -> chapter k, t towards the next by scroll, and the track's place
    let k = 0; while (k < rest.length - 1 && v >= rest[k + 1]) k++;
    if (k === rest.length - 1) return { k, t: 0, x: stops[k] };
    return { k, t: (v - rest[k]) / (rest[k + 1] - rest[k]), x: stops[k] + (stops[k + 1] - stops[k]) * smooth(cl((v - go[k]) / (rest[k + 1] - go[k]))) };
  }
  function setup() {
    shown = st.clientWidth > 0;
    if (!shown) { parts.forEach(q => { if (q.v && !q.v.paused) q.v.pause(); }); return; }
    film = wide.matches && !still.matches;
    sec.classList.toggle('cvh--film', film);
    rail.inert = !wide.matches;   // on phones the bars are too thin to press: the timeline only shows the place
    rulerW = ruler.clientWidth; names();
    io.disconnect();
    if (!film) { sec.style.height = ''; track.style.transform = ''; panels.forEach(clear); panels.forEach(p => io.observe(p)); kick(); return; }
    sw = st.clientWidth; sec.style.setProperty('--sw', sw + 'px');
    const span = Math.max(0, track.scrollWidth - sw), h = st.clientHeight, n = panels.length;
    centres = panels.map(p => p.offsetLeft + p.offsetWidth / 2 - sw / 2);
    stops = centres.map(c => cl(c, 0, span));
    rest = []; go = []; let y = 0;
    stops.forEach((c, i) => { rest[i] = y; go[i] = y + h * (i === 0 ? .12 : i === n - 1 ? .25 : .45); y = i < n - 1 ? go[i] + (stops[i + 1] - c) * .9 : go[i]; });
    len = y; sec.style.height = Math.round(len + h) + 'px';
    s = want(); x = at(s).x;
    kick();
  }
  function clear(p) {
    p.querySelectorAll('.cvh-bg,.cvh-num,.cvh-txt > *,.cvh-in-c > *,.cvh-out-c > *').forEach(e => { e.style.transform = ''; e.style.opacity = ''; });
    const m = p.querySelector('.cvh-m'); if (m) { m.style.removeProperty('--a'); m.style.removeProperty('--b'); m.querySelectorAll('img,video,.cvh-logo').forEach(e => { e.style.removeProperty('--z'); e.style.removeProperty('--mx'); }); }
  }
  function frame(now) {
    raf = 0;
    if (!shown) return;
    if (!film) {   // stacked: the place is the panel crossing a line in the upper part of the screen
      const line = top0() + rail.offsetHeight + innerHeight * .3, rs = panels.map(p => p.getBoundingClientRect());
      let k = 0; while (k < rs.length - 1 && rs[k + 1].top <= line) k++;
      tick(k, k === rs.length - 1 ? 0 : cl((line - rs[k].top) / rs[k].height), k);
      return;
    }
    const dt = Math.min(50, last ? now - last : 16.7), target = want(); last = now;
    const d = target - s; s = Math.abs(d) < .3 ? target : s + d * (1 - Math.exp(-dt / 130));
    const a = at(s), vx = (a.x - x) / dt * 130; x = a.x;
    track.style.transform = 'translate3d(' + (-x).toFixed(2) + 'px,0,0)';
    const lean = cl(-vx / sw * 14, -7, 7);
    parts.forEach((p, i) => {
      const lp = (centres[i] - x) / sw, al = Math.abs(lp);
      if (p.v) {
        if (al < 1.3 && !p.v.src) p.v.src = p.v.dataset.src;
        if (al < .45) { if (p.v.paused) p.v.play().catch(() => {}); } else if (!p.v.paused) p.v.pause();
      }
      if (al > 1.6) return;
      if (p.bg) p.bg.style.transform = 'translate3d(' + (lp * sw * .42).toFixed(1) + 'px,0,0) skewX(' + lean.toFixed(2) + 'deg)';
      if (p.num) p.num.style.transform = 'translate3d(' + (lp * 60).toFixed(1) + 'px,0,0)';
      if (p.m) {
        const r = ease(cl(1 - (al - .04) / .62));
        p.m.style.setProperty('--a', ((1 - r) * 16).toFixed(2) + '%'); p.m.style.setProperty('--b', ((1 - r) * 24).toFixed(2) + '%');
        if (p.inner) { p.inner.style.setProperty('--z', (1 + (1 - r) * .28).toFixed(3)); p.inner.style.setProperty('--mx', (lp * -7).toFixed(2) + '%'); }
      }
      p.lines.forEach((e, j) => {
        const q = ease(cl((1 - al * 1.45) * 1.5 - j * .07));
        e.style.opacity = q.toFixed(3); e.style.transform = 'translate3d(' + ((1 - q) * 36 * Math.sign(lp || 1)).toFixed(1) + 'px,' + ((1 - q) * 10).toFixed(1) + 'px,0)';
      });
      if (p.ln) p.ln.style.setProperty('--ln', cl(1 - al * 1.4).toFixed(3));
    });
    let near = 0; centres.forEach((c, i) => { if (Math.abs(c - x) < Math.abs(centres[near] - x)) near = i; });
    tick(a.k, a.t, near);
    if (s !== target || Math.abs(vx) > 1) kick(); else last = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  function jump(i) {
    const how = still.matches ? 'auto' : 'smooth';
    const y = scrollY - top0() + (film ? sec.getBoundingClientRect().top + rest[i] + (i ? 4 : 0) : panels[i].getBoundingClientRect().top - rail.offsetHeight);
    scrollTo({ top: Math.round(y), behavior: how });
  }
  addEventListener('scroll', () => { if (shown) kick(); }, { passive: true });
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
    const v = want(), a = at(v), k = a.k + (a.t > .5 ? 1 : 0);
    jump(cl(k + (e.key === 'ArrowRight' ? 1 : -1), 0, panels.length - 1));
  });
  // tabbing to a link of a chapter that is off screen brings the film there (the browser would push the pinned frame sideways)
  st.addEventListener('scroll', () => { if (film && st.scrollLeft) st.scrollLeft = 0; });
  track.addEventListener('focusin', e => {
    if (!film || !e.target.matches(':focus-visible')) return;
    st.scrollLeft = 0;
    const i = panels.indexOf(e.target.closest('.cvh-p'));
    if (i >= 0 && Math.abs(stops[i] - x) > 2) jump(i);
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
    if (en.isIntersecting) { p.classList.add('in'); if (v) { if (!v.src) v.src = v.dataset.src; if (!still.matches) v.play().catch(() => {}); } }
    else if (v && !v.paused) v.pause();
  }), { threshold: .25 });
  setup();
})();
