/* Kanji Archive: ERRATA FIELD GUIDE (誤字体図鑑). A bestiary of the errata that actually spawn in the purge drill
   (purge.js), drawn live from the same drill sprite sheets. Opened from the board in the lobby workshop, or mounted
   as a whole page (bestiary.html). window.KoyoBestiary = { open(), close(), mount(el), isOpen() } */
(function () {
'use strict';
const COL = { acid: '#D4FF2A', hot: '#FF2E6E', cyan: '#2EE6FF', violet: '#A98BFF', paper: '#ECEAE3', warm: '#FFD88A', ink: '#060606', red: '#FF4A3D' };
// what the drill does with each one (keep in step with purge.js buildRun / ask / wrong)
const LIST = [
  { fam: 'Paper mites', note: 'The common errata. Silverfish of kanji data that crawl out of capsules in packs. A wrong pick splits most of them into a pip mite.' },
  { id: 'shimi', b: 1, jp: '紙魚', en: 'Shimi', sub: 'paper mite', k: '紙', c: COL.acid, when: 'Wave 1 and 3 · any kanji', beat: 'Click it, pick the meaning.', wrong: 'Splits off a pip mite.' },
  { id: 'mame', b: 1, jp: '豆', en: 'Mame', sub: 'pip mite', k: '豆', c: COL.acid, when: 'Wave 1, in a burst of four · also born from splits', beat: 'Small and fast. Click, pick the meaning.', wrong: 'Pips never split, they just keep running.' },
  { id: 'naga', b: 1, jp: '長', en: 'Naga', sub: 'ribbon mite', k: '長', c: COL.acid, when: 'Wave 2 · kanji with both on and kun readings', beat: 'Two steps: the meaning, then one reading.', wrong: 'Splits off a pip mite.' },
  { id: 'shiori', b: 1, jp: '栞', en: 'Shiori', sub: 'bookmark mite', k: '新', c: COL.acid, when: 'Wave 2 · flags a kanji you have never cleared', beat: 'Shown as a new card: pick the meaning.', wrong: 'Splits off a pip mite.' },
  { id: 'haku', b: 1, jp: '箔', en: 'Haku', sub: 'foil mite', k: '金', c: COL.hot, when: 'Wave 2 · the rare one', beat: 'Quick: four seconds to pick the meaning.', wrong: 'Speeds up.' },
  { id: 'haha', b: 1, jp: '母', en: 'Haha', sub: 'brood mite', k: '明', parts: '日月', c: COL.acid, when: 'Wave 3 · two-part kanji', beat: 'Pick the meaning. Its two pods hatch as pip mites carrying the parts.', wrong: 'Splits off a pip mite.' },
  { fam: 'Archive errata', note: 'Bigger things in the archive that the leaking data has woken: hardware, keepsakes and mould. Each has its own trick.' },
  { id: 'reibai', b: 5, jp: '冷媒', en: 'Reibai', sub: 'coolant jelly', k: '雪', c: COL.cyan, when: 'End of wave 1', beat: 'A capsule\'s frosted dome trailing its hoses. Pick the meaning.', wrong: 'Frost spray: it speeds up.' },
  { id: 'daruma', b: 5, jp: '達磨', en: 'Daruma', sub: 'target daruma', k: '勝', c: COL.red, kc: COL.paper, when: 'Wave 2', beat: 'Paint its second eye: pick the meaning.', wrong: 'It rolls right over and at you.' },
  { id: 'jabara', b: 5, jp: '蛇腹', en: 'Jabara', sub: 'bellows duct', k: '運', c: COL.acid, when: 'Wave 2 · kanji with a reading', beat: 'Inches along in surges. Meaning pins the front flange, a reading pins the back.', wrong: 'Speeds up.' },
  { id: 'chochin', b: 5, jp: '提灯', en: 'Chōchin', sub: 'dead lantern', k: '夜', c: COL.hot, kc: '#1a0a10', when: 'End of wave 2', beat: 'A corridor lantern that flickers. Pick the meaning while it is lit.', wrong: 'It goes dark and speeds up.' },
  { id: 'hoshi', b: 5, jp: '胞子', en: 'Hōshi', sub: 'mould bloom', k: '草', c: COL.acid, when: 'Start of wave 3 · never moves', beat: 'Blocks the corridor until you pick the meaning.', wrong: 'A pod pops and spores fog the screen.' },
  { id: 'tengai', b: 5, jp: '天蓋', en: 'Tengai', sub: 'loose lamp', k: '見', c: COL.warm, when: 'Wave 3 · kanji with look-alikes', beat: 'Drag its pool of light onto the capsule hologram that shows the same kanji.', wrong: 'Speeds up.' },
  { id: 'shainsho', b: 5, jp: '社員証', en: 'Shain-shō', sub: 'badge ghost', k: '働', c: COL.paper, when: 'Wave 3', beat: 'It bows and offers its badge: pick the meaning from three.', wrong: 'It bows again, closer.' },
  { fam: 'Boss', note: 'Every drill ends with it.' },
  { id: 'kujira', b: 5, wide: 1, jp: '回廊鯨', en: 'Kairō-kujira', sub: 'corridor whale', wins: '火警末復公耳違', c: COL.hot, when: 'End of every drill', beat: 'Its windows hold the kanji you missed in this drill, padded with ones still marked needs-work. Clear them from tail to head.', wrong: 'It swims faster.' }
];
const WINCOL = [COL.hot, COL.acid, COL.cyan, COL.violet, COL.paper, COL.hot, COL.cyan];

const CSS = `
.kb{--line:#2a2829;color:#ECEAE3;font:15px/1.5 Tektur,"Noto Sans JP",system-ui,sans-serif}
.kb *{box-sizing:border-box;min-width:0}
.kb-ov{position:fixed;inset:0;z-index:2147483590;background:rgba(4,4,5,.9);overflow:auto;overscroll-behavior:contain;padding:max(16px,3vw) max(16px,3vw) 40px}
.kb-ov[hidden]{display:none}
.kb-wrap{max-width:1200px;margin:0 auto}
.kb-top{display:flex;align-items:flex-start;gap:12px 24px;flex-wrap:wrap;margin-bottom:16px}
.kb-top .t{flex:1 1 420px}
.kb-k{font:600 12px "M PLUS 1 Code",monospace;color:#FF2E6E;letter-spacing:.08em;margin:0 0 6px}
.kb h2{margin:0;font:700 clamp(30px,4.6vw,52px)/1.05 "Noto Sans JP",sans-serif}
.kb h2 small{display:block;font:800 clamp(16px,2vw,22px)/1.3 Tektur,sans-serif;letter-spacing:.04em;margin-top:6px}
.kb-top p{margin:10px 0 0;color:#9a988f;max-width:72ch}
.kb-x{font:600 13px "M PLUS 1 Code",monospace;color:#ECEAE3;background:#0e0d0f;border:1px solid #3a3839;padding:8px 12px;cursor:pointer}
.kb-x:hover,.kb-x:focus-visible{border-color:#D4FF2A;color:#D4FF2A}
.kb-fam{display:flex;align-items:baseline;gap:14px;flex-wrap:wrap;margin:26px 0 12px;border-top:1px solid var(--line);padding-top:14px}
.kb-fam h3{margin:0;font:800 20px Tektur,sans-serif}
.kb-fam span{color:#9a988f;font-size:14px}
.kb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px}
.kb-c{background:#0e0d0f;border:1px solid var(--line);display:flex;flex-direction:column}
.kb-c.wide{grid-column:1/-1}
.kb-st{position:relative;height:190px;background:linear-gradient(#0b0a0c 0 70%,#151013 70% 100%);border-bottom:1px solid var(--line);cursor:pointer;overflow:hidden}
.kb-c.wide .kb-st{height:clamp(200px,30vw,330px)}
.kb-st canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.kb-st .n{position:absolute;left:10px;top:8px;font:600 11px "M PLUS 1 Code",monospace;color:#6e6c66;pointer-events:none}
.kb-st .r{position:absolute;right:10px;top:8px;font:600 11px "M PLUS 1 Code",monospace;color:var(--c);pointer-events:none}
.kb-i{padding:10px 14px 14px}
.kb-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}
.kb-h .jp{font:700 30px/1 "Noto Sans JP",sans-serif;color:var(--c)}
.kb-h b{font:700 18px Tektur,sans-serif}
.kb-h em{font-style:normal;color:#9a988f;font-size:14px}
.kb dl{display:grid;grid-template-columns:62px 1fr;gap:4px 10px;margin:10px 0 0;font-size:14px}
.kb dt{color:#9a988f;font:600 12px "M PLUS 1 Code",monospace;padding-top:2px}
.kb dd{margin:0}
.kb-foot{margin-top:24px;color:#6e6c66;font:12px "M PLUS 1 Code",monospace}
`;

function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
let assets = null;
function load(base) {
  if (assets) return assets;
  const p = base + 'drill/', img = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(src)); i.src = src; });
  assets = (async () => {
    const [a1, a5] = await Promise.all([fetch(p + 's1/atlas.json').then(r => r.json()), fetch(p + 's5/atlas5.json').then(r => r.json())]);
    const A1 = a1.sheets, IMG = {};
    await Promise.all(LIST.filter(o => o.id).map(o => img(o.b === 1 ? p + 's1/' + A1[o.id].file : p + 's5/' + o.id + '.webp').then(i => IMG[o.id] = i)));
    return { A1, A5: a5, IMG };
  })();
  assets.catch(() => { assets = null; });
  return assets;
}

function glyph1(x, ch, X, Y, s, a) {
  if (!ch || a < .03) return; x.save(); x.font = `700 ${s * .78}px "Noto Sans JP",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.globalAlpha = a * .6; x.fillStyle = COL.cyan; x.fillText(ch, X - s * .03, Y + s * .03); x.fillStyle = COL.hot; x.fillText(ch, X + s * .03, Y + s * .03);
  x.globalAlpha = a; x.fillStyle = COL.ink; x.fillText(ch, X, Y + s * .03); x.restore();
}
function glyph5(x, ch, X, Y, S0, col, sq, a) {
  if (!ch || S0 < 2 || a < .03) return; x.save(); x.globalAlpha = a; x.translate(X, Y); x.scale(1, sq); x.font = `700 ${S0}px "Noto Sans JP",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineJoin = 'round'; x.lineWidth = S0 * .14; x.strokeStyle = 'rgba(6,6,6,.85)'; x.strokeText(ch, 0, 0);
  x.globalAlpha = a * .75; x.fillStyle = COL.cyan; x.fillText(ch, -S0 * .035, 0); x.fillStyle = COL.hot; x.fillText(ch, S0 * .035, 0);
  x.globalAlpha = a; x.shadowColor = col; x.shadowBlur = S0 * .35; x.fillStyle = col; x.fillText(ch, 0, 0); x.restore();
}

function build(root, base, onClose) {
  const st = document.createElement('style'); st.textContent = CSS; root.appendChild(st);
  const wrap = el('div', 'kb-wrap'); root.appendChild(wrap);
  const n = LIST.filter(o => o.id).length;
  const top = el('div', 'kb-top', `<div class="t"><p class="kb-k">フルティガ · KANJI ARCHIVE · MAINT. UNIT 01 FIELD NOTES</p><h2>誤字体図鑑<small>ERRATA FIELD GUIDE · ${n} KNOWN</small></h2>
<p>Errata are kanji data leaking out of capsules that fell out of sync. They crawl toward the unit's dock. Read each one back into its capsule with the mouse: meaning first, sometimes a reading. These are the ones seen in the purge drill so far. Click a creature to play its other animations.</p></div>`);
  if (onClose) { const x = el('button', 'kb-x', '✕ Close'); x.type = 'button'; x.onclick = onClose; top.appendChild(x); }
  wrap.appendChild(top);
  const cards = []; let grid = null;
  LIST.forEach(o => {
    if (o.fam) { const f = el('div', 'kb-fam', `<h3>${o.fam}</h3><span>${o.note}</span>`); wrap.appendChild(f); grid = el('div', 'kb-grid'); wrap.appendChild(grid); return; }
    const c = el('article', 'kb-c' + (o.wide ? ' wide' : '')); c.style.setProperty('--c', o.c);
    c.innerHTML = `<div class="kb-st" role="button" tabindex="0" aria-label="Play ${o.en}'s animations"><canvas></canvas><span class="n">№ ${String(cards.length + 1).padStart(2, '0')}</span><span class="r"></span></div>
<div class="kb-i"><div class="kb-h"><span class="jp">${o.jp}</span><b>${o.en}</b><em>${o.sub}</em></div><dl><dt>Seen</dt><dd>${o.when}</dd><dt>Beat it</dt><dd>${o.beat}</dd><dt>Wrong</dt><dd>${o.wrong}</dd></dl></div>`;
    grid.appendChild(c);
    const s = c.querySelector('.kb-st'), card = { o, cv: c.querySelector('canvas'), lab: c.querySelector('.r'), row: null, t0: 0, vis: true, s };
    card.x = card.cv.getContext('2d');
    const next = () => { card.next = true; };
    s.addEventListener('click', next); s.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); } });
    if ('IntersectionObserver' in window) new IntersectionObserver(e => card.vis = e[0].isIntersecting, { root: onClose ? root : null }).observe(s);
    cards.push(card);
  });
  wrap.appendChild(el('p', 'kb-foot', 'Paper mites are drawn in 2D; the archive errata are rendered from 3D models with the corridor\'s lights. The kanji on each one here is only an example: in a drill it carries one of yours.'));
  return cards;
}

function animator(cards, base) {
  let A = null, raf = 0, on = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  load(base).then(a => { A = a; cards.forEach(c => { const rows = c.o.b === 1 ? ['move', 'idle', 'hit', 'defeat', 'escape'] : Object.keys(a.A5[c.o.id].rows);
    c.rows = rows.filter(r => r !== 'idle' || c.o.b === 5); if (c.o.b === 5) c.rows = ['idle', ...c.rows.filter(r => r !== 'idle')]; c.ri = 0; c.row = c.rows[0]; c.lab.textContent = c.row; }); })
    .catch(e => cards.forEach(c => c.lab.textContent = 'sprites did not load'));
  function draw(c, now) {
    const r = c.cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr); if (!W || !H) return;
    if (c.cv.width !== W || c.cv.height !== H) { c.cv.width = W; c.cv.height = H; }
    const x = c.x, o = c.o; x.clearRect(0, 0, W, H);
    if (c.next) { c.next = false; c.ri = (c.ri + 1) % c.rows.length; c.row = c.rows[c.ri]; c.t0 = now; c.lab.textContent = c.row; }
    let t = (now - c.t0) / 1000 * (reduce ? .4 : 1);
    const im = A.IMG[o.id];
    if (o.b === 1) {
      const sh = A.A1[o.id], a = sh.anims[c.row], gy = sh.ground || 230, n = a.frames; let f = Math.floor(t * a.fps);
      if (!a.loop) { if (f >= n + a.fps * .7) { c.t0 = now; f = 0; } f = Math.min(n - 1, f); } else f %= n;
      const s = Math.min(W / 256 * 1.12, H * .9 / (gy - 72)), q = im.naturalWidth / 2048, X = W / 2, Y = H * .9;
      x.save(); x.translate(X, 0); x.scale(-1, 1);
      x.drawImage(im, f * 256 * q, a.row * 256 * q, 256 * q, 256 * q, -128 * s, Y - gy * s, 256 * s, 256 * s); x.restore();
      (a.plates[f] || []).forEach((p, i) => glyph1(x, o.parts && i ? o.parts[i - 1] : o.k, X - (p[0] - 128) * s, Y + (p[1] - gy) * s, p[2] * s, p[3]));
    } else {
      const a5 = A.A5[o.id], a = a5.rows[c.row], [fw, fh] = a5.frame, n = a.n; let f = Math.floor(t * a.fps);
      if (!a.loop) { if (f >= n + a.fps * .7) { c.t0 = now; f = 0; } f = Math.min(n - 1, f); } else f %= n;
      const s = Math.min(W * .96 / fw, H * .96 / fh), q = im.naturalWidth / (a5.cols * fw), X = W / 2, Y = H * .98, fl = o.id === 'kujira';
      const sx = (f % a5.cols) * fw, sy = (a.row + Math.floor(f / a5.cols)) * fh;
      x.save(); if (fl) { x.translate(X * 2, 0); x.scale(-1, 1); }
      x.drawImage(im, sx * q, sy * q, fw * q, fh * q, X - fw / 2 * s, Y - fh * s, fw * s, fh * s); x.restore();
      const lit = !(o.id === 'chochin' && c.row === 'dark');
      (a.anchors[f] || []).forEach((p, i) => { const ch = o.wins ? o.wins[i] : o.k, col = o.wins ? WINCOL[i] : (o.kc || o.c);
        const px = X + (p[0] - fw / 2) * (fl ? -1 : 1) * s, py = Y + (p[1] - fh) * s;
        glyph5(x, ch, px, py, p[2] * s * (o.id === 'tengai' ? 1 : .95), col, p[3] ? .42 : 1, (p[4] ?? 1) * (lit ? 1 : .15) * (o.id === 'tengai' ? .85 : 1)); });
    }
  }
  const loop = now => { if (!on) return; if (A) cards.forEach(c => { if (c.vis) draw(c, now); }); raf = requestAnimationFrame(loop); };
  return { start() { if (on) return; on = true; raf = requestAnimationFrame(loop); }, stop() { on = false; cancelAnimationFrame(raf); } };
}

let ov = null, anim = null, lastFocus = null;
const KB = window.KoyoBestiary = {
  open(o = {}) {
    if (!ov) {
      ov = el('div', 'kb kb-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Errata field guide'); ov.hidden = true;
      document.body.appendChild(ov);
      anim = animator(build(ov, o.base || '', () => KB.close()), o.base || '');
      ov.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); KB.close(); } });
      ov.addEventListener('pointerdown', e => { if (e.target === ov) KB.close(); });
    }
    lastFocus = document.activeElement; ov.hidden = false; anim.start(); ov.querySelector('.kb-x').focus({ preventScroll: true });
    dispatchEvent(new CustomEvent('bestiary:open'));
  },
  close() { if (!ov || ov.hidden) return; ov.hidden = true; anim.stop(); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); dispatchEvent(new CustomEvent('bestiary:close')); },
  isOpen: () => !!ov && !ov.hidden,
  mount(root, o = {}) { root.classList.add('kb'); const a = animator(build(root, o.base || '', null), o.base || ''); a.start(); return a; },
  count: LIST.filter(o => o.id).length
};
})();
