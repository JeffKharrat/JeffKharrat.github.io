/* Kanji Archive: PURGE DRILL. Errata (glitch creatures made of leaking kanji data) crawl along the corridor toward the
   maintenance unit; you read each one back into its capsule with the mouse only. Meaning is the main question.
   Launched from a wing terminal; uses that wing's kanji. Two clears on different days certify a kanji.
   Creatures: the paper mite family (batch one) and the baked batch five sprites (sprites rendered from 3D with the corridor's lights).
   Data: drill/choices-drill.json (look-alike meanings and reading traps for all 2,136 jōyō kanji). */
(function () {
'use strict';
const COL = { acid: '#D4FF2A', hot: '#FF2E6E', cyan: '#2EE6FF', violet: '#A98BFF', paper: '#ECEAE3', warm: '#FFD88A', ink: '#060606', rust: '#C0703E' };
const RW = { R: 'reading of', P: 'same phonetic', V: 'voicing trap', G: 'long-vowel trap', H: 'short-vowel trap', U: 'ō/ū trap', E: 'ending trap', W: 'vowel trap' };
// v: share of the arena width crossed per second; sc: size; b: sprite batch
const SPEC = {
  shimi: { b: 1, sc: .8, v: .046 }, mame: { b: 1, sc: .6, v: .074 }, naga: { b: 1, sc: .76, v: .036 }, shiori: { b: 1, sc: .76, v: .041 },
  haku: { b: 1, sc: .8, v: .062 }, haha: { b: 1, sc: .9, v: .027 },
  reibai: { b: 5, sc: .82, v: .03, kc: COL.cyan }, jabara: { b: 5, sc: .8, v: .042, kc: COL.acid }, tengai: { b: 5, sc: .8, v: .024, kc: COL.warm },
  shainsho: { b: 5, sc: .85, v: .03, kc: COL.paper }, daruma: { b: 5, sc: .9, v: .026, kc: COL.paper }, chochin: { b: 5, sc: .85, v: .03, kc: '#1a0a10' },
  hoshi: { b: 5, sc: .85, v: 0, kc: COL.acid }, kujira: { b: 5, sc: .62, v: .019 } };
const NAME = { shimi: '紙魚 paper mite', mame: '豆 pip mite', naga: '長 ribbon mite', shiori: '栞 bookmark mite', haku: '箔 foil mite', haha: '母 brood mite',
  reibai: '冷媒 coolant jelly', jabara: '蛇腹 bellows duct', tengai: '天蓋 loose lamp', shainsho: '社員証 badge ghost', daruma: '達磨 target daruma',
  chochin: '提灯 dead lantern', hoshi: '胞子 mould bloom', kujira: '回廊鯨 corridor whale' };
const WINCOL = [COL.hot, COL.acid, COL.cyan, COL.violet, COL.paper, COL.hot, COL.cyan];
/* Progress, per kanji. clears: days it was answered cleanly (no wrong pick, no escape, no hint). misses: days it was
   missed. unlocked: the day the player confirmed they know it. A kanji's streak is its clean days after its last miss;
   2 clean days on a dormant kanji make it ready to unlock. Everything is dates, so saves merge as unions. */
// guest view (index.html?guest): results live in memory only, so a visitor never writes to this browser's save
const MEM = {};
const box = key => window.KA_GUEST ? { get() { try { return JSON.parse(MEM[key] || '{}'); } catch (e) { return {}; } }, set(v) { MEM[key] = JSON.stringify(v); } } : ({ get() { try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) { return {}; } },
  set(v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} } });
const store = box('errata.clears'), missStore = box('errata.misses'), unlockStore = box('errata.unlocked');
const dn = d => { const [y, m, dd] = d.split('-').map(Number); return y * 1e4 + m * 100 + dd; };
const NEED = 2;
function status(k, c = store.get(), m = missStore.get(), u = unlockStore.get()) {
  const last = Math.max(0, ...(m[k] || []).map(dn)), clean = (c[k] || []).filter(d => dn(d) > last).length;
  return { clean, missed: last > 0, weak: last > 0 && clean === 0, unlocked: !!u[k], ready: !u[k] && clean >= NEED };
}
// consecutive days with any drill result, ending today (or yesterday, so the streak survives until today's drill)
function streak() { const days = new Set([...Object.values(store.get()), ...Object.values(missStore.get())].flat()); let n = 0;
  const d = new Date(); if (!days.has(dkey(d))) d.setDate(d.getDate() - 1);
  while (days.has(dkey(d))) { n++; d.setDate(d.getDate() - 1); } return n; }
const dkey = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
const SCOPES = { mix: ['Mix', 'needs-work kanji first, then the rest'], dormant: ['Dormant', 'kanji you don\'t study in Anki: find the ones you already know'],
  weak: ['Needs work', 'kanji you missed and haven\'t answered cleanly since'], review: ['Review', 'stasis and tarnished kanji from your deck'] };
const scopeStore = { get() { try { return localStorage.getItem('errata.scope') || 'mix'; } catch (e) { return 'mix'; } }, set(v) { try { localStorage.setItem('errata.scope', v); } catch (e) {} } };
const addDay = (st, k) => { const a = st.get(), d = today(); a[k] = a[k] || []; if (a[k].includes(d)) return false; a[k].push(d); st.set(a); return true; };
function unlock(k) { const u = unlockStore.get(); if (u[k]) return; u[k] = today(); unlockStore.set(u); dispatchEvent(new CustomEvent('errata:unlock', { detail: { k } })); }
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const MARKUP = `<canvas id="pd" aria-label="Purge drill"></canvas><div id="pdo">
<div class="pdh"><span id="pdT"></span><span id="pdS"></span><button id="pdX" type="button">✕ End drill</button></div>
<div class="pdw" id="pdW"></div>
<div class="pds" id="pdL" hidden><div class="pdp"><p class="pdk">+ PURGE DRILL +</p><h2 id="pdLT">Waking the errata</h2><p id="pdLS">loading sprites and choices…</p></div></div>
<div class="pds" id="pdI" hidden><div class="pdp"><p class="pdk" id="pdIK"></p><h2>Errata in this section</h2>
<p>Kanji data is leaking out of the capsules here and crawling toward Unit 01. Read each one back into place before it reaches the unit.</p>
<ul><li><b>Click</b> a creature, then pick its <b>English meaning</b>. Time slows while you choose. Ribbon mites and bellows ducts also ask for a reading.</li>
<li>A wrong pick tells you what you clicked (<span class="kj">本</span> = book) and splits, speeds up or angers the creature.</li>
<li><b>Loose lamps</b>: drag the pool of light onto the capsule that shows the same kanji. <b>Mould blooms</b> block the corridor until cleared.</li>
<li>Clears less than 2 seconds apart build a combo. Every miss comes back inside the corridor whale at the end.</li>
<li>Kanji you miss come back first in your next drills and fill the whale's windows until you answer them cleanly.</li>
<li>A kanji answered with no mistake counts as a <b>clean</b> day. Two clean days on a kanji you don't study in Anki, with no miss in between, and the report offers to <b>unlock</b> it.</li></ul>
<p class="pdk2">Drill on <span id="pdStk"></span></p><div class="pdsc" id="pdSc" role="group" aria-label="Which kanji to drill"></div>
<button class="pdgo" id="pdGo" type="button">Start drill</button></div></div>
<div class="pds" id="pdE" hidden><div class="pdp"><p class="pdk" id="pdEK"></p><h2 id="pdET"></h2><p id="pdES"></p><div class="pdu" id="pdU" hidden></div><div class="res" id="pdR"></div>
<div class="row"><button class="pdgo" id="pdA" type="button">Run it again</button><button class="pdgo alt" id="pdB" type="button">Back to the corridor</button></div></div></div>
</div>`;

function create(o) {
  const { root, base = '', proj } = o, reduce = !!o.reduce;
  const host = document.createElement('div'); host.id = 'purge'; host.hidden = true; host.innerHTML = MARKUP; root.appendChild(host);
  const q = id => host.querySelector('#' + id);
  const cv = q('pd'), ctx = cv.getContext('2d'), wl = q('pdW');
  let DB = null, A1 = null, A5 = null, IMG = {}, loading = null, dpr = 1, W = 0, H = 0;
  let scope = scopeStore.get(), S = null, wing = 0, active = false, OV = null, drag = null, fogT = 0, holo = [], hoverHolo = -1;

  /* ---------- assets, loaded the first time a drill starts ---------- */
  const img = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(src)); i.src = src; });
  function load() {
    if (loading) return loading;
    const p = base + 'drill/';
    let done = 0; const tick = n => { done++; q('pdLS').textContent = `loading sprites and choices… ${Math.round(done / n * 100)}%`; };
    loading = (async () => {
      if (!DB) { const [db, a1, a5] = await Promise.all([fetch(p + 'choices-drill.json').then(r => r.json()), fetch(p + 's1/atlas.json').then(r => r.json()), fetch(p + 's5/atlas5.json').then(r => r.json())]);
        DB = db.kanji; A1 = a1.sheets; A5 = a5; }
      const list = [...Object.keys(A1).map(k => [k, p + 's1/' + A1[k].file]), ...Object.keys(A5).map(k => [k, p + 's5/' + k + '.webp'])];
      await Promise.all(list.map(([k, src]) => img(src).then(i => { IMG[k] = i; tick(list.length); })));
    })();
    loading.catch(() => { loading = null; });
    return loading;
  }

  /* ---------- choices ---------- */
  function pick3(d) { const top = d.slice(0, 2), rest = d.slice(2); const third = rest.length ? (Math.random() < .6 ? rest[0] : rest[Math.random() * rest.length | 0]) : null; return [...top, ...(third ? [third] : [])]; }
  function meaningOpts(k, n = 3) { const r = DB[k], opts = pick3(r[3]).slice(0, n), why = {}; opts.forEach(([lb, src]) => why[lb] = src ? `${src} = ${lb}` : ''); return { options: [r[0], ...opts.map(x => x[0])], why, mean: 1 }; }
  function readOpts(k, kind) { const r = DB[k][kind === 'on' ? 4 : 5]; if (!r) return null; const opts = pick3(r[1]), why = {};
    opts.forEach(([c, src, code]) => why[c] = src ? `${c} is ${src}` : (RW[code[0]] || '')); return { options: [r[0], ...opts.map(x => x[0])], why, kind }; }
  function readAny(k) { const on = DB[k][4], kun = DB[k][5]; return readOpts(k, kun && (!on || Math.random() < .5) ? 'kun' : 'on'); }
  const Qc = (e, key, make) => { e.q = e.q || {}; return e.q[key] = e.q[key] || make(); };

  /* ---------- arena: the corridor section in view, in metres ---------- */
  // screen x is affine in world x along a fixed (y, z) line, so two projections give the mapping both ways
  function lineAt(y, z) { const a = proj(-10 + o.cx(), y, z), b = proj(10 + o.cx(), y, z); return { x0: o.cx() - 10, k: (b[0] - a[0]) / 20, sx0: a[0], sy: a[1] }; }
  const toScreen = (x, y, z) => { const p = proj(x, y, z); return [p[0], p[1]]; };
  const ppm = (x, z) => { const a = proj(x, 0, z), b = proj(x, 1, z); return Math.abs(a[1] - b[1]); };
  const worldX = (sx, z) => { const l = lineAt(0, z); return l.x0 + (sx - l.sx0) / l.k; };
  function arena() { const z = 2.4, l = worldX(0, z), r = worldX(W, z); return { l, r, w: r - l, mid: (l + r) / 2 }; }

  /* ---------- run setup ---------- */
  function buildRun() {
    const all = o.wingKanji(wing).filter(k => DB[k]), { focus, rest } = scopePool(all, scope);
    // the chosen focus first (weak ones at its head), then the rest of the wing so a small focus still fills the waves
    const pool = [...focus, ...rest], used = new Set();
    const take = (test = () => true) => { const k = pool.find(k => !used.has(k) && test(k)) || pool.find(k => !used.has(k)) || pool[0]; used.add(k); return k; };
    const looks = k => [...DB[k][6]].filter(c => DB[c]).length >= 2, both = k => DB[k][4] && DB[k][5], any = k => DB[k][4] || DB[k][5];
    const parts = k => DB[k][7].length === 2 && [...DB[k][7]].every(c => DB[c]);
    const w = (t, type, test) => [t, type, take(test)];
    const waves = [
      [w(0, 'shimi'), w(1.8, 'shimi'), w(3.6, 'shimi'), w(6.5, 'mame'), w(6.8, 'mame'), w(7.1, 'mame'), w(7.4, 'mame'), w(10, 'reibai')],
      [w(0, 'naga', both), w(2.5, 'daruma'), w(5, 'shiori'), w(7.5, 'jabara', any), w(10.5, 'haku'), w(12.5, 'chochin')],
      [w(0, 'hoshi'), w(1.5, 'tengai', looks), w(5.5, 'shainsho'), w(8.5, 'haha', parts), w(11.5, 'shimi')]];
    return { waves, pool, used, take };
  }
  function scopePool(all, sc) {
    const c = store.get(), m = missStore.get(), u = unlockStore.get(), st = {}; all.forEach(k => st[k] = status(k, c, m, u));
    const state = k => o.stateOf ? o.stateOf(k) : 0, weak = k => st[k].weak;
    const pick = test => { const a = all.filter(test); return [...shuffle(a.filter(weak)), ...shuffle(a.filter(k => !weak(k)))]; };
    let focus;
    if (sc === 'dormant') focus = pick(k => state(k) === 0 && !u[k]);
    else if (sc === 'weak') focus = shuffle(all.filter(weak));
    else if (sc === 'review') { const t = all.filter(k => state(k) === 3), s1 = all.filter(k => state(k) === 1); focus = [...shuffle(t.filter(weak)), ...shuffle(t.filter(k => !weak(k))), ...shuffle(s1.filter(weak)), ...shuffle(s1.filter(k => !weak(k)))]; }
    else focus = [...shuffle(all.filter(weak)).slice(0, 8)];
    const inF = new Set(focus), others = all.filter(k => !inF.has(k));
    const rest = [...shuffle(others.filter(k => !u[k])), ...shuffle(others.filter(k => u[k]))];
    return { focus, rest, st };
  }
  function scopeCounts(wi) { const all = o.wingKanji(wi).filter(k => DB[k]), r = {};
    for (const sc in SCOPES) r[sc] = sc === 'mix' ? all.length : scopePool(all, sc).focus.length; return r; }
  function intro(wi) {
    const n = scopeCounts(wi); if (!n[scope] && scope !== 'mix') scope = 'mix';
    q('pdSc').innerHTML = Object.entries(SCOPES).map(([k, [lb, ds]]) => `<button type="button" data-s="${k}" aria-pressed="${k === scope}" ${n[k] ? '' : 'disabled'}><b>${lb}</b><em>${n[k]}</em><span>${ds}</span></button>`).join('');
    q('pdSc').querySelectorAll('button').forEach(b => b.onclick = () => { scope = b.dataset.s; scopeStore.set(scope); intro(wi); });
    const sk = streak(); q('pdStk').textContent = sk ? `drill streak · ${sk} day${sk > 1 ? 's' : ''}` : 'no drill streak yet';
  }
  function reset() {
    const run = buildRun();
    S = { run, wave: -1, waveT: 0, queue: [], ents: [], t: 0, ts: 1, res: {}, order: [], missed: [], combo: 0, best: 0, lastClear: -9, score: 0, bleed: 0,
      banner: null, flash: [], boss: null, over: false, scan: 0 };
    const chars = run.waves.flat().map(x => x[2]).join('') + run.pool.slice(0, 60).join('');
    document.fonts && document.fonts.load('700 40px "Noto Sans JP"', chars).catch(() => {});
    nextWave();
  }
  function nextWave() {
    S.wave++; S.waveT = 0;
    if (S.wave < 3) { S.queue = S.run.waves[S.wave].map(([t, type, k]) => ({ t, type, k })); S.banner = { txt: 'WAVE ' + (S.wave + 1) + ' / 3', t: 2.2 }; return; }
    S.queue = []; spawnBoss();
  }

  /* ---------- entities ---------- */
  function spawn(type, k, x, extra = {}) {
    const sp = SPEC[type], a = arena(), z = type === 'kujira' ? .9 : type === 'tengai' ? 1.2 : 1.15 + Math.random() * .7;
    const e = Object.assign({ type, k, b: sp.b, sc: sp.sc, z, x: x ?? a.r + (sp.b === 5 ? 1.6 : .8), v: sp.v * a.w, row: sp.b === 1 ? 'move' : 'idle', rt: Math.random() * 2,
      alive: true, dying: false, stage: 0, flip: sp.b === 1 || type === 'kujira', id: Math.random(), born: S.t }, extra);
    if (type === 'hoshi') { e.x = a.mid + a.w * .12; e.row = 'idle'; }
    if (k && !S.res[k] && !extra.window) S.order.push(k);
    S.ents.push(e); return e;
  }
  function spawnBoss() {
    const fill = S.run.take, ks = [...new Set(S.missed)].slice(0, 7);
    // pad the windows with kanji still marked needs-work from earlier drills before random ones
    const c = store.get(), m = missStore.get(), u = unlockStore.get();
    const old = shuffle(o.wingKanji(wing).filter(k => DB[k] && !ks.includes(k) && status(k, c, m, u).weak));
    while (ks.length < 4 && old.length) ks.push(old.pop());
    while (ks.length < 4) ks.push(fill());
    const e = spawn('kujira', null, undefined, { wins: ks.map(k => ({ k, done: false })) });
    ks.forEach(k => { if (!S.res[k] && !S.order.includes(k)) S.order.push(k); });
    S.boss = e; S.banner = { txt: '回廊鯨 · CORRIDOR WHALE', t: 2.6 }; o.glitch(.6);
  }
  const rowOf = e => e.b === 1 ? A1[e.type].anims[e.row] : A5[e.type].rows[e.row];
  const hasRow = (e, r) => !!(e.b === 1 ? A1[e.type].anims[r] : A5[e.type].rows[r]);
  function setRow(e, r) { if (!hasRow(e, r)) r = e.b === 1 ? 'move' : 'idle'; e.row = r; e.rt = 0; }
  const baseRow = e => e.b === 1 ? (e.type === 'hoshi' ? 'idle' : 'move') : (e.type === 'shainsho' && OV && OV.e === e ? 'bow' : 'idle');
  function frameOf(e) {
    const r = rowOf(e), n = e.b === 1 ? r.frames : r.n, i = Math.floor(e.rt * r.fps);
    return r.loop ? i % n : Math.min(n - 1, i);
  }
  const rowDone = e => { const r = rowOf(e), n = e.b === 1 ? r.frames : r.n; return !r.loop && e.rt * r.fps >= n + (e.b === 5 ? r.fps * .25 : 0); };

  // geometry of one creature this frame: screen scale, frame origin, kanji plates
  function geom(e) {
    const f = frameOf(e), k = ppm(e.x, e.z), [sx, sy] = toScreen(e.x, 0, e.z);
    if (e.b === 1) {
      const sh = A1[e.type], r = sh.anims[e.row], s = k * e.sc * 1.8 / 256, gy = sh.ground || 230;
      const plates = (r.plates[f] || []).map(p => ({ x: sx + (p[0] - 128) * (e.flip ? -1 : 1) * s, y: sy + (p[1] - gy) * s, s: p[2] * s, a: p[3], sq: 1 }));
      return { f, s, w: 256, h: 256, ox: 128, oy: gy, sx, sy, plates, src: [f * 256, r.row * 256] };
    }
    const a = A5[e.type], r = a.rows[e.row], [fw, fh] = a.frame, s = k / a.ppu * e.sc;
    const anc = r.anchors[f] || [];
    const plates = anc.map(p => ({ x: sx + (p[0] - fw / 2) * (e.flip ? -1 : 1) * s, y: sy + (p[1] - fh) * s, s: p[2] * s, sq: p[3] ? .42 : 1, a: p[4] ?? 1 }));
    return { f, s, w: fw, h: fh, ox: fw / 2, oy: fh, sx, sy, plates, src: [(f % a.cols) * fw, (r.row + Math.floor(f / a.cols)) * fh] };
  }
  const mainPlate = (e, g) => { g = g || geom(e); if (e.type === 'kujira') { const i = curWin(e); return g.plates[i >= 0 ? i : 0]; } return g.plates[0]; };
  const curWin = e => { for (let i = e.wins.length - 1; i >= 0; i--) if (!e.wins[i].done) return i; return -1; };

  /* ---------- drawing ---------- */
  function glyph1(ch, x, y, s, a) {
    if (!ch || a < .03) return; ctx.save(); ctx.globalAlpha = a; ctx.font = `700 ${s * .78}px "Noto Sans JP",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = a * .6; ctx.fillStyle = COL.cyan; ctx.fillText(ch, x - s * .03, y + s * .03); ctx.fillStyle = COL.hot; ctx.fillText(ch, x + s * .03, y + s * .03);
    ctx.globalAlpha = a; ctx.fillStyle = COL.ink; ctx.fillText(ch, x, y + s * .03); ctx.restore();
  }
  function glyph5(ch, x, y, S0, col, sq, a) {
    if (!ch || S0 < 2 || a < .03) return; ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(1, sq); ctx.font = `700 ${S0}px "Noto Sans JP",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = S0 * .14; ctx.strokeStyle = 'rgba(6,6,6,.85)'; ctx.strokeText(ch, 0, 0);
    ctx.globalAlpha = a * .75; ctx.fillStyle = COL.cyan; ctx.fillText(ch, -S0 * .035, 0); ctx.fillStyle = COL.hot; ctx.fillText(ch, S0 * .035, 0);
    ctx.globalAlpha = a; ctx.shadowColor = col; ctx.shadowBlur = S0 * .35; ctx.fillStyle = col; ctx.fillText(ch, 0, 0); ctx.restore();
  }
  function drawEnt(e) {
    const g = geom(e), im = IMG[e.type]; if (!im) return;
    const dw = g.w * g.s, dh = g.h * g.s, dx = g.sx - g.ox * g.s, dy = g.sy - g.oy * g.s;
    ctx.save(); ctx.globalAlpha = e.fade != null ? Math.max(0, e.fade) : 1;
    if (e.fade != null) { ctx.translate((Math.random() - .5) * 8 * (1 - e.fade), 0); }
    if (e.flip) { ctx.translate(g.sx * 2, 0); ctx.scale(-1, 1); }
    const qs = im.naturalWidth / (e.b === 1 ? 2048 : A5[e.type].cols * A5[e.type].frame[0]);   // sheets ship downscaled
    ctx.drawImage(im, g.src[0] * qs, g.src[1] * qs, g.w * qs, g.h * qs, dx, dy, dw, dh); ctx.restore();
    if (e.fade != null && e.fade < .05) return;
    const lit = e.type !== 'chochin' || e.row !== 'dark';
    g.plates.forEach((p, i) => {
      let ch = e.k, col = SPEC[e.type].kc || COL.paper;
      if (e.type === 'haha') ch = i === 0 ? e.k : (e.parts || [])[i - 1] || '';
      if (e.type === 'kujira') { const wn = e.wins[i]; if (!wn || wn.done) return; ch = wn.k; col = WINCOL[i]; }
      const a = p.a * (e.fade ?? 1) * (lit ? 1 : .15);
      if (e.b === 1) glyph1(ch, p.x, p.y, p.s, a); else glyph5(ch, p.x, p.y, p.s * (e.type === 'tengai' ? 1 : .95), col, p.sq, a * (e.type === 'tengai' ? .85 : 1));
    });
    if (OV && OV.e === e) { const p = mainPlate(e, g); if (p) brackets(p.x, p.y, Math.max(24, p.s * .8)); }
    if (drag && drag.e === e) { const p = g.plates[0]; if (p) brackets(p.x, p.y, Math.max(30, p.s)); }
  }
  function brackets(x, y, r) {
    ctx.strokeStyle = COL.acid; ctx.lineWidth = 3;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { ctx.beginPath(); ctx.moveTo(x + a * r, y + b * (r - 10)); ctx.lineTo(x + a * r, y + b * r); ctx.lineTo(x + a * (r - 10), y + b * r); ctx.stroke(); });
  }
  // the capsules in view show holographic candidates while a loose lamp is out
  function drawHolo() {
    holo.forEach((h, i) => {
      const [x0, y0] = toScreen(h.p.cx - .27, 2.92, .25), [x1, y1] = toScreen(h.p.cx + .27, .72, .25), w = x1 - x0, hh = y1 - y0;
      h.rect = [x0, y0, w, hh]; const on = drag && hoverHolo === i;
      ctx.save(); ctx.globalAlpha = .86; ctx.fillStyle = on ? 'rgba(212,255,42,.22)' : 'rgba(46,230,255,.10)'; ctx.fillRect(x0, y0, w, hh);
      ctx.strokeStyle = on ? COL.acid : 'rgba(46,230,255,.7)'; ctx.lineWidth = on ? 3 : 1.5; ctx.setLineDash(drag ? [6, 5] : []); ctx.strokeRect(x0, y0, w, hh); ctx.setLineDash([]);
      ctx.globalAlpha = 1; ctx.font = `700 ${Math.min(w * .78, 72)}px "Noto Sans JP",sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = on ? COL.acid : '#BFF6FF'; ctx.shadowColor = COL.cyan; ctx.shadowBlur = 14; ctx.fillText(h.k, x0 + w / 2, y0 + hh * .45); ctx.restore();
      ctx.font = '600 11px "M PLUS 1 Code",monospace'; ctx.fillStyle = 'rgba(46,230,255,.9)'; ctx.textAlign = 'center'; ctx.fillText('RE-INDEX SLOT', x0 + w / 2, y1 + 14);
    });
  }
  function drawFog(t) {
    if (fogT <= 0) return; const a = arena(), [cx0, cy] = toScreen(a.mid, 1.2, 2.4), k = ppm(a.mid, 2.4);
    ctx.save(); ctx.globalAlpha = Math.min(1, fogT / 1.2) * .85;
    for (let i = 0; i < 7; i++) { const x = cx0 + Math.sin(t * .4 + i * 1.7) * k * 2.4, y = cy + Math.cos(t * .3 + i) * k * .5, r = k * (1.1 + .3 * i % 3);
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(160,190,90,.55)'); gr.addColorStop(1, 'rgba(160,190,90,0)'); ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
    ctx.restore();
  }
  function drawScan() {
    if (!OV || !o.robot) return; const p = mainPlate(OV.e); if (!p) return;
    const [hx, hy] = toScreen(o.robot.x + .12, 1.62, o.robot.z + .2);
    ctx.save(); ctx.strokeStyle = COL.acid; ctx.setLineDash([6, 5]); ctx.lineWidth = 2; ctx.globalAlpha = .9; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(p.x, p.y); ctx.stroke(); ctx.restore();
    ctx.fillStyle = COL.acid; ctx.fillRect(hx - 4, hy - 4, 8, 8);
  }
  function drawDock() {
    if (!o.robot) return; const x = dockX(), [ax, ay] = toScreen(x, 0, 1.6), [bx, by] = toScreen(x, 0, 3.2), [cx0, cy0] = toScreen(x, 2.2, 1.6);
    ctx.save(); ctx.strokeStyle = 'rgba(255,46,110,.85)'; ctx.lineWidth = 2; ctx.setLineDash([10, 6]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(cx0, cy0); ctx.globalAlpha = .4; ctx.stroke(); ctx.restore();
  }
  function drawHud(t) {
    if (S.banner && S.banner.t > 0) {
      const a = Math.min(1, S.banner.t * 1.5), y = H * .3; ctx.save(); ctx.globalAlpha = a; ctx.font = '800 30px Tektur, sans-serif'; const w = ctx.measureText(S.banner.txt).width + 60;
      ctx.fillStyle = o.wingCol(wing); ctx.fillRect(W / 2 - w / 2, y - 30, w, 60); ctx.fillStyle = COL.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '800 30px Tektur, "Noto Sans JP", sans-serif'; ctx.fillText(S.banner.txt, W / 2, y + 1); ctx.restore();
    }
    S.flash.forEach(f => { ctx.save(); ctx.globalAlpha = Math.min(1, f.t * 2); ctx.font = '600 15px "M PLUS 1 Code",monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const tw = ctx.measureText(f.txt).width + 16, y = f.y - (1.6 - f.t) * 26; ctx.fillStyle = 'rgba(6,6,6,.78)'; ctx.fillRect(f.x - tw / 2, y - 12, tw, 24);
      ctx.fillStyle = f.c || (/WRONG|DECOY|SPLIT|FASTER|FIRST|DRAG|ESCAPED|BOLTED|ROLL|SPORES|DARK/.test(f.txt) ? COL.hot : COL.acid); ctx.fillText(f.txt, f.x, y); ctx.restore(); });
    if (S.ts < 1) { ctx.font = '600 13px "M PLUS 1 Code",monospace'; ctx.fillStyle = COL.cyan; ctx.textAlign = 'left'; ctx.fillText('TIME ×0.2 · READING', 30, H - 78); }
  }
  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); if (!S) return;
    drawDock(); if (holo.length) drawHolo();
    S.ents.slice().sort((a, b) => a.z - b.z).forEach(drawEnt);
    drawFog(t); drawScan(); drawHud(t);
  }

  /* ---------- the answer wheel (DOM, so it stays crisp and keyboard reachable) ---------- */
  function closeOv() { wl.innerHTML = ''; OV = null; if (S) S.ts = 1; }
  function openWheel(e, opts) {
    closeOv(); S.ts = .2; const box = document.createElement('div'); box.className = 'wheel' + (opts.mean ? ' mean' : ''); wl.append(box);
    const correct = opts.options[0], list = shuffle(opts.options);
    OV = { e, box, opts, timer: opts.timer || 0, t0: performance.now() };
    const pr = document.createElement('div'); pr.className = 'prompt'; pr.innerHTML = esc(opts.prompt) + (opts.kanji ? '' : ` <span class="kj">${esc(opts.k || e.k)}</span>`); box.append(pr);
    list.forEach(v => { const b = document.createElement('button'); b.type = 'button';
      if (opts.kind) b.innerHTML = esc(v).replace(/\((.*?)\)/, '<span class="oku">$1</span>'); else b.textContent = v;
      if (opts.kanji) b.className = 'kj'; else if (opts.kind) b.className = 'kana';
      if (opts.teach && v === correct) b.classList.add('teach');
      b.onpointerdown = ev => ev.stopPropagation(); b.onclick = ev => { ev.stopPropagation(); answer(v === correct, b, opts.why && opts.why[v]); }; box.append(b); });
    if (opts.timer) { const tb = document.createElement('div'); tb.className = 'timer'; box.append(tb); OV.tb = tb; }
    placeOv(); box.querySelector('button')?.focus({ preventScroll: true });
  }
  function placeOv() {
    if (!OV) return; const btns = [...OV.box.querySelectorAll('button')];
    if (OV.tb) { const left = Math.max(0, 1 - (performance.now() - OV.t0) / OV.timer); OV.tb.style.width = (btns[0].offsetWidth * 2 * left) + 'px'; }
    if (OV.placed === W + 'x' + H) return; OV.placed = W + 'x' + H;   // placed once where the creature was, so the buttons hold still under the cursor
    const p = mainPlate(OV.e) || { x: W / 2, y: H / 2, s: 40 };
    const bw = btns[0].offsetWidth, bh = btns[0].offsetHeight, gx = bw / 2 + 5, gy = bh / 2 + 5, n = btns.length;
    const x = Math.max(bw + 16, Math.min(W - bw - 16, p.x)), y = Math.max(bh * 2 + 120, Math.min(H - bh - 110, p.y - Math.max(20, p.s * .6) - gy - 14));
    OV.box.style.left = x + 'px'; OV.box.style.top = y + 'px';
    btns.forEach((b, i) => { const col = n === 3 ? [-1, 1, 0][i] : (i % 2 ? 1 : -1), row = n === 3 ? (i < 2 ? -1 : 1) : (i < 2 ? -1 : 1); b.style.left = col * gx + 'px'; b.style.top = row * gy + 'px'; });
    const pr = OV.box.querySelector('.prompt'); pr.style.left = '0px'; pr.style.top = (-bh - 30) + 'px';
    if (OV.tb) { OV.tb.style.left = '0px'; OV.tb.style.top = (bh + 24) + 'px'; }
  }
  function answer(ok, b, why) {
    const ov = OV; if (!ov) return; b.classList.add(ok ? 'ok' : 'no'); const e = ov.e;
    if (!ok && why) { const p = mainPlate(e) || { x: W / 2, y: H / 2 }; flash(p.x, p.y - 70, why, COL.cyan, 2); }
    setTimeout(() => { if (OV !== ov) return; closeOv(); if (!e.alive || e.dying) return; ok ? right(e, ov.opts.step) : wrong(e, ov.opts.step); }, ok ? 150 : 300);
  }
  const flash = (x, y, txt, c, t = 1.2) => S.flash.push({ x: Math.max(120, Math.min(W - 120, x)), y: Math.max(130, y), txt, c, t });
  const fl = (e, txt, c, t) => { const p = mainPlate(e); flash(p ? p.x : toScreen(e.x, 0, e.z)[0], (p ? p.y : H / 2) - 60, txt, c, t); };

  const rp = r => r && (r.kind === 'kun' ? 'reading (kun\'yomi)' : 'reading (on\'yomi)');
  function ask(e) {
    const k = e.k, T = e.type;
    if (T === 'kujira') { const i = curWin(e); if (i < 0) return; e.ask = i; const wk = e.wins[i].k; return openWheel(e, { prompt: 'window ' + (e.wins.length - i) + ' · meaning', k: wk, ...Qc(e, 'w' + i, () => meaningOpts(wk)), step: 'win' }); }
    if (T === 'tengai') { fl(e, 'DRAG THE LIGHT TO ITS CAPSULE', COL.hot, 1); return; }
    if ((T === 'naga' || T === 'jabara') && e.stage) { const r = Qc(e, 'r', () => readAny(k)); if (!r) return kill(e); return openWheel(e, { prompt: 'now its ' + rp(r), ...r, step: 'final' }); }
    if (T === 'naga' || T === 'jabara') return openWheel(e, { prompt: 'meaning', ...Qc(e, 'm', () => meaningOpts(k)), step: 'first' });
    if (T === 'haku') return openWheel(e, { prompt: 'quick: meaning', ...Qc(e, 'm', () => meaningOpts(k)), step: 'final', timer: 4000 });
    if (T === 'shainsho') { setRow(e, 'bow'); return openWheel(e, { prompt: 'it offers its badge · meaning', ...Qc(e, 'm', () => meaningOpts(k, 2)), step: 'final' }); }
    const st = store.get(), teach = T === 'shiori' && !(st[k] && st[k].length);
    if (teach) e.hinted = true;
    openWheel(e, { prompt: teach ? 'new card · meaning' : T === 'daruma' ? 'paint the eye · meaning' : 'meaning', ...Qc(e, 'm', () => meaningOpts(k)), step: 'final', teach });
  }
  function right(e, step) {
    if (step === 'first') { e.stage = 1; fl(e, e.type === 'jabara' ? 'FRONT FLANGE PINNED' : 'MEANING ✓', COL.acid, .8); if (!Qc(e, 'r', () => readAny(e.k))) return kill(e); return ask(e); }
    if (step === 'win') {
      const i = e.ask; e.wins[i].done = true; score(e, e.wins[i].k, 120); setRow(e, 'hit');
      if (curWin(e) < 0) { e.opening = 2.4; setRow(e, 'open'); S.score += 500; fl(e, '+ INDEX RESTORED +', COL.acid, 1.6); o.glitch(.5); }
      return;
    }
    kill(e);
  }
  function wrong(e, step) {
    S.combo = 0; const T = e.type;
    if (T === 'kujira') { e.v *= 1.18; setRow(e, 'hit'); fl(e, 'FASTER', COL.hot); markMiss(e.wins[e.ask].k); return; }
    markMiss(e.k); setRow(e, 'hit'); o.glitch(.15);
    if (['shimi', 'mame', 'naga', 'shiori', 'haha'].includes(T) && !e.clone) { const c = spawn('mame', e.k, e.x + .6, { clone: 1, z: e.z + .1 }); c.v = SPEC.mame.v * arena().w; fl(e, 'SPLIT', COL.hot); return; }
    if (T === 'daruma') { e.roll = 1.25; e.nextRow = 'roll'; fl(e, 'IT ROLLS AT YOU', COL.hot); return; }
    if (T === 'chochin') { e.nextRow = 'dark'; e.darkT = 3; e.v *= 1.3; fl(e, 'IT WENT DARK', COL.hot); return; }
    if (T === 'hoshi') { e.nextRow = 'pop'; fogT = 3.5; fl(e, 'SPORES', COL.hot); return; }
    if (T === 'reibai') { e.v *= 1.4; fl(e, 'FROST SPRAY · FASTER', COL.hot); return; }
    e.v *= 1.35; fl(e, T === 'shainsho' ? 'IT BOWS AGAIN, CLOSER' : 'FASTER', COL.hot);
  }
  function markMiss(k) { if (!k) return; S.res[k] = 'miss'; if (!S.missed.includes(k)) S.missed.push(k); if (addDay(missStore, k)) o.onClear(k); }
  function score(e, k, pts = 100) {
    S.combo = S.t - S.lastClear < 2 ? S.combo + 1 : 1; S.lastClear = S.t; S.best = Math.max(S.best, S.combo); S.score += pts * S.combo;
    if (k) { if (S.res[k] === 'miss' || S.res[k] === 'late') S.res[k] = 'late'; else if (e.hinted || S.res[k] === 'hint') S.res[k] = 'hint'; else S.res[k] = 'ok';
      if (S.res[k] === 'ok' && addDay(store, k)) o.onClear(k);
      dispatchEvent(new CustomEvent('errata:clear', { detail: { k } })); }
    fl(e, S.combo > 1 ? 'COMBO ×' + S.combo : '+ REINDEXED +', COL.acid, .9);
  }
  function kill(e) {
    score(e, e.k); setRow(e, 'defeat'); e.dying = true;
    if (e.type === 'haha' && e.parts) e.parts.forEach((c, i) => { const m = spawn('mame', c, e.x + (i ? .5 : -.4), { part: 1, z: e.z + .05 * i }); m.v = SPEC.mame.v * arena().w * .8; });
    if (e.type === 'tengai') holo = [];
  }

  /* ---------- input ---------- */
  const ptr = ev => { const r = cv.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; };
  function hit(px, py) {
    let best = null, bd = 1e9;
    S.ents.forEach(e => { if (!e.alive || e.dying || e.fade != null) return; const g = geom(e);
      const cand = e.type === 'kujira' ? g.plates.filter((p, i) => e.wins[i] && !e.wins[i].done) : g.plates.slice(0, 1);
      cand.forEach(p => { const r = Math.max(46, p.s * 1.1), d = Math.hypot(px - p.x, (py - p.y) * (p.sq < 1 ? .6 : 1)); if (d < r && d < bd) { bd = d; best = e; } });
      // also the body, for the small mites
      const bx = g.sx, by = g.sy - g.h * g.s * .35, rw = g.w * g.s * .3, rh = g.h * g.s * .3;
      if (e.b === 1 && Math.abs(px - bx) < rw && Math.abs(py - by) < rh) { const d = Math.hypot(px - bx, py - by) + 30; if (d < bd) { bd = d; best = e; } } });
    return best;
  }
  cv.addEventListener('pointerdown', ev => {
    if (!S || S.over) return; ev.preventDefault(); const [px, py] = ptr(ev), e = hit(px, py);
    if (!e) { closeOv(); return; }
    if (e.type === 'tengai') { closeOv(); drag = { e, ox: e.x - worldX(px, e.z), start: e.x }; cv.setPointerCapture(ev.pointerId); return; }
    if (e.type === 'kujira') { const g = geom(e); let bi = -1, bd = 1e9; g.plates.forEach((p, i) => { if (!e.wins[i] || e.wins[i].done) return; const d = Math.hypot(px - p.x, py - p.y); if (d < bd) { bd = d; bi = i; } });
      if (bi !== curWin(e)) { fl(e, 'TAIL FIRST', COL.hot, .9); return; } }
    if (OV && OV.e === e) return; ask(e);
  });
  cv.addEventListener('pointermove', ev => { if (!drag) return; const [px, py] = ptr(ev); drag.e.x = worldX(px, drag.e.z) + drag.ox;
    hoverHolo = holo.findIndex(h => h.rect && px > h.rect[0] - 14 && px < h.rect[0] + h.rect[2] + 14 && py > h.rect[1] - 14 && py < h.rect[1] + h.rect[3] + 40); });
  cv.addEventListener('pointerup', () => { if (!drag) return; const d = drag, e = d.e; drag = null; const i = hoverHolo; hoverHolo = -1;
    if (i < 0) return; const h = holo[i];
    if (h.k === e.k) { o.flashPod(h.p.i); kill(e); }
    else { e.x = Math.max(e.x, d.start); wrong(e); markMiss(e.k); flash(h.rect[0] + h.rect[2] / 2, h.rect[1] - 20, 'WRONG CAPSULE: ' + h.k + ' = ' + DB[h.k][0], COL.hot, 1.8); } });
  cv.addEventListener('pointercancel', () => { if (drag) { drag = null; hoverHolo = -1; } });
  function setHolo(e) {
    const pods = o.pods().filter(p => { const [sx] = toScreen(p.cx, 1.8, .25); return sx > 60 && sx < W - 60; }).slice(0, 6);
    const looks = [...DB[e.k][6]].filter(c => DB[c] && c !== e.k).slice(0, Math.max(0, pods.length - 1));
    while (looks.length < pods.length - 1) { const c = S.run.pool[Math.random() * S.run.pool.length | 0]; if (c !== e.k && !looks.includes(c)) looks.push(c); }
    const ks = shuffle([e.k, ...looks]); holo = pods.map((p, i) => ({ p, k: ks[i] }));
  }

  /* ---------- update ---------- */
  const dockX = () => o.robot ? o.robot.x + .75 : arena().l + 1;
  function update(dt, t) {
    if (!active) return;
    for (let i = 0; i < (window.__drillFast || 1); i++) if (S && !S.over) step(dt);
    if (fogT > 0) fogT -= dt;
    draw(t); placeOv();
  }
  function step(dt) {
    const gdt = dt * S.ts; S.t += dt; if (S.banner) S.banner.t -= dt; S.flash.forEach(f => f.t -= dt); S.flash = S.flash.filter(f => f.t > 0);
    S.waveT += gdt;
    while (S.queue.length && S.queue[0].t <= S.waveT) { const s = S.queue.shift(), e = spawn(s.type, s.k);
      if (s.type === 'haha') e.parts = [...DB[s.k][7]].filter(c => DB[c]);
      if (s.type === 'tengai') setHolo(e); }
    if (OV && OV.timer && performance.now() - OV.t0 > OV.timer) { const e = OV.e; closeOv(); e.v *= 2.5; markMiss(e.k); fl(e, 'IT BOLTED', COL.hot); }
    const dk = dockX();
    S.ents.forEach(e => {
      if (!e.alive) return;
      e.rt += (e.row === 'idle' || e.row === 'move' || e.row === 'bow' || e.row === 'roll' || e.row === 'dark') ? gdt : dt;
      if (e.fade != null) { e.fade -= dt * 1.8; if (e.fade <= 0) e.alive = false; return; }
      if (rowDone(e)) {
        if (e.row === 'defeat' || e.row === 'escape') { e.alive = false; return; }
        setRow(e, e.nextRow || baseRow(e)); e.nextRow = null;
      }
      if (e.type === 'shainsho' && e.row === 'bow' && !(OV && OV.e === e)) setRow(e, 'idle');
      if (e.darkT > 0) { e.darkT -= gdt; if (e.darkT <= 0 && e.row === 'dark') setRow(e, 'idle'); }
      if (e.opening > 0) { e.opening -= dt; if (e.opening <= 0) { setRow(e, 'defeat'); e.dying = true; } return; }
      if (e.dying || drag && drag.e === e || e.row === 'hit' || e.row === 'defeat') return;
      let v = e.v;
      if (e.type === 'jabara') v *= 1.9 * Math.max(0, Math.sin(e.rt * 2.6)) ** 2;
      if (e.roll > 0) { e.roll -= gdt; v = e.v * 5; if (e.roll <= 0) setRow(e, 'idle'); }
      if (OV && OV.e === e && e.type !== 'kujira') v *= .35;
      e.x -= v * gdt;
      if (e.x < dk && e.v > 0) escape(e);
    });
    if (OV && (!OV.e.alive || OV.e.dying)) closeOv();
    S.ents = S.ents.filter(e => e.alive);
    if (S.boss) {
      if (!S.boss.alive && !S.ents.length) return finish(true);
      return;
    }
    if (!S.queue.length && !S.ents.some(e => !e.dying)) { if (!S.ents.length) nextWave(); }
  }
  function escape(e) {
    S.bleed++; o.glitch(.3);
    if (e.type === 'kujira') { e.dying = true; e.fade = 1; S.boss = e; e.wins.forEach(w => { if (!w.done) markMiss(w.k); }); finish(false); return; }
    markMiss(e.k); fl(e, 'ESCAPED · ' + e.k + ' = ' + (DB[e.k] ? DB[e.k][0] : ''), COL.hot, 1.6);
    e.dying = true; if (e.b === 1 && hasRow(e, 'escape')) setRow(e, 'escape'); else e.fade = 1;
    if (e.type === 'tengai') holo = [];
  }
  function finish(ok) {
    if (S.over) return; S.over = true; closeOv(); drag = null; holo = [];
    const w = o.wingName(wing);
    q('pdEK').textContent = '+ PURGE DRILL + ' + w + ' +';
    q('pdET').textContent = ok ? (S.missed.length ? 'Drill complete' : 'Section swept') : 'The whale reached the unit';
    q('pdES').textContent = `Score ${S.score} · best combo ×${S.best} · ${S.bleed} escaped. A kanji you don't study in Anki can be unlocked once you answer it cleanly on ${NEED} different days. Any miss starts it over.`;
    report();
    setTimeout(() => { if (active) { q('pdE').hidden = false; q('pdA').focus({ preventScroll: true }); } }, 900);
  }

  /* ---------- lifecycle ---------- */
  function resize() { dpr = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  async function start(wi) {
    wing = wi; active = true; host.hidden = false; resize(); S = null; holo = []; fogT = 0; closeOv();
    host.style.setProperty('--wc', o.wingCol(wi));
    q('pdT').textContent = '+ PURGE DRILL + ' + o.wingName(wi) + ' +'; q('pdS').textContent = '';
    for (const id of ['pdI', 'pdE']) q(id).hidden = true;
    q('pdL').hidden = false; q('pdLT').textContent = 'Waking the errata';
    try { await load(); } catch (err) { q('pdLT').textContent = 'Could not load the drill'; q('pdLS').textContent = err.message; return; }
    if (!active) return;
    q('pdL').hidden = true; q('pdIK').textContent = '+ ' + o.wingName(wi) + ' · ' + o.wingKanji(wi).length + ' capsules +'; intro(wi); q('pdI').hidden = false; q('pdGo').focus({ preventScroll: true });
  }
  function begin() { for (const id of ['pdI', 'pdE']) q(id).hidden = true; reset(); o.glitch(.4); }
  // the end-of-drill report: what happened to each kanji today, and which dormant ones look known
  const RES = { ok: ['clean', 'ok'], hint: ['seen with a hint · not counted', 'mid'], late: ['needs work · caught late', 'no'], miss: ['needs work · escaped', 'no'] };
  function report() {
    const ks = S.order.filter(k => S.res[k]), c = store.get(), m = missStore.get(), u = unlockStore.get();
    const dormant = k => (o.stateOf ? o.stateOf(k) : 0) === 0;
    const rank = k => { const st = status(k, c, m, u); return st.ready && dormant(k) ? 0 : S.res[k] === 'ok' ? 2 : S.res[k] === 'hint' ? 3 : 1; };
    ks.sort((a, b) => rank(a) - rank(b));
    const ready = ks.filter(k => dormant(k) && status(k, c, m, u).ready);
    q('pdU').innerHTML = ready.length ? `<p><b>${ready.length}</b> kanji you don't study in Anki ${ready.length > 1 ? 'look' : 'looks'} known: clean on ${NEED} days with no miss since. Unlock ${ready.length > 1 ? 'them' : 'it'}?</p><button class="pdgo" id="pdUA" type="button">Unlock ${ready.length > 1 ? 'all ' + ready.length : esc(ready[0])}</button>` : '';
    q('pdU').hidden = !ready.length;
    if (ready.length) q('pdUA').onclick = () => { ready.forEach(unlock); report(); };
    q('pdR').innerHTML = ks.map(k => { const r = RES[S.res[k]], st = status(k, c, m, u), dor = dormant(k);
      const tail = st.unlocked ? (S.res[k] === 'ok' ? '◆ unlocked' : '◆ unlocked · worth a review') : !dor ? 'in your Anki deck' : st.ready ? '' : S.res[k] === 'ok' ? `clean ${st.clean}/${NEED} days` : st.clean ? `clean ${st.clean}/${NEED} days` : 'streak starts over';
      const btn = dor && st.ready ? `<button class="pdun" type="button" data-k="${esc(k)}">Unlock</button>` : '';
      return `<div class="${btn ? 'rdy' : ''}"><span class="kj">${esc(k)}</span><span>${esc(DB[k] ? DB[k][0] : '')}<br><b class="${r[1]}">${r[0]}</b>${tail ? `<em> · ${tail}</em>` : ''}</span>${btn}</div>`; }).join('');
    q('pdR').querySelectorAll('.pdun').forEach(b => b.onclick = () => { unlock(b.dataset.k); report(); });
  }
  function stop() { active = false; host.hidden = true; closeOv(); drag = null; holo = []; S = null; IMG = {}; loading = null; }   // drop decoded sprites between drills
  q('pdGo').onclick = begin; q('pdA').onclick = begin;
  const end = () => { dispatchEvent(new CustomEvent('errata:end')); o.onEnd(); }; q('pdB').onclick = end; q('pdX').onclick = end;
  setInterval(() => { if (active && S) q('pdS').textContent = `${S.wave < 3 ? 'WAVE ' + (S.wave + 1) + '/3' : 'BOSS'} · SCORE ${S.score} · COMBO ×${S.combo} · ESCAPED ${S.bleed}`; }, 200);

  return window.KoyoPurge.last = { start, stop, update, resize, get active() { return active; }, get busy() { return !!(S && !S.over); },
    status: k => status(k), debug: () => ({ S, OV, holo, spawn, DB, geom, setHolo, ask }) };
}
// merge another save into this browser's: unions of dates per kanji, so merging in any order never loses anything
const isDay = d => typeof d === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(d);
function mergeDays(bx, other) { if (!other || typeof other !== 'object') return 0; const st = bx.get(); let added = 0;
  for (const k in other) { if (!Array.isArray(other[k])) continue; const a = st[k] || (st[k] = []);
    for (const d of other[k]) if (isDay(d) && !a.includes(d)) { a.push(d); added++; } }
  if (added) bx.set(st); return added; }
function mergeSave(o) { if (!o) return 0; let n = mergeDays(store, o.clears) + mergeDays(missStore, o.misses);
  if (o.unlocked && typeof o.unlocked === 'object') { const u = unlockStore.get(); let a = 0;
    for (const k in o.unlocked) if (isDay(o.unlocked[k]) && (!u[k] || dn(o.unlocked[k]) < dn(u[k]))) { if (!u[k]) n++; u[k] = o.unlocked[k]; a++; }
    if (a) unlockStore.set(u); }
  return n; }
// a result from outside a drill (a wild mite caught or misread in the corridor): same clean/miss days as a drill answer
function record(k, ok) { const added = addDay(ok ? store : missStore, k); dispatchEvent(new CustomEvent('errata:clear', { detail: { k, wild: true } })); return Object.assign(status(k), { added }); }
const touchedToday = k => { const d = today(); return (store.get()[k] || []).includes(d) || (missStore.get()[k] || []).includes(d); };
window.KoyoPurge = { create, streak, record, touchedToday, today, need: NEED, clears: () => store.get(), misses: () => missStore.get(), unlocked: () => unlockStore.get(), status: k => status(k), unlock, mergeSave,
  mergeClears: c => mergeSave({ clears: c }) };
})();
