/* フルティガ / FRUTIGER INDUSTRIES: a fictional megacorporation, the main corporation of the archive's moon. Original brand, signage, posters, stencils and grime,
   painted procedurally into one 2048² atlas that the corridor's decal layer samples.
   KoyoTex.build() -> { canvas, R: { name: [x, y, w, h] } }   (pixel rects; the caller turns them into UVs) */
(function () {
'use strict';
const INK = '#060606', PAPER = '#ECEAE3', BRAND = '#FF7A1A', BRAND2 = '#9E4410', SAFE = '#D9362B', ACID = '#D4FF2A', GREY = '#8E8D86', STEEL = '#9A988F';
const JP = '"Noto Sans JP", sans-serif', MONO = '"M PLUS 1 Code", "Noto Sans JP", monospace', DISP = 'Tektur, "Noto Sans JP", sans-serif';
const R = {
  logoWide: [0, 0, 2048, 256],
  bannerA: [0, 256, 1024, 128], bannerB: [1024, 256, 1024, 128],
  pMemory: [0, 384, 512, 768], pCryo: [512, 384, 512, 768], pCapsule: [1024, 384, 512, 768], pForever: [1536, 384, 512, 768],
  vban0: [0, 1152, 256, 768], vban1: [256, 1152, 256, 768],
  plaque: [512, 1152, 512, 512], notice: [512, 1664, 512, 256],
  mark: [1024, 1152, 256, 256], cryo: [1280, 1152, 256, 256], volt: [1536, 1152, 256, 256], arrow: [1792, 1152, 256, 256],
  streak: [1024, 1408, 256, 512], splat: [1280, 1408, 256, 256], badge: [1536, 1408, 256, 128], tag: [1536, 1536, 256, 128],
  exit: [1792, 1408, 256, 256], fire: [1280, 1664, 256, 256], vent: [1536, 1664, 256, 128], ln2: [1536, 1792, 256, 128], gauge: [1792, 1664, 256, 256],
  digits: [0, 1920, 640, 128], bay: [640, 1920, 256, 128], walk: [896, 1920, 768, 128], hazF: [1664, 1920, 384, 128] };

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function noiseCanvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n);
  for (let i = 0; i < d.data.length; i += 4) { const v = rnd() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return c; }

function build() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 2048; const c = cv.getContext('2d');
  const NZ = noiseCanvas(256);
  // alpha noise, blotchy: random dots plus a few soft clouds, used to eat paint away
  const NA = document.createElement('canvas'); NA.width = NA.height = 256; { const x = NA.getContext('2d');
    for (let i = 0; i < 40; i++) { const g = x.createRadialGradient(rnd() * 256, rnd() * 256, 0, rnd() * 256, rnd() * 256, 20 + rnd() * 60); g.addColorStop(0, 'rgba(0,0,0,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); }
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(0,0,0,${rnd()})`; x.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 2.5, 1 + rnd() * 2.5); } }
  const clip = (r, f) => { const [x, y, w, h] = r; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); f(w, h); c.restore(); };
  const font = (s, f) => { c.font = s + ' ' + f; };
  const txt = (t, x, y, col, f, al = 'left', bl = 'alphabetic') => { if (f) c.font = f; c.fillStyle = col; c.textAlign = al; c.textBaseline = bl; c.fillText(t, x, y); };
  const vtxt = (t, x, y, size, col, f = JP, gap = 1.02) => { c.font = `700 ${size}px ${f}`; c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'top'; [...t].forEach((ch, i) => c.fillText(ch, x, y + i * size * gap)); };
  const bar = (x, y, w, h, col, s) => { let r = s; c.fillStyle = col; for (let i = 0; i < w;) { r = (r * 9301 + 49297) % 233280; const bw = 1 + (r % 4) * 1.4; if ((r >> 3) & 1) c.fillRect(x + i, y, bw, h); i += bw + 1.6; } };
  const stripes = (x, y, w, h, a, b, p = 28) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = a; c.fillRect(x, y, w, h); c.fillStyle = b;
    for (let i = -h; i < w + h; i += p * 2) { c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + p, y + h); c.lineTo(x + i + p + h, y); c.lineTo(x + i + h, y); c.fill(); } c.restore(); };
  // emblem: the フルティガ / FRUTIGER mark (concept A4). A ring (the moon) holds an F; the F's middle bar breaks out through the ring on both
  // sides as one straight rail with tie notches. Optional cut-corner plate behind it. bg must match what is underneath
  // (or be transparent, then the gaps are cut out of the alpha).
  function emblem(cx, cy, r, fg, bg, frame = true, rail = BRAND) {
    c.save(); c.translate(cx, cy);
    const clear = bg === 'rgba(0,0,0,0)', cut = (x, y, w, h) => { if (clear) { c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fillRect(x, y, w, h); c.restore(); } else { c.fillStyle = bg; c.fillRect(x, y, w, h); } };
    let ext;
    if (frame) { const k = r * .3; c.fillStyle = fg; c.beginPath(); c.moveTo(-r + k, -r); c.lineTo(r - k, -r); c.lineTo(r, -r + k); c.lineTo(r, r - k); c.lineTo(r - k, r); c.lineTo(-r + k, r); c.lineTo(-r, r - k); c.lineTo(-r, -r + k); c.closePath(); c.fill();
      c.fillStyle = bg; const r2 = r * .86, k2 = k * .86; c.beginPath(); c.moveTo(-r2 + k2, -r2); c.lineTo(r2 - k2, -r2); c.lineTo(r2, -r2 + k2); c.lineTo(r2, r2 - k2); c.lineTo(r2 - k2, r2); c.lineTo(-r2 + k2, r2); c.lineTo(-r2, r2 - k2); c.lineTo(-r2, -r2 + k2); c.closePath(); c.fill(); ext = r2; }
    const s = r * (frame ? .72 : 1) / 100; if (!frame) ext = 140 * s;
    c.strokeStyle = fg; c.lineWidth = 20 * s; c.beginPath(); c.arc(0, 0, 74 * s, 0, Math.PI * 2); c.stroke();
    c.fillStyle = fg; c.fillRect(-34 * s, -50 * s, 18 * s, 66 * s); c.fillRect(-34 * s, -50 * s, 68 * s, 18 * s);
    cut(-ext, -9 * s, ext * 2, 32 * s);
    c.fillStyle = rail; c.fillRect(-ext, -2 * s, ext * 2, 18 * s);
    for (let x = 101 * s; x + 5 * s < ext; x += 14 * s) { cut(x, 4 * s, 5 * s, 6 * s); cut(-x - 5 * s, 4 * s, 5 * s, 6 * s); }
    c.restore();
  }
  // wear: noise-masked scratches, stains, a torn corner
  function weather(w, h, amt = 1, tear = true) {
    c.save(); c.globalCompositeOperation = 'multiply'; c.globalAlpha = .28 * amt;
    for (let i = 0; i < 3; i++) { const g = c.createRadialGradient(rnd() * w, rnd() * h, 0, rnd() * w, rnd() * h, w * (.3 + rnd() * .5)); g.addColorStop(0, '#5A3E26'); g.addColorStop(1, 'rgba(90,62,38,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    c.globalAlpha = .22 * amt; c.drawImage(NZ, 0, 0, w, h);
    c.globalCompositeOperation = 'screen'; c.globalAlpha = .18 * amt; c.strokeStyle = PAPER; c.lineWidth = 1;
    for (let i = 0; i < 14 * amt; i++) { const x = rnd() * w, y = rnd() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd() - .5) * 120, y + (rnd() - .5) * 40); c.stroke(); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = .12 * amt; c.fillStyle = INK;
    for (let y = 0; y < h; y += h / 3) c.fillRect(0, y, w, 2);
    c.restore();
    if (tear) { c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); const tx = w * (.7 + rnd() * .2); c.moveTo(tx, 0); for (let i = 0; i < 6; i++) c.lineTo(tx + (w - tx) * i / 5 + (rnd() - .5) * 12, (h * .14) * (1 - i / 5) + rnd() * 10); c.lineTo(w, 0); c.fill(); c.restore(); }
  }
  // stencil spray: eat the paint with noise so it reads as sprayed through a stencil
  function spray(w, h, k = .45) { c.save(); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = k; for (let i = 0; i < 2; i++) c.drawImage(NA, rnd() * -120, rnd() * -120, w + 240, h + 240); c.restore(); }
  const dots = (x, y, w, h, col, s0 = 2, s1 = 7, step = 14) => { c.fillStyle = col; for (let j = 0; j * step < h; j++) for (let i = 0; i * step < w; i++) { const r = s0 + (s1 - s0) * (j * step / h); c.beginPath(); c.arc(x + i * step + (j % 2) * step / 2, y + j * step, r / 2, 0, 7); c.fill(); } };

  // the A4 lockup rail: the mark's rail carried on under the whole name, with tie notches all the way
  function railLine(x0, x1, cy, k, bg, col, from) {
    c.fillStyle = bg; c.fillRect(x0, cy - 9 * k, x1 - x0, 32 * k); c.fillStyle = col; c.fillRect(x0, cy - 2 * k, x1 - x0, 18 * k);
    c.fillStyle = bg; for (let x = from; x + 5 * k < x1; x += 14 * k) c.fillRect(x, cy + 4 * k, 5 * k, 6 * k);
  }
  /* ---------- wordmark, wide (lobby mural): A4 lockup ---------- */
  clip(R.logoWide, (w, h) => {
    c.fillStyle = INK; c.fillRect(0, 0, w, h);
    const k = 1.1, cx = 150, cy = 128;
    emblem(cx, cy, 110, PAPER, INK, false, BRAND); railLine(cx + 100 * k, w, cy, k, INK, BRAND, cx + 101 * k);
    txt('FRUTIGER', 300, 104, PAPER, `800 100px ${DISP}`);
    txt('フルティガ', 302, 238, PAPER, `700 72px ${JP}`); txt('INDUSTRIES', 690, 232, GREY, `800 44px ${DISP}`);
    txt('ARCHIVAL SYSTEMS DIVISION · 記録保存部 · CRYO DECK 01', 1200, 100, GREY, `600 24px ${MONO}`);
    bar(1200, 172, 800, 44, '#45443F', 31);
    weather(w, h, .8, false);
  });
  /* ---------- livery banners ---------- */
  clip(R.bannerA, (w, h) => {
    c.fillStyle = BRAND; c.fillRect(0, 0, w, h);
    const k = .44, cx = 60, cy = 64;
    emblem(cx, cy, 44, INK, BRAND, false, INK); railLine(cx + 100 * k, w, cy, k, BRAND, INK, cx + 101 * k);
    txt('FRUTIGER', 128, 52, INK, `800 40px ${DISP}`);
    txt('フルティガ', 130, 110, INK, `700 30px ${JP}`); txt('INDUSTRIES', 290, 106, INK, `800 22px ${DISP}`);
    txt('記録保存部 · DATA PERMANENCE', 560, 50, INK, `800 24px ${DISP}`);
    txt('MEMORY IS INFRASTRUCTURE · 記憶は基盤である', 560, 106, BRAND2, `600 18px ${MONO}`);
    weather(w, h, .6, false);
  });
  clip(R.bannerB, (w, h) => {
    stripes(0, 0, w, h, INK, '#C9A400', 30); c.fillStyle = INK; c.fillRect(80, 16, w - 160, h - 32);
    txt('立入禁止', 108, 92, '#E8C21C', `700 64px ${JP}`);
    txt('RESTRICTED · FRUTIGER STAFF ONLY', 400, 62, PAPER, `800 28px ${DISP}`);
    txt('AUTH LEVEL 4 · VIOLATORS WILL BE REPROCESSED', 402, 96, GREY, `600 20px ${MONO}`);
    weather(w, h, .7, false);
  });
  /* ---------- posters ---------- */
  clip(R.pMemory, (w, h) => {           // propaganda: sunburst + mark
    c.fillStyle = BRAND; c.fillRect(0, 0, w, h);
    c.save(); c.translate(w / 2, 300); c.fillStyle = '#E8661A'; for (let i = 0; i < 24; i++) { c.rotate(Math.PI / 12); c.beginPath(); c.moveTo(0, 0); c.lineTo(-40, -700); c.lineTo(40, -700); c.fill(); } c.restore();
    c.fillStyle = PAPER; c.beginPath(); c.arc(w / 2, 300, 150, 0, 7); c.fill(); emblem(w / 2, 300, 112, INK, PAPER, false, BRAND);
    c.fillStyle = INK; c.fillRect(0, 500, w, h - 500);
    txt('記憶は', 32, 590, PAPER, `700 76px ${JP}`); txt('基盤である', 32, 676, PAPER, `700 76px ${JP}`);
    txt('MEMORY IS INFRASTRUCTURE.', 34, 718, BRAND, `800 30px ${DISP}`);
    txt('フルティガ · FRUTIGER INDUSTRIES', 34, 750, GREY, `600 18px ${MONO}`); bar(380, 734, 120, 20, GREY, 5);
    txt('No.0417', 24, 40, INK, `800 26px ${DISP}`);
    weather(w, h, 1);
  });
  clip(R.pCryo, (w, h) => {             // safety: cryogenic zone
    c.fillStyle = PAPER; c.fillRect(0, 0, w, h); c.fillStyle = BRAND; c.fillRect(0, 0, w, 120);
    txt('注意', 28, 92, PAPER, `700 80px ${JP}`); txt('CAUTION', 220, 74, PAPER, `800 44px ${DISP}`); txt('CRYOGENIC ZONE · −196°C', 222, 104, '#FFE6D2', `600 18px ${MONO}`);
    c.save(); c.translate(w / 2, 330); c.fillStyle = INK; c.beginPath(); c.moveTo(0, -170); c.lineTo(180, 150); c.lineTo(-180, 150); c.closePath(); c.fill();
    c.fillStyle = PAPER; c.beginPath(); c.moveTo(0, -126); c.lineTo(142, 124); c.lineTo(-142, 124); c.closePath(); c.fill();
    c.strokeStyle = INK; c.lineWidth = 12; c.lineCap = 'square'; for (let i = 0; i < 3; i++) { c.save(); c.translate(0, 40); c.rotate(i * Math.PI / 3); c.beginPath(); c.moveTo(0, -70); c.lineTo(0, 70);
      for (const s of [-1, 1]) { c.moveTo(0, s * 40); c.lineTo(22, s * 62); c.moveTo(0, s * 40); c.lineTo(-22, s * 62); } c.stroke(); c.restore(); } c.restore();
    txt('冷凍区域', w / 2, 560, INK, `700 64px ${JP}`, 'center');
    ['01 · 防護手袋を着用すること  WEAR CRYO GLOVES', '02 · カプセルを素手で開けないこと  NO BARE HANDS', '03 · 霜の付いた区画は報告せよ  REPORT FROSTED BAYS'].forEach((t, i) => txt(t, 28, 618 + i * 30, '#3A3936', `600 16px ${MONO}`));
    stripes(0, h - 44, w, 44, INK, '#C9A400', 22);
    weather(w, h, .9);
  });
  clip(R.pCapsule, (w, h) => {          // product sheet: capsule cutaway
    c.fillStyle = '#0B0C0B'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(236,234,227,.07)'; c.lineWidth = 1; for (let i = 0; i < w; i += 24) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } for (let i = 0; i < h; i += 24) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
    txt('FT-7', 28, 82, PAPER, `800 76px ${DISP}`); txt('長期保存カプセル', 30, 120, BRAND, `700 30px ${JP}`);
    c.strokeStyle = PAPER; c.lineWidth = 4; const cx = 250, top = 170, bw = 150, bh = 380;
    c.beginPath(); c.moveTo(cx - bw / 2, top + bh); c.lineTo(cx - bw / 2, top + bw / 2); c.arc(cx, top + bw / 2, bw / 2, Math.PI, 0); c.lineTo(cx + bw / 2, top + bh); c.closePath(); c.stroke();
    c.lineWidth = 2; c.beginPath(); c.moveTo(cx - bw / 2 + 18, top + bh - 30); c.lineTo(cx - bw / 2 + 18, top + bw / 2 + 4); c.arc(cx, top + bw / 2 + 4, bw / 2 - 18, Math.PI, 0); c.lineTo(cx + bw / 2 - 18, top + bh - 30); c.closePath(); c.stroke();
    txt('字', cx, top + 250, BRAND, `700 110px ${JP}`, 'center'); c.fillStyle = PAPER; c.fillRect(cx - 95, top + bh, 190, 26);
    c.strokeStyle = GREY; c.lineWidth = 1.5; const call = (x0, y0, x1, y1, t) => { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y0); c.lineTo(x1, y1); c.stroke(); c.fillStyle = ACID; c.fillRect(x0 - 3, y0 - 3, 6, 6); txt(t, x1 + (x1 > cx ? 8 : -8), y1 + 6, PAPER, `600 15px ${MONO}`, x1 > cx ? 'left' : 'right'); };
    call(cx + 60, top + 60, 360, 210, '−196°C LN₂ JACKET'); call(cx + 50, top + 250, 360, 330, 'GLYPH CORE'); call(cx - 70, top + 360, 120, 470, 'SEAL RING'); call(cx - 60, top + 120, 120, 250, 'FROST GLASS');
    c.strokeStyle = PAPER; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - bw / 2, top + bh + 50); c.lineTo(cx + bw / 2, top + bh + 50); c.stroke(); txt('1,320 mm', cx, top + bh + 44, GREY, `600 14px ${MONO}`, 'center');
    txt('10,000 YR RETENTION · 一万年保証', 30, 660, PAPER, `800 22px ${DISP}`);
    txt('フルティガ 低温技術部 / FRUTIGER CRYOTECH', 30, 690, GREY, `600 15px ${MONO}`); bar(30, 706, 452, 30, '#45443F', 77);
    c.fillStyle = BRAND; c.fillRect(w - 110, 26, 84, 28); txt('NEW', w - 68, 47, INK, `800 20px ${DISP}`, 'center');
    weather(w, h, .8);
  });
  clip(R.pForever, (w, h) => {          // illustration: receding arches, one-point perspective
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2A1608'); g.addColorStop(1, '#0B0805'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    const vx = w / 2, vy = 300;
    for (let i = 0; i <= 14; i++) { const s = Math.pow(.78, i), aw = 420 * s, ah = 560 * s, y0 = vy + 260 * s;
      c.fillStyle = i % 2 ? '#8A3C10' : BRAND; c.beginPath(); c.moveTo(vx - aw / 2, y0); c.lineTo(vx - aw / 2, y0 - ah + aw / 2); c.arc(vx, y0 - ah + aw / 2, aw / 2, Math.PI, 0); c.lineTo(vx + aw / 2, y0); c.closePath(); c.fill();
      c.fillStyle = '#120A06'; const iw = aw * .84; c.beginPath(); c.moveTo(vx - iw / 2, y0); c.lineTo(vx - iw / 2, y0 - ah * .92 + iw / 2); c.arc(vx, y0 - ah * .92 + iw / 2, iw / 2, Math.PI, 0); c.lineTo(vx + iw / 2, y0); c.closePath(); c.fill(); }
    c.fillStyle = PAPER; c.beginPath(); c.arc(vx, vy + 40, 18, 0, 7); c.fill();
    c.strokeStyle = 'rgba(236,234,227,.35)'; c.lineWidth = 1.5; for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(vx, vy + 260 * Math.pow(.78, 14)); c.lineTo(vx + i * 80, h); c.stroke(); }
    dots(0, 520, w, 120, 'rgba(6,6,6,.55)', 1, 9, 12);
    c.fillStyle = INK; c.fillRect(0, 600, w, h - 600);
    txt('あなたの記憶を、', 30, 652, PAPER, `700 34px ${JP}`); txt('永遠に。', 30, 700, BRAND, `700 46px ${JP}`);
    txt('YOUR MEMORY, FOREVER.', 30, 735, GREY, `800 18px ${DISP}`); emblem(w - 60, 690, 34, PAPER, INK, true);
    weather(w, h, 1);
  });
  /* ---------- vertical cloth banners ---------- */
  clip(R.vban0, (w, h) => {
    c.fillStyle = BRAND; c.fillRect(0, 0, w, h); emblem(w / 2, 110, 80, INK, BRAND, false, PAPER);
    vtxt('フルティガ', w / 2, 220, 84, INK); c.fillStyle = INK; c.fillRect(30, 680, w - 60, 4); txt('FRUTIGER', w / 2, 726, INK, `800 32px ${DISP}`, 'center');
    c.globalAlpha = .18; for (let x = 0; x < w; x += 32) { c.fillStyle = x % 64 ? '#000' : '#fff'; c.fillRect(x, 0, 16, h); } c.globalAlpha = 1;
    weather(w, h, .8, false);
  });
  clip(R.vban1, (w, h) => {
    c.fillStyle = INK; c.fillRect(0, 0, w, h); c.fillStyle = BRAND; c.fillRect(0, 0, w, 60); txt('記録', w / 2, 46, INK, `700 40px ${JP}`, 'center');
    vtxt('記録保存部', w / 2, 100, 96, PAPER); stripes(0, 610, w, 40, INK, BRAND, 16);
    txt('ARCHIVAL', w / 2, 694, PAPER, `800 30px ${DISP}`, 'center'); txt('SYSTEMS DIV.', w / 2, 726, GREY, `600 16px ${MONO}`, 'center'); bar(30, 740, w - 60, 18, GREY, 12);
    weather(w, h, .8, false);
  });
  /* ---------- brushed metal plaque ---------- */
  clip(R.plaque, (w, h) => {
    const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#8F8D86'); g.addColorStop(.5, '#C7C4BB'); g.addColorStop(1, '#6E6C66'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.globalAlpha = .25; for (let y = 0; y < h; y += 2) { c.fillStyle = rnd() < .5 ? '#fff' : '#000'; c.fillRect(0, y, w, 1); } c.globalAlpha = 1;
    c.strokeStyle = '#3A3936'; c.lineWidth = 6; c.strokeRect(14, 14, w - 28, h - 28);
    for (const [x, y] of [[34, 34], [w - 34, 34], [34, h - 34], [w - 34, h - 34]]) { c.fillStyle = '#4A4944'; c.beginPath(); c.arc(x, y, 10, 0, 7); c.fill(); c.strokeStyle = '#2A2926'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 6, y); c.lineTo(x + 6, y); c.stroke(); }
    emblem(w / 2, 200, 120, '#2A2926', '#B9B6AD', true, BRAND2);
    txt('フルティガ株式会社', w / 2, 390, '#1A1918', `700 50px ${JP}`, 'center'); txt('FRUTIGER INDUSTRIES CO.', w / 2, 432, '#2A2926', `800 30px ${DISP}`, 'center');
    txt('EST. 2031 · 月面本社 · LUNAR HQ', w / 2, 466, '#3A3936', `600 17px ${MONO}`, 'center');
    weather(w, h, .5, false);
  });
  /* ---------- notice (lore) ---------- */
  clip(R.notice, (w, h) => {
    c.fillStyle = PAPER; c.fillRect(0, 0, w, h); c.fillStyle = INK; c.fillRect(0, 0, w, 44); txt('業務連絡 · NOTICE 2141-0311', 14, 31, PAPER, `800 22px ${DISP}`);
    ['Archive Deck 01 is decommissioned.', 'All personnel relocate to Deck 07.', 'Capsules remain in stasis. Do not', 'wake any glyph without clearance.', 'One maintenance unit stays behind.'].forEach((t, i) => txt(t, 16, 76 + i * 26, '#1A1918', `600 17px ${MONO}`));
    emblem(w - 54, 200, 36, INK, PAPER, true, BRAND); c.fillStyle = BRAND; c.globalAlpha = .75; c.beginPath(); c.arc(w - 130, 206, 30, 0, 7); c.fill(); c.globalAlpha = 1; txt('済', w - 130, 218, PAPER, `700 34px ${JP}`, 'center');
    weather(w, h, .9);
  });
  /* ---------- small decals (alpha) ---------- */
  clip(R.mark, (w, h) => { emblem(w / 2, h / 2 - 22, 88, PAPER, 'rgba(0,0,0,0)', false, PAPER); txt('フルティガ', w / 2, h - 16, PAPER, `700 40px ${JP}`, 'center'); spray(w, h, .5); });
  clip(R.cryo, (w, h) => { c.save(); c.translate(w / 2, h / 2); c.rotate(Math.PI / 4); c.fillStyle = PAPER; c.fillRect(-84, -84, 168, 168); c.fillStyle = '#2A6E8F'; c.fillRect(-74, -74, 148, 148); c.restore();
    txt('LN₂', w / 2, h / 2 - 4, PAPER, `800 46px ${DISP}`, 'center'); txt('液体窒素', w / 2, h / 2 + 34, PAPER, `700 22px ${JP}`, 'center'); weather(w, h, .5, false); });
  clip(R.volt, (w, h) => { c.fillStyle = '#E8C21C'; c.beginPath(); c.moveTo(w / 2, 22); c.lineTo(w - 18, h - 30); c.lineTo(18, h - 30); c.closePath(); c.fill(); c.strokeStyle = INK; c.lineWidth = 10; c.stroke();
    c.fillStyle = INK; c.beginPath(); c.moveTo(138, 80); c.lineTo(96, 150); c.lineTo(128, 150); c.lineTo(112, 206); c.lineTo(166, 126); c.lineTo(134, 126); c.lineTo(150, 80); c.closePath(); c.fill(); weather(w, h, .6, false); });
  clip(R.arrow, (w, h) => { c.fillStyle = PAPER; c.beginPath(); c.moveTo(20, 90); c.lineTo(150, 90); c.lineTo(150, 50); c.lineTo(236, 120); c.lineTo(150, 190); c.lineTo(150, 150); c.lineTo(20, 150); c.closePath(); c.fill();
    txt('保管庫', 30, 236, PAPER, `700 34px ${JP}`); txt('ARCHIVE', 140, 236, PAPER, `800 26px ${DISP}`); spray(w, h, .55); });
  clip(R.streak, (w, h) => { for (let i = 0; i < 9; i++) { const x = 30 + rnd() * (w - 60), len = h * (.4 + rnd() * .6), wd = 4 + rnd() * 16, g = c.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, 'rgba(70,44,24,.85)'); g.addColorStop(1, 'rgba(70,44,24,0)'); c.fillStyle = g; c.fillRect(x, 0, wd, len); } c.fillStyle = 'rgba(52,34,20,.8)'; c.fillRect(0, 0, w, 10); spray(w, h, .3); });
  clip(R.splat, (w, h) => { for (let i = 0; i < 26; i++) { const r = 4 + rnd() * 46, a = rnd() * 7, d = rnd() * 70; c.fillStyle = `rgba(${30 + rnd() * 30},${22 + rnd() * 16},${14 + rnd() * 10},${.45 + rnd() * .4})`; c.beginPath(); c.arc(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, r, 0, 7); c.fill(); } spray(w, h, .35); });
  clip(R.badge, (w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#B9B6AD'); g.addColorStop(1, '#77756F'); c.fillStyle = g; c.fillRect(4, 4, w - 8, h - 8);
    c.fillStyle = BRAND; c.fillRect(4, 4, 70, h - 8); emblem(39, h / 2, 26, INK, BRAND, false, INK); txt('FT-7', 88, 60, INK, `800 44px ${DISP}`); txt('フルティガ CRYOTECH', 90, 94, '#2A2926', `600 14px ${MONO}`); bar(90, 102, 150, 14, '#3A3936', 9); });
  clip(R.tag, (w, h) => { c.fillStyle = PAPER; c.fillRect(6, 10, w - 12, h - 20); bar(18, 22, w - 36, 54, INK, 41); txt('FT-ARCH-01 · 記録', 18, 104, INK, `600 16px ${MONO}`); weather(w, h, .5, false); });
  clip(R.exit, (w, h) => { c.fillStyle = '#1E9A55'; c.fillRect(10, 30, w - 20, h - 60); c.fillStyle = PAPER; c.fillRect(150, 52, 70, 120); c.fillStyle = '#1E9A55'; c.fillRect(160, 62, 50, 110);
    c.fillStyle = PAPER; c.beginPath(); c.arc(100, 66, 15, 0, 7); c.fill(); c.lineWidth = 14; c.strokeStyle = PAPER; c.lineCap = 'round';
    c.beginPath(); c.moveTo(96, 86); c.lineTo(84, 130); c.lineTo(110, 160); c.moveTo(84, 130); c.lineTo(56, 158); c.moveTo(92, 98); c.lineTo(128, 116); c.moveTo(92, 98); c.lineTo(60, 108); c.stroke();
    txt('非常口 EXIT', w / 2, 206, PAPER, `700 28px ${JP}`, 'center'); weather(w, h, .5, false); });
  clip(R.fire, (w, h) => { c.fillStyle = SAFE; c.fillRect(20, 20, w - 40, h - 40); txt('消火器', w / 2, 120, PAPER, `700 54px ${JP}`, 'center'); txt('FIRE EXT.', w / 2, 170, PAPER, `800 32px ${DISP}`, 'center'); c.fillStyle = PAPER; c.fillRect(40, 196, w - 80, 4); weather(w, h, .6, false); });
  clip(R.vent, (w, h) => { stripes(0, 0, w, h, INK, '#3A3936', 12); c.fillStyle = INK; c.fillRect(12, 20, w - 24, h - 40); txt('換気 VENT 03', w / 2, 76, PAPER, `800 30px ${DISP}`, 'center'); });
  clip(R.ln2, (w, h) => { c.fillStyle = '#2A6E8F'; c.fillRect(0, 10, w, h - 20); txt('LN₂ 液体窒素', 16, 64, PAPER, `800 32px ${DISP}`); txt('−196°C · DO NOT VENT', 18, 98, '#CFE6EE', `600 16px ${MONO}`); });
  clip(R.gauge, (w, h) => { c.fillStyle = '#1A1918'; c.beginPath(); c.arc(w / 2, h / 2, 120, 0, 7); c.fill(); c.fillStyle = PAPER; c.beginPath(); c.arc(w / 2, h / 2, 104, 0, 7); c.fill();
    c.strokeStyle = INK; c.lineWidth = 3; for (let i = 0; i <= 10; i++) { const a = Math.PI * .75 + i * Math.PI * 1.5 / 10; c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 80, h / 2 + Math.sin(a) * 80); c.lineTo(w / 2 + Math.cos(a) * 98, h / 2 + Math.sin(a) * 98); c.stroke(); }
    c.strokeStyle = BRAND; c.lineWidth = 12; c.beginPath(); c.arc(w / 2, h / 2, 90, Math.PI * 1.95, Math.PI * 2.25); c.stroke();
    c.strokeStyle = INK; c.lineWidth = 6; c.beginPath(); c.moveTo(w / 2, h / 2); c.lineTo(w / 2 + Math.cos(2.2) * 84, h / 2 + Math.sin(2.2) * 84); c.stroke(); txt('kPa', w / 2, h / 2 + 52, INK, `800 20px ${DISP}`, 'center'); });
  clip(R.digits, (w, h) => { for (let i = 0; i < 10; i++) txt(String(i), i * 64 + 32, 104, PAPER, `800 84px ${DISP}`, 'center'); spray(w, h, .4); });
  clip(R.bay, (w, h) => { txt('BAY', 6, 104, PAPER, `800 84px ${DISP}`); spray(w, h, .4); });
  clip(R.walk, (w, h) => { c.fillStyle = PAPER; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(450 + i * 80, 20); c.lineTo(490 + i * 80, 64); c.lineTo(450 + i * 80, 108); c.lineTo(470 + i * 80, 108); c.lineTo(510 + i * 80, 64); c.lineTo(470 + i * 80, 20); c.fill(); }
    txt('歩行帯', 20, 98, PAPER, `700 84px ${JP}`); txt('WALKWAY', 290, 92, PAPER, `800 40px ${DISP}`); spray(w, h, .6); });
  clip(R.hazF, (w, h) => { stripes(0, 0, w, h, 'rgba(0,0,0,0)', '#D9B21C', 30); spray(w, h, .55); });
  return { canvas: cv, R };
}
window.KoyoTex = { build };
})();
