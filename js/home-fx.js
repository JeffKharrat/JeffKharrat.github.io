/* home-fx.js — light-touch enhancements for the home page (no libraries).
   1. Cell field: a sparse, fixed layer of square cells behind the content grid, aligned to its column lines.
      A few cells blink in the accent, a slow cell front crosses now and then, cells lift near the cursor,
      and on each page transition (data-accent change) a front sweeps the field in the incoming accent.
   2. Marquee build-in: on first load the role band builds in with a cell front, then hands over to the DOM marquee.
   3. LED readouts: the "Available" chips and the stage HUD line set in a 3x5 accent dot-matrix over the real (transparent) text.
   4. Press print: the intro paragraph prints in (accent plate, then ink plate slamming into registration),
      feeding down with scroll, then rests as plain text.
   5. Credits LED panel: the closing block as one dot-matrix panel with bloom, odometers, an oscilloscope and a stepped ticker.
   Everything is additive: if this file fails or motion is reduced, the page stays as it is (the field is static). */
(() => {
  'use strict';
  const D = document, root = D.documentElement, body = D.body;
  if (!body || !window.requestAnimationFrame || !D.createElement('canvas').getContext) return;
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const HOVER = matchMedia('(hover: hover) and (pointer: fine)');
  let still = RM.matches;
  const $ = (s, el) => (el || D).querySelector(s), $$ = (s, el) => Array.from((el || D).querySelectorAll(s));
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const hash = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const homeOn = () => { const h = $('#home'); return !!h && !h.hidden; };

  /* ---------- one shared rAF ---------- */
  const tasks = new Set(); let raf = 0;
  function loop(t) {
    raf = 0;
    for (const fn of Array.from(tasks)) {
      let more = false;
      try { more = fn(t); } catch (e) { console.warn('home-fx', e); }
      if (!more) tasks.delete(fn);
    }
    if (tasks.size) kick();
  }
  function kick() { if (!raf && !D.hidden) raf = requestAnimationFrame(loop); }
  function run(fn) { tasks.add(fn); kick(); }
  D.addEventListener('visibilitychange', () => { if (!D.hidden && tasks.size) kick(); });

  /* ---------- theme colours (read from the site's CSS variables) ---------- */
  const probe = D.createElement('canvas').getContext('2d');
  function rgb(s) {
    probe.fillStyle = '#000'; probe.fillStyle = s || '#000';
    const v = probe.fillStyle;
    if (v[0] === '#') return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16)];
    const m = v.match(/[\d.]+/g) || [0, 0, 0]; return [+m[0], +m[1], +m[2]];
  }
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const mix = (a, b, t) => [0, 1, 2].map(k => Math.round(a[k] + (b[k] - a[k]) * t));
  const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  const C = {};
  const themeSubs = [];
  function readTheme() {
    const cs = getComputedStyle(root), g = n => cs.getPropertyValue(n).trim();
    C.ground = rgb(g('--ground')); C.line = rgb(g('--line')); C.ink = rgb(g('--ink')); C.ink2 = rgb(g('--ink-2'));
    C.acc = rgb(g('--accent'));
    C.dark = lum(C.ground) < .2;
    C.font = g('--mono');
    let t = 0, led = C.acc;                      // the LED colour: the accent, pulled toward ink until it reads on the ground
    while (contrast(led, C.ground) < 3.4 && t < .9) { t += .08; led = mix(C.acc, C.ink, t); }
    if (C.dark && lum(led) > .45) led = mix(led, C.ground, .2);   // lime and yellow glare on the dark ground: step them down
    C.led = led;
    C.hot = mix(led, C.dark ? [255, 255, 255] : C.ink, C.dark ? .55 : .35);
    C.s = { ground: hex(C.ground), line: hex(C.line), ink: hex(C.ink), acc: hex(C.acc), led: hex(C.led), hot: hex(C.hot) };
    themeSubs.forEach(f => { try { f(); } catch (e) { console.warn('home-fx', e); } });
  }
  readTheme();
  new MutationObserver(readTheme).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] });
  try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', readTheme); } catch (e) { /* old Safari */ }

  const fontsReady = () => Promise.race([D.fonts ? D.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1500))]);

  const style = D.createElement('style');
  style.textContent =
    '.hfx-field{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;image-rendering:pixelated}' +
    '.hfx-led{position:absolute;pointer-events:none;z-index:1}' +
    '.hfx-mq{position:absolute;left:0;top:0;pointer-events:none;z-index:2}' +
    '.hfx-reg{position:absolute;pointer-events:none;--b:var(--accent);' +
    'background:linear-gradient(var(--b),var(--b)) left top/.7rem 1px no-repeat,linear-gradient(var(--b),var(--b)) left top/1px .7rem no-repeat,' +
    'linear-gradient(var(--b),var(--b)) right top/.7rem 1px no-repeat,linear-gradient(var(--b),var(--b)) right top/1px .7rem no-repeat,' +
    'linear-gradient(var(--b),var(--b)) left bottom/.7rem 1px no-repeat,linear-gradient(var(--b),var(--b)) left bottom/1px .7rem no-repeat,' +
    'linear-gradient(var(--b),var(--b)) right bottom/.7rem 1px no-repeat,linear-gradient(var(--b),var(--b)) right bottom/1px .7rem no-repeat}' +
    '.hfx-plate{position:absolute;pointer-events:none;margin:0;color:var(--accent)}';
  D.head.appendChild(style);

  const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('home-fx ' + name, e); } };

  /* =====================================================================
     1. Cell field
     ===================================================================== */
  safe('field', () => {
    const grid = $('.grid'); if (!grid) return;
    const cv = D.createElement('canvas'); cv.className = 'hfx-field'; cv.setAttribute('aria-hidden', 'true');
    const ctx = cv.getContext('2d', { alpha: true }); if (!ctx) return;
    body.insertBefore(cv, body.firstChild);
    // Drawn at CSS-pixel resolution (1x, under the 1.5 cap) and scaled up pixelated: every cell is an axis-aligned square.
    let W = 0, H = 0, cell = 24, ox = 0, oy = 0, gl = 0, gr = 0, cols = 4, colW = 300, gap = 5, s = 14;
    let lastSY = -1, dirty = true, active = false;
    const stat = { n: 0, ms: 0 };
    // per-cell random values from a 64 x 64 table (no Math.sin in the frame loop)
    const LUT = new Float32Array(64 * 64 * 5);
    for (let n = 0; n < 64 * 64; n++) for (let c = 0; c < 5; c++) LUT[n * 5 + c] = hash(n & 63, n >> 6, c + 1);
    const lut = (i, j, c) => LUT[(((j & 63) << 6) | (i & 63)) * 5 + c];
    const P = {};
    function tune() {
      Object.assign(P, C.dark
        ? { base: .42, lift: .85, front: .5, trail: .5, blink: .7, tick: .55 }
        : { base: .3, lift: .55, front: .45, trail: .38, blink: .6, tick: .5 });
      dirty = true; if (active) run(frame);
    }
    themeSubs.push(tune); tune();
    function layout() {
      W = cv.clientWidth || innerWidth; H = cv.clientHeight || innerHeight;
      cv.width = W; cv.height = H;
      const r = grid.getBoundingClientRect();
      cols = /^25%/.test(getComputedStyle(grid).backgroundSize) ? 4 : 2;
      colW = r.width / cols; cell = colW / Math.max(4, Math.round(colW / 24));
      gap = Math.max(2, Math.round(cell * .2)); s = Math.max(2, Math.round(cell - 2 * gap));
      ox = r.left; oy = r.top + scrollY; gl = r.left; gr = r.right;
      dirty = true;
    }

    // events: blinks, an ambient front now and then, the transition sweep, the cursor lift
    const blinks = [], BSTEP = [90, 170, 260, 1500, 1700, 1900, 2100, 2300];
    let lastKey = '', wake = 0;
    let nextBlink = 0, nextFront = 0, front = null, tfront = null, cfronts = [];
    let mx = -1e4, my = -1e4, ex = -1e4, ey = -1e4, liftAmp = 0, lastMove = -1e9;
    function envBlink(e) {             // stepped: flick, flick, hold, step down
      if (e < 0) return 0;
      if (e < 90) return 1; if (e < 170) return .2; if (e < 260) return 1;
      if (e < 1500) return .75;
      const f = (e - 1500) / 800; return f >= 1 ? -1 : .75 * (1 - Math.ceil(f * 4) / 4);
    }
    const amb = (t0, dx, dy) => ({ t0, dur: 4200, dx, dy, w: .05, a: P.front * .75, l: P.trail * .5, k: .2 });
    function frame(t) {
      if (!active) return false;
      const sy = scrollY;
      if (sy !== lastSY) { lastSY = sy; dirty = true; }
      let anim = false;
      if (!still) {
        if (!nextBlink) nextBlink = t + 1500;
        if (!nextFront) nextFront = t + 6000 + Math.random() * 6000;
        if (t > nextBlink) {
          nextBlink = t + 1800 + Math.random() * 3200;
          if (blinks.length < 3) blinks.push({ i: Math.floor(Math.random() * (gr - gl) / cell), j: Math.floor((sy - oy + Math.random() * H) / cell), t0: t });
        }
        if (t > nextFront && !front && !tfront) {
          const a = [[1, .55], [-1, .55], [.6, 1], [1, -.35]][Math.random() * 4 | 0];
          front = amb(t, a[0], a[1]);
          nextFront = t + 18000 + Math.random() * 14000;
        }
        if (mx > -1e3) {                 // an eased point; the lift fades once the pointer rests
          const idle = t - lastMove, want = idle < 700 ? 1 : Math.max(0, 1 - (idle - 700) / 900);
          liftAmp += (want - liftAmp) * .2; if (Math.abs(want - liftAmp) < .01) liftAmp = want;
          ex += (mx - ex) * .25; ey += (my - ey) * .25;
          if (liftAmp > 0 || want > 0) anim = true;
        }
        if (front || tfront || cfronts.length) anim = true;
      }
      // blinks only change at their steps: draw when one steps, then sleep on a timer until the next event
      let key = '';
      for (const B of blinks) { const e = t - B.t0; let k = 0; while (k < BSTEP.length && e >= BSTEP[k]) k++; key += k + ','; }
      if (key !== lastKey) { lastKey = key; dirty = true; }
      if (anim || dirty) {
        const q0 = performance.now();
        draw(t, sy);
        stat.n++; stat.ms += performance.now() - q0;
        dirty = false;
      }
      if (anim || still) return anim;
      let at = Math.min(nextBlink, nextFront);
      for (const B of blinks) for (const b of BSTEP) if (B.t0 + b > t) { at = Math.min(at, B.t0 + b); break; }
      clearTimeout(wake); wake = setTimeout(() => { wake = 0; if (active) run(frame); }, Math.max(16, at - t));
      return false;
    }
    function frontVal(F, t, v) {       // -> 0, or accent alpha (> 0), or trail alpha (< 0)
      const p = (t - F.t0) / F.dur * (1 + F.w * 4 + .1) - .05, e = (p - v) / F.w;
      if (e < 0 || e >= 4) return 0;
      if (e < 1) return F.a * (1 - Math.floor(e * 3) / 3 * .6);
      return -F.l * (1 - Math.floor((e - 1) * 3) / 3 * .7);
    }
    function draw(t, sy) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (front && t - front.t0 > front.dur * 1.4) front = null;
      if (tfront && t - tfront.t0 > tfront.dur * 1.7) tfront = null;
      for (let k = cfronts.length - 1; k >= 0; k--) if (t - cfronts[k].t0 > cfronts[k].dur * 1.6) cfronts.splice(k, 1);
      const busyF = front || tfront || cfronts.length;
      const i0 = Math.floor(-ox / cell) - 1, i1 = Math.ceil((W - ox) / cell);
      const j0 = Math.floor((sy - oy) / cell) - 1, j1 = Math.ceil((sy + H - oy) / cell);
      const LR = cell * 3, R2 = LR * LR, lift = !still && liftAmp > 0;
      const fdn = front ? Math.abs(front.dx) + Math.abs(front.dy) : 1, flo = front ? Math.min(0, front.dx) + Math.min(0, front.dy) : 0;
      let curA = -1, curC = '';
      const put = (c, a, x, y) => {
        a = Math.round(a * 20) / 20; if (a < .05) return;
        if (c !== curC) { ctx.fillStyle = c; curC = c; }
        if (a !== curA) { ctx.globalAlpha = a; curA = a; }
        ctx.fillRect(x, y, s, s);
      };
      for (let j = j0; j <= j1; j++) {
        const y = Math.round(oy + j * cell - sy + gap);
        if (y > H || y + s < 0) continue;
        const near = lift && Math.abs(y + s / 2 - ey) < LR;
        if (!near && !busyF) {       // quiet frame: only the sparse base cells
          for (let i = i0; i <= i1; i++) {
            const h = lut(i, j, 0); if (h >= .05) continue;
            const x = Math.round(ox + i * cell + gap);
            put(C.s.line, P.base * (.55 + .45 * lut(i, j, 1)) * (x + s > gl && x < gr ? 1 : .5), x, y);
          }
          continue;
        }
        for (let i = i0; i <= i1; i++) {
          const x = Math.round(ox + i * cell + gap), h = lut(i, j, 0);
          let a = h < .05 ? P.base * (.55 + .45 * lut(i, j, 1)) * (x + s > gl && x < gr ? 1 : .5) : 0, aa = 0;
          if (near && h < .5) {
            const dx = x + s / 2 - ex, dy = y + s / 2 - ey, d2 = dx * dx + dy * dy;
            if (d2 < R2) a = Math.max(a, P.lift * Math.ceil((1 - Math.sqrt(d2 / R2)) * 3) / 3 * liftAmp * (.4 + .6 * lut(i, j, 2)));
          }
          if (front && h < front.k) {
            const v = clamp(((x / W) * front.dx + (y / H) * front.dy - flo) / fdn, 0, 1) * .9 + lut(i, j, 3) * .1;
            const r = frontVal(front, t, v); if (r > 0) aa = Math.max(aa, r); else if (r < 0) a = Math.max(a, -r);
          }
          if (tfront && h < tfront.k) {                // the tile wipe's own order: column, then down the screen, with jitter
            const col = clamp(Math.floor((x - gl) / colW), 0, cols - 1);
            const v = (col * .12 + clamp(y / H, 0, 1) * .5 + lut(i, j, 4) * .22) / .84;
            const r = frontVal(tfront, t, v); if (r > 0) aa = Math.max(aa, r); else if (r < 0) a = Math.max(a, -r);
          }
          for (const F of cfronts) {                  // a click on empty space: a ring of cells propagating out from the click
            if (h >= F.k) continue;
            const dx = x + s / 2 - F.x, dy = y + s / 2 - (F.y - sy), v = Math.sqrt(dx * dx + dy * dy) / F.R + lut(i, j, 3) * .06;
            if (v > 1.05) continue;
            const r = frontVal(F, t, v) * (1 - Math.min(1, v) * .55); if (r > 0) aa = Math.max(aa, r); else if (r < 0) a = Math.max(a, -r);
          }
          if (aa > 0) put(C.s.acc, aa, x, y); else if (a > 0) put(C.s.line, Math.min(1, a), x, y);
        }
      }
      for (let b = blinks.length - 1; b >= 0; b--) {        // document-anchored, so they scroll with the page
        const B = blinks[b], e = envBlink(t - B.t0);
        if (e < 0) { blinks.splice(b, 1); continue; }
        put(C.s.acc, e * P.blink, Math.round(gl + B.i * cell + gap), Math.round(oy + B.j * cell - sy + gap));
      }
      // a ruler on the grid: a short tick on each column line every two rows
      ctx.globalAlpha = P.tick; ctx.fillStyle = C.s.line;
      for (let c = 0; c <= cols; c++) {
        const x = Math.round(gl + c * colW);
        for (let j = j0 - (j0 & 1); j <= j1; j += 2) ctx.fillRect(x - 3, Math.round(oy + j * cell - sy), 7, 1);
      }
      ctx.globalAlpha = 1;
    }

    function setActive() {
      const on = true;                  // every page: home and the routed pages share the field
      cv.style.display = on ? '' : 'none';
      if (on && !active) { active = true; layout(); run(frame); }
      else if (!on) active = false;
    }
    const relayout = () => { if (active) { layout(); run(frame); } };
    addEventListener('resize', relayout, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(grid);
    addEventListener('scroll', () => { if (active) run(frame); }, { passive: true });
    addEventListener('pointermove', e => {
      if (!active || still || !HOVER.matches || e.pointerType === 'touch') return;
      if (mx < -1e3) { ex = e.clientX; ey = e.clientY; }
      mx = e.clientX; my = e.clientY; lastMove = performance.now(); run(frame);
    }, { passive: true });
    D.addEventListener('pointerleave', () => { lastMove = -1e9; });
    // click on nothing: cells propagate out from the point, like the lab's cell front
    const NOPE = 'a,button,input,textarea,select,label,summary,video,iframe,canvas,img,[role="button"],[contenteditable],[tabindex],dialog,.ne';
    addEventListener('pointerdown', e => {
      if (!active || still || e.button !== 0 || (e.target.closest && e.target.closest(NOPE))) return;
      const sel = getSelection && getSelection(); if (sel && !sel.isCollapsed) return;
      if (cfronts.length > 2) cfronts.shift();
      cfronts.push({ x: e.clientX, y: e.clientY + scrollY, t0: performance.now(), dur: 900, w: .12, a: Math.min(1, P.front * 1.5), l: P.trail * .9, k: .62, R: Math.max(260, Math.min(520, innerWidth * .32)) });
      run(frame);
    }, { passive: true });
    new MutationObserver(setActive).observe(body, { attributes: true, attributeFilter: ['data-view'] });
    // the transition sweep: the site sets the new accent while its tile wipe is closed (HOLD 340 ms, then OUT 480 ms);
    // the field answers as the wipe opens, in the same column-then-down order
    const sweep = (delay) => { tfront = { t0: performance.now() + delay, dur: 620, w: .09, a: Math.min(1, P.front * 1.25), l: P.trail * .8, k: .5 }; front = null; run(frame); };
    new MutationObserver(() => {
      setActive();
      if (!still && active) sweep(300);
      else dirty = true;
    }).observe(root, { attributes: true, attributeFilter: ['data-accent'] });
    RM.addEventListener && RM.addEventListener('change', () => { still = RM.matches; dirty = true; if (active) run(frame); });
    setActive();
    window.HomeFX = window.HomeFX || {};
    window.HomeFX.field = {
      front: () => { front = amb(performance.now(), 1, .55); run(frame); },
      sweep: () => sweep(0),
      stat: () => ({ frames: stat.n, msPerFrame: stat.n ? +(stat.ms / stat.n).toFixed(3) : 0 })
    };
  });

  /* =====================================================================
     2. Marquee build-in (first load only, wide screens where the band shows)
     ===================================================================== */
  safe('marquee', () => {
    const band = $('.band'), mq = band && $('.mq', band);
    if (!band || !mq || still || !homeOn() || !band.offsetParent) return;
    const br0 = band.getBoundingClientRect();
    if (br0.bottom < 0 || br0.top > innerHeight) return;
    mq.style.visibility = 'hidden'; mq.style.animationPlayState = 'paused';
    const restore = () => { mq.style.visibility = ''; mq.style.animationPlayState = ''; $$('.hfx-mq', band).forEach(c => c.remove()); };
    const guard = setTimeout(restore, 4000);
    const sp0 = $('span', mq), cs0 = getComputedStyle(sp0);
    const font0 = cs0.fontStyle + ' ' + cs0.fontWeight + ' ' + cs0.fontSize + ' ' + cs0.fontFamily;
    const fontOk = D.fonts && D.fonts.load ? D.fonts.load(font0, mq.textContent).catch(() => 0) : Promise.resolve();
    Promise.race([fontOk, new Promise(r => setTimeout(r, 1500))]).then(() => safe('marquee build', () => {
      const br = band.getBoundingClientRect(), W = Math.ceil(br.width), H = Math.ceil(br.height);
      const off = D.createElement('canvas'); off.width = W; off.height = H;
      const o = off.getContext('2d');
      o.fillStyle = '#000';
      const marks = [];
      for (const sp of $$('span', mq)) {
        const r = sp.getBoundingClientRect();
        if (r.right < br.left || r.left > br.right) continue;
        const cs = getComputedStyle(sp);
        o.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
        try { o.letterSpacing = cs.letterSpacing; } catch (e) { /* older canvas */ }
        const txt = cs.textTransform === 'uppercase' ? sp.textContent.toUpperCase() : sp.textContent;
        const m = o.measureText(txt), fsz = parseFloat(cs.fontSize);
        const asc = m.fontBoundingBoxAscent || fsz * .9, dsc = m.fontBoundingBoxDescent || fsz * .25;
        const x = r.left - br.left, base = r.top - br.top + (r.height - asc - dsc) / 2 + asc;   // the line box's own baseline
        o.textBaseline = 'alphabetic'; o.fillText(txt, x, base);
        const fs = parseFloat(cs.fontSize), sq = fs * .16;              // the accent square after each phrase (::after)
        marks.push([x + m.width + fs * .32, base - fs * .28 - sq, sq]);
      }
      const big = parseFloat(cs0.fontSize) || 100;
      const c = Math.max(4, Math.round(big / 13));
      const nx = Math.ceil(W / c), ny = Math.ceil(H / c);
      const data = o.getImageData(0, 0, W, H).data;
      const cells = [];
      const cov = (x, y) => (x >= 0 && y >= 0 && x < W && y < H) ? data[(y * W + x) * 4 + 3] / 255 : 0;
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const x0 = i * c, y0 = j * c, q = c / 4;
        let s = 0;
        for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) s += cov(Math.floor(x0 + q * (a + 1)), Math.floor(y0 + q * (b + 1)));
        if (s / 9 > .42) cells.push(i, j, 0);
      }
      for (const [x, y, sq] of marks) {
        const i0 = Math.round(x / c), j0 = Math.round(y / c), n = Math.max(1, Math.round(sq / c));
        for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) cells.push(i0 + a, j0 + b, 1);
      }
      const N = cells.length / 3, v = new Float32Array(N);
      for (let n = 0; n < N; n++) v[n] = (cells[n * 3] * c / W) * .8 + hash(cells[n * 3], cells[n * 3 + 1], 9) * .2;
      const cv = D.createElement('canvas'); cv.className = 'hfx-mq'; cv.setAttribute('aria-hidden', 'true');
      const dpr = Math.min(1.5, devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
      band.appendChild(cv);
      const g = cv.getContext('2d');
      const BUILD = 820, W8 = .1, HAND = 300, t0 = performance.now();
      let handed = false;
      run(function tick(now) {
        const t = Math.floor((now - t0) / 33) * 33;                  // 30 Hz steps: frames that click into place
        const p = t / BUILD * (1 + W8) ;
        const hp = clamp((t - BUILD - 120) / HAND, 0, 1);             // hand-over front, left to right
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
        if (hp > 0 && !handed) { handed = true; mq.style.visibility = ''; }
        const hx = hp * W * 1.15 - W * .075;
        let fc = '';
        for (let n = 0; n < N; n++) {
          const i = cells[n * 3], j = cells[n * 3 + 1], acc = cells[n * 3 + 2];
          const e = (p - v[n]) / W8;
          if (e < 0) continue;
          const x = i * c;
          if (hp > 0 && x + c < hx - hash(i, j, 3) * c * 6) continue;   // handed over: the DOM glyphs show here
          let y = j * c, col;
          if (e < 1) { y -= Math.ceil((1 - e) * 3) * c; col = C.s.acc; }  // falling in, in the accent, three cell steps
          else col = acc ? C.s.acc : C.s.ink;
          if (hp > 0 && x < hx + c * 3) col = C.s.acc;                   // the hand-over edge glows
          if (col !== fc) { g.fillStyle = col; fc = col; }
          g.fillRect(x, y, c - 1, c - 1);
        }
        if (hp >= 1) { cv.remove(); clearTimeout(guard); restore(); return false; }
        return true;
      });
    }));
  });

  /* =====================================================================
     3. LED dot-matrix readouts over the real text
        A 3x5 dot font on a fixed lattice (crisp at any size, no text rasterising).
        The real text stays in place, transparent, for selection and screen readers.
        Text the font cannot set (Japanese) is left as plain text.
     ===================================================================== */
  safe('led', () => {
    const F = {
      A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4],
      G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 2], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7],
      M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [2, 5, 5, 5, 2], P: [6, 5, 6, 4, 4], Q: [2, 5, 5, 7, 3], R: [6, 5, 6, 5, 5],
      S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], V: [5, 5, 5, 2, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5],
      Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7],
      0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [6, 1, 2, 4, 7], 3: [6, 1, 2, 1, 6], 4: [5, 5, 7, 1, 1],
      5: [7, 4, 6, 1, 6], 6: [3, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 6],
      '/': [1, 1, 2, 4, 4], '.': [0, 0, 0, 0, 2], ',': [0, 0, 0, 2, 4], ':': [0, 2, 0, 2, 0], '-': [0, 0, 7, 0, 0],
      '·': [0, 0, 2, 0, 0], '&': [2, 5, 2, 5, 3], "'": [2, 2, 0, 0, 0], '(': [1, 2, 2, 2, 1], ')': [4, 2, 2, 2, 4], ' ': [0, 0, 0, 0, 0]
    };
    const targets = [];
    $$('#home .led > span').forEach(el => { if (!el.closest('#credits')) targets.push({ el }); });
    const hn = $('#stage > .hud:not(.lore-cap) > .hud-n'); if (hn) targets.push({ el: hn });
    if (!targets.length) return;
    const io = window.IntersectionObserver ? new IntersectionObserver(es => es.forEach(e => {
      const T = targets.find(x => x.el === e.target); if (!T) return;
      T.vis = e.isIntersecting;
      if (T.vis) { if (T.dirty || !T.ready) build(T); if (T.ready && !T.booted) boot(T); }
    }), { rootMargin: '40px' }) : null;

    function build(T) {
      T.dirty = false;
      const el = T.el;
      el.style.minWidth = '';
      const txt = el.textContent.replace(/[\s ]+/g, ' ').trim().toUpperCase();
      if (!txt || !homeOn() || !el.offsetWidth || Array.from(txt).some(ch => !F[ch])) { hide(T); return; }
      const adv = Array.from(txt, ch => ch === ' ' ? 2 : 4);              // a narrow space keeps the readout close to the text's width
      const cols = adv.reduce((a, b) => a + b, 0) - 1;
      // dot pitch: as wide as the real text, on whole device pixels; 2 px at 1x, down to 1.5 px on dense screens
      const S = (devicePixelRatio || 1) >= 1.5 ? 2 : 1, fs = parseFloat(getComputedStyle(el).fontSize) || 13;
      const pitch = clamp(Math.floor(el.offsetWidth / cols * S) / S, S > 1 ? 1.5 : 2, Math.max(2, Math.round(fs * .16 * S) / S));
      const P = Math.round(pitch * S), w = cols * pitch, h = 5 * pitch;
      const par = el.parentElement;
      if (getComputedStyle(par).position === 'static') par.style.position = 'relative';
      if (!T.cv) {
        T.cv = D.createElement('canvas'); T.cv.className = 'hfx-led'; T.cv.setAttribute('aria-hidden', 'true');
        el.after(T.cv); T.g = T.cv.getContext('2d');
      }
      const lit = new Uint8Array(cols * 5);                                 // lit[row * cols + col]
      for (let n = 0, x = 0; n < txt.length; x += adv[n++]) {
        const g = F[txt[n]];
        for (let r = 0; r < 5; r++) for (let b = 0; b < 3; b++) if (g[r] >> (2 - b) & 1) lit[r * cols + x + b] = 1;
      }
      T.cols = cols; T.lit = lit; T.P = P;
      T.cv.width = cols * P; T.cv.height = 5 * P;
      T.cv.style.width = w + 'px'; T.cv.style.height = h + 'px';
      T.cv.style.left = Math.round(el.offsetLeft) + 'px';
      T.cv.style.top = Math.round(el.offsetTop + (el.offsetHeight - h) / 2) + 'px';
      T.cv.style.display = '';
      el.style.color = 'transparent'; el.style.minWidth = w + 'px';
      T.ready = true;
      paint(T);
    }
    function hide(T) { if (T.cv) T.cv.style.display = 'none'; T.el.style.color = ''; T.el.style.minWidth = ''; T.ready = false; }
    // a dot is a soft square halo plus a smaller core, so it reads as a lamp at DPR 1 and 2
    function paint(T) {
      const g = T.g, P = T.P, cols = T.cols, lit = T.lit;
      const core = P < 3 ? P : P - Math.round(P * .25), o = (P - core) >> 1;   // at 1x a lit dot fills its cell, or the text gets too thin
      const dot = P - Math.max(1, Math.round(P * .45)), od = (P - dot) >> 1;
      g.clearRect(0, 0, T.cv.width, T.cv.height);
      const rv = T.reveal == null ? cols : Math.floor(T.reveal * cols);
      const gl = T.glint == null ? -99 : Math.floor(T.glint * cols);
      g.globalAlpha = C.dark ? .55 : .5; g.fillStyle = C.s.line;           // unlit lattice
      for (let r = 0; r < 5; r++) for (let c = 0; c < cols; c++) if (!lit[r * cols + c] || c >= rv) g.fillRect(c * P + od, r * P + od, dot, dot);
      g.globalAlpha = C.dark ? .3 : .22; g.fillStyle = C.s.led;              // halo
      for (let r = 0; r < 5; r++) for (let c = 0; c < Math.min(rv, cols); c++) if (lit[r * cols + c]) g.fillRect(c * P, r * P, P, P);
      g.globalAlpha = 1;
      for (let r = 0; r < 5; r++) for (let c = 0; c < cols; c++) {
        const on = lit[r * cols + c], edge = c >= rv && c < rv + 2, hot = edge || (c >= gl && c < gl + 3);
        if (c >= rv && !edge) continue;
        if (!on) { if (edge) { g.globalAlpha = .4; g.fillStyle = C.s.hot; g.fillRect(c * P + od, r * P + od, dot, dot); g.globalAlpha = 1; } continue; }
        g.fillStyle = hot ? C.s.hot : C.s.led;
        g.fillRect(c * P + o, r * P + o, core, core);
      }
    }
    function boot(T) {
      T.booted = true;
      if (still) return;
      const t0 = performance.now();
      T.reveal = 0;
      run(now => {
        if (!T.ready) { T.reveal = null; return false; }
        const e = Math.floor((now - t0) / 40) * 40 / 560;                  // stepped column sweep
        T.reveal = e >= 1 ? null : e; paint(T);
        if (e >= 1) { T.next = now + 4000 + Math.random() * 6000; wakeGlint(); return false; }
        return true;
      });
    }
    // a rare glint runs along a visible readout; between glints the loop sleeps on a timer
    let glintT = 0;
    function wakeGlint() { if (!glintT) glintT = setTimeout(() => { glintT = 0; run(glintLoop); }, 400); }
    function glintLoop(now) {
      let soon = 1e9, busy = false;
      for (const T of targets) {
        if (!T.ready || !T.vis || !T.next || !homeOn()) continue;
        if (T.glint == null && now > T.next) { T.gt = now; T.glint = 0; }
        if (T.glint != null) {
          const e = Math.floor((now - T.gt) / 50) * 50 / 900;
          if (e >= 1) { T.glint = null; T.next = now + 7000 + Math.random() * 9000; } else { T.glint = e * 1.15 - .08; busy = true; }
          paint(T);
        }
        soon = Math.min(soon, T.glint != null ? 0 : T.next - now);
      }
      if (busy) return true;
      if (soon < 1e9) glintT = setTimeout(() => { glintT = 0; run(glintLoop); }, Math.max(60, soon));
      return false;
    }
    let pend = 0;
    const flush = () => { pend = 0; targets.forEach(T => { if (T.dirty && (T.vis || !io)) build(T); }); return false; };
    const queue = T => { T.dirty = true; if (!pend) { pend = 1; run(flush); } };
    const all = () => targets.forEach(queue);
    targets.forEach(T => {
      new MutationObserver(() => queue(T)).observe(T.el, { childList: true, characterData: true, subtree: true });
      if (io) io.observe(T.el); else T.vis = true;
    });
    themeSubs.push(() => targets.forEach(T => { if (T.ready) paint(T); }));
    addEventListener('resize', all, { passive: true });
    new MutationObserver(all).observe(body, { attributes: true, attributeFilter: ['data-view'] });
    new MutationObserver(all).observe(root, { attributes: true, attributeFilter: ['lang'] });
    fontsReady().then(all);
    if (!io) { all(); targets.forEach(boot); }

  });

  /* =====================================================================
     4. Press print of the intro paragraph
     ===================================================================== */
  safe('press', () => {
    const p = $('#home .intro > p');
    if (!p || still || !window.IntersectionObserver || !homeOn()) return;
    const box = p.parentElement;
    let done = false;
    const r0 = p.getBoundingClientRect();
    if (r0.bottom < 0) return;                    // already scrolled past: leave it
    p.style.opacity = '0';                        // unprinted until it enters
    const guard = setTimeout(() => { if (!done) { p.style.opacity = ''; io.disconnect(); } }, 20000);
    const io = new IntersectionObserver(es => {
      if (done || !es.some(e => e.isIntersecting && e.intersectionRatio > .15)) return;
      done = true; io.disconnect(); clearTimeout(guard);
      try { print(); } catch (e) { console.warn('home-fx press', e); p.style.opacity = ''; p.style.transform = ''; }
    }, { threshold: [0, .15, .4] });
    io.observe(p);
    // the sheet feeds down with scroll until it sits in place (2px steps)
    const feedOf = () => { const top = box.getBoundingClientRect().top + p.offsetTop, f = clamp((innerHeight - top) / (innerHeight * .55), 0, 1); return -Math.round((1 - f) * (1 - f) * 22 / 2) * 2; };
    function print() {
      if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
      const plate = p.cloneNode(true);
      plate.removeAttribute('data-i18n'); plate.removeAttribute('id'); plate.className = 'hfx-plate'; plate.setAttribute('aria-hidden', 'true');
      const reg = D.createElement('i'); reg.className = 'hfx-reg'; reg.setAttribute('aria-hidden', 'true'); reg.style.opacity = '0';
      p.before(plate); box.appendChild(reg);
      plate.style.left = p.offsetLeft + 'px'; plate.style.top = p.offsetTop + 'px'; plate.style.width = p.offsetWidth + 'px';
      reg.style.left = (p.offsetLeft - 10) + 'px'; reg.style.top = (p.offsetTop - 10) + 'px';
      reg.style.width = (p.offsetWidth + 20) + 'px'; reg.style.height = (p.offsetHeight + 20) + 'px';
      p.style.position = 'relative'; p.style.zIndex = '1';
      const t0 = performance.now(), A = 0, B = 380, SET = 1300, END = 1650, APP = 240;
      const slam = (dt, dx, dy, dist) => {          // stepped approach (ghosted), then a damped overshoot
        if (dt < -APP) return null;
        if (dt < 0) { const e = Math.floor((dt + APP) / APP * 4) / 4, k = (1 - e) * (1 - e); return [dx * dist * k, dy * dist * k, .3]; }
        const q = Math.floor(dt / 33) * 33 / 1000, ex = Math.exp(-q * 9) * Math.cos(q * 28);
        return [-dx * 6 * ex, -dy * 6 * ex, 1];
      };
      const fl = x => x >= 0 && x < 330 ? (Math.floor(x / 55) % 2 ? .25 : 1) * (1 - x / 330) : 0;
      run(now => {
        const t = now - t0, feed = feedOf();
        const a = slam(t - A - APP, -1, -.55, 40), b = slam(t - B - APP, .85, .5, 34);
        const mis = 2.4 * (1 - clamp((t - B - APP) / (SET - B - APP), 0, 1));   // misregistration closes after the ink lands
        if (a) {
          plate.style.opacity = String(t > SET ? Math.max(0, 1 - Math.ceil((t - SET) / (END - SET) * 3) / 3) : a[2]);
          plate.style.transform = `translate(${(a[0] + mis).toFixed(1)}px,${(a[1] + mis * .6 + feed).toFixed(1)}px)`;
        }
        if (b) { p.style.opacity = String(b[2]); p.style.transform = `translate(${b[0].toFixed(1)}px,${(b[1] + feed).toFixed(1)}px)`; }
        reg.style.opacity = Math.max(fl(t - A - APP), fl(t - B - APP)).toFixed(2);
        reg.style.transform = `translateY(${feed}px)`;
        if (t < END) return true;
        plate.remove(); reg.remove(); p.style.opacity = ''; p.style.zIndex = ''; p.style.position = '';
        if (feed === 0) { p.style.transform = ''; return false; }
        // still feeding: follow the scroll (no loop) until it rests
        const onScroll = () => run(() => {
          const f2 = feedOf(); p.style.transform = f2 ? `translateY(${f2}px)` : '';
          if (!f2) removeEventListener('scroll', onScroll);
          return false;
        });
        p.style.transform = `translateY(${feed}px)`;
        addEventListener('scroll', onScroll, { passive: true });
        return false;
      });
    }
  });
  /* =====================================================================
     5. Credits LED panel
     The whole closing block is one dot-matrix panel: a dark housing, an unlit lattice of lamps, and every label,
     link and button lit as dots in the accent, with a real bloom (the lit dots blurred down a 1/2, 1/4, 1/8, 1/16
     chain and added back on top). Three instruments sit on the same lattice: odometer counters (Tokyo time and the
     signal's Hz, digits rolling a dot at a time), an oscilloscope with phosphor persistence that answers the cursor
     and each link, and a stepped ticker that moves one dot column at a time and holds on each message.
     Text is rasterised at one pixel per dot, so Japanese works too. The real text stays in place, transparent,
     so links, focus and screen readers are unchanged. The canvas only runs while the panel is on screen.
     ===================================================================== */
  safe('panel', () => {
    const ft = $('#credits'); if (!ft) return;
    const st = D.createElement('style');
    st.textContent =
      '#credits.hfx-panel{position:relative;isolation:isolate;--ground:#07080B;--panel:#0C0E12;--ink:#E9EBF0;--ink-2:#9AA1B0;--line:#1C2028;' +
      '--accent:var(--acc-d);color:var(--ink);color-scheme:dark;background:#07080B;box-shadow:inset 0 0 0 1px #1C2028,inset 0 0 60px rgba(0,0,0,.7)}' +
      '#credits.hfx-panel > *{background:none!important}' +
      '#credits.hfx-panel > .hfx-cv{position:absolute;left:0;top:0;z-index:3;pointer-events:none;padding:0;border:0}' +
      '.hfx-panel .hfx-x{color:transparent!important;-webkit-text-fill-color:transparent}' +
      '.hfx-panel .label{font-size:calc(var(--hp) * 10)}html:lang(ja) .hfx-panel .label{font-size:calc(var(--hp) * 11)}' +
      '.hfx-panel .links a{font-size:calc(var(--hp) * 12)}html:lang(ja) .hfx-panel .links a{font-size:calc(var(--hp) * 13)}' +
      '.hfx-panel .led{font-size:calc(var(--hp) * 10);background:none;border-color:var(--line)}html:lang(ja) .hfx-panel .led{font-size:calc(var(--hp) * 12)}' +
      '.hfx-panel .foot{font-size:calc(var(--hp) * 10)}html:lang(ja) .hfx-panel .foot{font-size:calc(var(--hp) * 12)}' +
      '.hfx-panel .btn--line{font-size:calc(var(--hp) * 11);background:none;border-color:color-mix(in srgb,var(--hfx-led) 40%,transparent)}' +
      'html:lang(ja) .hfx-panel .btn--line{font-size:calc(var(--hp) * 13)}' +
      '.hfx-panel .btn--line:hover,.hfx-panel .btn--line:focus-visible{background:color-mix(in srgb,var(--hfx-led) 12%,transparent);border-color:var(--hfx-led)}' +
      '.hfx-panel .links svg{color:var(--hfx-led)}' +
      '.hfx-inst{display:flex;flex-wrap:wrap;gap:1.1rem 2.2rem;align-items:flex-end}' +
      '.hfx-odos{display:flex;flex-wrap:wrap;gap:1.1rem 2.2rem}.hfx-odo{display:grid;gap:.45rem;justify-items:start}.hfx-odo .label{margin:0}' +
      '.hfx-scope,.hfx-dg{display:block;flex:none}' +
      '#credits > .hfx-tick{padding-block:.7rem!important;box-sizing:border-box}@media (min-width:64rem){#credits > .hfx-tick{grid-column:1/-1}}';
    D.head.appendChild(st);

    /* ---- DOM: the instruments' slots (sized in dots, drawn by the canvas) ---- */
    const stat = $('.c-stat', ft), foot = $('.foot', ft);
    const inst = D.createElement('div'); inst.className = 'hfx-inst'; inst.setAttribute('aria-hidden', 'true');
    const scopeEl = D.createElement('div'); scopeEl.className = 'hfx-scope';
    const odos = D.createElement('div'); odos.className = 'hfx-odos';
    const mkOdo = () => { const w = D.createElement('div'); w.className = 'hfx-odo'; const l = D.createElement('span'); l.className = 'label'; const d = D.createElement('span'); d.className = 'hfx-dg'; w.append(l, d); odos.append(w); return { l, d }; };
    const oTime = mkOdo(), oHz = mkOdo();
    inst.append(scopeEl, odos);
    if (stat) stat.append(inst);
    const tickEl = D.createElement('div'); tickEl.className = 'hfx-tick'; tickEl.setAttribute('aria-hidden', 'true');
    if (foot) foot.before(tickEl); else ft.append(tickEl);
    const WORDS = { en: ['Tokyo', 'Signal / Hz'], ja: ['東京', '信号 / Hz'] };
    const setWords = () => { const w = WORDS[(root.lang || 'en').slice(0, 2)] || WORDS.en; if (oTime.l.textContent !== w[0]) oTime.l.textContent = w[0]; if (oHz.l.textContent !== w[1]) oHz.l.textContent = w[1]; };
    setWords();

    const cv = D.createElement('canvas'); cv.className = 'hfx-cv'; cv.setAttribute('aria-hidden', 'true');
    const ctx = cv.getContext('2d');
    const G = D.createElement('canvas'), g = G.getContext('2d');                  // the lit dots, one pixel per dot
    const BL = [0, 1, 2, 3].map(() => { const c = D.createElement('canvas'); return { c, x: c.getContext('2d') }; });
    const R = D.createElement('canvas').getContext('2d', { willReadFrequently: true });
    ft.classList.add('hfx-panel');
    ft.prepend(cv);

    let p = 3, P = 1.5, W = 0, H = 0, ok = false, vis = false;
    let col = {}, dotPat = null, offPat = null;
    const items = [], holes = [];

    /* ---- colours: the dark-theme accent, always on the dark housing ---- */
    function colours() {
      const a = rgb(getComputedStyle(root).getPropertyValue('--acc-d').trim() || '#4A5BFF');
      const led = mix(a, [255, 255, 255], .14), hot = mix(a, [255, 255, 255], .62), off = mix(a, [7, 8, 11], .86);
      col = { led: hex(led), hot: hex(hot), off: hex(off), lr: led, hr: hot };
      ft.style.setProperty('--hfx-led', col.led);
      if (ok) { patterns(); items.forEach(tint); tintDyn(); draw(); }
    }

    /* ---- rasteriser: text at one pixel per dot, thresholded ---- */
    function raster(txt, font, ls, cjk) {
      R.font = font; if ('letterSpacing' in R) R.letterSpacing = (ls || 0) + 'px';
      const m = R.measureText(txt), fs = parseFloat(font.match(/([\d.]+)px/)[1]);
      const w = Math.ceil(m.width) + 2, h = Math.ceil(fs * 1.35) + 2;
      R.canvas.width = w; R.canvas.height = h;
      R.font = font; if ('letterSpacing' in R) R.letterSpacing = (ls || 0) + 'px';
      R.textBaseline = 'middle'; R.fillStyle = '#fff'; R.clearRect(0, 0, w, h); R.fillText(txt, 1, h / 2 + .5);
      const id = R.getImageData(0, 0, w, h), d = id.data, th = cjk ? 118 : 100;
      for (let i = 3; i < d.length; i += 4) { const on = d[i] > th; d[i - 3] = d[i - 2] = d[i - 1] = 255; d[i] = on ? 255 : 0; }
      const c = D.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(id, 0, 0);
      return c;
    }
    function tinted(mask, hexc) {
      const c = D.createElement('canvas'); c.width = mask.width; c.height = mask.height;
      const x = c.getContext('2d'); x.drawImage(mask, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = hexc; x.fillRect(0, 0, c.width, c.height);
      return c;
    }
    const isCJK = s => /[　-鿿＀-￯]/.test(s);

    /* ---- text items ---- */
    const TXT = '.sign p, .label, .led > span, .c-stat .btn, .links a, .foot > span, .foot .btn, .foot .push';
    const TONES = [220, 262, 294, 330, 392, 440, 523, 587, 659, 784];
    const hooked = new WeakSet();
    function wrap(el) {
      if (el.tagName !== 'A' && el.tagName !== 'BUTTON') return el;
      let sp = el.querySelector(':scope > .hfx-t') || el.querySelector(':scope > .t');
      if (!sp) {
        const nodes = Array.from(el.childNodes).filter(n => n.nodeType === 3 && n.textContent.trim());
        if (!nodes.length) { const s1 = el.querySelector(':scope > span'); if (s1 && !s1.querySelector('svg')) sp = s1; else return null; }
        else { sp = D.createElement('span'); nodes[0].before(sp); nodes.forEach(n => sp.append(n)); }
      }
      sp.classList.add('hfx-t');
      return sp;
    }
    const textOf = sp => Array.from(sp.childNodes).filter(n => n.nodeType === 3 || (n.nodeType === 1 && n.tagName === 'SPAN' && !n.querySelector('svg'))).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim();
    function collect() {
      const list = [];
      $$(TXT, ft).forEach((el, i) => {
        const sp = wrap(el); if (!sp) return;
        let it = items.find(x => x.el === el);
        if (!it) { it = { el, sp, tone: TONES[i % TONES.length] }; }
        it.sp = sp; list.push(it);
        if ((el.tagName === 'A' || el.tagName === 'BUTTON') && !hooked.has(el)) {
          hooked.add(el);
          const on = v => () => power(it, v);
          el.addEventListener('pointerenter', on(true)); el.addEventListener('pointerleave', on(false));
          el.addEventListener('focus', on(true)); el.addEventListener('blur', on(false));
          it.link = true;
        }
      });
      items.length = 0; items.push(...list);
    }
    function tint(it) { if (it.mask) { it.cl = tinted(it.mask, col.led); it.ch = tinted(it.mask, col.hot); } }
    function measure(it, fr) {
      const sp = it.sp;
      sp.classList.add('hfx-x');
      const r = sp.getBoundingClientRect();
      if (!r.width || !sp.offsetParent) { it.mask = null; return; }
      const cs = getComputedStyle(sp), fs = (parseFloat(cs.fontSize) || 14) / P;
      let txt = textOf(sp); if (!txt) { it.mask = null; return; }
      if (cs.textTransform === 'uppercase') txt = txt.toUpperCase();
      const cjk = isCJK(txt), big = fs > 40;
      const wt = big ? (parseInt(cs.fontWeight) || 600) : cjk ? 600 : fs < 11 ? 700 : 600;
      const key = txt + '|' + wt + '|' + fs.toFixed(2) + '|' + cs.fontFamily;
      if (it.key !== key) { it.key = key; it.mask = raster(txt, `${wt} ${fs}px ${cs.fontFamily}`, (parseFloat(cs.letterSpacing) || 0) / P, cjk); tint(it); }
      const right = cs.textAlign === 'right' || cs.textAlign === 'end';
      it.x = Math.round(((right ? r.right : r.left) - fr.left) / P) - (right ? it.mask.width - 2 : 1);
      it.y = Math.round((r.top + r.height / 2 - fr.top) / P - it.mask.height / 2);
      it.a = sp.classList.contains('label') ? .62 : big ? .9 : 1;
    }
    function power(it, on) {
      it.on = on;
      sig.hover = on ? it : (sig.hover === it ? null : sig.hover);
      if (still || !on) { it.pw = null; draw(); return; }
      it.p0 = performance.now(); it.pw = 0; wake();
    }

    /* ---- odometers ---- */
    const odo = { strip: null, sl: null, cw: 0, chh: 0, seps: {}, time: [], hz: [] };
    function buildOdo() {
      const fam = getComputedStyle(root).getPropertyValue('--display').trim() || 'monospace', fs = 22, font = `700 ${fs}px ${fam}`;
      R.font = font;
      let cw = 0; for (let k = 0; k < 10; k++) cw = Math.max(cw, R.measureText(String(k)).width);
      cw = Math.ceil(cw) + 2;
      const cap = Math.ceil(R.measureText('0').actualBoundingBoxAscent || fs * .72), chh = cap + 4;
      const c = D.createElement('canvas'); c.width = cw; c.height = chh * 11;
      const x = c.getContext('2d'); x.font = font; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#fff';
      for (let k = 0; k <= 10; k++) x.fillText(String(k % 10), cw / 2, k * chh + 2 + cap);
      const id = x.getImageData(0, 0, c.width, c.height), d = id.data;
      for (let i = 3; i < d.length; i += 4) d[i] = d[i] > 110 ? 255 : 0;
      x.putImageData(id, 0, 0);
      odo.strip = c; odo.cw = cw; odo.chh = chh;
      [':', '.'].forEach(s => {
        const w = Math.ceil(R.measureText(s).width) + 1, sc = D.createElement('canvas'); sc.width = w; sc.height = chh;
        const y = sc.getContext('2d'); y.font = font; y.textAlign = 'center'; y.fillStyle = '#fff'; y.fillText(s, w / 2, 2 + cap);
        const q = y.getImageData(0, 0, w, chh); for (let i = 3; i < q.data.length; i += 4) q.data[i] = q.data[i] > 110 ? 255 : 0; y.putImageData(q, 0, 0);
        odo.seps[s] = sc;
      });
      odo.time = mkDigits('00:00:00'); odo.hz = mkDigits('0000');
      const wOf = a => a.reduce((s, c) => s + (c.s ? odo.seps[c.s].width : cw) + 1, 3);
      oTime.d.style.width = wOf(odo.time) * P + 'px'; oTime.d.style.height = (chh + 4) * P + 'px';
      oHz.d.style.width = wOf(odo.hz) * P + 'px'; oHz.d.style.height = (chh + 4) * P + 'px';
    }
    const mkDigits = s => Array.from(s, ch => /\d/.test(ch) ? { pos: 0, tgt: 0 } : { s: ch });
    function setDigits(arr, str) {
      let k = 0;
      for (const c of arr) { const ch = str[k++]; if (c.s) continue; c.tgt = (+ch || 0) * odo.chh; if (still || c.pos == null) c.pos = c.tgt; }
    }
    function rollDigits(arr) {
      let busy = false; const L = odo.chh * 10;
      for (const c of arr) {
        if (c.s || c.pos === c.tgt) continue;
        let d = c.tgt - c.pos; if (d < 0) d += L;
        c.pos += Math.max(1, Math.ceil(d * .28)); if (c.pos >= L) c.pos -= L;
        if (Math.abs(c.pos - c.tgt) < 1) c.pos = c.tgt;
        busy = true;
      }
      return busy;
    }
    function drawDigits(arr, box) {
      if (!box || !odo.sl) return;
      let x = box.x + 2; const y = box.y + 2, cw = odo.cw, chh = odo.chh;
      g.globalAlpha = .5; g.fillStyle = col.off;                                   // the counter's window
      g.fillRect(box.x, box.y, box.w, 1); g.fillRect(box.x, box.y + box.h - 1, box.w, 1);
      g.globalAlpha = 1;
      for (const c of arr) {
        if (c.s) { const s = odo.sl[c.s]; g.drawImage(s, x, y); x += s.width + 1; continue; }
        g.drawImage(odo.sl.strip, 0, Math.round(c.pos), cw, chh, x, y, cw, chh); x += cw + 1;
      }
    }

    /* ---- ticker ---- */
    const tk = { mask: null, cl: null, M: 0, off: 0, stops: [], hold: 0, last: 0 };
    function buildTicker() {
      const sign = $('.sign p', ft), av = $('.led > span', ft), lede = $('[data-i18n="mid.lede"]');
      const segs = [sign, av, lede].map(e => e && e.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
      if (!segs.length) { tk.mask = null; return; }
      const ja = isCJK(segs.join('')), fam = getComputedStyle(root).getPropertyValue(ja ? '--mono' : '--display').trim();
      const fs = 13, font = `${ja ? 600 : 600} ${fs}px ${fam}`, gap = '   ◆   ';
      R.font = font;
      const parts = segs.map(s => ja ? s : s.toUpperCase());
      let txt = '', stops = [];
      const once = parts.map(s => s + gap).join('');
      const wOnce = Math.ceil(R.measureText(once).width);
      const reps = Math.max(1, Math.ceil(((tk.w || 400) + 40) / Math.max(1, wOnce)));
      for (let r = 0; r < reps; r++) parts.forEach(s => { stops.push(Math.round(R.measureText(txt).width)); txt += s + gap; });
      tk.mask = raster(txt, font, ja ? 0 : 1, ja);
      tk.M = Math.round(R.measureText(txt).width); tk.stops = stops; tk.off = 0; tk.hold = 0;
      tk.cl = tinted(tk.mask, col.led);
    }
    function stepTicker(now) {
      if (!tk.mask) return;
      if (!tk.last) tk.last = now;
      let n = Math.floor((now - tk.last) / 42);
      if (n <= 0) return; tk.last += n * 42;
      while (n-- > 0) {
        if (now < tk.hold) { tk.last = now; break; }
        tk.off = (tk.off + 1) % tk.M;
        if (tk.stops.includes(tk.off)) { tk.hold = now + 1500; tk.last = now; break; }
      }
    }
    function drawTicker(box) {
      if (!box || !tk.cl) return;
      g.save(); g.beginPath(); g.rect(box.x, box.y, box.w, box.h); g.clip();
      const y = Math.round(box.y + (box.h - tk.cl.height) / 2);
      for (let x = box.x - tk.off; x < box.x + box.w; x += tk.M) g.drawImage(tk.cl, x, y);
      g.restore();
    }

    /* ---- oscilloscope ---- */
    const sig = { f: 50, ft: 50, amp: .45, at: .45, ph: 0, jit: 0, hover: null, buf: null, img: null, last: 0 };
    function stepScope(now, box) {
      if (!box) return;
      const w = box.w, h = box.h;
      if (!sig.buf || sig.buf.length !== w * h) { sig.buf = new Float32Array(w * h); sig.img = g.createImageData(w, h); }
      const dt = Math.min(100, now - (sig.last || now)); sig.last = now;
      const hv = sig.hover;
      sig.ft = hv ? hv.tone : 48 + 6 * Math.sin(now / 3100);
      sig.at = hv ? .9 : .42 + Math.min(.5, sig.jit * .5);
      sig.f += (sig.ft - sig.f) * (still ? 1 : .12); sig.amp += (sig.at - sig.amp) * (still ? 1 : .15);
      sig.jit *= .9;
      sig.ph += dt * .006 * (1 + sig.f / 300);
      const b = sig.buf, fade = still ? 0 : .58;
      for (let i = 0; i < b.length; i++) b[i] *= fade;
      const mid = (h - 1) / 2, A = (h / 2 - 2) * sig.amp, cyc = sig.f / 55, harm = hv ? .0 : .22 + sig.jit * .3;
      let py = -1;
      for (let x = 0; x < w; x++) {
        const u = x / w * Math.PI * 2;
        let v = Math.sin(u * cyc + sig.ph) + harm * Math.sin(u * cyc * 3 + sig.ph * 1.7);
        v += sig.jit * (hash(x, Math.floor(now / 60), 3) - .5) * 1.4;
        const y = Math.round(clamp(mid - A * v / (1 + harm), 1, h - 2));
        const a = py < 0 ? y : Math.min(py, y), z = py < 0 ? y : Math.max(py, y);
        for (let yy = a; yy <= z; yy++) b[yy * w + x] = 1;
        py = y;
      }
      const d = sig.img.data, L = col.lr, Hh = col.hr;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, v = b[i];
        const edge = x === 0 || y === 0 || x === w - 1 || y === h - 1;
        const grat = edge ? .3 : (x % 12 === 0 && y % 2 === 0) || (y % 9 === 0 && x % 2 === 0) ? .13 : (Math.abs(y - mid) < .6 && x % 2 === 0) ? .2 : 0;
        const al = Math.max(v, grat), c = v > .8 ? Hh : L, o = i * 4;
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = Math.round(al * 255);
      }
    }
    function drawScope(box) { if (box && sig.img) g.putImageData(sig.img, box.x, box.y); }

    /* ---- click ripples on the empty panel ---- */
    const rips = [];
    function drawRipples(now) {
      g.fillStyle = col.led;
      for (let k = rips.length - 1; k >= 0; k--) {
        const r = rips[k], e = (now - r.t0) / 900;
        if (e >= 1) { rips.splice(k, 1); continue; }
        const rad = Math.floor(e * 70), n = Math.max(8, Math.round(rad * 6.3));
        g.globalAlpha = (1 - e) * .8;
        for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; g.fillRect(Math.round(r.x + Math.cos(a) * rad), Math.round(r.y + Math.sin(a) * rad), 1, 1); }
      }
      g.globalAlpha = 1;
    }

    /* ---- layout ---- */
    const boxes = {};
    function boxOf(el, fr) {
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) return null;
      const x = Math.round((r.left - fr.left) / P), y = Math.round((r.top - fr.top) / P);
      return { x, y, w: Math.max(1, Math.round(r.width / P)), h: Math.max(1, Math.round(r.height / P)) };
    }
    function contentBox(el, fr) {
      const b = boxOf(el, fr); if (!b) return null;
      const cs = getComputedStyle(el), pl = parseFloat(cs.paddingLeft) / P, pr = parseFloat(cs.paddingRight) / P, pt = parseFloat(cs.paddingTop) / P, pb = parseFloat(cs.paddingBottom) / P;
      return { x: Math.round(b.x + pl), y: Math.round(b.y + pt), w: Math.round(b.w - pl - pr), h: Math.round(b.h - pt - pb) };
    }
    function patterns() {
      const mk = (fill, a) => {
        const c = D.createElement('canvas'); c.width = c.height = p; const x = c.getContext('2d'), id = x.createImageData(p, p), m = (p - 1) / 2, r = p * .36;
        const rr = rgb(fill);
        for (let j = 0; j < p; j++) for (let i = 0; i < p; i++) {
          let v;
          if (p === 2) v = i === 0 && j === 0 ? 1 : i + j === 1 ? .6 : .3;
          else v = clamp(r + .5 - Math.hypot(i - m, j - m), 0, 1);
          const o = (j * p + i) * 4; id.data[o] = rr[0]; id.data[o + 1] = rr[1]; id.data[o + 2] = rr[2]; id.data[o + 3] = Math.round(v * a * 255);
        }
        x.putImageData(id, 0, 0); return ctx.createPattern(c, 'repeat');
      };
      dotPat = mk('#fff', 1); offPat = mk(col.off, 1);
    }
    function tintDyn() {
      if (tk.mask) tk.cl = tinted(tk.mask, col.led);
      if (odo.strip) odo.sl = { strip: tinted(odo.strip, col.led), ':': tinted(odo.seps[':'], col.led), '.': tinted(odo.seps['.'], col.led) };
    }
    function layout() {
      lpend = 0;
      if (!homeOn() || !ft.offsetWidth) { ok = false; return; }
      const r = Math.min(3, devicePixelRatio || 1);
      p = Math.max(2, Math.round(r * 1.5)); P = p / r;
      ft.style.setProperty('--hp', P + 'px');
      setWords();
      buildOdo();
      scopeEl.style.width = 150 * P + 'px'; scopeEl.style.height = 42 * P + 'px';
      collect();
      const fr = ft.getBoundingClientRect();
      W = Math.ceil(fr.width / P); H = Math.ceil(fr.height / P);
      cv.width = W * p; cv.height = H * p; cv.style.width = W * P + 'px'; cv.style.height = H * P + 'px';
      G.width = W; G.height = H;
      BL.forEach((b, k) => { b.c.width = Math.max(1, Math.ceil(W / (2 << k))); b.c.height = Math.max(1, Math.ceil(H / (2 << k))); });
      items.forEach(it => measure(it, fr));
      boxes.scope = boxOf(scopeEl, fr); boxes.time = boxOf(oTime.d, fr); boxes.hz = boxOf(oHz.d, fr);
      boxes.tick = contentBox(tickEl, fr);
      tk.w = boxes.tick ? boxes.tick.w : 0;
      if (boxes.tick) tickEl.style.height = '';
      holes.length = 0;
      $$('.led i', ft).forEach(el => { const b = el.getBoundingClientRect(); if (b.width) holes.push([(b.left - fr.left) * r - 2, (b.top - fr.top) * r - 2, b.width * r + 4, b.height * r + 4]); });
      patterns(); buildTicker(); tintDyn();
      ok = true; draw(); wake();
    }
    // the ticker strip gets a fixed height in dots
    tickEl.style.minHeight = 'calc(var(--hp, 1.5px) * 24 + 1.4rem)';

    /* ---- one frame ---- */
    function clock(now) {
      const t = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tokyo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date());
      setDigits(odo.time, t.replace(/[^\d:]/g, '').padStart(8, '0'));
      setDigits(odo.hz, String(Math.round(sig.f)).padStart(4, '0').slice(-4));
    }
    function draw(now) {
      if (!ok) return;
      now = now || performance.now();
      g.clearRect(0, 0, W, H);
      for (const it of items) {
        if (!it.mask) continue;
        if (it.pw != null) {
          const rows = Math.floor(it.pw * it.mask.height);
          if (rows > 0) g.drawImage(it.ch, 0, 0, it.mask.width, rows, it.x, it.y, it.mask.width, rows);
          continue;
        }
        g.globalAlpha = it.a; g.drawImage(it.on ? it.ch : it.cl, it.x, it.y); g.globalAlpha = 1;
      }
      clock(now);
      drawDigits(odo.time, boxes.time); drawDigits(odo.hz, boxes.hz);
      stepScope(now, boxes.scope); drawScope(boxes.scope);
      drawTicker(boxes.tick);
      drawRipples(now);
      compose();
    }
    function compose() {
      const cw = cv.width, ch = cv.height;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.clearRect(0, 0, cw, ch);
      ctx.imageSmoothingEnabled = false; ctx.drawImage(G, 0, 0, cw, ch);           // lit dots as blocks
      ctx.globalCompositeOperation = 'destination-in'; ctx.fillStyle = dotPat; ctx.fillRect(0, 0, cw, ch);   // cut to lamps
      ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = offPat; ctx.fillRect(0, 0, cw, ch); // unlit lattice beneath
      ctx.globalCompositeOperation = 'source-over';
      for (const h of holes) ctx.clearRect(h[0], h[1], h[2], h[3]);
      // bloom: the lit dots blurred down a chain of halvings, then added back
      let src = G, sw = W, sh = H;
      for (const b of BL) { b.x.imageSmoothingEnabled = true; b.x.clearRect(0, 0, b.c.width, b.c.height); b.x.drawImage(src, 0, 0, sw, sh, 0, 0, b.c.width, b.c.height); src = b.c; sw = b.c.width; sh = b.c.height; }
      ctx.globalCompositeOperation = 'lighter'; ctx.imageSmoothingEnabled = true;
      ctx.globalAlpha = .3; ctx.drawImage(G, 0, 0, cw, ch);
      const A = [.42, .36, .3, .24];
      BL.forEach((b, k) => { ctx.globalAlpha = A[k]; ctx.drawImage(b.c, 0, 0, b.c.width, b.c.height, 0, 0, b.c.width * (2 << k) * p, b.c.height * (2 << k) * p); });
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }

    /* ---- the loop: ~30 fps while the panel is on screen ---- */
    let looping = false, lastF = 0, lastSec = -1;
    function frame(now) {
      if (!ok || !vis || !homeOn()) { looping = false; return false; }
      for (const it of items) if (it.pw != null) { const e = Math.floor((now - it.p0) / 30) / 8; it.pw = e >= 1 ? null : e; }
      rollDigits(odo.time); rollDigits(odo.hz);
      stepTicker(now);
      if (now - lastF < 32) return true;
      lastF = now; draw(now);
      return true;
    }
    function wake() {
      if (!ok) return;
      if (still) { draw(); return; }
      if (!looping && vis) { looping = true; run(frame); }
    }
    if (still) setInterval(() => { if (ok && vis && homeOn()) draw(); }, 1000);

    /* ---- input ---- */
    let lx = 0, ly = 0, lt = 0;
    ft.addEventListener('pointermove', e => {
      const t = performance.now(), dt = Math.max(8, t - lt);
      if (lt) sig.jit = Math.min(1.2, sig.jit + Math.hypot(e.clientX - lx, e.clientY - ly) / dt * .12);
      lx = e.clientX; ly = e.clientY; lt = t;
    }, { passive: true });
    ft.addEventListener('pointerleave', () => { lt = 0; });
    ft.addEventListener('click', e => {
      if (still || !ok || (e.target.closest && e.target.closest('a,button,flower-wave,input,label'))) return;
      const fr = ft.getBoundingClientRect();
      rips.push({ x: Math.round((e.clientX - fr.left) / P), y: Math.round((e.clientY - fr.top) / P), t0: performance.now() });
      if (rips.length > 4) rips.shift();
      sig.jit = 1.2; wake();
    });

    /* ---- triggers ---- */
    let lpend = 0;
    const relayout = () => { if (!lpend) { lpend = 1; requestAnimationFrame(layout); } };
    if (window.IntersectionObserver) new IntersectionObserver(es => { vis = es[es.length - 1].isIntersecting; if (vis) { if (!ok) relayout(); wake(); } }, { rootMargin: '80px' }).observe(ft);
    else vis = true;
    if (window.ResizeObserver) { let lw = 0, lh = 0; new ResizeObserver(() => { const w = ft.offsetWidth, h = ft.offsetHeight; if (w !== lw || h !== lh) { lw = w; lh = h; relayout(); } }).observe(ft); }
    addEventListener('resize', relayout, { passive: true });
    new MutationObserver(relayout).observe(root, { attributes: true, attributeFilter: ['lang'] });
    new MutationObserver(relayout).observe(body, { attributes: true, attributeFilter: ['data-view'] });
    new MutationObserver(ms => { if (ms.some(m => !m.target.closest || !m.target.closest('.hfx-cv'))) relayout(); })
      .observe(ft, { childList: true, characterData: true, subtree: true });
    themeSubs.push(colours);
    colours();
    fontsReady().then(relayout); relayout();
  });
})();
