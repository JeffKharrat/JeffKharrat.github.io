/* Hollow moon (Kanji Archive lore), for the HUD tile of the Kanji Archive card.
   The moon of the archive turns in the tile, rendered from the archive's own map (kanji-archive/, "Whole moon").
   Hovering the tile cuts its rock away, as the map's "Open rock" does, and shows the way in.
   The turn is two sprite sheets of pre-rendered frames (rock closed, rock cut away), 8 x 5 frames each,
   blended frame to frame so the slow turn stays smooth.

   HollowMoon(canvas, { hoverEl, build, src, accent })
     hoverEl  element whose hover / focus cuts the rock away (default: the canvas's parent)
     build    start empty and scan in (true) or start built (false)
     src      folder of closed.webp and open.webp (default: media/hollow-moon/)
     accent   function returning a CSS colour string, or a colour string
   Returns the same shape as LookdevBall / MoonScan: { build(v), hover(v), variant(), get built, draw(now), set(b, h), destroy() }. */
(function () {
  'use strict';
  const COLS = 8, ROWS = 5, N = COLS * ROWS, TURN = 48;   // seconds for one turn

  function HollowMoon(canvas, o) {
    o = o || {};
    const ctx = canvas.getContext('2d'); if (!ctx) return null;
    const src = o.src || 'media/hollow-moon/', still = matchMedia('(prefers-reduced-motion: reduce)');
    const sheet = n => { const im = new Image(); im.decoding = 'async'; im.src = src + n + '.webp?v=1'; im.onload = kick; return im; };
    let later = false, open = { complete: false };   // the cut-away sheet loads once the tile is built, or on the first hover
    const closed = sheet('closed'), more = () => { if (!open.src) open = sheet('open'); };
    const st = { build: o.build === false ? 1 : 0, buildTo: o.build === false ? 1 : 0, hover: 0, hoverTo: 0 };
    let raf = 0, alive = true, visible = true, last = 0, t = 0, acc = '#d4ff2a', accT = 0;
    const accent = () => { const a = typeof o.accent === 'function' ? o.accent() : o.accent; if (a && String(a).trim()) acc = String(a).trim(); };

    function frame(im, f, S, a) {
      if (!im.complete || !im.naturalWidth || a <= 0) return;
      const w = im.naturalWidth / COLS, h = im.naturalHeight / ROWS, i = ((f % N) + N) % N;
      ctx.globalAlpha = a; ctx.drawImage(im, (i % COLS) * w, Math.floor(i / COLS) * h, w, h, 0, 0, S, S);
    }
    function draw(now) {
      const dt = last ? Math.min(.1, (now - last) / 1000) : 0; last = now;
      if (!still.matches) t += dt;
      st.build += Math.sign(st.buildTo - st.build) * Math.min(Math.abs(st.buildTo - st.build), dt / .9);
      st.hover += Math.sign(st.hoverTo - st.hover) * Math.min(Math.abs(st.hoverTo - st.hover), dt / .45);
      if (now - accT > 500) { accT = now; accent(); }
      const dpr = Math.min(devicePixelRatio || 1, 2), S = Math.round(canvas.clientWidth * dpr);
      if (!S) return;
      if (canvas.width !== S) canvas.width = canvas.height = S;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, S, S);
      if (st.build <= 0) return;
      // the scan in: rows of the tile switch on from the bottom, in steps, the site's way
      const steps = 14, shown = Math.ceil(st.build * steps) / steps, top = S * (1 - shown);
      ctx.save(); ctx.beginPath(); ctx.rect(0, top, S, S - top); ctx.clip();
      const p = t / TURN * N, f = Math.floor(p), k = p - f, h = st.hover * st.hover * (3 - 2 * st.hover);
      // two frames blended for the turn; the cut-away moon over the closed one on hover
      frame(closed, f, S, (1 - h)); frame(closed, f + 1, S, (1 - h) * k);
      frame(open, f, S, h); frame(open, f + 1, S, h * k);
      ctx.restore(); ctx.globalAlpha = 1;
      if (st.build >= 1 && !later) { later = true; setTimeout(more, 1500); }
      if (st.build < 1) { ctx.fillStyle = acc; ctx.fillRect(0, Math.max(0, top - 2 * dpr), S, 2 * dpr); }
      // the way in, while the rock is cut away
      if (st.hover > .02) {
        const u = S / 240; ctx.globalAlpha = st.hover; ctx.fillStyle = acc; ctx.fillRect(S - 104 * u, S - 24 * u, 92 * u, 13 * u);
        ctx.fillStyle = '#000'; ctx.font = `700 ${7.5 * u}px "M PLUS 1 Code", monospace`; ctx.textBaseline = 'middle'; ctx.fillText('ENTER ARCHIVE →', S - 100 * u, S - 17.5 * u);
        ctx.fillStyle = '#E9EBF0'; ctx.font = `700 ${7 * u}px "M PLUS 1 Code", monospace`; ctx.fillText('ROCK CUT AWAY · 空洞', 12 * u, 16 * u); ctx.globalAlpha = 1;
      }
      ctx.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 0; y < S; y += 3 * dpr) ctx.fillRect(0, y, S, dpr);
    }
    function loop(now) { raf = 0; if (!alive) return; if (visible && !document.hidden) { draw(now); raf = requestAnimationFrame(loop); } else last = 0; }
    function kick() { if (!raf && alive) raf = requestAnimationFrame(loop); }
    const el = o.hoverEl === undefined ? canvas.parentElement : o.hoverEl;
    const on = () => { more(); st.hoverTo = 1; kick(); }, off = () => { st.hoverTo = 0; kick(); };
    if (el) { el.addEventListener('pointerenter', on); el.addEventListener('pointerleave', off); el.addEventListener('focusin', on); el.addEventListener('focusout', off); }
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }) : null;
    if (io) io.observe(canvas);
    document.addEventListener('visibilitychange', kick);
    kick();
    return {
      build(v) { st.buildTo = v ? 1 : 0; kick(); }, hover(v) { st.hoverTo = v ? 1 : 0; kick(); }, variant() { kick(); },
      get built() { return st.build; }, draw, set(b, h) { st.build = st.buildTo = b; st.hover = st.hoverTo = h; kick(); },
      destroy() { alive = false; if (io) io.disconnect(); if (el) { el.removeEventListener('pointerenter', on); el.removeEventListener('pointerleave', off); el.removeEventListener('focusin', on); el.removeEventListener('focusout', off); } }
    };
  }
  window.HollowMoon = HollowMoon;
})();
