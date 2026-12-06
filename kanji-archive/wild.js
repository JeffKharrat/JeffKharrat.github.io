/* Kanji Archive: WILD MITES. Paper mites that roam the wing corridors outside drills, each carrying one dormant kanji
   (one you don't study in Anki and haven't unlocked). Click one and pick its meaning: a right pick is a clean day and a
   wrong pick is a miss, with the same rules as the purge drill (2 clean days unlock it). "Not sure" lets it go and records
   nothing. The more dormant kanji a wing still holds, the more mites roam it, and they move faster than drill mites.
   Sprites: drill/s1 (the paper mite sheets). Data: drill/choices-drill.json. */
(function () {
'use strict';
const COL = { acid: '#D4FF2A', hot: '#FF2E6E', cyan: '#2EE6FF', paper: '#ECEAE3', ink: '#060606' };
const TYPES = [['shimi', .55, .8], ['mame', .25, .62], ['haku', .12, .8], ['naga', .08, .72]];   // [sheet, share, size]
const MAXN = 6, ZMIN = 1.05, ZMAX = 2.05, FAR = 17;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const rnd = (a, b) => a + Math.random() * (b - a);

function create(o) {
  const { root, base = '', proj } = o, P = window.KoyoPurge;
  const cv = document.createElement('canvas'); cv.id = 'wd'; cv.setAttribute('aria-hidden', 'true'); o.after.after(cv);
  const ctx = cv.getContext('2d');
  const box = document.createElement('div'); box.id = 'wq'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Wild mite'); root.appendChild(box);
  let A = null, IMG = {}, DB = null, loading = null, broken = false, W = 0, H = 0, dpr = 1, drawn = false;
  const ents = [], floats = [], skipped = new Set();
  let spawnT = 1.2, ask = null, hover = null, ptr = null, clicks = 0, dens = { wi: -1, t: 0, n: 0, all: 0 };

  function load() {
    if (loading || broken) return; const p = base + 'drill/';
    const img = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    loading = Promise.all([fetch(p + 'choices-drill.json').then(r => r.json()), fetch(p + 's1/atlas.json').then(r => r.json())])
      .then(([db, a]) => { DB = db.kanji; A = a.sheets; return Promise.all(TYPES.map(([k]) => img(p + 's1/' + A[k].file).then(i => IMG[k] = i))); })
      .catch(() => { broken = true; });
  }
  const ready = () => DB && TYPES.every(([k]) => IMG[k]);

  /* ---------- world <-> screen (same mapping as the drill) ---------- */
  const ppm = (x, z) => { const a = proj(x, 0, z), b = proj(x, 1, z); return Math.abs(a[1] - b[1]); };
  const worldX = (sx, z) => { const a = proj(o.cx() - 10, 0, z), b = proj(o.cx() + 10, 0, z), k = (b[0] - a[0]) / 20; return o.cx() - 10 + (sx - a[0]) / k; };
  function resize() { dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  resize(); addEventListener('resize', resize);

  /* ---------- who roams: dormant, not unlocked, not answered today, not let go this visit ---------- */
  function density(wi) {
    if (dens.wi === wi && dens.t > 0) return dens;
    const pods = o.wingPods(wi), u = P.unlocked(); let n = 0; pods.forEach(p => { if (p.state === 0 && !u[p.k]) n++; });
    return dens = { wi, t: 5, n, all: pods.length };
  }
  function candidates(pods) {
    const c = P.clears(), m = P.misses(), d = P.today(), u = P.unlocked(), busy = new Set(ents.map(e => e.k));
    return pods.filter(p => p.state === 0 && !u[p.k] && DB[p.k] && !skipped.has(p.k) && !busy.has(p.k) && !(c[p.k] || []).includes(d) && !(m[p.k] || []).includes(d));
  }
  function spawn(wi) {
    const cx = o.cx(), half = Math.abs(worldX(W, 1.8) - worldX(0, 1.8)) / 2;
    // half the time one climbs out of a dormant capsule in view, carrying that capsule's kanji; otherwise it walks in from an edge
    const seen = candidates(o.pods().filter(p => p.wi === wi && Math.abs(p.cx - cx) < half - .8));
    let p = null, x, z, st = 'walk', dir;
    if (seen.length && Math.random() < .5) { p = seen[Math.random() * seen.length | 0]; x = p.cx; z = .72; st = 'emerge'; dir = Math.random() < .5 ? -1 : 1; }
    else { const all = candidates(o.wingPods(wi)); if (!all.length) return false; p = all[Math.random() * all.length | 0];
      dir = Math.random() < .5 ? -1 : 1; x = cx - dir * (half + 1.2); z = rnd(ZMIN, ZMAX);
      if (o.wingOf(x) !== wi) { dir = -dir; x = cx - dir * (half + 1.2); if (o.wingOf(x) !== wi) return false; } }
    let r = Math.random(), type = 'shimi', sc = .8; for (const [k, sh, s] of TYPES) { if ((r -= sh) <= 0) { type = k; sc = s; break; } }
    ents.push({ k: p.k, wi, type, sc, x, z, zt: rnd(ZMIN, ZMAX), dir, v: rnd(.75, 1.05) * (type === 'mame' ? 1.25 : 1), st, row: st === 'emerge' ? 'idle' : 'move', rt: Math.random(), t: st === 'emerge' ? 0 : rnd(1.5, 4), a: st === 'emerge' ? 0 : 1 });
    return true;
  }

  /* ---------- sprites ---------- */
  const rowOf = e => A[e.type].anims[e.row];
  const frameOf = e => { const r = rowOf(e), i = Math.floor(e.rt * r.fps); return r.loop ? i % r.frames : Math.min(r.frames - 1, i); };
  const rowDone = e => { const r = rowOf(e); return !r.loop && e.rt * r.fps >= r.frames + 1; };
  const setRow = (e, r) => { e.row = r; e.rt = 0; };
  function geom(e) {
    const f = frameOf(e), k = ppm(e.x, e.z), [sx, sy] = proj(e.x, 0, e.z), sh = A[e.type], r = rowOf(e), s = k * e.sc * 1.8 / 256, gy = sh.ground || 230, fl = e.dir < 0;
    const plates = (r.plates[f] || []).map(p => ({ x: sx + (p[0] - 128) * (fl ? -1 : 1) * s, y: sy + (p[1] - gy) * s, s: p[2] * s, a: p[3] }));
    return { f, s, sx, sy, gy, fl, plates, src: [f * 256, r.row * 256] };
  }
  function glyph(ch, x, y, s, a) {
    if (!ch || a < .03) return; ctx.save(); ctx.font = `700 ${s * .78}px "Noto Sans JP",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = a * .6; ctx.fillStyle = COL.cyan; ctx.fillText(ch, x - s * .03, y + s * .03); ctx.fillStyle = COL.hot; ctx.fillText(ch, x + s * .03, y + s * .03);
    ctx.globalAlpha = a; ctx.fillStyle = COL.ink; ctx.fillText(ch, x, y + s * .03); ctx.restore();
  }
  function brackets(x, y, r, col) {
    ctx.strokeStyle = col; ctx.lineWidth = 2.5;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(x + a * r, y + b * (r - 9)); ctx.lineTo(x + a * r, y + b * r); ctx.lineTo(x + a * (r - 9), y + b * r); ctx.stroke(); });
  }
  /* The mites live in the 3D scene as two quads each (sprite + kanji card), depth-tested so foreground props, the unit and
     pillars hide them. The 2D canvas only carries the hover brackets and the floating text. */
  const T3 = window.THREE, PG = T3 && o.scene ? new T3.PlaneGeometry(1, 1) : null, TEX = {};
  function sheetTex(type) {
    if (!TEX[type]) { const t = new T3.Texture(IMG[type]); t.minFilter = T3.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; TEX[type] = t; }
    return TEX[type];
  }
  function glyphTex(k) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), s = 128;
    x.font = `700 ${s * .78}px "Noto Sans JP",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.globalAlpha = .6; x.fillStyle = COL.cyan; x.fillText(k, 64 - s * .03, 64 + s * .03); x.fillStyle = COL.hot; x.fillText(k, 64 + s * .03, 64 + s * .03);
    x.globalAlpha = 1; x.fillStyle = COL.ink; x.fillText(k, 64, 64 + s * .03);
    const t = new T3.CanvasTexture(c); t.minFilter = T3.LinearFilter; t.generateMipmaps = false; return t;
  }
  function meshes(e) {
    if (e.m || !PG) return e.m; const im = IMG[e.type], tex = sheetTex(e.type).clone();
    tex.repeat.set(1 / 8, 256 * (im.naturalWidth / 2048) / im.naturalHeight); tex.needsUpdate = true;
    const body = new T3.Mesh(PG, new T3.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, alphaTest: .03 }));
    const card = new T3.Mesh(PG, new T3.MeshBasicMaterial({ map: glyphTex(e.k), transparent: true, depthWrite: false }));
    body.renderOrder = 1; card.renderOrder = 2; o.scene.add(body, card);
    return e.m = { body, card, tex };
  }
  function unmesh(e) { if (!e.m) return; const { body, card, tex } = e.m; o.scene.remove(body, card); tex.dispose(); card.material.map.dispose(); body.material.dispose(); card.material.dispose(); e.m = null; }
  function place3(e) {
    const m = meshes(e); if (!m) return false;
    const sh = A[e.type], r = rowOf(e), f = frameOf(e), size = e.sc * 1.8, gy = sh.ground || 230, fl = e.dir < 0 ? -1 : 1, a = Math.max(0, Math.min(1, e.a));
    m.tex.offset.set(f / 8, 1 - (r.row + 1) * m.tex.repeat.y);
    m.body.scale.set(size * fl, size, 1); m.body.position.set(e.x, (gy - 128) / 256 * size, e.z); m.body.material.opacity = a; m.body.visible = a > 0;
    const p = (r.plates[f] || [])[0];
    m.card.visible = !!p && a > 0;
    if (p) { const ps = p[2] / 256 * size; m.card.scale.set(ps, ps, 1); m.card.position.set(e.x + (p[0] - 128) / 256 * size * fl, (gy - p[1]) / 256 * size, e.z + .01); m.card.material.opacity = p[3] * a; }
    return true;
  }
  function drawEnt(e) {
    const g = geom(e), a = Math.max(0, Math.min(1, e.a));
    const in3 = place3(e); if (a <= 0) return;
    if (!in3) { const im = IMG[e.type], q = im.naturalWidth / 2048; ctx.save(); ctx.globalAlpha = a;
      if (g.fl) { ctx.translate(g.sx * 2, 0); ctx.scale(-1, 1); }
      ctx.drawImage(im, g.src[0] * q, g.src[1] * q, 256 * q, 256 * q, g.sx - 128 * g.s, g.sy - g.gy * g.s, 256 * g.s, 256 * g.s); ctx.restore();
      g.plates.forEach(p => glyph(e.k, p.x, p.y, p.s, p.a * a)); }
    const p = g.plates[0];
    if (p && (hover === e || (ask && ask.e === e && !ask.done))) {
      brackets(p.x, p.y, Math.max(20, p.s * .8), COL.acid);
      if (hover === e && !ask && clicks < 3) { ctx.font = '600 11px "M PLUS 1 Code",monospace'; ctx.textAlign = 'center'; ctx.fillStyle = COL.acid; ctx.fillText('? READ IT', p.x, p.y - Math.max(20, p.s * .8) - 8); }
    }
  }
  // hit box: the body and the card
  function hitAt(x, y) {
    if (!ready()) return null; let best = null;
    for (const e of ents) { if (e.st !== 'walk' && e.st !== 'pause' && e.st !== 'emerge') continue; const g = geom(e), w = 256 * g.s;
      const p = g.plates[0], inCard = p && Math.abs(x - p.x) < p.s * .75 && Math.abs(y - p.y) < p.s * .75;
      const inBody = Math.abs(x - g.sx) < w * .36 && y > g.sy - w * .42 && y < g.sy + 4;
      if ((inCard || inBody) && (!best || e.z > best.z)) best = e; }
    return best;
  }

  /* ---------- the question ---------- */
  function pick3(d) { const top = d.slice(0, 2), rest = d.slice(2); const third = rest.length ? (Math.random() < .6 ? rest[0] : rest[Math.random() * rest.length | 0]) : null; return [...top, ...(third ? [third] : [])]; }
  function open(e) {
    const r = DB[e.k], opts = pick3(r[3]), why = {}; opts.forEach(([lb, src]) => why[lb] = src ? `${src} = ${lb}` : '');
    const choices = shuffle([r[0], ...opts.map(x => x[0])]), st = P.status(e.k);
    clicks++; e.st = 'ask'; setRow(e, 'idle'); ask = { e, right: r[0], why, t: 0, done: false };
    box.innerHTML = `<div class="wqh"><span class="kj">${esc(e.k)}</span><span><b>WILD MITE · ${esc(r[1])}</b><em>[?dormant] · clean days ${st.clean}/${P.need}</em></span></div>
<p class="wqp">What does it carry?</p><div class="wqo">${choices.map((c, i) => `<button type="button" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
<button type="button" class="wqs">Not sure · let it go</button>`;
    box.querySelectorAll('.wqo button').forEach(b => b.onclick = () => answer(b.dataset.c));
    box.querySelector('.wqs').onclick = () => letGo();
    box.hidden = false; place(); box.querySelector('.wqo button').focus({ preventScroll: true });
  }
  function result(html, wait) { ask.done = true; ask.t = wait; box.innerHTML = box.querySelector('.wqh').outerHTML + html; place(); }
  function answer(c) {
    if (!ask || ask.done) return; const e = ask.e, k = e.k, ok = c === ask.right, res = P.record(k, ok); o.onClear(k);
    if (ok) { e.st = 'caught'; setRow(e, 'defeat'); fl(e, '+ REINDEXED +', COL.acid);
      const line = res.ready ? `<p class="wqr ok">✓ ${esc(ask.right)}</p><p>Clean on ${P.need} different days. You know this one.</p><button type="button" class="wqu">Unlock ${esc(k)}</button>`
        : res.added ? `<p class="wqr ok">✓ ${esc(ask.right)}</p><p>Clean day ${res.clean}/${P.need}. Catch ${esc(k)} again on another day to unlock it.</p>`
        : `<p class="wqr ok">✓ ${esc(ask.right)}</p><p>Already counted today.</p>`;
      result(line, res.ready ? 9 : 3.2);
      const u = box.querySelector('.wqu'); if (u) { u.focus({ preventScroll: true }); u.onclick = () => { P.unlock(k); dispatchEvent(new CustomEvent('errata:clear', { detail: { k, wild: true } })); result(`<p class="wqr ok">${esc(k)} unlocked</p><p>Its capsule now counts as known.</p>`, 2.4); }; }
    } else { e.st = 'hit'; setRow(e, 'hit'); fl(e, 'MISREAD', COL.hot);
      result(`<p class="wqr no">✗ ${esc(k)} = ${esc(ask.right)}</p><p>You picked ${esc(c)}${ask.why[c] ? ` (${esc(ask.why[c])})` : ''}. Counted as a miss: it starts over.</p>`, 4.2); }
  }
  function letGo() { if (!ask) return; const e = ask.e; if (!ask.done) { skipped.add(e.k); flee(e); } close(); }
  function close() { ask = null; box.hidden = true; box.innerHTML = ''; }
  function flee(e) { e.st = 'flee'; setRow(e, 'escape'); e.dir = e.x < o.cx() ? -1 : 1; e.v = 3.4; }
  function place() {
    if (!ask) return; const e = ask.e, g = geom(e), p = g.plates[0] || { x: g.sx, y: g.sy - 40, s: 30 };
    const bw = box.offsetWidth, bh = box.offsetHeight, gap = Math.max(26, p.s);
    let x = p.x - bw / 2, y = p.y - gap - bh; if (y < 70) y = p.y + gap;
    x = Math.max(12, Math.min(W - bw - 12, x)); y = Math.max(12, Math.min(H - bh - 12, y));
    box.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  }
  const fl = (e, s, c) => floats.push({ x: e.x, z: e.z, s, c, t: 0 });

  /* ---------- input: the archive asks first on press; any press elsewhere closes an open question ---------- */
  function press(x, y) {
    if (ask) { if (!ask.done) letGo(); else close(); return true; }
    const e = hitAt(x, y); if (!e) return false; open(e); return true;
  }
  addEventListener('pointermove', ev => { ptr = ev.pointerType === 'mouse' && ev.target === o.canvas ? [ev.clientX, ev.clientY] : null; });
  addEventListener('keydown', ev => { if (ask && ev.key === 'Escape') { ev.stopImmediatePropagation(); ev.preventDefault(); letGo(); } }, true);

  /* ---------- per frame ---------- */
  function clear() { if (drawn) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); drawn = false; } }
  function reset() { ents.forEach(unmesh); ents.length = 0; floats.length = 0; close(); hover = null; clear(); }
  function update(dt) {
    if (o.off()) { if (ents.length || ask) reset(); return; }
    const cx = o.cx(), wi = o.wingOf(cx);
    if (wi >= 0 && !DB) load();
    if (!ready()) return;
    if (!o.paused()) {
      // spawning: up to MAXN at once, scaled by the share of this wing still dormant
      if (wi >= 0) { const d = density(wi); d.t -= dt; const frac = d.all ? d.n / d.all : 0, want = d.n ? Math.max(1, Math.round(MAXN * frac * (W < 700 ? .6 : 1))) : 0;
        const live = ents.filter(e => e.wi === wi && e.st !== 'caught' && e.st !== 'flee').length;
        // a sparse corridor fills quickly, then tops up slowly; a failed spawn (no room at the edge) retries soon
        if ((spawnT -= dt) <= 0) { spawnT = (live < want / 2 ? .5 : 1.5 + 4 * (1 - frac)) + Math.random(); if (live < want && !spawn(wi)) spawnT = .25; } }
      for (let i = ents.length - 1; i >= 0; i--) { const e = ents[i]; e.rt += dt;
        if (e.st === 'emerge') { e.t += dt; e.a = Math.min(1, e.t / .5); e.z += .9 * dt; if (e.z >= e.zt * .8) { e.st = 'walk'; setRow(e, 'move'); e.t = rnd(1.5, 4); } }
        else if (e.st === 'walk') { e.x += e.dir * e.v * dt; e.z += Math.max(-.4 * dt, Math.min(.4 * dt, e.zt - e.z));
          if (o.wingOf(e.x + e.dir * .6) !== e.wi) e.dir = -e.dir;
          if ((e.t -= dt) <= 0) { const r = Math.random(); if (r < .3) { e.st = 'pause'; setRow(e, 'idle'); e.t = rnd(.6, 1.8); } else { if (r < .55) e.dir = -e.dir; e.zt = rnd(ZMIN, ZMAX); e.t = rnd(1.5, 4); } } }
        else if (e.st === 'pause') { if ((e.t -= dt) <= 0) { e.st = 'walk'; setRow(e, 'move'); e.t = rnd(1.5, 4); if (Math.random() < .4) e.dir = -e.dir; } }
        else if (e.st === 'hit') { if (rowDone(e)) flee(e); }
        else if (e.st === 'flee') { if (e.row === 'escape' && rowDone(e)) { unmesh(e); ents.splice(i, 1); continue; } }
        else if (e.st === 'caught') { if (rowDone(e)) { unmesh(e); ents.splice(i, 1); continue; } }
        if (Math.abs(e.x - cx) > FAR && e.st !== 'ask') { unmesh(e); ents.splice(i, 1); } }
      if (ask && ask.done && (ask.t -= dt) <= 0) close();
    }
    floats.forEach(f => f.t += dt); for (let i = floats.length - 1; i >= 0; i--) if (floats[i].t > 1.3) floats.splice(i, 1);
    hover = ptr && !ask && !o.paused() ? hitAt(ptr[0], ptr[1]) : null;
    // draw
    clear(); if (!ents.length && !floats.length) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawn = true;
    ents.slice().sort((a, b) => a.z - b.z).forEach(drawEnt);
    floats.forEach(f => { const [x, y] = proj(f.x, 1.1 + f.t * .5, f.z); ctx.save(); ctx.globalAlpha = Math.max(0, 1 - f.t / 1.3); ctx.font = '700 13px "M PLUS 1 Code",monospace'; ctx.textAlign = 'center';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(6,6,6,.8)'; ctx.strokeText(f.s, x, y); ctx.fillStyle = f.c; ctx.fillText(f.s, x, y); ctx.restore(); });
    if (ask) { const g = geom(ask.e); if (g.sx < -40 || g.sx > W + 40) letGo(); else place(); }
  }
  return window.KoyoWild.last = { update, press, reset, debug: () => ({ ents, dens, DB, geom: e => geom(e) }), get hovering() { return !!hover; }, get asking() { return !!ask; }, get count() { return ents.length; } };
}
window.KoyoWild = { create };
})();
