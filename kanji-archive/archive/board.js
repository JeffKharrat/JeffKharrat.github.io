/* 総覧, the overview at the entrance. Above: the five floors as five strips, one thin mark per coffin, most used kanji on the left, so the whole archive is in sight at once.
   Below: the floor that is picked, as large tiles that can be read. Pick a tile and its card opens on the spot; nobody has to walk to look something up.
   const board = createBoard({ root, before, data, touch, waiting, on: { pick(i), go(i), hall(), seal(), search(), moon() } }); open(here) close() select(i|null) refresh() isOpen */
import { cells } from './wipe.js';
const MODES = [['All', null], ['Complete', 2], ['Learning', 1], ['Fading', 3], ['New', 0]], C = { ink: '#0B0B0C', dk: '#16171A', li: '#3B3D42', ye: '#DBA511', yd: '#6E5410', bo: '#E9EAE7', mu: '#B4B7B8', gr: '#A8F000', un: '#2B2E31', ut: '#A9ADAE' };
const WORD = ['new', 'learning', 'complete', 'fading'];
export function createBoard({ root, before, data, touch, waiting, on: A }) {
  const doc = root.ownerDocument, win = doc.defaultView, N = data.list.length, F = data.layers.length, el = (t, c, ...k) => { const e = doc.createElement(t); if (c) e.className = c; e.append(...k); return e; }, ja = t => { const e = el('span', '', t); e.lang = 'ja'; return e; }, btn = (c, f, ...k) => { const b = el('button', c, ...k); b.onclick = e => { e.stopPropagation(); f(); }; return b; };
  data.at0 ??= data.layers.map((l, n) => data.list.findIndex(r => r.layer === n));
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  // ---- the parts
  const ov = el('canvas'), over = el('div', 'over', ov), fh = el('div', 'fh'), cv = el('canvas'), pad = el('div', 'pad'), scroll = el('div', 'scroll', cv, pad), lens = el('div', 'lens'), wmain = el('div', 'wmain', over, fh, scroll);
  ov.setAttribute('role', 'img'); ov.setAttribute('aria-label', 'The five floors of the archive, one mark per kanji. Pick a floor to see its kanji.'); cv.setAttribute('role', 'img'); lens.lang = 'ja'; lens.hidden = true;
  const count = el('p', 'num'), look = el('div', 'look'), seal = btn('go', () => A.seal()), hall = btn('go hall', () => A.hall(), 'Enter the hall'), chips = el('div', 'chips');
  const box = el('section', 'wall', wmain, el('div', 'side', el('header', '', ja('総覧'), el('span', '', 'All kanji')), count, chips, look, el('div', 'acts', seal, hall, el('div', 'two', btn('', () => A.search(), 'Search'), btn('', () => A.moon(), 'Moon')))), lens);
  box.hidden = true; box.setAttribute('aria-label', 'All kanji'); root.insertBefore(box, before);
  let open = false, mode = null, sel = null, hov = -1, here = -1, floor = 0, G = null, O = null, raf = 0, anim = null, dpr = 1, fonts = false;
  const bs = MODES.map(([t, m]) => { const b = btn('', () => { mode = m; mark(); paint(); }, t, el('b')); chips.append(b); return b; }), mark = () => bs.forEach((b, i) => { const m = MODES[i][1]; b.setAttribute('aria-pressed', m === mode); b.lastChild.textContent = m == null ? data.num(N) : data.num(data.list.filter(r => r.state === m).length); });
  const look0 = () => { const p = el('p', '', touch ? 'Tap a floor above, then a kanji to open it.' : 'Pick a floor above. Point at a kanji to see it, click to open it.'), late = data.list.filter(r => r.state === 3).slice(0, 12); if (!late.length) return p; const f = el('div', 'late', el('h4', '', 'Reviews are late for ' + data.num(data.list.filter(r => r.state === 3).length) + ' kanji'), el('div', '', ...late.map(r => { const b = btn('', () => pick(r.i), r.k); b.lang = 'ja'; b.title = r.mean; return b; }))); return el('div', 'l0', p, f); };
  const tone = (r, i) => { const wait = waiting.has(i); return r.state === 2 && !wait ? 'c' : r.state === 1 || wait ? 'l' : r.state === 3 ? 'f' : 'n'; };
  const done = n => { const l = data.layers[n], a = data.at0[n]; let c = 0, g = 0, f = 0; for (let k = 0; k < l.total; k++) { const r = data.list[a + k]; if (r.state === 2) c++; else if (r.state === 1) g++; else if (r.state === 3) f++; } return { c, g, f, t: l.total }; };

  /* ---- sizes. The strips take what they need, the tiles get the rest and scroll */
  function layout() {
    const w = over.clientWidth; if (!w) return; const small = w < 600, flat = win.innerHeight <= 480, bh = flat ? 14 : small ? 22 : 30, gap = flat ? 4 : small ? 6 : 8, lw = small ? 74 : 132, rw = small ? 50 : 150, h = F * bh + (F - 1) * gap;
    dpr = Math.min(2, win.devicePixelRatio || 1); O = { w, h, bh, gap, lw, rw, sx: lw, sw: w - lw - rw, small, flat }; ov.width = Math.round(w * dpr); ov.height = Math.round(h * dpr); ov.style.width = w + 'px'; ov.style.height = h + 'px';
    const sw = scroll.clientWidth, sh = scroll.clientHeight; if (!sw || !sh) return; const l = data.layers[floor], want = small ? 42 : sw > 1100 ? 54 : 48, cols = Math.max(small ? 7 : 10, Math.floor(sw / want)), t = Math.min(64, sw / cols), x0 = (sw - cols * t) / 2, P = new Float32Array(l.total * 2);
    for (let k = 0; k < l.total; k++) { P[k * 2] = x0 + k % cols * t; P[k * 2 + 1] = Math.floor(k / cols) * t; } const H = Math.ceil(l.total / cols) * t;
    G = { w: sw, h: sh, t, cols, x0, P, H, a: data.at0[floor], n: l.total }; cv.width = Math.round(sw * dpr); cv.height = Math.round(sh * dpr); cv.style.width = sw + 'px'; cv.style.height = sh + 'px'; pad.style.height = Math.max(0, H - sh + 16) + 'px'; box.classList.toggle('rolls', H > sh);
    const s = done(floor); fh.replaceChildren(el('b', '', l.id), ja(l.jp), el('span', '', data.num(l.total) + ' kanji, most used first'), el('i', '', el('b', '', data.num(s.c)), ' complete'));
  }
  // ---- where the pointer is
  const atStrip = (x, y) => { if (!O) return null; const n = Math.floor(y / (O.bh + O.gap)); if (n < 0 || n >= F || y - n * (O.bh + O.gap) > O.bh) return null; const l = data.layers[n], k = x >= O.sx && x < O.sx + O.sw ? Math.floor((x - O.sx) / O.sw * l.total) : -1; return { n, i: k >= 0 ? data.at0[n] + Math.min(l.total - 1, k) : -1 }; };
  const atTile = (x, y) => { if (!G) return -1; y += scroll.scrollTop; const c = Math.floor((x - G.x0) / G.t), k = Math.floor(y / G.t) * G.cols + c; return c >= 0 && c < G.cols && y >= 0 && k >= 0 && k < G.n ? G.a + k : -1; };

  /* ---- the strips */
  function drawOver() {
    if (!O) return; const g = ov.getContext('2d'), { w, h, bh, gap, sx, sw, lw, small, flat } = O; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.textBaseline = 'middle';
    data.layers.forEach((l, n) => {
      const y = n * (bh + gap), a = data.at0[n], on = n === floor, s = done(n), u = sw / l.total;
      g.fillStyle = on ? C.bo : C.dk; g.fillRect(0, y, lw - 8, bh); g.fillStyle = on ? C.ink : C.bo; g.textAlign = 'left'; g.font = `900 ${flat ? 12 : small ? 14 : 18}px "KA A",sans-serif`; g.fillText(l.id, 8, y + bh / 2 + 1); if (!small) { g.font = `700 14px "KA J",sans-serif`; g.fillStyle = on ? C.ink : C.mu; g.fillText(l.jp, 46, y + bh / 2 + 1); }
      g.fillStyle = C.un; g.fillRect(sx, y, sw, bh);
      for (let k = 0; k < l.total; k++) { const i = a + k, r = data.list[i], t = tone(r, i); if (t === 'n') continue; const dim = mode != null && r.state !== mode; g.globalAlpha = dim ? .18 : 1; g.fillStyle = t === 'c' ? C.ye : t === 'l' ? C.bo : C.yd; const x0 = Math.round((sx + k * u) * dpr) / dpr, x1 = Math.max(x0 + 1 / dpr, Math.round((sx + (k + 1) * u) * dpr) / dpr); g.fillRect(x0, y + (t === 'f' ? bh * .35 : 0), x1 - x0, t === 'f' ? bh * .65 : bh); }
      g.globalAlpha = 1; if (mode === 0) { for (let k = 0; k < l.total; k++) { const r = data.list[a + k]; if (r.state) continue; g.fillStyle = 'rgba(233,234,231,.22)'; g.fillRect(sx + k * u, y + bh * .25, Math.max(1 / dpr, u), bh * .5); } }
      if (on) { g.strokeStyle = C.bo; g.lineWidth = 2; g.strokeRect(sx + 1, y + 1, sw - 2, bh - 2); }
      g.textAlign = 'right'; g.font = `500 ${flat ? 11 : small ? 12 : 14}px "KA M",monospace`; g.fillStyle = C.mu; const pc = Math.round(s.c / s.t * 100) + '%'; g.fillText(pc, w, y + bh / 2 + 1); if (!small) { g.fillStyle = on ? C.bo : C.mu; g.fillText(`${data.num(s.c)}/${data.num(s.t)}`, w - 46, y + bh / 2 + 1); }
    });
    const mk = (i, c, lw2) => { if (!(i >= 0)) return; const r = data.list[i], n = r.layer, l = data.layers[n], u = sw / l.total, y = n * (bh + gap), x = sx + (i - data.at0[n]) * u; g.strokeStyle = c; g.lineWidth = lw2; g.strokeRect(x - 2, y - 3, Math.max(4, u) + 4, bh + 6); };
    mk(here, C.gr, 2); if (sel != null) mk(sel, C.gr, 2); if (hov >= 0 && hov !== sel) mk(hov, C.bo, 1.5);
  }
  /* ---- the tiles of one floor */
  function draw() {
    drawOver(); if (!G) return; const g = cv.getContext('2d'), { P, t } = G, s0 = scroll.scrollTop, b = Math.max(2, t * .07); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, G.w, G.h); g.textAlign = 'center'; g.textBaseline = 'middle'; const px = v => Math.round(v * dpr) / dpr; g.font = `800 ${(t * .62).toFixed(1)}px "KA J",sans-serif`;
    for (let k = 0; k < G.n; k++) { const i = G.a + k, x = P[k * 2], y = P[k * 2 + 1] - s0; if (y > G.h || y < -t) continue; const r = data.list[i], wait = waiting.has(i), tn = tone(r, i), dim = mode != null && r.state !== mode, a = px(x), c = px(y), w = px(x + t) - a - b, h = px(y + t) - c - b; g.globalAlpha = dim ? .16 : 1;
      g.fillStyle = tn === 'c' ? C.ye : tn === 'l' ? C.bo : C.un; g.fillRect(a, c, w, h); if (tn === 'f') { g.strokeStyle = C.ye; g.lineWidth = Math.max(2, t * .06); g.strokeRect(a + g.lineWidth / 2, c + g.lineWidth / 2, w - g.lineWidth, h - g.lineWidth); }
      g.fillStyle = tn === 'c' || tn === 'l' ? C.ink : tn === 'f' ? C.ye : C.ut; g.fillText(r.k, a + w / 2, c + h / 2 + t * .03); if (wait) { g.fillStyle = C.ye; g.fillRect(a, c + h - t * .12, w, t * .12); } }
    g.globalAlpha = 1; const ring = (i, c, w) => { if (!(i >= G.a && i < G.a + G.n)) return; const k = i - G.a; g.strokeStyle = c; g.lineWidth = w; g.strokeRect(P[k * 2] - w / 2, P[k * 2 + 1] - s0 - w / 2, t + w - b, t + w - b); }; ring(here, C.gr, 2); if (hov >= 0 && hov !== sel) ring(hov, C.bo, 2); if (sel != null) { ring(sel, C.ink, 7); ring(sel, C.gr, 3); }
    if (anim) { const p = (performance.now() - anim.t) / 520; for (const q of anim.L) { const d = p * 1.08 - q.o; if (d > .07) continue; g.fillStyle = C.ye; d > 0 ? g.fillRect(q.x, q.y, q.s, q.s) : g.clearRect(q.x, q.y, q.s, q.s); } if (p >= 1) anim = null; paint(); }
  }
  const paint = () => { if (!raf && open) raf = win.requestAnimationFrame(() => { raf = 0; draw(); }); };
  function setFloor(n, top) { if (n === floor && G) return; floor = n; layout(); if (top !== false) scroll.scrollTop = 0; if (!still && G) anim = { t: performance.now(), L: cells(G.w, Math.min(G.h, G.H + 8), 5) }; paint(); }

  /* ---- what is under the pointer: its meaning in the panel, and a large kanji over the strips */
  function show(i, cx, cy) {
    if (i !== hov) { hov = i; const r = i >= 0 ? data.at(i) : sel != null ? data.at(sel) : null; look.replaceChildren(); if (r) { const k = ja(r.k); k.className = 'k'; look.dataset.state = r.state; const rd = ja([...r.kun.slice(0, 3), ...r.on.slice(0, 2)].join('、').replace(/[（）]/g, '')); look.append(k, el('div', '', rd, el('b', '', r.mean), el('i', '', data.layers[r.layer].id + ' ' + (r.n + 1) + (waiting.has(r.i) ? ', ready to be sealed' : ', ' + WORD[r.state])))); } else look.append(look0()); paint(); }
    if (touch || i < 0 || cx == null) { lens.hidden = true; return; } const z = 104, q = box.getBoundingClientRect(); lens.textContent = data.at(i).k; lens.hidden = false; const up = cy - q.top > z + 24; lens.style.transform = `translate(${Math.round(Math.min(q.width - z, Math.max(0, cx - q.left - z / 2)))}px,${Math.round(up ? cy - q.top - z - 18 : cy - q.top + 24)}px)`;
  }
  const pick = i => { api.select(i); A.pick(i); };
  // the strips: point to read, press to open that floor at that kanji
  const ovxy = e => { const o = ov.getBoundingClientRect(); return atStrip(e.clientX - o.left, e.clientY - o.top); };
  ov.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; const s = ovxy(e); show(s ? s.i : -1, e.clientX, ov.getBoundingClientRect().top); ov.style.cursor = s ? 'pointer' : ''; });
  ov.addEventListener('pointerleave', () => show(-1)); ov.addEventListener('click', e => { const s = ovxy(e); if (!s) return; setFloor(s.n); if (s.i >= 0 && !touch) { api.select(s.i); } });
  // the tiles
  const xy = e => { const o = scroll.getBoundingClientRect(); return atTile(e.clientX - o.left, e.clientY - o.top); };
  scroll.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') show(xy(e)); }); scroll.addEventListener('pointerleave', () => show(-1)); scroll.addEventListener('scroll', () => { lens.hidden = true; paint(); }, { passive: true }); scroll.addEventListener('click', e => { const i = xy(e); if (i >= 0) pick(i); }); scroll.addEventListener('dblclick', e => { const i = xy(e); if (i >= 0) A.go(i); });
  const key = e => { if (!open || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || root.dataset.open || e.target.tagName === 'INPUT') return; const c = G?.cols || 1, d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -c, ArrowDown: c }[e.key];
    if (d) { e.preventDefault(); const i = Math.max(0, Math.min(N - 1, sel == null ? Math.max(G?.a ?? 0, here) : sel + d)); root.dataset.card !== undefined ? pick(i) : (api.select(i), show(i)); }
    else if (e.key === 'PageUp' || e.key === 'PageDown' || /^[1-5]$/.test(e.key)) { e.preventDefault(); setFloor(/^[1-5]$/.test(e.key) ? 5 - +e.key : Math.max(0, Math.min(F - 1, floor + (e.key === 'PageDown' ? 1 : -1)))); }
    else if (e.key === 'Enter' && sel != null && e.target.tagName !== 'BUTTON') { e.preventDefault(); root.dataset.card !== undefined ? A.go(sel) : pick(sel); } else if (e.key === 'Escape' || e.key.toLowerCase() === 'b') { e.preventDefault(); A.hall(); } };
  win.addEventListener('keydown', key); const ro = new ResizeObserver(() => { if (open) { layout(); paint(); } }); ro.observe(scroll); ro.observe(over);
  const api = { el: box, get isOpen() { return open; }, get selected() { return sel; }, get grid() { return G; },
    open(h = -1) { open = true; here = h; box.hidden = false; root.dataset.wall = ''; hov = -2; floor = h >= 0 ? data.list[h].layer : floor; api.refresh(); layout(); show(-1); if (h >= 0 && G) { const k = h - G.a, y = G.P[k * 2 + 1]; scroll.scrollTop = Math.max(0, y - G.h * .4); } else scroll.scrollTop = 0; if (!still && G) anim = { t: performance.now() + 120, L: cells(G.w, Math.min(G.h, G.H + 8), 5) }; if (!fonts) { fonts = true; Promise.all([doc.fonts?.load('800 16px "KA J"', '漢'), doc.fonts?.load('900 16px "KA A"'), doc.fonts?.load('500 14px "KA M"')]).then(paint, () => {}); } paint(); },
    close() { open = false; box.hidden = true; lens.hidden = true; delete root.dataset.wall; sel = null; anim = null; hov = -1; },
    select(i) { sel = i ?? null; if (sel != null) { const n = data.list[sel].layer; if (n !== floor) setFloor(n, false); if (G) { const y = G.P[(sel - G.a) * 2 + 1], v = G.h * (root.dataset.card !== undefined && G.w < 600 ? .42 : 1); if (y < scroll.scrollTop + 4 || y > scroll.scrollTop + v - G.t) scroll.scrollTo({ top: Math.max(0, y - v * .4) }); } } paint(); },
    refresh() { count.replaceChildren(el('b', '', data.num(data.awake)), ' of ' + data.num(N) + ' complete'); seal.hidden = !waiting.size; seal.textContent = waiting.size === 1 ? 'Seal 1 new kanji' : `Seal ${waiting.size} new kanji`; hall.classList.toggle('second', waiting.size > 0); mark(); if (open) layout(); paint(); },
    dispose() { win.removeEventListener('keydown', key); ro.disconnect(); box.remove(); } };
  return api;
}
