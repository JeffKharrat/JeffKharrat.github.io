/* Moon hologram (Kanji Archive lore). Drop-in for the lookdev ball in the HUD tile.
   A small moon turns on its axis; a long train runs round its equator (the Line), dead straight, forever.
   Drawn as a blueprint in light lines on the dark tile, then put through a hologram pass:
   halftone shading, scanlines, a rolling bright band, a thin accent ghost (chromatic offset), flicker,
   and every few seconds one band of rows slips sideways for three frames (the site's shear).
   The accent is only on the Line, the train and the build front.

   MoonHolo(canvas, { hoverEl, accent, build, still })
     hoverEl  element whose hover / focus / tap zooms into the train (a close-up from outside, running past the city)
              and shows the labels (default: the canvas's parent)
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
    const st = { build: o.build === false ? 1 : 0, buildTo: o.build === false ? 1 : 0, hover: 0, hoverTo: 0, zoom: 0, last: 0 };
    let lastHp = null;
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


    /* ---------- close-up: hover zooms into the train, seen from outside, running past the city ----------
       World: the track runs along +x on a deck 420 m up; the camera rides beside the train's window side. */
    const CH = { s: 0 };
    const cell = i => { let h = (i * 374761393 + 668265263) >>> 0; h = ((h ^ (h >>> 13)) * 1274126177) >>> 0; return () => ((h = (h * 1664525 + 1013904223) >>> 0) / 4294967296); };
    function chase(g, W, H, a, dolly) {
      const s = CH.s, F = W * (0.55 + 0.3 * dolly), lw = Math.max(1, W / 320);
      const yaw = 0.95, pit = -0.07;
      const cam = [s - 70, 452, -64];
      const f = [Math.cos(pit) * Math.cos(yaw), Math.sin(pit), Math.cos(pit) * Math.sin(yaw)];
      let r = [f[2], 0, -f[0]]; const rl = Math.hypot(r[0], r[2]); r = [r[0] / rl, 0, r[2] / rl];
      const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
      const C = p => { const d = [p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]]; return [d[0] * r[0] + d[1] * r[1] + d[2] * r[2], d[0] * u[0] + d[1] * u[1] + d[2] * u[2], d[0] * f[0] + d[1] * f[1] + d[2] * f[2]]; };
      const S = c => [W / 2 + F * c[0] / c[2], H * 0.46 - F * c[1] / c[2]];
      const NEAR = 3;
      /* polygon in world space → clipped screen path (null if fully behind) */
      const poly = pts => {
        const cs = pts.map(C), out = [];
        for (let i = 0; i < cs.length; i++) {
          const A = cs[i], B = cs[(i + 1) % cs.length], ina = A[2] >= NEAR, inb = B[2] >= NEAR;
          if (ina) out.push(A);
          if (ina !== inb) { const t = (NEAR - A[2]) / (B[2] - A[2]); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, NEAR]); }
        }
        if (out.length < 3) return null;
        return out.map(S);
      };
      const path = (sp, close) => { g.beginPath(); sp.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); if (close) g.closePath(); };
      const seg = (p, q) => { const sp = poly([p, q, q]); if (!sp) return; g.beginPath(); g.moveTo(sp[0][0], sp[0][1]); g.lineTo(sp[1][0], sp[1][1]); g.stroke(); };
      const fog = z => Math.max(0.12, Math.min(1, 1.25 - z / 2600));
      const TILE = [5, 6, 8];
      /* a box: x0..x1, y0..y1, z0..z1; only faces turned to the camera */
      const box = (x0, x1, y0, y1, z0, z1, col, alpha, floors) => {
        const faces = [
          [[0, 0, -1], [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], z0],
          [[0, 0, 1], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], z1],
          [[-1, 0, 0], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], x0],
          [[1, 0, 0], [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]], x1],
          [[0, 1, 0], [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], y1]];
        faces.forEach(([n, pts]) => {
          const c = pts[0], v = (c[0] - cam[0]) * n[0] + (c[1] - cam[1]) * n[1] + (c[2] - cam[2]) * n[2];
          if (v >= 0) return;
          const sp = poly(pts); if (!sp) return;
          path(sp, true); g.fillStyle = rgba(TILE, a); g.fill();
          g.lineWidth = lw * 0.8; g.strokeStyle = rgba(col, alpha * a); g.stroke();
          if (floors && n[1] === 0) {
            g.lineWidth = lw * 0.5; g.strokeStyle = rgba(col, alpha * 0.35 * a);
            for (let y = y0 + floors; y < y1 - 4; y += floors) {
              const q = n[2] ? [[x0 + 2, y, pts[0][2]], [x1 - 2, y, pts[0][2]]] : [[pts[0][0], y, z0 + 2], [pts[0][0], y, z1 - 2]];
              seg(q[0], q[1]);
            }
          }
        });
      };
      g.lineCap = 'round'; g.lineJoin = 'round';
      /* sky: the host giant, banded */
      const gx0 = W * 0.18, gy0 = H * 0.05, gr = W * 0.42;
      g.lineWidth = lw * 0.7; g.strokeStyle = rgba(ink, 0.3 * a); g.setLineDash([lw * 1.5, lw * 4]);
      g.beginPath(); g.arc(gx0, gy0, gr, 0, TAU); g.stroke(); g.setLineDash([]);
      for (let i = -3; i <= 3; i++) { const yy = gy0 + i * gr / 4, hw = Math.sqrt(Math.max(0, gr * gr - (yy - gy0) ** 2)); g.beginPath(); g.moveTo(gx0 - hw, yy); g.quadraticCurveTo(gx0, yy + gr * 0.06, gx0 + hw, yy); g.strokeStyle = rgba(ink, 0.12 * a); g.stroke(); }
      /* horizon (curved) and ground lines far below */
      g.lineWidth = lw * 0.8; g.strokeStyle = rgba(ink, 0.45 * a); g.beginPath();
      for (let k = -1.2; k <= 2.6; k += 0.1) { const d = [Math.cos(k + yaw - 1), 0, Math.sin(k + yaw - 1)], dist = 60000, drop = dist * dist / (2 * 318000);
        const sp = S(C([cam[0] + d[0] * dist, -drop, cam[2] + d[2] * dist])); k === -1.2 ? g.moveTo(sp[0], sp[1]) : g.lineTo(sp[0], sp[1]); }
      g.stroke();
      g.strokeStyle = rgba(ink, 0.14 * a); g.setLineDash([lw * 2, lw * 5]);
      [250, 700, 1600].forEach(z => seg([s - 400, 0, z], [s + 9000, 0, z]));
      g.setLineDash([]);
      /* the city: one cell every 45 m along the line, towers on the far side and a few on the near side */
      const items = [];
      const i0 = Math.floor((s - 500) / 45), i1 = Math.floor((s + 4200) / 45);
      for (let i = i0; i <= i1; i++) {
        const R = cell(i), x = i * 45;
        if (R() < 0.6) { const z = 110 + Math.pow(R(), 1.4) * 1700, w = 26 + R() * 44, d = 26 + R() * 44, h = [150, 260, 380, 470, 560, 700][Math.floor(R() * 6)] + R() * 60;
          items.push({ x0: x, x1: x + w, z0: z, z1: z + d, h, fl: 18 }); }
        if (R() < 0.07) { const z = -420 - R() * 500, w = 24 + R() * 30; items.push({ x0: x, x1: x + w, z0: z, z1: z + w, h: 300 + R() * 260, fl: 0 }); }
      }
      /* HQ every 6 km: the Spire on the far side and a gate frame over the track */
      const hq = Math.round(s / 6000) * 6000 + 1500;
      if (hq > s - 900 && hq < s + 5000) {
        items.push({ x0: hq, x1: hq + 380, z0: 90, z1: 560, h: 1500, fl: 60, hq: true });
        items.push({ x0: hq + 120, x1: hq + 150, z0: -30, z1: 90, h: 492, y0: 452, hq: true });
        items.push({ x0: hq + 120, x1: hq + 150, z0: -44, z1: -30, h: 492, hq: true });
      }
      items.forEach(o => { const c = C([(o.x0 + o.x1) / 2, (o.h) / 2, (o.z0 + o.z1) / 2]); o.d = c[2]; });
      items.sort((p, q) => q.d - p.d);
      const drawItem = o => { if (o.d < -200) return; box(o.x0, o.x1, o.y0 || 0, o.h, o.z0, o.z1, o.hq ? acc : ink, o.hq ? 1 : fog(o.d), o.fl); };
      /* far side first, then the track and train, then anything on the near side */
      items.filter(o => o.z0 > 0).forEach(drawItem);
      /* pylons and deck */
      g.lineWidth = lw; g.strokeStyle = rgba(ink, 0.6 * a);
      for (let x = Math.floor((s - 300) / 90) * 90; x < s + 3600; x += 90) { seg([x, 412, 0], [x, 0, 0]); }
      box(s - 1200, s + 7000, 412, 420, -6.5, 6.5, ink, 0.8, 0);
      g.strokeStyle = rgba(acc, 0.9 * a); g.lineWidth = lw * 1.2; seg([s - 1200, 420.4, -2], [s + 7000, 420.4, -2]); seg([s - 1200, 420.4, 2], [s + 7000, 420.4, 2]);
      /* the train: 3.6 km, window side to us, head chamfered */
      const T0 = s - 3600, T1 = s, y0 = 421, y1 = 427.2, z0 = -5;
      const side = poly([[T0, y0, z0], [T1 - 9, y0, z0], [T1, y0 + 1.4, z0 + 1], [T1, y0 + 2.6, z0 + 1], [T1 - 14, y1, z0], [T0, y1, z0]]);
      const top = poly([[T0, y1, z0], [T1 - 14, y1, z0], [T1 - 14, y1, -z0], [T0, y1, -z0]]);
      if (top) { path(top, true); g.fillStyle = rgba(TILE, a); g.fill(); g.fillStyle = rgba(acc, 0.12 * a); g.fill(); g.lineWidth = lw; g.strokeStyle = rgba(acc, a); g.stroke(); }
      if (side) { path(side, true); g.fillStyle = rgba(TILE, a); g.fill(); g.lineWidth = lw * 1.4; g.strokeStyle = rgba(ink, a); g.stroke(); }
      g.lineWidth = lw * 1.6; g.strokeStyle = rgba(acc, a); seg([T0, y0 + 0.7, z0 - 0.05], [T1 - 8, y0 + 0.7, z0 - 0.05]);
      /* window bays (4 m on 6.4 m) and car seams near the camera */
      g.lineWidth = lw * 0.8;
      for (let x = T1 - 22; x > Math.max(T0, s - 420); x -= 6.4) {
        const wq = poly([[x, 422.6, z0 - 0.05], [x + 4, 422.6, z0 - 0.05], [x + 4, 425.6, z0 - 0.05], [x, 425.6, z0 - 0.05]]);
        if (wq) { path(wq, true); g.fillStyle = rgba(ink, 0.16 * a); g.fill(); g.strokeStyle = rgba(ink, 0.85 * a); g.stroke(); }
      }
      g.strokeStyle = rgba(ink, 0.5 * a);
      for (let x = T1 - 18; x > Math.max(T0, s - 1500); x -= 26) seg([x, y0, z0 - 0.05], [x, y1, z0 - 0.05]);
      /* head light */
      const hl = poly([[T1 - 1, y0 + 1.8, z0 + 0.9], [T1, y0 + 1.8, z0 + 1], [T1, y0 + 2.2, z0 + 1]]);
      if (hl) { g.fillStyle = rgba(ink, a); g.beginPath(); g.arc(hl[1][0], hl[1][1], lw * 2.2, 0, TAU); g.fill(); }
      items.filter(o => o.z0 <= 0).forEach(drawItem);
      /* speed streaks */
      g.strokeStyle = rgba(ink, 0.18 * a); g.lineWidth = lw * 0.6;
      for (let i = 0; i < 6; i++) { const R = cell(Math.floor(s / 30) + i * 7), yy = H * (0.15 + R() * 0.7), xx = (1 - ((s / 30 + i * 0.37) % 1)) * W * 1.4 - W * 0.2; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + W * 0.18, yy); g.stroke(); }
    }

    function draw(now) {
      size(); readColours(now);
      const W = canvas.width, H = canvas.height; if (!W || !H) return;
      const dt = st.last ? Math.min(64, now - st.last) : 16; st.last = now;
      const quiet = still.matches;
      if (quiet) { st.build = st.buildTo; st.hover = st.hoverTo; }
      else { st.build = step(st.build, st.buildTo, dt); st.hover = step(st.hover, st.hoverTo, dt); }
      st.zoom = quiet ? st.hoverTo : (st.zoom < st.hoverTo ? Math.min(st.hoverTo, st.zoom + dt / 1300) : Math.max(st.hoverTo, st.zoom - dt / 900));
      if (!quiet) { spin += SPIN * dt / 1000; run += RUN * (1 + 1.2 * st.hover) * dt / 1000; if (st.zoom > 0) CH.s += 125 * dt / 1000; }
      const lapF = ((run % TAU) + TAU) % TAU / TAU, lap = Math.floor(run / TAU);
      if (lap !== lastLap) { cycle += lap - lastLap; lastLap = lap; }

      /* scene into the buffer */
      bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, W, H);
      const zz = st.zoom, sm = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
      const ez = zz * zz * zz, ga = 1 - sm(0.5, 0.82, zz), ca = sm(0.55, 0.95, zz);
      let s = { hp: [0, 0, -1], lw: 1 };
      if (ga > 0.001) {
        /* the globe; while zooming it scales up around the train's head */
        const fx = lastHp ? lastHp[0] : W / 2, fy = lastHp ? lastHp[1] : H / 2, k = 1 + 9 * ez;
        bx.save(); bx.translate(W / 2 + (fx - W / 2) * (1 - ez), H / 2 + (fy - H / 2) * (1 - ez)); bx.scale(k, k); bx.translate(-fx, -fy);
        s = scene(bx, W, H, ga); bx.restore();
        if (zz < 0.02) lastHp = s.hp[2] >= 0 ? [s.hp[0], s.hp[1]] : [W / 2, H / 2];
      }
      if (ca > 0.001) { bx.save(); bx.globalAlpha = 1; chase(bx, W, H, ca, sm(0.55, 1, zz)); bx.restore(); }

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
        if (zz > 0.6) { bx.fillStyle = rgba(acc, a); bx.fillText('ARCHIVE TRAIN \u00B7 250 km/h', W * 0.09, H * 0.13 + fs * 2.5); }
        else if (s.hp[2] >= 0 && zz < 0.15) {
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
