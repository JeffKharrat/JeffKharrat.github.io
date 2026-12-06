/* Moon hologram (Kanji Archive lore). Drop-in for the lookdev ball in the HUD tile.
   A small moon turns on its axis; a long train runs round its equator (the Line), dead straight, forever.
   Drawn as a blueprint in light lines on the dark tile, then put through a hologram pass:
   halftone shading, scanlines, a rolling bright band, a thin accent ghost (chromatic offset), flicker,
   and every few seconds one band of rows slips sideways for three frames (the site's shear).
   The accent is only on the Line, the train and the build front.

   MoonHolo(canvas, { hoverEl, accent, build, still })
     hoverEl  element whose hover / focus / tap shows the labels and speeds the train up (default: the canvas's parent)
     accent   function returning a CSS colour string (read every half second), or a colour string
     build    start empty and scan in (true) or start built (false). Call .build(1) / .build(0) to run it.
   Returns the same shape as LookdevBall: { build(v), hover(v), variant(), get built, draw(now), set(b, h), destroy() }. */
(function () {
  'use strict';
  const TAU = Math.PI * 2, D2R = Math.PI / 180;
  const TILT = 20 * D2R;            // we look at the equator from 20° above it
  const SPIN = 0.16;                // moon turn, rad/s
  const RUN = 0.62;                 // train, rad/s over the surface (hover: ×2.2)
  const ARC = 16 * D2R;             // the train, drawn about 40× its real length so it reads at tile size
  const IN = 700;                   // build / hover time, ms

  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  /* the moon's surface features, in object space (lat, lon in radians) */
  const R = rng(7), TOWERS = [], TOWNS = [], CRATERS = [], LATTICE = [];
  for (let lon = 0; lon < TAU; lon += (0.5 + R() * 1.2) * D2R)
    for (let k = 0; k < 2; k++) {
      const hi = R() < 0.12;
      TOWERS.push({ lat: (k ? 1 : -1) * (1.2 + R() * 4.6) * D2R, lon, h: hi ? 0.06 + R() * 0.03 : [0.012, 0.018, 0.026, 0.036, 0.048][Math.floor(R() * 5)], hi });
    }
  for (let i = 0; i < 70; i++) TOWNS.push({ lat: (R() < .5 ? 1 : -1) * (14 + R() * 34) * D2R, lon: R() * TAU });
  for (let i = 0; i < 12; i++) CRATERS.push({ lat: (R() * 140 - 70) * D2R, lon: R() * TAU, r: 0.03 + R() * 0.05 });
  for (let i = 0; i <= 36; i++) LATTICE.push(i * 10 * D2R);
  const HQ = 0;                     // HQ station longitude; the train passes through its base
  const LM = [[0, 'HQ'], [52, 'FOUNDRY'], [118, 'OLD TOWN'], [180, 'ANTIPODE'], [236, 'RESERVOIRS'], [300, 'RADIATORS'], [360, 'HQ']];

  function parse(s) {
    s = String(s || '').trim();
    if (s[0] === '#') { if (s.length === 4) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]; const n = parseInt(s.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
    const m = s.match(/[\d.]+/g); return m && m.length >= 3 ? [+m[0], +m[1], +m[2]] : [74, 91, 255];
  }
  const rgba = (c, a) => 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';

  function MoonHolo(canvas, o) {
    o = o || {};
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    const buf = document.createElement('canvas'), bx = buf.getContext('2d'), gh = document.createElement('canvas'), gx = gh.getContext('2d');
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let acc = [74, 91, 255], ink = [238, 240, 244], accT = 0;
    const st = { build: o.build === false ? 1 : 0, buildTo: o.build === false ? 1 : 0, hover: 0, hoverTo: 0, last: 0 };
    let spin = 0.9, run = 0, raf = 0, alive = true, visible = true;
    let shear = { until: 0 }, nextShear = 0, cycle = 4812, lastLap = 0;

    function readColours(now) {
      if (now - accT < 500) return; accT = now;
      acc = parse(typeof o.accent === 'function' ? o.accent() : o.accent || '#4A5BFF');
      const t = getComputedStyle(canvas).getPropertyValue('--on-tile'); if (t) ink = parse(t);
    }
    function size() {
      const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = buf.width = gh.width = w; canvas.height = buf.height = gh.height = h; }
    }
    const step = (cur, to, dt) => (cur < to ? Math.min(to, cur + dt / IN) : Math.max(to, cur - dt / IN));

    function scene(g, W, H, a) {
      const cx = W / 2, cy = H * 0.52, r = Math.min(W, H) * 0.33, lw = Math.max(1, W / 320);
      const ct = Math.cos(TILT), stt = Math.sin(TILT);
      /* object (lat, lon, radius) → screen x, y and depth z (z > 0 faces us) */
      const P = (lat, lon, rr) => {
        const L = lon + spin, x = Math.cos(lat) * Math.sin(L) * rr, y = Math.sin(lat) * rr, z = Math.cos(lat) * Math.cos(L) * rr;
        return [cx + r * x, cy - r * (y * ct - z * stt), y * stt + z * ct];
      };
      const curve = (pts, front, back, dash) => {
        let open = null;
        for (let i = 1; i < pts.length; i++) {
          const p = pts[i - 1], q = pts[i], f = p[2] >= 0 && q[2] >= 0;
          if (f !== open) { if (open !== null) g.stroke(); g.beginPath(); g.strokeStyle = f ? front : back; g.setLineDash(f ? [] : dash); open = f; g.moveTo(p[0], p[1]); }
          g.lineTo(q[0], q[1]);
        }
        if (open !== null) g.stroke();
        g.setLineDash([]);
      };
      const line = (lat0, lon0, lat1, lon1, n, rr) => { const o = []; for (let i = 0; i <= n; i++) o.push(P(lat0 + (lat1 - lat0) * i / n, lon0 + (lon1 - lon0) * i / n, rr || 1)); return o; };
      g.lineCap = 'round'; g.lineJoin = 'round';

      /* projector: an emitter ring under the moon and a faint light cone up to it */
      const by = H * 0.93, bw = r * 0.42;
      const cone = g.createLinearGradient(0, by, 0, cy);
      cone.addColorStop(0, rgba(acc, 0.28 * a)); cone.addColorStop(1, rgba(acc, 0));
      g.fillStyle = cone; g.beginPath(); g.moveTo(cx - bw, by); g.lineTo(cx - r * 0.95, cy + r * 0.25); g.lineTo(cx + r * 0.95, cy + r * 0.25); g.lineTo(cx + bw, by); g.closePath(); g.fill();
      g.lineWidth = lw; g.strokeStyle = rgba(acc, 0.9 * a);
      g.beginPath(); g.ellipse(cx, by, bw, bw * 0.18, 0, 0, TAU); g.stroke();
      g.lineWidth = lw * 0.6; g.strokeStyle = rgba(ink, 0.4 * a);
      g.beginPath(); g.ellipse(cx, by, bw * 1.35, bw * 0.26, 0, 0, TAU); g.setLineDash([lw * 2, lw * 3]); g.stroke(); g.setLineDash([]);
      g.fillStyle = rgba([5, 6, 8], a); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();

      /* halftone shading: dot size from a fixed light, upper left */
      const step = Math.max(4, W / 46), Lx = -0.55, Ly = 0.6, Lz = 0.58;
      g.fillStyle = rgba(ink, 0.55 * a);
      for (let y = cy - r; y <= cy + r; y += step)
        for (let x = cx - r + ((Math.round((y - cy) / step) & 1) ? step / 2 : 0); x <= cx + r; x += step) {
          const nx = (x - cx) / r, ny = (cy - y) / r, d2 = nx * nx + ny * ny; if (d2 > 0.97) continue;
          const nz = Math.sqrt(1 - d2), lam = Math.max(0, nx * Lx + ny * Ly + nz * Lz);
          const s = lam * lam * step * 0.42; if (s < 0.35) continue;
          g.fillRect(x - s / 2, y - s / 2, s, s);
        }

      /* atmosphere rim and limb */
      g.lineWidth = lw * 0.7; g.strokeStyle = rgba(ink, 0.25 * a);
      g.beginPath(); g.arc(cx, cy, r * 1.06, 0, TAU); g.setLineDash([lw * 2, lw * 4]); g.stroke(); g.setLineDash([]);
      g.lineWidth = lw * 1.4; g.strokeStyle = rgba(ink, 0.95 * a); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();

      /* graticule: latitudes and turning meridians */
      g.lineWidth = lw * 0.6;
      const fr = rgba(ink, 0.32 * a), bk = rgba(ink, 0.09 * a), dash = [lw * 2, lw * 3];
      [-60, -30, 30, 60].forEach(l => curve(line(l * D2R, 0, l * D2R, TAU, 72), fr, bk, dash));
      for (let m = 0; m < 12; m++) curve(line(-Math.PI / 2, m * 30 * D2R, Math.PI / 2, m * 30 * D2R, 40), fr, bk, dash);

      /* craters and towns */
      g.strokeStyle = rgba(ink, 0.35 * a); g.lineWidth = lw * 0.6;
      CRATERS.forEach(c => { const p = P(c.lat, c.lon, 1); if (p[2] < 0.15) return; g.beginPath(); g.ellipse(p[0], p[1], c.r * r, c.r * r * p[2] * 0.75, 0, 0, TAU); g.stroke(); });
      g.fillStyle = rgba(ink, 0.6 * a);
      TOWNS.forEach(t => { const p = P(t.lat, t.lon, 1); if (p[2] < 0.2) return; const s = lw * 1.6 * p[2]; g.fillRect(p[0] - s / 2, p[1] - s / 2, s, s); });

      /* polar shield lattice */
      g.lineWidth = lw * 0.6;
      const la = 66 * D2R, lb = 76 * D2R;
      const A = LATTICE.map(l => P(la, l, 1)), B = LATTICE.map(l => P(lb, l + 5 * D2R, 1));
      curve(A, rgba(ink, 0.6 * a), rgba(ink, 0.12 * a), dash); curve(B, rgba(ink, 0.6 * a), rgba(ink, 0.12 * a), dash);
      g.beginPath();
      for (let i = 0; i < 36; i++) [[A[i], B[i]], [B[i], A[i + 1]]].forEach(([p, q]) => { if (p[2] >= 0 && q[2] >= 0) { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); } });
      g.strokeStyle = rgba(ink, 0.45 * a); g.stroke();
      const m0 = P(Math.PI / 2, 0, 1), m1 = P(Math.PI / 2, 0, 1.12);
      g.lineWidth = lw; g.strokeStyle = rgba(ink, 0.8 * a); g.beginPath(); g.moveTo(m0[0], m0[1]); g.lineTo(m1[0], m1[1]); g.stroke();

      /* the Line (equator), back half dashed */
      g.lineWidth = lw * 1.1;
      curve(line(0, 0, 0, TAU, 120, 1.006), rgba(acc, 0.95 * a), rgba(acc, 0.35 * a), [lw * 3, lw * 3]);

      /* belt towers: radial ticks; back ones only where they clear the limb */
      const twr = [];
      TOWERS.forEach(t => {
        const p = P(t.lat, t.lon, 1), q = P(t.lat, t.lon, 1 + t.h);
        if (p[2] < 0 && Math.hypot(q[0] - cx, q[1] - cy) <= r) return;
        if (p[2] < -0.3) return;
        twr.push([p[2], p, q, t]);
      });
      twr.sort((u, v) => u[0] - v[0]);
      twr.forEach(([z, p, q, t]) => {
        g.lineWidth = lw * (t.hi ? 1.3 : 0.8); g.strokeStyle = rgba(ink, (0.35 + 0.6 * Math.max(0, z)) * a);
        g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
      });

      /* HQ spire */
      const h0 = P(0, HQ, 1), h1 = P(0, HQ, 1.2), hz = h0[2];
      if (hz > -0.1 || Math.hypot(h1[0] - cx, h1[1] - cy) > r) {
        const dx = h1[0] - h0[0], dy = h1[1] - h0[1], n = Math.hypot(dx, dy) || 1, ux = -dy / n * lw * 2.4, uy = dx / n * lw * 2.4;
        g.beginPath(); g.moveTo(h0[0] + ux, h0[1] + uy); g.lineTo(h1[0] + ux * .3, h1[1] + uy * .3); g.lineTo(h1[0] - ux * .3, h1[1] - uy * .3); g.lineTo(h0[0] - ux, h0[1] - uy); g.closePath();
        g.fillStyle = rgba([5, 6, 8], a); g.fill(); g.lineWidth = lw; g.strokeStyle = rgba(ink, (hz > 0 ? 1 : 0.4) * a); g.stroke();
        const rc = P(0, HQ, 1.15); g.beginPath(); g.arc(rc[0], rc[1], lw * 2.6, 0, TAU); g.strokeStyle = rgba(acc, (hz > 0 ? 1 : 0.4) * a); g.stroke();
      }

      /* the train: front solid with a bright head, back dashed; a faint wake behind it */
      const head = run, pts = [];
      for (let i = 0; i <= 24; i++) pts.push(P(0, head - ARC * (1 - i / 24), 1.03));
      const wake = []; for (let i = 0; i <= 30; i++) wake.push(P(0, head - ARC - ARC * 2.5 * (1 - i / 30), 1.015));
      g.lineWidth = lw * 1.2; curve(wake, rgba(acc, 0.35 * a), rgba(acc, 0.1 * a), [lw, lw * 3]);
      g.lineWidth = lw * 4; curve(pts, rgba(acc, a), rgba(acc, 0.5 * a), [lw * 2.5, lw * 2]);
      g.lineWidth = lw * 0.8; curve(pts, rgba([5, 6, 8], 0.9 * a), 'rgba(0,0,0,0)', [1, 1]);
      const hp = pts[pts.length - 1];
      if (hp[2] >= 0) { g.fillStyle = rgba(ink, a); g.beginPath(); g.arc(hp[0], hp[1], lw * 2, 0, TAU); g.fill(); }
      return { cx, cy, r, hp, lw };
    }

    function draw(now) {
      size(); readColours(now);
      const W = canvas.width, H = canvas.height; if (!W || !H) return;
      const dt = st.last ? Math.min(64, now - st.last) : 16; st.last = now;
      const quiet = still.matches;
      if (quiet) { st.build = st.buildTo; st.hover = st.hoverTo; }
      else { st.build = step(st.build, st.buildTo, dt); st.hover = step(st.hover, st.hoverTo, dt); }
      if (!quiet) { spin += SPIN * dt / 1000; run += RUN * (1 + 1.2 * st.hover) * dt / 1000; }
      const lapF = ((run % TAU) + TAU) % TAU / TAU, lap = Math.floor(run / TAU);
      if (lap !== lastLap) { cycle += lap - lastLap; lastLap = lap; }

      /* scene into the buffer */
      bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, W, H);
      const s = scene(bx, W, H, 1);

      /* labels (hover) */
      if (st.hover > 0.01) {
        const a = st.hover, fs = Math.max(9, W / 26);
        bx.font = '600 ' + fs + 'px "M PLUS 1 Code", ui-monospace, monospace'; bx.textBaseline = 'alphabetic';
        bx.fillStyle = rgba(ink, 0.9 * a);
        const deg = Math.floor(lapF * 360), nx = LM.find(l => l[0] > deg) || LM[6];
        bx.fillText('LINE ' + String(deg).padStart(3, '0') + '°', W * 0.09, H * 0.13);
        bx.fillStyle = rgba(ink, 0.6 * a);
        bx.fillText('NEXT ' + nx[1], W * 0.09, H * 0.13 + fs * 1.25);
        bx.textAlign = 'right'; bx.fillText('CYCLE ' + cycle.toLocaleString('en-US'), W * 0.91, H * 0.93); bx.textAlign = 'left';
        if (s.hp[2] >= 0) {
          bx.strokeStyle = rgba(acc, a); bx.lineWidth = s.lw * 0.8;
          bx.beginPath(); bx.moveTo(s.hp[0], s.hp[1]); bx.lineTo(s.hp[0] + W * 0.06, s.hp[1] - H * 0.08); bx.lineTo(s.hp[0] + W * 0.2, s.hp[1] - H * 0.08); bx.stroke();
          bx.fillStyle = rgba(acc, a); bx.fillText('ARCHIVE', s.hp[0] + W * 0.07, s.hp[1] - H * 0.08 - fs * 0.35);
        }
      }

      /* hologram pass onto the tile */
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      const flick = quiet ? 1 : 0.9 + 0.1 * Math.sin(now * 0.031) * Math.sin(now * 0.0127) + (Math.random() < 0.02 ? -0.25 : 0);
      const built = st.build, edge = built * (H + H * 0.1);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, Math.min(H, edge)); ctx.clip();
      /* accent ghost (chromatic offset), then the main image */
      gx.globalCompositeOperation = 'copy'; gx.drawImage(buf, 0, 0);
      gx.globalCompositeOperation = 'source-in'; gx.fillStyle = rgba(acc, 1); gx.fillRect(0, 0, W, H);
      const off = Math.max(1, W / 160) * (1 + (!quiet && Math.random() < 0.04 ? 3 : 0));
      ctx.globalAlpha = 0.55 * flick; ctx.drawImage(gh, off, 0); ctx.drawImage(gh, -off * 0.5, 0);
      { ctx.save(); ctx.filter = 'blur(' + Math.max(2, W / 90) + 'px)'; ctx.globalAlpha = 0.45 * flick; ctx.drawImage(gh, 0, 0); ctx.restore(); }
      ctx.globalAlpha = flick; ctx.drawImage(buf, 0, 0); ctx.globalAlpha = 1;
      /* the shear: one band of rows slips sideways for three frames */
      if (!quiet && built >= 1) {
        if (!nextShear) nextShear = now + 2500 + Math.random() * 2000;
        if (now >= nextShear) { const bh = H * (0.04 + Math.random() * 0.05); shear = { y: H * (0.2 + Math.random() * 0.6), h: bh, dx: (Math.random() < .5 ? -1 : 1) * W * 0.03, until: now + 125 }; nextShear = now + 3000 + Math.random() * 2500; }
        if (now < shear.until) { ctx.clearRect(0, shear.y, W, shear.h); ctx.drawImage(buf, 0, shear.y, W, shear.h, shear.dx, shear.y, W, shear.h); }
      }
      /* scanlines + a rolling bright band */
      const sl = Math.max(2, Math.round(H / 120));
      ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = 'rgba(0,0,0,0.38)';
      for (let y = 0; y < H; y += sl * 2) ctx.fillRect(0, y, W, sl);
      ctx.globalCompositeOperation = 'source-atop';
      const band = ((now * 0.00012) % 1.4 - 0.2) * H;
      const gr = ctx.createLinearGradient(0, band - H * 0.08, 0, band + H * 0.08);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, rgba(ink, 0.22)); gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, band - H * 0.08, W, H * 0.16);
      ctx.restore();
      /* the build front: the only other place the accent appears */
      if (built > 0 && built < 1) { ctx.fillStyle = rgba(acc, 1); ctx.fillRect(0, edge - Math.max(1, H / 160), W, Math.max(1, H / 160)); }
    }
    function loop(now) {
      raf = 0; if (!alive) return;
      draw(now);
      const moving = st.build !== st.buildTo || st.hover !== st.hoverTo;
      if (visible && !document.hidden && (!still.matches || moving)) raf = requestAnimationFrame(loop);
    }
    const kick = () => { if (!raf && alive) raf = requestAnimationFrame(loop); };

    const el = o.hoverEl || canvas.parentElement;
    const on = () => { st.hoverTo = 1; kick(); }, off = () => { st.hoverTo = 0; kick(); };
    const tap = e => { if (e.pointerType !== 'mouse') { st.hoverTo = st.hoverTo ? 0 : 1; kick(); } };
    if (el && o.hoverEl !== false) {
      el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') on(); });
      el.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') off(); });
      el.addEventListener('pointerup', tap);
      el.addEventListener('focusin', on); el.addEventListener('focusout', off);
    }
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }) : null;
    if (io) io.observe(canvas);
    document.addEventListener('visibilitychange', kick);
    still.addEventListener && still.addEventListener('change', kick);
    kick();

    return {
      build(v) { st.buildTo = v ? 1 : 0; kick(); },
      hover(v) { st.hoverTo = v ? 1 : 0; kick(); },
      variant() { kick(); },
      get built() { return st.build; },
      draw,
      set(b, h) { st.build = st.buildTo = b; st.hover = st.hoverTo = h; kick(); },
      destroy() { alive = false; if (io) io.disconnect(); }
    };
  }
  window.MoonHolo = MoonHolo;
})();
