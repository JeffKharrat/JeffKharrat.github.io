/* Kanji Archive: a cryo-deck corridor holding the 2,136 jōyō kanji.
   KanjiArchive.start(root, cfg) builds it inside `root`; the returned object's stop() frees the renderer and listeners.
   cfg: base (asset url prefix), live ({deck, kanji:{k:{s,d,i,t,w}}} from Anki, else sample states), startX, onExit, onPos(x), onBrowse(kanji),
   guest (read-only view: no drill), cctv (security-camera feed: guest, no HUD, patrol from the start, 12 fps, no input), idle (seconds without input before the unit starts its patrol, 0 = never), busy() (true while a page dialog is open). */
(function () {
'use strict';
const MARKUP = `<canvas id="c" aria-label="Kanji archive corridor, live 3D"></canvas><div class="vig"></div><canvas id="fx" aria-hidden="true"></canvas>
<div class="frm" aria-hidden="true"><i></i><i></i><i></i><i></i><b></b></div>
<div id="load" role="status"><div class="stg" id="ldS" title="click to skip"></div><div class="ld"><p><span>フルティガ FRUTIGER INDUSTRIES // CRYO DECK 01</span><span class="jp2">漢字保管庫</span></p><b id="ldN">00<small>%</small></b><div class="bar"><u id="ldB"></u></div><p><span id="ldT">waking the deck</span><span>2,136 capsules</span></p></div></div>
<div class="top">
  <div class="title"><b>Kanji Archive<sup>フルティガ · DECK 01</sup><sup class="gst" id="gst" hidden title="A read-only view of this archive: nothing you do here changes it">GUEST · READ-ONLY</sup></b><span>Frutiger Industries archival div. · 2,136 jōyō kanji · <em>[?dormant] [%stasis] [$awake] [!tarnished]</em></span></div>
  <div class="read" id="read" aria-live="off"></div>
</div>
<div class="jp" aria-hidden="true"><span>漢</span><span>字</span><span>保</span><span>管</span><span>庫</span><small>cryo archive</small></div>
<div class="tick" aria-hidden="true"><div id="tickT"></div></div>
<div id="leg"><h4>MODULE KIT</h4></div>
<div id="tip"></div>
<div id="pat" aria-live="polite"><b>+ Patrol +</b><em id="patS">Unit 01 on rounds</em><span>click or press any key to take over</span></div>
<div id="ban" aria-hidden="true"><div class="bx"><div class="bi" id="banI"></div><div class="bt"><b id="banJ"></b><span id="banS"></span></div></div><div class="bs"></div></div>
<div class="ctl">
  <div class="grp" id="kaExitG"><span><i>00</i>Anki</span><div class="row"><button id="kaExit">← Decks</button><button id="kaLoad" title="Load a kanji-state.json made by anki_export.py, or drop the file anywhere on the page">Load deck</button><button id="kaClear" title="Forget the loaded deck and show sample states">Sample</button><button id="kaSave" title="Your purge drill progress: export, import, or keep it synced to GitHub">Save</button></div></div>
  <div class="grp" id="gFindG"><span><i>⌕</i>Lookup</span><div class="row"><button id="kaFind" title="Search every kanji by kanji, reading or meaning (Space)">Search <kbd>space</kbd></button></div></div>
  <div class="grp"><span><i>01</i>Wing</span><div class="row" id="gWing"></div></div>
  <div class="grp map"><span id="mapL"><i>02</i>Deck</span><div id="map" role="slider" aria-label="Position along the deck" tabindex="0"></div></div>
  <div class="grp" id="gUnitG"><span><i>03</i>Unit 01 <em id="uSt" class="ust">charging</em></span><div class="row" id="gUnit">
    <button data-u="follow" aria-pressed="true" title="The maintenance unit follows the cursor along the deck">Follow</button><button data-u="dock" aria-pressed="false" title="Send the unit back to its charging dock">Dock</button><button data-u="patrol" aria-pressed="false" title="Let the unit do its rounds on its own, checking capsules, with the view following it. Starts by itself after a minute without input.">Patrol</button><button data-u="find" title="Move the view to the unit">Find</button></div></div>
</div>
<div id="term" hidden><div class="tp" role="dialog" aria-modal="true" aria-labelledby="tH">
  <div class="th"><div class="id" id="tId">N5</div><div class="tt"><h2 id="tH"></h2><p id="tS"></p></div><div class="bc" aria-hidden="true"></div><button class="drl" id="tDrill" type="button" title="Fight the errata leaking from this wing: mouse only, meaning first">▶ Purge drill</button><button class="x" id="tX" aria-label="Close terminal">✕ Close</button></div>
  <div class="ts" id="tStats"></div>
  <div class="tq"><input id="tQ" type="search" placeholder="Search kanji, reading, meaning" aria-label="Search this wing" autocomplete="off" spellcheck="false"><div class="row" id="tF"></div><span class="n" id="tN"></span></div>
  <div class="tb"><div class="tg" id="tGrid"></div><aside class="td" id="tDet" aria-live="polite"></aside></div>
  <div class="tf"><span>+ readings, meanings and examples: kanji database (KANJIDIC2 / JMdict by EDRDG, CC BY-SA 4.0) +</span><span id="tfS"></span></div>
</div></div>
<div id="srch" class="dlg" hidden><div class="sp2" role="dialog" aria-modal="true" aria-label="Search the archive">
  <div class="sbar"><span class="sk" aria-hidden="true">検索</span><input id="sQ" type="search" placeholder="kanji · reading (ろく / roku) · meaning (water / eau)" aria-label="Search all 2,136 kanji" autocomplete="off" spellcheck="false" aria-controls="sR"><span class="sn" id="sN"></span></div>
  <div class="sres" id="sR" role="listbox" aria-label="Results"></div>
  <div class="sf"><span>↑ ↓ browse</span><span>enter open</span><span>esc close</span><span>space or / from anywhere</span></div>
</div></div>
<div id="card" class="dlg" hidden><div class="cp" role="dialog" aria-modal="true" aria-label="Kanji capsule">
  <div class="ch"><div class="cid" id="cId"></div><div class="ct" id="cT"></div><button class="x" id="cX" aria-label="Close">✕ Close</button></div>
  <div id="cBody"></div>
  <div class="cA"><button id="cBack" hidden>↩ Back</button><button id="cPrev">← Prev</button><button id="cNext">Next →</button><span class="sp"></span><kbd>← → step · space search · esc close</kbd><button id="cFind">⌕ Search</button><button id="cLoc">◎ Locate capsule</button><button id="cTerm">Wing terminal</button></div>
</div></div>
<div id="side" aria-live="polite"><div class="sh"><span class="tg" id="sdT">N5</span><b>Observation deck</b><em>port side · 展望デッキ</em></div><button id="sdX" type="button" title="Back through the seal (Esc)">← Archive</button><p class="sk" id="sdS"></p><p class="ct" id="sdH"></p><p class="hn">a / d or ← → to walk · aim with the pointer · click or hold to fire · esc to go back</p></div>
<div id="err">The 3D view needs WebGL, which this browser could not start.</div>`;
function start(root, cfg = {}) {
const base = cfg.base || '';
root.id = 'ka-root'; root.innerHTML = MARKUP;
{ const g = root.querySelector('#kaExitG'), hasLive = !!(cfg.live && cfg.live.kanji);
  if (!cfg.onExit) q0('kaExit').remove();
  if (!cfg.onImport) q0('kaLoad').remove(); else { q0('kaLoad').textContent = hasLive ? 'Reload · ' + (cfg.live.date || 'deck') : 'Load deck'; q0('kaLoad').onclick = () => cfg.onImport(); }
  if (!cfg.onClear || !hasLive) q0('kaClear').remove(); else q0('kaClear').onclick = () => cfg.onClear();
  if (!cfg.onSave) q0('kaSave').remove(); else q0('kaSave').onclick = () => cfg.onSave();
  if (!g.querySelector('button')) g.remove();
  function q0(id) { return root.querySelector('#' + id); } }
const api = { stop, snapshot: () => null };
const GUEST = !!cfg.guest || !!cfg.cctv, CCTV = !!cfg.cctv;
if (CCTV) root.classList.add('cctv');
if (GUEST) { root.classList.add('guest'); root.querySelector('#gst').hidden = false; }
const WINGS = [
  { id: 'N5', jp: '第五区画', col: '#D4FF2A', awake: .72, tarn: .32 },
  { id: 'N4', jp: '第四区画', col: '#FF2E6E', awake: .52, tarn: .26 },
  { id: 'N3', jp: '第三区画', col: '#2EE6FF', awake: .34, tarn: .2 },
  { id: 'N2', jp: '第二区画', col: '#A98BFF', awake: .2, tarn: .14 },
  { id: 'N1', jp: '第一区画', col: '#ECEAE3', awake: .08, tarn: .1 }];
const STATE = ['[?dormant]', '[%stasis]', '[$awake]', '[!tarnished]'];
const SNAME = ['Dormant', 'Stasis', 'Awake', 'Tarnished'], SDESC = ['never met', 'learning', 'mastered', 'mastered, left untended'];
const RUST = '#C0703E', SCOL = ['#3E3D39', '#9DB4BC', null, RUST];
const sCol = (s, wi) => s === 2 ? WINGS[wi].col : SCOL[s];
const H = 6.4, PODY = .45, POFF = [.78, 2.25, 3.72], BAY = 4.5;
const q = id => root.querySelector('#' + id);
const LST = []; const on = (t, ty, fn, o) => { t.addEventListener(ty, fn, o); LST.push([t, ty, fn, o]); };
let alive = true, renderer = null;
const C = q('c'), FX = q('fx'), fx = FX.getContext('2d'), loadEl = q('load');
try { renderer = new THREE.WebGLRenderer({ canvas: C, antialias: false, powerPreference: 'high-performance' }); } catch (e) { q('err').style.display = 'grid'; loadEl.remove(); return api; }
const ldN = q('ldN'), ldB = q('ldB'), ldT = q('ldT');
// the フルティガ logo sting plays on the loading screen; the deck opens once it has landed and the data is in (click skips ahead)
const sting = window.FrutigerSting && !CCTV ? FrutigerSting.mount(q('ldS'), { reduce: matchMedia('(prefers-reduced-motion: reduce)').matches }) : null;
loadEl.addEventListener('click', () => sting && sting.skip());
let ldShown = 0, ldGoal = 0;
const ldStep = () => { if (!alive || !loadEl.isConnected) return; ldShown += (ldGoal - ldShown) * .18; if (ldGoal - ldShown < .002) ldShown = ldGoal;
  ldN.firstChild.nodeValue = String(Math.round(ldShown * 100)).padStart(2, '0'); ldB.style.setProperty('--p', ldShown.toFixed(3)); if (ldShown < 1) requestAnimationFrame(ldStep); };
const progress = (v, t) => { ldGoal = Math.max(ldGoal, Math.min(1, v)); if (t) ldT.textContent = t; requestAnimationFrame(ldStep); };
// stream the database so the loader can show real progress (Content-Length is optional; fall back to a known size)
async function getJSON(url, size) {
  const r = await fetch(url); if (!r.ok) throw new Error(r.status);
  if (!r.body || !r.body.getReader) return r.json();
  const total = +r.headers.get('content-length') || size, rd = r.body.getReader(), parts = []; let got = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; progress(got / total * .82, 'reading capsule manifest'); }
  const buf = new Uint8Array(got); let o = 0; for (const p of parts) { buf.set(p, o); o += p.length; }
  return JSON.parse(new TextDecoder().decode(buf));
}
if (!document.querySelector('link[data-ka-fonts]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'fonts/fonts.css'; l.dataset.kaFonts = '1'; document.head.appendChild(l); }
const fontReady = Promise.race([Promise.all([
  document.fonts.load('800 100px Tektur', 'N0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'), document.fonts.load('400 20px "M PLUS 1 Code"', 'abc[]%$?!'),
  document.fonts.load('600 20px "M PLUS 1 Code"', 'abc'), document.fonts.load('400 100px "Dela Gothic One"', '漢字保管庫区画第五四三二一封鎖整備室'),
  document.fonts.load('700 100px "Noto Sans JP"', '漢字')]), new Promise(r => setTimeout(r, 4000))]);
let DATA;
progress(.04, 'waking the deck');
Promise.all([getJSON(base + 'kanji.json', 904185), fontReady.then(() => progress(.1, 'type loaded'))])
  .then(([rows]) => { if (!alive) return; DATA = rows; progress(.9, 'building corridor'); setTimeout(() => { if (!alive) return; build(); requestAnimationFrame(() => root.classList.add('on')); }, 30); })
  .catch(e => { if (loadEl.isConnected) { ldT.textContent = 'the kanji database could not be loaded (' + e.message + ')'; ldT.style.color = 'var(--hot)'; } console.error(e); });
requestAnimationFrame(() => root.classList.add('on'));
return api;

function build() {
progress(1, 'deck online');
(sting ? sting.ready : Promise.resolve()).then(() => setTimeout(() => { if (!alive) return; loadEl.classList.add('out'); setTimeout(() => { if (sting) sting.stop(); loadEl.remove(); }, 600); }, sting ? 700 : 260));
const maxDpr = Math.min(devicePixelRatio, cfg.maxDpr || 2); let dpr = Math.min(maxDpr, 1.5), ema = 16, tune = 0;   // start at 1.5x at most; earns more only with headroom
const reduceM = matchMedia('(prefers-reduced-motion: reduce)').matches;
renderer.setPixelRatio(dpr);
const scene = new THREE.Scene(); scene.background = new THREE.Color('#060606');
const cam = new THREE.PerspectiveCamera(38, 1, .1, 120);
/* post: print pass (ordered dither, chromatic offset, scan, grain) + glitch slices for transitions */
const rt = new THREE.WebGLRenderTarget(4, 4, { samples: renderer.capabilities.isWebGL2 ? 2 : 0, depthBuffer: true });
const PU = { tD: { value: rt.texture }, uTime: { value: 0 }, uPx: { value: 1 }, uGl: { value: 0 }, uOn: { value: 1 }, uFlash: { value: 0 }, uFade: { value: 0 }, uFront: { value: new THREE.Color('#D4FF2A') } };
const postMat = new THREE.ShaderMaterial({ uniforms: PU, depthTest: false, depthWrite: false,
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
  fragmentShader: `uniform sampler2D tD; uniform float uTime, uPx, uGl, uOn, uFlash, uFade; uniform vec3 uFront; varying vec2 vUv;
float h(float x){ return fract(sin(x * 91.17) * 43758.5453); }
float b2(vec2 a){ a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float b4(vec2 a){ return b2(0.5 * a) * 0.25 + b2(a); }
void main(){
  vec2 uv = vUv;
  if (uGl > 0.002) {
    float row = floor(uv.y * 42.0) + floor(uTime * 20.0) * 7.0;
    uv.x += step(1.0 - 0.55 * uGl, h(row)) * (h(row + 3.1) - 0.5) * 0.14 * uGl;
  }
  vec2 d = uv - 0.5; float r2 = dot(d, d);
  vec2 o = d * ((0.004 + 0.02 * uGl) * uOn * (0.35 + 2.4 * r2) + 0.012 * uGl);
  vec3 c = vec3(texture2D(tD, uv - o).r, texture2D(tD, uv).g, texture2D(tD, uv + o).b);
  if (uOn > 0.5) {
    vec2 cell = floor(gl_FragCoord.xy / uPx);
    float bd = b4(cell) - 0.5;
    vec3 s = sqrt(max(c, 0.0));
    s = floor(s * 10.0 + bd + 0.5) / 10.0;
    c = s * s;
    c *= 0.9 + 0.1 * step(0.34, fract(gl_FragCoord.y / (uPx * 3.0)));
    c += (h(cell.x * 1.37 + cell.y * 57.13 + fract(uTime * 7.0) * 311.0) - 0.5) * 0.03;
  }
  c = mix(c, uFront, uFlash * 0.16 * (1.0 - smoothstep(0.0, 0.75, length(d))));
  gl_FragColor = vec4(c * (1.0 - uFade), 1.0);
}` });
const pScene = new THREE.Scene(), pCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const pQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), postMat); pQuad.frustumCulled = false; pScene.add(pQuad);
const DB = new THREE.Vector2();
function sizeRT() { renderer.getDrawingBufferSize(DB); rt.setSize(DB.x, DB.y); PU.uPx.value = Math.max(1, Math.round(dpr)); }
function draw() { renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null); renderer.render(pScene, pCam); }
let glT = 0, flT = 0;
const glitch = (a = .6, f = 0) => { if (reduceM) return; glT = Math.max(glT, a); flT = Math.max(flT, f); };
const P = { bone: '#C9C7BF', light: '#ADABA4', mid: '#585752', slate: '#3B3A37', dark: '#262523', deep: '#121211', black: '#080808', steel: '#8E8C86', ice: '#E4F0EE', frost: '#A3B9BE', rubber: '#1C1F25', rust: '#6E4A30', rustL: '#8C5F3C' };
const WING = '#FF00FF', AUX = '#00FFFF';          // sentinel vertex colours, replaced per instance
const col = h => new THREE.Color(h);
const BRAND = '#A9CC1E', BRAND2 = '#5A7012';

/* ================= data: pods, modules ================= */
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const PODS = [], LIVE = cfg.live && cfg.live.kanji;
DATA.forEach((r, i) => {
  if (LIVE) {   // states computed from the Anki deck
    const L = LIVE[r[0]];
    PODS.push({ k: r[0], wi: r[1], d: r, state: L ? L.s : 0, days: L ? L.d : -1, integ: L ? L.i : 0, tarn: L ? L.t : 0, words: L ? L.w : null, freq: r[8] || 9999, src: i });
    return;
  }
  const w = WINGS[r[1]], u = rnd(); let st = u < w.awake ? 2 : u < .88 ? 1 : 0, days = -1;
  if (st === 2) { if (rnd() < w.tarn) { st = 3; days = 60 + Math.floor(rnd() * 180); } else days = 1 + Math.floor(rnd() * 28); } else if (st === 1) days = Math.floor(rnd() * 9);
  const integ = st === 2 ? 86 + Math.floor(rnd() * 14) : st === 3 ? 16 + Math.floor(rnd() * 40) : st === 1 ? 42 + Math.floor(rnd() * 36) : 0;
  const tarn = st === 3 ? 1 : st === 2 ? Math.max(0, (days - 12) / 50) : 0;
  PODS.push({ k: r[0], wi: r[1], d: r, state: st, days, integ, tarn, freq: r[8] || 9999, src: i }); });
// purge drill progress: ul = unlocked (the player confirmed they know it), clean = clean days since the last miss
// the archive's own save sits above Anki: a dormant kanji unlocked here (purge drill or wild mite) counts as owned
// everywhere (capsule, terminal, counts, card). Anki can still raise or tarnish a kanji it studies; s0 keeps its state.
const drillOf = p => { const st = window.KoyoPurge ? KoyoPurge.status(p.k) : { clean: 0, unlocked: false, ready: false, weak: false };
  if (p.s0 == null) p.s0 = p.state;
  p.ul = st.unlocked; p.clean = st.clean; p.ready = st.ready && p.s0 === 0; p.weak = st.weak;
  p.own = p.ul && p.s0 === 0; p.state = p.own ? 2 : p.s0; if (p.own) { p.integ = 100; p.tarn = 0; } };
const lit = p => p.state;
const sdesc = p => p.own ? 'known · unlocked here' : SDESC[p.state];
PODS.forEach(drillOf);
cfg.onCam?.({ counts: [0, 1, 2, 3].map(st => PODS.filter(p => p.state === st).length) });
const byWing = WINGS.map((_, wi) => PODS.filter(p => p.wi === wi).sort((a, b) => a.freq - b.freq || a.src - b.src));
PODS.length = 0; byWing.forEach(l => l.forEach((p, j) => { p.i = PODS.length; p.num = String(j + 1).padStart(4, '0'); PODS.push(p); }));
const MODS = []; let X = 0;
const push = (type, wing = null, w = 4, extra = {}) => { const m = Object.assign({ type, wing, x0: X, w, i: MODS.length }, extra); MODS.push(m); X += w; return m; };
push('lobby', null, 12);
byWing.forEach((list, wi) => {
  push('gate', wi, 6);
  for (let j = 0; j * 3 < list.length; j++) {
    if (j && j % 8 === 0) push('service', wi);
    const m = push('pod', wi, BAY, { pods: list.slice(j * 3, j * 3 + 3) });
    m.pods.forEach((p, k) => { p.cx = m.x0 + POFF[k]; p.mod = m.i; });
  }
});
push('end', null, 6);
const LEN = X;
MODS.forEach(m => { const h = Math.sin(m.i * 91.7) * 43758.5453 % 1, u = Math.abs(h);
  m.v = m.i % 4; m.lamp = (m.type === 'pod' || m.type === 'service') && u < .3 ? { on: u > .07, flick: u > .07 && u < .12 } : null; m.fg = m.i % 3 === 2; m.strip = m.type !== 'pod' || m.v !== 3; if (m.type === 'lobby') { m.lamp = { on: true, flick: false }; m.strip = false; } });
const WSTART = WINGS.map((_, wi) => MODS.find(m => m.type === 'gate' && m.wing === wi).x0);
const WEND = WINGS.map((_, wi) => wi < 4 ? WSTART[wi + 1] : LEN - 6);

/* ================= shaders ================= */
const common = `
uniform vec3 uCam, uHaze;
vec3 haze(vec3 c, vec3 w){ float d = length(w - uCam); return mix(c, uHaze, smoothstep(11.0, 34.0, d) * 0.9); }
float h1(float x){ return fract(sin(x * 127.1) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
bool isM(vec3 c){ return c.r > 0.99 && c.g < 0.01 && c.b > 0.99; }
bool isA(vec3 c){ return c.r < 0.01 && c.g > 0.99 && c.b > 0.99; }`;
const vsKit = `
varying vec3 vW; varying vec3 vN; varying vec3 vC; varying vec3 vT; varying vec3 vWg; varying vec3 vAx;
#ifdef USE_INSTANCING
attribute vec3 aTint; attribute vec3 aWing; attribute vec3 aAux;
#endif
void main(){
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix; vT = aTint; vWg = aWing; vAx = aAux;
  #else
  vT = vec3(1.0); vWg = vec3(1.0); vAx = vec3(1.0);
  #endif
  vec4 w = m * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(m) * normal); vC = color;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
// shared lighting: banded key light, rare ceiling lamps (posterised), neon emitters
const litChunk = `
uniform vec3 uKey, uLC; uniform vec4 uL[8]; uniform vec4 uN[16]; uniform vec3 uNC[16];
float aoAt(vec3 w, vec3 n){ float ao = mix(0.45, 1.0, smoothstep(0.0, 1.1, w.y)) * mix(0.45, 1.0, 1.0 - smoothstep(4.8, 6.4, w.y)); return (n.y > 0.5 && w.y < 0.05) ? 1.0 : ao; }
vec3 light(vec3 b, vec3 n, vec3 w, float ao){
  float band = floor(max(dot(n, normalize(uKey)), 0.0) * 3.0 + 0.5) / 3.0;
  float L = 0.0;
  for (int i = 0; i < 8; i++) { vec3 dv = uL[i].xyz - w; L += uL[i].w * exp(-dot(dv, dv) / 8.0) * (0.3 + 0.7 * max(dot(n, normalize(dv)), 0.0)); }
  L = floor(min(L, 1.4) * 4.0 + 0.5) / 4.0;
  vec3 N = vec3(0.0);
  for (int i = 0; i < 16; i++) { vec3 dv = uN[i].xyz - w; float a = uN[i].w / (1.0 + dot(dv, dv) * 1.6) * (0.2 + 0.8 * max(dot(n, normalize(dv)), 0.0)); N += uNC[i] * (floor(a * 6.0 + 0.5) / 6.0); }
  return b * (0.045 + 0.075 * band) * ao + b * uLC * L * 0.62 + b * N * 0.9;
}`;
const fsSolid = common + litChunk + `
varying vec3 vW; varying vec3 vN; varying vec3 vC; varying vec3 vT; varying vec3 vWg; varying vec3 vAx;
// world-space plating for flat faces: staggered wall panels with seams, rivets and rust runs, tread plate on the floor
vec3 plating(vec3 b, vec3 n, vec3 w){
  vec3 an = abs(n); float pl = smoothstep(0.93, 0.99, max(an.x, max(an.y, an.z)));
  if (pl < 0.01) return b;
  bool fl = n.y > 0.6 && w.y < 0.05;
  vec2 p = an.z > 0.6 ? w.xy : an.x > 0.6 ? w.zy : w.xz;
  vec2 ps = fl ? vec2(1.0, 0.8) : vec2(1.5, 1.05);
  float row = floor(p.y / ps.y);
  vec2 q = vec2(p.x + (fl ? 0.0 : 0.75 * mod(row, 2.0)), p.y);
  vec2 f = mod(q, ps), e = min(f, ps - f), id = floor(q / ps);
  float fw = max(length(fwidth(q)), 1e-4);
  float seam = 1.0 - smoothstep(0.004 + fw, 0.012 + fw * 2.0, min(e.x, e.y));
  float rv = length(vec2(mod(q.x, 0.15) - 0.075, e.y - 0.04));
  float rivet = (1.0 - smoothstep(0.011, 0.011 + fw * 1.5, rv)) * step(e.y, 0.07) * (1.0 - smoothstep(0.02, 0.05, fw));
  b *= 0.84 + 0.28 * h2(id + 3.1);
  float run = (fl ? 0.0 : 1.0) * smoothstep(0.6, 0.0, ps.y - f.y) * smoothstep(0.45, 0.95, vn(vec2(q.x * 16.0, id.y * 3.0 + id.x)));
  b = mix(b, vec3(0.17, 0.11, 0.07), run * 0.5 * an.z);
  if (fl) { vec2 g = fract(w.xz * 7.0) - 0.5; float t = mod(floor(w.x * 7.0) + floor(w.z * 7.0), 2.0) > 0.5 ? g.x + g.y : g.x - g.y;
    b *= 1.0 + 0.12 * (1.0 - smoothstep(0.05, 0.1, abs(t))) * (1.0 - smoothstep(0.22, 0.32, length(g))) * (1.0 - smoothstep(0.02, 0.06, fw)); }
  return mix(b, b * (1.0 - 0.5 * seam) + rivet * 0.07, pl);
}
void main(){
  vec3 n = normalize(vN);
  vec3 b = (isM(vC) ? vWg : vC) * vT;
  b *= 0.9 + 0.2 * (vn(vW.xy * 1.6 + vW.z) * 0.5 + vn(vW.xz * 4.0 + vW.y) * 0.5);
  b = plating(b, n, vW);
  float up = smoothstep(0.6, 0.95, n.y);
  float path = smoothstep(1.3, 1.6, vW.z) * (1.0 - smoothstep(2.6, 2.9, vW.z)) * step(vW.y, 0.02);
  float dust = up * (0.35 + 0.55 * vn(vW.xz * 2.2)) * (1.0 - 0.85 * path);
  b = mix(b, vec3(0.44, 0.45, 0.44), dust * 0.4);
  b *= 1.0 - 0.28 * path * (step(abs(vW.z - 1.8), 0.07) + step(abs(vW.z - 2.4), 0.07)) * step(0.45, fract(vW.x * 5.0));
  float vert = 1.0 - abs(n.y), sid = h1(floor(vW.x * 7.0) + floor(vW.z * 2.0) * 17.0);
  b = mix(b, vec3(0.25, 0.17, 0.11), step(0.83, sid) * vert * smoothstep(4.6, 0.6, vW.y) * (0.4 + 0.6 * vn(vec2(vW.x * 26.0, vW.y * 0.7))) * 0.5);
  vec3 c = light(b, n, vW, aoAt(vW, n));
  gl_FragColor = vec4(haze(c, vW), 1.0);
}`;
/* decals: posters, signage, stencils and grime from the フルティガ atlas; screen-door alpha keeps them sort-free */
const vsDecal = `attribute vec4 aRect; attribute float aEmit; varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vEmit;
void main(){ vUv = mix(aRect.xy, aRect.zw, uv); vEmit = aEmit; mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position, 1.0); vW = w.xyz;
  vN = normalize(mat3(m) * vec3(0.0, 0.0, 1.0)); gl_Position = projectionMatrix * viewMatrix * w; }`;
const fsDecalK = common + litChunk + `uniform sampler2D uDec; varying vec2 vUv; varying vec3 vW; varying vec3 vN; varying float vEmit;
float b2(vec2 a){ a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
void main(){ vec4 t = texture2D(uDec, vUv); float th = b2(0.5 * gl_FragCoord.xy) * 0.25 + b2(gl_FragCoord.xy);
  if (t.a < 0.06 + th * 0.88) discard;
  vec3 n = normalize(vN); vec3 b = t.rgb / max(t.a, 0.001);
  vec3 c = light(b, n, vW, max(aoAt(vW, n), 0.7)) + b * vEmit * (0.42 + 0.04 * sin(vW.x * 3.0));
  gl_FragColor = vec4(haze(c, vW), 1.0); }`;
const fsGlow = common + `uniform float uGlow; varying vec3 vW; varying vec3 vN; varying vec3 vC; varying vec3 vT; varying vec3 vWg; varying vec3 vAx;
void main(){ vec3 c = isM(vC) ? vWg : isA(vC) ? vAx : vC; gl_FragColor = vec4(haze(c * uGlow, vW), 1.0); }`;
const vsInst = `
attribute float aCell; attribute float aState; attribute vec3 aCol; attribute float aId; attribute float aTarn; attribute float aIce; attribute float aCert;
varying vec2 vUv; varying float vCell; varying float vState; varying vec3 vCol; varying float vId; varying float vTarn; varying vec3 vW; varying float vIce; varying float vCert;
void main(){ vUv = uv; vCell = aCell; vState = aState; vCol = aCol; vId = aId; vTarn = aTarn; vIce = aIce; vCert = aCert;
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const vary = `varying vec2 vUv; varying float vCell; varying float vState; varying vec3 vCol; varying float vId; varying float vTarn; varying vec3 vW; varying float vIce; varying float vCert;`;
const atlasFn = `uniform sampler2D uAtlas; uniform vec2 uGrid;
vec4 atlas(vec2 uv){ uv = clamp(uv, 0.01, 0.99); float cl = floor(vCell + 0.5); float row = floor((cl + 0.5) / uGrid.x); vec2 c = vec2(cl - row * uGrid.x, row);
  return texture2D(uAtlas, vec2((c.x + uv.x) / uGrid.x, 1.0 - (c.y + 1.0 - uv.y) / uGrid.y)); }`;
const fsGlass = common + vary + `uniform float uHover, uFocus, uTime;` + atlasFn + `
float crack(vec2 uv, float id){
  vec2 p = uv * vec2(5.0, 11.0) + id * 3.7; vec2 ip = floor(p), fp = fract(p); float d1 = 8.0, d2 = 8.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 g = vec2(float(i), float(j)); vec2 o = vec2(h2(ip + g + id), h2(ip + g + id + 7.1));
    float d = length(g + o - fp); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
  return 1.0 - smoothstep(0.0, 0.035, d2 - d1);
}
void main(){
  // the glass is a half cylinder: sample the glyph by projected x so it reads flat from the front, not wrapped round the curve
  vec2 gu = vec2(0.5 + 0.5 * sin((vUv.x - 0.5) * 3.14159), vUv.y);
  float g = atlas(gu).r;
  float s = (atlas(gu + vec2(0.02, 0.0)).r + atlas(gu - vec2(0.02, 0.0)).r + atlas(gu + vec2(0.0, 0.01)).r + atlas(gu - vec2(0.0, 0.01)).r) * 0.25;
  float ex = min(vUv.x, 1.0 - vUv.x), ey = min(vUv.y, 1.0 - vUv.y);
  float n = h2(floor(vUv * vec2(40.0, 88.0)));
  float frost = clamp((1.0 - smoothstep(0.0, 0.24, min(ex * 2.2, ey))) * 0.85 + pow(1.0 - vUv.y, 3.0) * 0.75 + (n - 0.5) * 0.22, 0.0, 1.0);
  vec3 c;
  if (vState < 0.5) {
    c = vec3(0.03, 0.036, 0.045) + vec3(0.035, 0.045, 0.05) * frost + vec3(0.1) * s;
  } else if (vState < 1.5) {
    c = mix(vec3(0.09, 0.11, 0.13), vec3(0.36, 0.43, 0.46), 0.3 + 0.5 * frost);
    c = mix(c, vec3(0.92, 0.95, 0.97), g * (1.0 - frost * 0.7) * 0.75);
  } else if (vState < 2.5) {
    float pulse = 0.92 + 0.08 * sin(uTime * 1.6 + vId * 1.7);
    c = mix(vec3(0.05, 0.06, 0.08), vec3(0.42, 0.48, 0.52), 0.2 + 0.5 * frost);
    c = mix(c, vCol * 1.25 * pulse, g * (1.0 - frost * 0.5));
    c += vCol * (s * 0.25 + 0.12 * (1.0 - vUv.y));
  } else {
    float fl = 0.55 + 0.45 * step(0.25, h2(vec2(floor(uTime * 9.0), vId)));
    vec3 dim = mix(vec3(dot(vCol, vec3(0.333))), vCol, 0.35) * 0.6 * fl;
    c = mix(vec3(0.07, 0.06, 0.05), vec3(0.24, 0.2, 0.16), 0.3 + 0.5 * frost);
    c = mix(c, dim, g * 0.85);
    c *= 0.8 + 0.2 * vn(vec2(vUv.x * 6.0, vUv.y * 3.0 - vId));
    c = mix(c, vec3(0.15, 0.09, 0.05), smoothstep(0.55, 0.0, vUv.y) * 0.45 * vn(vec2(vUv.x * 18.0, vId)));
    vec2 c0 = vec2(0.3 + 0.4 * h1(vId), 0.35 + 0.4 * h1(vId + 3.0));
    float mask = 1.0 - smoothstep(0.04, 0.3, length((vUv - c0) * vec2(1.0, 0.6)));
    c = mix(c, vec3(0.7, 0.68, 0.62), crack(vUv, vId) * mask * 0.7);
  }
  c = mix(c, c * vec3(0.8, 0.72, 0.6), clamp(vTarn, 0.0, 1.0) * 0.5 * step(vState, 2.5));
  c *= 0.93 + 0.07 * step(1.5, mod(gl_FragCoord.y, 3.0));
  float edge = 1.0 - smoothstep(0.0, 0.02, min(ex, ey * 0.45));
  // reseal frost: crystals creep in from the seal edges and the base, feathered by noise, then thaw back out
  if (vIce > 0.003) {
    float fn = vn(vUv * vec2(7.0, 15.0) + vId) * 0.6 + vn(vUv * vec2(26.0, 58.0) - vId) * 0.4;
    float grow = vIce * 1.45 - min(ex * 2.6, ey * 1.15 + (1.0 - vUv.y) * 0.25) * 2.1 - fn * 0.55;
    float im = smoothstep(0.0, 0.12, grow), rim = smoothstep(0.0, 0.05, grow) - smoothstep(0.05, 0.16, grow);
    float fern = crack(vUv * vec2(1.6, 1.2), vId + 11.0) * 0.8 + crack(vUv * vec2(3.4, 2.8), vId + 23.0) * 0.5;
    vec3 ic = mix(vec3(0.44, 0.6, 0.68), vec3(0.86, 0.95, 1.0), fn);
    c = mix(c, ic, im * 0.82); c += vec3(0.55, 0.85, 1.0) * (fern * im * 0.45 + rim * 0.9) * (0.75 + 0.25 * sin(uTime * 3.0 + vUv.y * 9.0));
  }
  // unlocked in the archive: acid corner brackets on the glass
  if (vCert > 0.5) {
    float cb = step(ex, 0.13) * step(ey, 0.055) * (1.0 - step(0.035, ex) * step(0.016, ey));
    c = mix(c, vec3(0.83, 1.0, 0.16), cb);
  }
  if (abs(vId - uHover) < 0.5) { c += vec3(0.06); c = mix(c, vCol, edge); }
  if (abs(vId - uFocus) < 0.5) { float k = 0.5 + 0.5 * sin(uTime * 6.0); c = mix(c, vCol, edge * k + 0.15 * k); }
  gl_FragColor = vec4(haze(c, vW), 1.0);
}`;
const fsPlate = common + vary + atlasFn + `void main(){ gl_FragColor = vec4(haze(atlas(vUv).rgb * 0.8, vW), 1.0); }`;
const fsDecal = vary + `void main(){ vec2 p = (vec2(vUv.x, 1.0 - vUv.y) - vec2(0.5, 0.0)) * vec2(2.0, 1.0); float a = (1.0 - smoothstep(0.0, 1.0, length(p))) * 0.3; gl_FragColor = vec4(vCol * a, 1.0); }`;

const U = { uCam: { value: new THREE.Vector3() }, uHaze: { value: col('#060606') }, uTime: { value: 0 }, uHover: { value: -1 }, uFocus: { value: -1 },
  uL: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, -50, 0, 0)) },
  uN: { value: Array.from({ length: 16 }, () => new THREE.Vector4(0, -50, 0, 0)) }, uNC: { value: Array.from({ length: 16 }, () => new THREE.Color(0, 0, 0)) },
  uKey: { value: new THREE.Vector3(-.45, .8, .55) }, uLC: { value: col('#CFE6EE') } };
const mSolid = new THREE.ShaderMaterial({ vertexShader: vsKit, fragmentShader: fsSolid, vertexColors: true, extensions: { derivatives: true },
  uniforms: { uCam: U.uCam, uHaze: U.uHaze, uL: U.uL, uN: U.uN, uNC: U.uNC, uKey: U.uKey, uLC: U.uLC } });
const mGlow = new THREE.ShaderMaterial({ vertexShader: vsKit, fragmentShader: fsGlow, vertexColors: true, uniforms: { uCam: U.uCam, uHaze: U.uHaze, uGlow: { value: 1 } } });

/* ================= geometry helpers ================= */
class Bucket {
  constructor() { this.parts = []; this.n = 0; }
  add(geo, m, c) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); this.parts.push([g.attributes.position.array, g.attributes.normal.array, c]); this.n += g.attributes.position.count; g.dispose(); }
  geo() {
    const p = new Float32Array(this.n * 3), nn = new Float32Array(this.n * 3), cc = new Float32Array(this.n * 3); let o = 0;
    for (const [a, b, c] of this.parts) { p.set(a, o); nn.set(b, o); for (let i = 0; i < a.length; i += 3) { cc[o + i] = c.r; cc[o + i + 1] = c.g; cc[o + i + 2] = c.b; } o += a.length; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setAttribute('color', new THREE.BufferAttribute(cc, 3)); return g;
  }
}
const E = new THREE.Euler(), Qt = new THREE.Quaternion(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
const mtx = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
const GEO = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 18, 1), cyl8: new THREE.CylinderGeometry(1, 1, 1, 8, 1),
  halfCyl: new THREE.CylinderGeometry(1, 1, 1, 14, 1, false, -Math.PI / 2, Math.PI), dome: new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2),
  shade: new THREE.CylinderGeometry(.07, .34, .28, 18, 1, true), disc: new THREE.CircleGeometry(1, 20) };
const cache = {}, cached = (k, f) => cache[k] || (cache[k] = f());
const box = (b, x0, x1, y0, y1, z0, z1, c, rx = 0, ry = 0, rz = 0) => b.add(GEO.box, mtx((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, rx, ry, rz, x1 - x0, y1 - y0, z1 - z0), col(c));
function cyl(b, a, e, r, c, g = GEO.cyl) { V1.set(...a); V2.set(...e); const d = V2.clone().sub(V1), len = d.length(); Qt.setFromUnitVectors(UPV, d.normalize());
  b.add(g, new THREE.Matrix4().compose(V1.clone().add(V2).multiplyScalar(.5), Qt, new THREE.Vector3(r, len, r)), col(c)); }
const torus = (b, x, y, z, R, r, arc, rx, ry, rz, c) => b.add(cached(`t${R}_${r}_${arc}`, () => new THREE.TorusGeometry(R, r, 8, Math.max(8, Math.round(28 * arc / Math.PI)), arc)), mtx(x, y, z, rx, ry, rz), col(c));
const tube = (b, pts, r, c, seg = 24, rs = 7) => b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rs, false), new THREE.Matrix4(), col(c));
function rr(w, h, r, cx = 0, cy = 0) { const s = new THREE.Shape(), x = cx - w / 2, y = cy - h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
const ext = (shape, depth, bev = 0) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 12 });
function arch(cx, w, y0, top, Cls = THREE.Path) { const p = new Cls(); p.moveTo(cx - w / 2, y0); p.lineTo(cx + w / 2, y0); p.lineTo(cx + w / 2, top); p.absarc(cx, top, w / 2, 0, Math.PI, false); p.lineTo(cx - w / 2, y0); return p; }
function catenary(a, b, sag, n = 10) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); } return pts; }
function canvas(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); return cv; }
function barcode(ctx, x, y, w, h, c, s) { let r = s; ctx.fillStyle = c; for (let i = 0; i < w;) { r = (r * 9301 + 49297) % 233280; const bw = 1 + (r % 4); if ((r >> 3) & 1) ctx.fillRect(x + i, y, bw, h); i += bw + 1; } }
function stripes(c, w = 512, h = 256, op = 1) { return canvas(w, h, ctx => { ctx.fillStyle = '#0B0D11'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = c; ctx.globalAlpha = op;
  for (let i = -h; i < w + h; i += 64) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 32, 0); ctx.lineTo(i + 32 - h, h); ctx.lineTo(i - h, h); ctx.fill(); } }); }
const tex = cv => { const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t; };
function plane(cv, x0, x1, y0, y1, z, o = {}) {
  const m = new THREE.MeshBasicMaterial({ map: tex(cv), transparent: !!o.alpha, opacity: o.op ?? 1, depthWrite: !o.alpha, color: new THREE.Color().setScalar(o.dim ?? .8) });
  const me = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), m); me.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
  if (o.floor) { me.rotation.x = -Math.PI / 2; me.position.set((x0 + x1) / 2, .012, (y0 + y1) / 2); }
  scene.add(me); return me;
}

/* ================= kit pieces (built once, in local coordinates) ================= */
function shell(S, G, a, w, r, opt = {}) {
  const b = a + w;
  box(S, a, b, -.4, 0, -1.2, 11, P.slate);
  box(S, a, b, -.06, .002, .5, .98, P.deep);
  for (let x = a + .06; x < b - .05; x += .16) box(S, x, x + .05, -.04, .008, .52, .96, P.dark);
  box(S, a, b, H, H + .4, -1.2, 11, P.deep);
  box(S, a, b, 4.34, H, -1.2, -.25, P.bone);
  box(S, a, b, 4.2, 4.34, -.5, .28, P.light);
  if (opt.strip) box(G, a + .1, b - .1, 4.17, 4.19, .12, .22, P.ice);
  // フルティガ livery: an acid band with an ink keyline along the upper wall
  box(S, a, b, 4.44, 4.58, -.25, -.235, BRAND); box(S, a, b, 4.6, 4.625, -.25, -.235, P.black);
  // ceiling cable tray on hangers, conduit pair along the top of the wall
  box(S, a, b, 5.86, 5.89, 2.2, 3.0, P.dark); box(S, a, b, 5.89, 5.97, 2.2, 2.23, P.mid); box(S, a, b, 5.89, 5.97, 2.97, 3.0, P.mid);
  [2.36, 2.52, 2.7, 2.84].forEach((z, i) => cyl(S, [a, 5.92 + (i % 2) * .02, z], [b, 5.92 + (i % 2) * .02, z], .028 + (i % 3) * .008, i === 1 ? BRAND2 : P.rubber, GEO.cyl8));
  for (let x = a + .6; x < b; x += 1.8) for (const z of [2.2, 3.0]) cyl(S, [x, H, z], [x, 5.86, z], .012, P.steel, GEO.cyl8);
  for (const y of [6.08, 6.2]) cyl(S, [a, y, -.2], [b, y, -.2], .035, P.mid, GEO.cyl8);
  // I-beam flanges on the ceiling rib, painted walkway edges on the floor
  box(S, a - .17, a + .17, H - .24, H - .2, 1.5, 11, P.mid);
  box(S, a, b, 0, .004, 1.22, 1.28, '#77756D'); box(S, a, b, 0, .004, 2.92, 2.98, '#77756D');
  torus(S, a, H - 1.5, 1.5, 1.5, .11, Math.PI / 2, 0, Math.PI / 2, 0, P.dark);
  box(S, a - .1, a + .1, H - .2, H - .002, 1.5, 11, P.dark);
  box(S, a - .14, a + .14, H - 1.55, H - 1.45, -.4, .02, P.dark);
  if (opt.ducts) {
    cyl(S, [a, 5.0, .45], [b, 5.0, .45], .38, P.mid); cyl(S, [a, 5.78, .12], [b, 5.78, .12], .2, P.steel);
    torus(S, a + .05, 5.0, .45, .4, .05, Math.PI * 2, 0, Math.PI / 2, 0, P.light); torus(S, a + .05, 5.78, .12, .22, .035, Math.PI * 2, 0, Math.PI / 2, 0, P.light);
    for (let x = a + 1; x < b; x += 2) box(S, x - .04, x + .04, 5.38, H - .002, .4, .5, P.dark);
  }
  for (let i = 0; i < 2; i++) { const z1 = 1 + r() * 3, z2 = 1 + r() * 3; tube(S, catenary([a, H - .25, z1], [b, H - .25, z2], .7 + r() * 1.1), .028, P.rubber, 20, 5); }
  if (r() < .18) { const x = a + 1 + r() * 2, z = 2 + r() * 2;
    tube(S, [[x, H - .2, z], [x + .1, 4.4, z + .1], [x + .3, 2.2, z + .3], [x + .2, .6, z + .5], [x + .7, .03, z + .9], [x + 1.4, .03, z + .5], [x + 1.1, .03, z + .1], [x + .6, .03, z + .4]], .03, P.rubber, 48, 5); }
  for (let i = 0, n = Math.floor(r() * 2.6); i < n; i++) {
    const r0 = .05 + r() * .09, x0 = a + r() * w * .6, len = 1.4 + r() * 2.2, z0 = 3 + r() * 2.8, bend = (r() - .5) * 1.4, c = r() < .4 ? P.rust : r() < .5 ? P.steel : P.mid;
    tube(S, [[x0, r0, z0], [x0 + len * .5, r0, z0 + bend], [x0 + len, r0, z0 + bend * .3]], r0, c, 16, 10);
    if (r() < .6) torus(S, x0, r0, z0, r0 + .025, .02, Math.PI * 2, 0, Math.PI / 2, 0, P.light);
  }
  if (r() < .6) { const z = 2.9 + r() * 2, pts = []; for (let i = 0; i <= 6; i++) pts.push([a + i * w / 6, .025, z + Math.sin(i * 1.7 + z) * .45]); tube(S, pts, .025, P.rubber, 30, 5); }
  if (r() < .45) { const x = a + .5 + r() * (w - 1), z = 3.4 + r() * 2; box(S, x - .35, x + .35, .015, .04, z - .25, z + .25, P.light, 0, r() * 3, 0); }
  if (r() < .35) { const x = a + .3 + r() * (w - 1), z = 3.2 + r() * 2.5; cyl(S, [x, .12, z], [x + .42, .12, z + .2], .12, r() < .5 ? P.rustL : P.frost); }
  if (opt.dash) box(G, a + w * .3, a + w * .65, .003, .006, 1.02, 1.08, WING);
}
function column(S, G, a) {
  cyl(S, [a, 0, .25], [a, 4.2, .25], .2, P.mid); cyl(S, [a, 0, .25], [a, .22, .25], .3, P.dark);
  [.6, 2.2, 3.9].forEach(y => torus(S, a, y, .25, .22, .04, Math.PI * 2, Math.PI / 2, 0, 0, P.light));
  box(G, a - .015, a + .015, .9, 2.0, .45, .46, WING);
}
const rng = s => { let q = s; return () => (q = (q * 16807) % 2147483647) / 2147483647; };
function podShell(v) {
  const S = new Bucket(), G = new Bucket(), r = rng(101 + v * 977);
  shell(S, G, 0, BAY, r, { ducts: v !== 2, dash: true, strip: v !== 3 });
  if (v === 2) { box(S, .2, BAY - .2, 4.62, 5.34, -.25, -.16, P.black); box(S, .2, BAY - .2, 5.34, 5.38, -.25, -.12, P.mid); for (const x of [.6, BAY - .6]) cyl(S, [x, H, -.18], [x, 5.38, -.18], .015, P.steel, GEO.cyl8); }
  column(S, G, 0);
  const wall = new THREE.Shape(); wall.moveTo(0, 0); wall.lineTo(BAY, 0); wall.lineTo(BAY, 4.2); wall.lineTo(0, 4.2); wall.lineTo(0, 0);
  POFF.forEach(c => wall.holes.push(arch(c, 1.32, .2, 3.0)));
  S.add(ext(wall, .5), mtx(0, 0, -.5), col(P.bone));
  POFF.forEach(c => { const tr = arch(c, 1.4, .2, 3.0, THREE.Shape); tr.holes.push(arch(c, 1.32, .2, 3.0)); S.add(ext(tr, .03, .025), mtx(0, 0, .0), col(P.light)); });
  box(S, 0, BAY, 0, 4.2, -1.05, -.5, P.deep);
  return [S.geo(), G.geo()];
}
function serviceShell() {
  const S = new Bucket(), G = new Bucket(), r = rng(555);
  shell(S, G, 0, 4, r, { ducts: true, dash: true, strip: true }); column(S, G, 0);
  box(S, 0, 4, 0, 4.2, -1.05, 0, P.bone);
  [1.2, 2.45].forEach((tx, i) => {
    cyl(S, [tx, .22, .45], [tx, 2.9, .45], .5, i ? P.frost : P.light); S.add(GEO.dome, mtx(tx, 2.9, .45, 0, 0, 0, .5, .38, .5), col(i ? P.frost : P.light));
    cyl(S, [tx, 0, .45], [tx, .22, .45], .56, P.dark);
    [.75, 1.55, 2.35].forEach(y => torus(S, tx, y, .45, .52, .03, Math.PI * 2, Math.PI / 2, 0, 0, P.dark));
    G.add(GEO.disc, mtx(tx, 1.9, .956, 0, 0, 0, .09, .09, 1), col(WING));
    tube(S, [[tx, 3.2, .45], [tx, 3.55, .3], [tx + .3, 3.7, -.1]], .07, P.steel, 12, 8);
    tube(S, [[tx + .45, .5, .45], [tx + .7, .35, .5], [tx + .75, .1, .2], [tx + .9, .1, -.1]], .06, P.mid, 14, 8);
  });
  const vx = 3.4; torus(S, vx, 1.4, .3, .2, .025, Math.PI * 2, 0, 0, 0, '#B0703C'); for (let i = 0; i < 4; i++) box(S, vx - .19, vx + .19, 1.39, 1.41, .29, .31, '#B0703C', 0, 0, i * Math.PI / 4);
  cyl(S, [vx, 1.4, 0], [vx, 1.4, .3], .05, P.steel);
  box(S, 3.05, 3.85, 2.0, 2.8, -.02, .06, P.dark);
  cyl(S, [.5, 3.3, .25], [3.0, 3.3, .25], .07, P.steel); [.8, 1.8, 2.8].forEach(x => torus(S, x, 3.3, .25, .09, .025, Math.PI * 2, 0, Math.PI / 2, 0, P.light));
  for (const x of [3.25, 3.65]) cyl(S, [x, 2.45, .03], [x, 2.45, .09], .17, P.mid);
  box(S, .2, .65, 1.35, 1.9, .0, .12, BRAND2);
  box(S, 2.9, 3.6, 0, .5, 1.0, 1.6, P.slate, 0, .15, 0); box(S, 3.0, 3.5, .5, .85, 1.1, 1.5, P.mid, 0, -.1, 0); box(S, 3.65, 3.95, 0, .3, 1.3, 1.7, P.rustL, 0, .4, 0);
  return [S.geo(), G.geo()];
}
function podKit() {
  const S = new Bucket(), G = new Bucket();
  S.add(ext(rr(1.14, 2.66, .3), .44, .03), mtx(0, PODY + 1.36, -.42), col(P.bone));
  const fr = rr(1.2, 2.72, .32); fr.holes.push(rr(1.0, 2.18, .22)); S.add(ext(fr, .1, .03), mtx(0, PODY + 1.36, .07), col(P.light));
  S.add(GEO.cyl, mtx(0, .224, -.05, 0, 0, 0, .54, .448, .42), col(P.dark));
  S.add(cached('ring54', () => new THREE.TorusGeometry(1, .06, 8, 28)), mtx(0, .45, -.05, Math.PI / 2, 0, 0, .54, .42, .5), col(P.steel));
  box(S, -.36, .36, .14, .36, .25, .38, P.dark);
  S.add(GEO.halfCyl, mtx(0, PODY + 2.62, .13, 0, 0, Math.PI / 2, .16, .92, .16), col(P.light));
  for (let i = 0; i < 3; i++) G.add(GEO.disc, mtx(-.12 + i * .12, PODY + 2.64, .296, 0, 0, 0, .03, .03, 1), col(AUX));
  box(G, -.57, -.54, PODY + .5, PODY + 1.1, .21, .225, WING);
  for (const s of [-1, 1]) tube(S, [[s * .56, 1.1, -.1], [s * .7, .7, .12], [s * .64, .05, .34], [s * .36, .05, .44], [s * .14, .05, .38]], .035, P.rubber, 18, 6);
  // side ribs with clamps, a top service housing with vent slits, a tread step
  for (const s of [-1, 1]) { box(S, s * .6, s * .68, PODY + .3, PODY + 2.45, -.06, .15, P.mid); [.7, 1.4, 2.1].forEach(y => box(S, s * .59, s * .7, PODY + y, PODY + y + .06, -.07, .17, P.steel)); }
  box(S, -.42, .42, PODY + 2.78, PODY + 3.0, -.32, .1, P.mid); for (let i = 0; i < 5; i++) box(S, -.3 + i * .15, -.22 + i * .15, PODY + 2.82, PODY + 2.96, .1, .108, P.black);
  box(S, -.62, .62, 0, .05, .44, .62, P.slate); for (let i = 0; i < 6; i++) box(S, -.55 + i * .2, -.45 + i * .2, .05, .056, .47, .59, P.dark);
  return [S.geo(), G.geo()];
}
function lampKit() { const S = new Bucket(); cyl(S, [0, H - .002, 0], [0, .14, 0], .012, P.dark, GEO.cyl8); S.add(GEO.shade, mtx(0, 0, 0), col(P.dark)); return S.geo(); }
function fgKit() { const S = new Bucket(), G = new Bucket(); cyl(S, [0, 0, 0], [0, H + .4, 0], .32, P.black); cyl(S, [0, 0, 0], [0, .3, 0], .44, '#111419');
  torus(S, 0, 2.4, 0, .34, .04, Math.PI * 2, Math.PI / 2, 0, 0, P.dark); box(G, -.015, .015, 2.6, 3.6, .33, .34, WING);
  tube(S, catenary([-2, H - .3, -.6], [2, H - .3, -1], 1.4), .05, P.black, 20, 6);
  box(S, .2, 1.3, 5.62, 5.7, -.04, .04, P.black); cyl(S, [.35, 5.62, 0], [1.15, 5.62, 0], .025, P.dark, GEO.cyl8); return [S.geo(), G.geo()]; }

/* instanced meshes with a capacity, refilled from the window around the camera */
function inst(geo, mat, cap) {
  for (const k of ['aTint', 'aWing', 'aAux']) geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3));
  const m = new THREE.InstancedMesh(geo, mat, cap); m.count = 0; m.frustumCulled = false; scene.add(m); return m;
}
const KITS = { podShell: [0, 1, 2, 3].map(v => podShell(v)), service: serviceShell(), pod: podKit(), fg: fgKit() };
const IM = {
  podS: KITS.podShell.map(([s]) => inst(s, mSolid, 24)), podG: KITS.podShell.map(([, g]) => inst(g, mGlow, 24)),
  srvS: inst(KITS.service[0], mSolid, 6), srvG: inst(KITS.service[1], mGlow, 6),
  kitS: inst(KITS.pod[0], mSolid, 80), kitG: inst(KITS.pod[1], mGlow, 80),
  lamp: inst(lampKit(), mSolid, 30), fgS: inst(KITS.fg[0], mSolid, 30), fgG: inst(KITS.fg[1], mGlow, 30) };

/* ================= unique pieces: lobby, gates, end (static) ================= */
const GUIDE = { hit: null, x: 0 };
const SB = new Bucket(), GB = new Bucket(), TERMS = [], GATES = [], LOBBY_EM = [], LOBBY_LABELS = [];
function termCanvas(wi) {
  const w = WINGS[wi], list = byWing[wi], n = s => list.filter(p => p.state === s).length;
  return canvas(512, 352, (ctx, W2, H2) => {
    ctx.fillStyle = '#0A0A0A'; ctx.fillRect(0, 0, W2, H2); ctx.fillStyle = w.col; ctx.fillRect(0, 0, W2, 52);
    ctx.fillStyle = '#060606'; ctx.font = '800 30px Tektur'; ctx.textBaseline = 'middle'; ctx.fillText(w.id + ' · WING TERMINAL', 16, 27);
    const cols = Math.ceil(Math.sqrt(list.length * 3.2)), sz = Math.min(18, Math.floor(480 / cols));
    list.forEach((p, i) => { ctx.fillStyle = sCol(p.state, wi); ctx.fillRect(16 + (i % cols) * sz, 66 + Math.floor(i / cols) * sz, sz - 2, sz - 2); });
    ctx.font = '400 19px "M PLUS 1 Code"'; ctx.fillStyle = '#8E8D86'; ctx.fillText(`${list.length} capsules · awake ${n(2)} · stasis ${n(1)}`, 16, 262);
    ctx.fillStyle = RUST; ctx.fillText(`[!tarnished] ${n(3)} need tending`, 16, 290); ctx.fillStyle = '#ECEAE3'; ctx.font = '800 24px Tektur'; ctx.fillText('+ TOUCH TO OPEN +', 16, 326);
  });
}
const headGeo = ext(rr(.96, .66, .12), .1, .02);
MODS.forEach(m => {
  if (m.type === 'lobby') { lobby(m); return; }
  if (m.type !== 'gate' && m.type !== 'end') return;
  const a = m.x0, r = rng(9000 + m.i * 13);
  shell(SB, GB, a, 6, r, { strip: true });
  if (m.type === 'gate') {
    const w = WINGS[m.wing], dx = a + 3, dy = 2.1;
    const s = new THREE.Shape(); s.moveTo(a, 0); s.lineTo(a + 6, 0); s.lineTo(a + 6, 4.2); s.lineTo(a, 4.2); s.lineTo(a, 0);
    const h = new THREE.Path(); h.absarc(dx, dy, 1.92, 0, Math.PI * 2, true); s.holes.push(h);
    SB.add(ext(s, .85), mtx(0, 0, -.5), col(P.bone));
    torus(SB, dx, dy, .35, 1.97, .07, Math.PI * 2, 0, 0, 0, P.light);
    box(SB, a, a + 6, 0, 4.2, -1.05, -.78, P.deep);
    // the seal is its own piece: it rolls aside into the wall slot to open onto the observation deck (port side, window-side.js)
    const dS = new Bucket(), dG = new Bucket();
    dS.add(GEO.cyl, mtx(0, 0, -.62, Math.PI / 2, 0, 0, 1.9, .3, 1.9), col(P.mid));
    torus(dG, 0, 0, -.46, 1.62, .045, Math.PI * 2, 0, 0, 0, w.col);
    torus(dS, 0, 0, -.46, 1.12, .07, Math.PI * 2, 0, 0, 0, P.steel);
    dS.add(GEO.cyl, mtx(0, 0, -.37, Math.PI / 2, 0, 0, .46, .2, .46), col(P.dark));
    torus(dG, 0, 0, -.26, .3, .03, Math.PI * 2, 0, 0, 0, w.col);
    for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; dS.add(GEO.box, mtx(Math.cos(t) * 1.0, Math.sin(t) * 1.0, -.43, 0, 0, t, 1.0, .08, .06), col(P.dark)); }
    for (let i = 0; i < 16; i++) { const t = i * Math.PI / 8; cyl(dS, [Math.cos(t) * 1.74, Math.sin(t) * 1.74, -.47], [Math.cos(t) * 1.74, Math.sin(t) * 1.74, -.36], .045, P.steel, GEO.cyl8); }
    const door = new THREE.Group(); door.add(new THREE.Mesh(dS.geo(), mSolid), new THREE.Mesh(dG.geo(), mGlow)); door.position.set(dx, dy, 0); scene.add(door);
    // behind the seal: daylight from the deck across the spine, cool off-white with the window bays as dark mullions
    const glow = new THREE.Mesh(new THREE.CircleGeometry(1.93, 40), new THREE.MeshBasicMaterial({ map: tex(canvas(512, 512, (ctx, W2, H2) => {
      const g2 = ctx.createRadialGradient(W2 * .56, H2 * .42, 10, W2 / 2, H2 / 2, W2 * .55); g2.addColorStop(0, '#FFF6E6'); g2.addColorStop(.55, '#E2E2DC'); g2.addColorStop(1, '#6E7380');
      ctx.fillStyle = g2; ctx.fillRect(0, 0, W2, H2); ctx.fillStyle = 'rgba(10,10,12,.82)';
      for (const bx of [.04, .5, .96]) ctx.fillRect(W2 * bx - 22, 0, 44, H2);
      ctx.fillRect(0, H2 * .8, W2, H2 * .2); ctx.fillRect(0, 0, W2, H2 * .1);
      ctx.fillStyle = 'rgba(40,44,54,.5)'; for (let i = 0; i < 14; i++) { const x = (i * 97) % W2, bh = 40 + (i * 53) % 130; ctx.fillRect(x, H2 * .8 - bh, 24 + (i * 31) % 40, bh); } })) }));
    glow.position.set(dx, dy, -.765); scene.add(glow);
    const dHit = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, .4, 20), new THREE.MeshBasicMaterial()); dHit.rotation.x = Math.PI / 2; dHit.position.set(dx, dy, -.3); dHit.visible = false; scene.add(dHit);
    box(SB, a + 1.3, a + 4.7, 4.36, 5.4, .3, .45, P.dark);
    // hydraulic rams either side of the seal, a heavy lintel, cable conduit into the frame
    for (const s of [-1, 1]) { cyl(SB, [dx + s * 2.65, .25, .55], [dx + s * 2.2, 1.6, .55], .13, P.mid); cyl(SB, [dx + s * 2.2, 1.6, .55], [dx + s * 1.86, 2.55, .55], .055, P.steel);
      cyl(SB, [dx + s * 2.65, .1, .55], [dx + s * 2.65, .3, .55], .2, P.dark); torus(SB, dx + s * 2.2, 1.6, .55, .14, .03, Math.PI * 2, Math.PI / 2, 0, 0, P.light); }
    box(SB, a + .3, a + 5.7, 4.02, 4.2, .35, .62, P.mid); box(SB, a + .3, a + 5.7, 4.0, 4.02, .35, .6, BRAND);
    cyl(SB, [a + .4, 4.2, .5], [a + .4, 0, .5], .05, P.rubber, GEO.cyl8);
    plane(canvas(1024, 330, (ctx, W2, H2) => {
      ctx.fillStyle = '#ECEAE3'; ctx.fillRect(0, 0, W2, H2); ctx.fillStyle = w.col === '#ECEAE3' ? '#060606' : w.col; ctx.fillRect(0, 0, 320, H2);
      ctx.fillStyle = w.col === '#ECEAE3' ? '#ECEAE3' : '#060606'; ctx.font = '800 210px Tektur'; ctx.fillText(w.id, 18, 250);
      ctx.fillStyle = '#060606'; ctx.font = '800 44px Tektur'; ctx.fillText('WING ' + w.id + '”', 350, 74);
      ctx.font = '400 86px "Dela Gothic One"'; ctx.fillText(w.jp, 346, 182);
      ctx.font = '400 21px "M PLUS 1 Code"'; ctx.fillText(`+ CRYO DECK 01 · ${byWing[m.wing].length} CAPSULES +`, 350, 232); ctx.fillText('[$access] clearance ' + w.id.slice(1), 350, 262);
      barcode(ctx, 350, 280, 640, 34, '#060606', m.wing * 97 + 3);
    }), a + 1.35, a + 4.65, 4.38, 5.38, .455, { dim: .7 });
    plane(stripes(w.col), a + .1, a + .9, .15, 1.35, .356, { dim: .55 }); plane(stripes(w.col), a + 5.1, a + 5.9, .15, 1.35, .356, { dim: .55 });
    plane(stripes(w.col, 512, 512, .5), a + 1.1, a + 4.9, 1.05, 2.6, 0, { floor: true, dim: .5 });
    const tx = a + 5.15, tz = 1.6;
    cyl(SB, [tx, 0, tz], [tx, .06, tz], .36, P.dark); cyl(SB, [tx, .06, tz], [tx, 1.0, tz], .09, P.mid);
    torus(GB, tx, .92, tz, .13, .02, Math.PI * 2, Math.PI / 2, 0, 0, w.col);
    SB.add(headGeo, mtx(tx, 1.16, tz - .06, -.55, 0, 0), col(P.light));
    const scr = plane(termCanvas(m.wing), 0, .86, 0, .58, 0, { dim: .9 }); scr.rotation.x = -.55; scr.position.set(tx, 1.16 + Math.sin(.55) * .13, tz - .06 + Math.cos(.55) * .13);
    for (let i = 0; i < 3; i++) tube(SB, [[tx + (i - 1) * .1, .03, tz], [tx + (i - 1) * .2 - .3, .03, tz - .5], [tx - .5 + i * .15, .03, .7], [tx - .6 + i * .15, .3, .1]], .03, P.rubber, 16, 5);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 1.0), new THREE.MeshBasicMaterial()); hit.position.set(tx, .8, tz); hit.visible = false; scene.add(hit);
    TERMS.push({ wi: m.wing, hit, scr, x: tx, z: tz }); GATES.push({ wi: m.wing, x: dx, y: dy, door, glow, hit: dHit, open: 0, goal: 0 });
  } else {
    const cap = m.type === 'cap';
    box(SB, a, a + 6, 0, 4.2, -1.05, 0, P.bone);
    if (cap) {
      const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(1.9, 0); s.lineTo(1.9, 3.2); s.lineTo(0, 3.2); s.lineTo(0, 0); s.holes.push(arch(.95, 1.3, 0, 2.1));
      SB.add(ext(s, .3), mtx(a + 3.9, 0, .001), col(P.light));
      box(SB, a + 4.2, a + 5.5, 0, 2.7, -.9, -.03, P.deep);
      cyl(SB, [a + 4.85, 0, .6], [a + 4.85, .05, .6], .62, P.dark); torus(GB, a + 4.85, .055, .6, .5, .025, Math.PI * 2, Math.PI / 2, 0, 0, P.ice);
      cyl(SB, [a + 4.85, 2.0, -.4], [a + 4.85, 1.4, .05], .06, P.steel); SB.add(GEO.dome, mtx(a + 4.85, 1.38, .08, Math.PI, 0, 0, .1, .08, .1), col(P.steel));
      plane(canvas(512, 160, (ctx) => { ctx.fillStyle = '#060606'; ctx.fillRect(0, 0, 512, 160); ctx.fillStyle = '#DDEFF5'; ctx.font = '800 40px Tektur'; ctx.textBaseline = 'middle';
        ctx.fillText('MAINT. UNIT 01', 18, 46); ctx.font = '400 20px "M PLUS 1 Code"'; ctx.fillStyle = '#8E8D86'; ctx.fillText('charging dock · unit on call', 18, 94); ctx.fillText('[$tending] deck 01', 18, 126); }),
        a + 4.15, a + 5.55, 2.75, 3.15, .31);
    } else {
      const dx = a + 3, dy = 2.1;
      SB.add(GEO.cyl, mtx(dx, dy, .12, Math.PI / 2, 0, 0, 1.7, .24, 1.7), col(P.slate));
      torus(SB, dx, dy, .25, 1.7, .1, Math.PI * 2, 0, 0, 0, P.dark); torus(SB, dx, dy, .26, 1.1, .06, Math.PI * 2, 0, 0, 0, P.rust);
      for (let i = 0; i < 2; i++) box(SB, dx - 1.8, dx + 1.8, dy - .32 + i * .5, dy - .18 + i * .5, .33 + i * .05, .38 + i * .05, '#B0703C', 0, 0, i ? -.5 : .5);
    }
    plane(canvas(1024, 700, (ctx, W2, H2) => {
      ctx.fillStyle = '#060606'; ctx.fillRect(0, 0, W2, H2); ctx.fillStyle = '#ECEAE3'; ctx.font = '400 140px "Dela Gothic One"';
      if (cap) { ctx.fillText('漢字保管庫', 40, 200); ctx.font = '800 60px Tektur'; ctx.fillText('KANJI ARCHIVE”', 44, 290);
        ctx.font = '400 25px "M PLUS 1 Code"'; ['[?dormant] never met', '[%stasis] learning', '[$awake] mastered', '[!tarnished] mastered, left untended'].forEach((t, i) => { ctx.fillStyle = ['#5C5B56', '#9CB6C0', '#ECEAE3', RUST][i]; ctx.fillText(t, 48, 360 + i * 42); });
        WINGS.forEach((w2, i) => { ctx.fillStyle = w2.col; ctx.fillRect(48 + i * 186, 560, 170, 70); ctx.fillStyle = '#060606'; ctx.font = '800 44px Tektur'; ctx.fillText(w2.id, 60 + i * 186, 612); }); }
      else { ctx.fillStyle = '#FF2E6E'; ctx.fillRect(0, 0, W2, 250); ctx.fillStyle = '#060606'; ctx.fillText('封鎖', 40, 200); ctx.font = '800 54px Tektur'; ctx.fillText('SEALED', 640, 120); ctx.font = '400 22px "M PLUS 1 Code"'; ctx.fillText('[?sealed] access denied', 642, 170);
        ctx.fillStyle = '#ECEAE3'; ctx.font = '800 72px Tektur'; ctx.fillText('END OF DECK 01', 44, 350); ctx.font = '400 26px "M PLUS 1 Code"'; ctx.fillStyle = '#8E8D86'; ctx.fillText('+ beyond the jōyō: bonus vault +', 48, 410);
        barcode(ctx, 48, 470, 920, 60, '#5C5B56', 404); for (let i = -4; i < 24; i++) { ctx.fillStyle = '#FF2E6E'; ctx.beginPath(); ctx.moveTo(i * 60, 700); ctx.lineTo(i * 60 + 30, 700); ctx.lineTo(i * 60 + 90, 600); ctx.lineTo(i * 60 + 60, 600); ctx.fill(); } }
    }), cap ? a + .35 : a + 4.72, cap ? a + 3.6 : a + 5.95, cap ? .7 : 2.2, cap ? 2.92 : 3.04, .006, { dim: .8 });
  }
});
/* ================= lobby: the maintenance unit's workshop and dock ================= */
function lobby(m) {
  const a = m.x0, r = rng(4242), W = m.w;
  shell(SB, GB, a, W, r, { strip: false });
  // end bulkhead on the left, back wall of riveted panels
  box(SB, a - .8, a + .25, -.4, H + .4, -1.2, 9.5, P.black);
  torus(SB, a + .25, 3.2, 3.2, 1.2, .09, Math.PI * 2, 0, Math.PI / 2, 0, P.dark);
  box(SB, a, a + W, 0, 4.2, -1.05, 0, P.mid);
  for (let x = a + 1; x < a + W; x += 1.5) box(SB, x - .04, x + .04, 0, 4.2, 0, .06, P.dark);
  for (let x = a + .5; x < a + W; x += .5) for (const y of [.3, 2.1, 3.9]) cyl(SB, [x, y, 0], [x, y, .04], .025, P.steel, GEO.cyl8);
  // ---- dock: arched alcove, charging cradle, empty pad
  const dx = a + 2.5;
  const ds = new THREE.Shape(); ds.moveTo(-1.3, 0); ds.lineTo(1.3, 0); ds.lineTo(1.3, 3.9); ds.lineTo(-1.3, 3.9); ds.lineTo(-1.3, 0); ds.holes.push(arch(0, 1.8, 0, 2.6));
  SB.add(ext(ds, .3, .04), mtx(dx, 0, .07), col(P.light));
  box(SB, dx - .9, dx + .9, 0, 3.5, -.95, -.08, P.deep);
  SB.add(ext(rr(1.0, 1.9, .4), .12, .03), mtx(dx, 1.45, -.2), col(P.dark));                      // back cradle
  for (const s of [-1, 1]) { cyl(SB, [dx + s * .85, 1.7, -.1], [dx + s * .45, 1.55, .25], .06, P.steel); SB.add(GEO.dome, mtx(dx + s * .45, 1.55, .25, 0, 0, s * Math.PI / 2, .09, .09, .09), col(P.light)); }
  for (let i = 0; i < 3; i++) tube(SB, [[dx - .2 + i * .2, H, .2 + i * .1], [dx - .15 + i * .15, 4.4, .35], [dx - .05 + i * .05, 2.9, .3], [dx, 2.55, .32]], .035, P.rubber, 24, 6);
  cyl(SB, [dx, 2.6, .32], [dx, 2.35, .32], .08, P.steel); cyl(SB, [dx, 2.35, .32], [dx, 2.25, .32], .04, P.light);
  cyl(SB, [dx, 0, .9], [dx, .05, .9], .72, P.dark); torus(GB, dx, .056, .9, .6, .025, Math.PI * 2, Math.PI / 2, 0, 0, P.ice);
  for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3; box(GB, dx + Math.cos(t) * .42 - .03, dx + Math.cos(t) * .42 + .03, .05, .056, .9 + Math.sin(t) * .42 - .03, .9 + Math.sin(t) * .42 + .03, P.ice); }
  LOBBY_EM.push([dx, .4, 1.2, 1.0, col(P.ice)], [dx, 2.3, .5, .5, col(P.ice)]);
  plane(canvas(768, 200, ctx => { ctx.fillStyle = '#060606'; ctx.fillRect(0, 0, 768, 200); ctx.fillStyle = '#DDEFF5'; ctx.font = '400 64px "Dela Gothic One"'; ctx.textBaseline = 'middle'; ctx.fillText('整備室', 24, 64);
    ctx.font = '800 40px Tektur'; ctx.fillText('MAINT. UNIT 01', 250, 52); ctx.font = '400 22px "M PLUS 1 Code"'; ctx.fillStyle = '#8E8D86'; ctx.fillText('charging dock · unit on call', 252, 96);
    ctx.fillStyle = '#DDEFF5'; ctx.fillText('[$tending] cryo deck 01', 24, 150); barcode(ctx, 360, 132, 380, 36, '#5C5B56', 77); }), dx - 1.2, dx + 1.2, 3.05, 3.68, .42, { dim: .75 });
  LOBBY_LABELS.push([dx, 1.3, .9, 'MAINT. UNIT 01 · CHARGING DOCK', P.ice]);
  // potted plant under a grow light, kept by the unit
  const px0 = a + 4.05, pz = .75;
  box(SB, px0 - .3, px0 + .3, 0, .55, pz - .3, pz + .3, P.slate);
  SB.add(cached('pot', () => new THREE.CylinderGeometry(.2, .14, .3, 16)), mtx(px0, .7, pz), col('#6E4A30'));
  for (let i = 0; i < 7; i++) { const t = i / 7 * Math.PI * 2, h = .35 + r() * .35, lx = Math.cos(t) * .16, lz = Math.sin(t) * .16;
    tube(SB, [[px0, .82, pz], [px0 + lx * .5, .82 + h * .6, pz + lz * .5], [px0 + lx, .82 + h, pz + lz]], .012, '#3E6B3A', 8, 4);
    SB.add(GEO.dome, mtx(px0 + lx, .82 + h, pz + lz, r() * 2, t, .6, .11, .03, .06), col('#4F8A45')); }
  cyl(SB, [px0, 4.2, pz], [px0, 1.9, pz], .01, P.dark, GEO.cyl8); box(SB, px0 - .22, px0 + .22, 1.82, 1.9, pz - .06, pz + .06, P.dark); box(GB, px0 - .2, px0 + .2, 1.81, 1.82, pz - .04, pz + .04, '#9DF5C8');
  LOBBY_EM.push([px0, 1.5, pz, .6, col('#7CF5C1')]);
  // ---- workbench with a lamp, vise, tools, spare parts
  const bx0 = a + 4.7, bx1 = a + 7.7, bz0 = .25, bz1 = 1.15, by = .95;
  box(SB, bx0, bx1, by - .07, by, bz0, bz1, P.light); box(SB, bx0 + .05, bx1 - .05, .25, .3, bz0 + .05, bz1 - .05, P.dark);
  for (const x of [bx0 + .1, bx1 - .1]) for (const z of [bz0 + .1, bz1 - .1]) cyl(SB, [x, 0, z], [x, by - .07, z], .035, P.steel);
  box(SB, bx0 + .2, bx0 + .5, by, by + .12, bz1 - .35, bz1 - .1, P.dark); box(SB, bx0 + .25, bx0 + .45, by + .12, by + .2, bz1 - .3, bz1 - .15, P.steel);  // vise
  SB.add(GEO.halfCyl, mtx(bx0 + 1.3, by + .08, .7, Math.PI / 2, 0, .1, .45, 1.0, .12), col(P.frost));                                                       // spare capsule glass
  const arm = [[bx0 + 2.0, by + .06, .55], [bx0 + 2.45, by + .06, .75], [bx0 + 2.85, by + .06, .6]];                                                         // a spare arm, taken apart
  cyl(SB, arm[0], arm[1], .05, P.light); cyl(SB, arm[1], arm[2], .045, P.light);
  arm.forEach(p => SB.add(GEO.dome, mtx(p[0], p[1], p[2], 0, 0, 0, .075, .075, .075), col(P.steel)));
  for (let i = 0; i < 5; i++) cyl(SB, [bx0 + .7 + i * .09, by + .015, .35], [bx0 + .72 + i * .09, by + .015, .58], .012, i % 2 ? '#B0703C' : P.steel, GEO.cyl8);   // tools
  // pegboard with tools above the bench
  box(SB, bx0, bx1, 1.35, 2.75, .06, .1, P.dark);
  for (let i = 0; i < 6; i++) { const x = bx0 + .35 + i * .45; box(SB, x - .015, x + .015, 1.6, 2.35, .1, .13, P.steel, 0, 0, (i % 3 - 1) * .2); }
  torus(SB, bx0 + .6, 2.45, .12, .1, .018, Math.PI * 2, 0, 0, 0, P.steel); torus(SB, bx1 - .5, 2.45, .12, .14, .02, Math.PI * 2, 0, 0, 0, '#B0703C');
  // work lamp: the one warm light on the deck
  const lx = (bx0 + bx1) / 2;
  cyl(SB, [lx, H, .7], [lx, 2.1, .7], .01, P.dark, GEO.cyl8); SB.add(GEO.shade, mtx(lx, 2.0, .7, 0, 0, 0, 1.2, 1.1, 1.2), col(P.dark));
  GB.add(GEO.disc, mtx(lx, 1.849, .7, Math.PI / 2, 0, 0, .3, .3, 1), col('#FFC98A'));
  LOBBY_EM.push([lx, 1.6, .75, 2.2, col('#FFB46B')]);
  LOBBY_LABELS.push([bx0 + 2.4, by + .1, .65, 'WORKSHOP · SPARE ARM, CAPSULE GLASS', '#FFB46B']);
  // ---- shelving rack with crates and canisters
  const sx0 = a + 8.1, sx1 = a + 9.7;
  for (const x of [sx0, sx1]) for (const z of [.2, .8]) box(SB, x - .03, x + .03, 0, 2.8, z - .03, z + .03, P.steel);
  for (const y of [.3, 1.1, 1.9, 2.7]) box(SB, sx0, sx1, y - .03, y, .17, .83, P.dark);
  [[.35, .3, '#5C5B56'], [.85, .3, '#3A3F4A'], [1.35, .3, '#8C5F3C'], [.5, 1.1, '#3A3F4A'], [1.2, 1.1, '#5C5B56'], [.4, 1.9, '#8A909C']].forEach(([o, y, c]) => box(SB, sx0 + o - .22, sx0 + o + .2, y, y + .34, .28, .75, c, 0, (o * 7 % 1 - .5) * .2, 0));
  for (let i = 0; i < 4; i++) cyl(SB, [sx0 + .95 + i * .16, 1.9, .5], [sx0 + .95 + i * .16, 2.2, .5], .06, i % 2 ? P.frost : '#B0703C');
  // status monitor: the whole archive at a glance
  box(SB, sx0 - .05, sx1 + .55, 3.0, 4.05, -.02, .07, P.dark);
  const per = WINGS.map((_, wi) => [0, 1, 2, 3].map(s => PODS.filter(p => p.wi === wi && p.state === s).length));
  plane(canvas(900, 520, (ctx, W2, H2) => {
    ctx.fillStyle = '#0A0A0A'; ctx.fillRect(0, 0, W2, H2); ctx.fillStyle = '#DDEFF5'; ctx.font = '800 40px Tektur'; ctx.textBaseline = 'middle'; ctx.fillText('ARCHIVE STATUS', 24, 40);
    ctx.font = '400 20px "M PLUS 1 Code"'; ctx.fillStyle = '#8E8D86'; ctx.fillText(LIVE ? 'live · ' + (cfg.live.deck || 'Anki') : 'sample values', 420, 42);
    per.forEach((c, wi) => { const y = 100 + wi * 78, tot = c.reduce((s, v) => s + v, 0); let x = 120;
      ctx.fillStyle = WINGS[wi].col; ctx.fillRect(24, y, 80, 54); ctx.fillStyle = WINGS[wi].col === '#ECEAE3' ? '#060606' : '#060606'; ctx.font = '800 32px Tektur'; ctx.fillText(WINGS[wi].id, 34, y + 28);
      [2, 3, 1, 0].forEach(s => { const w = c[s] / tot * 600; ctx.fillStyle = s === 2 ? WINGS[wi].col : SCOL[s]; ctx.fillRect(x, y + 8, Math.max(0, w - 2), 38); x += w; });
      ctx.fillStyle = '#ECEAE3'; ctx.font = '400 20px "M PLUS 1 Code"'; ctx.fillText(`${c[2] + c[3]}/${tot}`, 740, y + 28); });
  }), sx0, sx1 + .5, 3.05, 4.0, .075, { dim: .9 });
  LOBBY_EM.push([sx0 + 1, 3.5, .5, .5, col(P.ice)], [a + 6, 5.1, .9, 1.0, col('#E0402F')]);
  LOBBY_LABELS.push([sx0 + 1, 4.0, .1, 'ARCHIVE STATUS · ALL WINGS', P.ice]);
  // drums, cable reel, a capsule frame on trestles waiting for repair
  [[a + 9.95, 2.9], [a + 10.6, 3.3]].forEach(([x, z]) => { cyl(SB, [x, 0, z], [x, .9, z], .3, '#3A3F4A'); [.2, .7].forEach(y => torus(SB, x, y, z, .31, .02, Math.PI * 2, Math.PI / 2, 0, 0, P.steel)); });
  cyl(SB, [a + 9.3, .3, 3.7], [a + 10.1, .3, 4.0], .3, '#8C5F3C');
  torus(SB, a + 11.2, .5, 3.6, .42, .12, Math.PI * 2, 0, .3, 0, P.rubber); cyl(SB, [a + 11.2 - .05, .5, 3.55], [a + 11.2 + .05, .5, 3.65], .5, P.dark);
  for (const x of [a + 9.4, a + 11.2]) for (const s of [-1, 1]) { cyl(SB, [x + s * .25, 0, 1.6], [x, .62, 1.6], .03, P.steel); } box(SB, a + 9.2, a + 9.6, .6, .64, 1.3, 1.9, P.dark); box(SB, a + 11.0, a + 11.4, .6, .64, 1.3, 1.9, P.dark);
  SB.add(KITS.pod[0], mtx(a + 8.85, 1.12, 1.6, -Math.PI / 2, 0, -Math.PI / 2 + .04, .9, .9, .9), col(P.light));
  LOBBY_LABELS.push([a + 10.3, 1.5, 1.6, 'CAPSULE FRAME · AWAITING REPAIR', P.frost]);
  // errata field guide: the unit's notes on what crawls out of the capsules (bestiary.js), clickable
  box(SB, a + 10.45, a + 11.95, 1.95, 3.95, -.02, .07, P.dark);
  plane(canvas(600, 800, (ctx, W2, H2) => { ctx.fillStyle = '#0A0A0A'; ctx.fillRect(0, 0, W2, H2); ctx.fillStyle = '#FF2E6E'; ctx.fillRect(0, 0, W2, 10);
    ctx.fillStyle = '#ECEAE3'; ctx.font = '400 76px "Dela Gothic One"'; ctx.textBaseline = 'alphabetic'; ctx.fillText('誤字体', 28, 110); ctx.fillText('図鑑', 28, 196);
    ctx.font = '800 34px Tektur'; ctx.fillText('ERRATA', 30, 250); ctx.fillText('FIELD GUIDE', 30, 290);
    const ls = [['紙魚', '#D4FF2A'], ['豆', '#D4FF2A'], ['長', '#D4FF2A'], ['栞', '#D4FF2A'], ['箔', '#FF2E6E'], ['母', '#D4FF2A'], ['冷媒', '#2EE6FF'], ['達磨', '#FF4A3D'], ['蛇腹', '#D4FF2A'], ['提灯', '#FF2E6E'], ['胞子', '#D4FF2A'], ['天蓋', '#FFD88A'], ['社員証', '#ECEAE3'], ['回廊鯨', '#FF2E6E']];
    ctx.font = '700 30px "Noto Sans JP"'; ls.forEach(([t, c], i) => { const x = 30 + (i % 2) * 280, y = 350 + Math.floor(i / 2) * 52; ctx.fillStyle = c; ctx.fillRect(x, y - 22, 10, 26); ctx.fillStyle = '#ECEAE3'; ctx.fillText(t, x + 22, y); });
    ctx.font = '400 22px "M PLUS 1 Code"'; ctx.fillStyle = '#8E8D86'; ctx.fillText('14 known · maint. unit 01 notes', 30, 740); barcode(ctx, 30, 756, 540, 26, '#5C5B56', 31); }), a + 10.5, a + 11.9, 2.0, 3.88, .075, { dim: .9 });
  LOBBY_EM.push([a + 11.2, 2.9, .6, .45, col('#FF2E6E')]);
  { const hit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.0, .4), new THREE.MeshBasicMaterial()); hit.position.set(a + 11.2, 2.95, .2); hit.visible = false; scene.add(hit); GUIDE.hit = hit; GUIDE.x = a + 11.2; }
  // the archive sign on the upper wall
  box(SB, a + 4.55, a + 7.85, 3.02, 4.0, .02, .1, P.dark);
  plane(canvas(1100, 280, ctx => { ctx.fillStyle = '#060606'; ctx.fillRect(0, 0, 1100, 280); ctx.fillStyle = '#ECEAE3'; ctx.font = '400 120px "Dela Gothic One"'; ctx.textBaseline = 'alphabetic'; ctx.fillText('漢字保管庫', 24, 140);
    ctx.font = '800 54px Tektur'; ctx.fillText('KANJI ARCHIVE”', 28, 222); ctx.font = '400 22px "M PLUS 1 Code"'; ctx.fillStyle = '#8E8D86'; ctx.fillText('+ cryo deck 01 · 2,136 capsules · five wings →', 470, 222);
    WINGS.forEach((w, i) => { ctx.fillStyle = w.col; ctx.fillRect(700 + i * 76, 60, 64, 64); ctx.fillStyle = '#060606'; ctx.font = '800 28px Tektur'; ctx.fillText(w.id, 708 + i * 76, 104); }); }),
    a + 4.6, a + 7.8, 3.1, 3.92, .105, { dim: .78 });
}

const staticS = new THREE.Mesh(SB.geo(), mSolid), staticG = new THREE.Mesh(GB.geo(), mGlow);

/* ================= フルティガ signage: one atlas, one instanced decal layer, laid out per module ================= */
const KT = window.KoyoTex ? KoyoTex.build() : null;
const decTex = KT ? new THREE.CanvasTexture(KT.canvas) : new THREE.Texture();
decTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const RECT = {};
if (KT) for (const k in KT.R) { const [x, y, w, h] = KT.R[k], s = 2048; RECT[k] = [(x + 1) / s, 1 - (y + h - 1) / s, (x + w - 1) / s, 1 - (y + 1) / s]; }
const sub = (k, i, n) => { const r = RECT[k], du = (r[2] - r[0]) / n; return [r[0] + du * i, r[1], r[0] + du * (i + 1), r[3]]; };
const DCAP = 520;
const decGeo = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1)); decGeo.instanceCount = DCAP;
decGeo.setAttribute('aRect', new THREE.InstancedBufferAttribute(new Float32Array(DCAP * 4), 4));
decGeo.setAttribute('aEmit', new THREE.InstancedBufferAttribute(new Float32Array(DCAP), 1));
const decMat = new THREE.ShaderMaterial({ vertexShader: vsDecal, fragmentShader: fsDecalK, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  uniforms: { uDec: { value: decTex }, uCam: U.uCam, uHaze: U.uHaze, uL: U.uL, uN: U.uN, uNC: U.uNC, uKey: U.uKey, uLC: U.uLC } });
const decals = new THREE.InstancedMesh(decGeo, decMat, DCAP); decals.count = 0; decals.frustumCulled = false; if (KT) scene.add(decals);
const QFL = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), QW = new THREE.Quaternion();
const POSTERS = ['pMemory', 'pCryo', 'pCapsule', 'pForever'];
// d(list, rect, x, y, z, w, h, emit, floor, tilt)
const d = (L, r, x, y, z, w, h, e = 0, fl = false, tilt = 0) => { if (KT) L.push([typeof r === 'string' ? RECT[r] : r, x, y, z, w, h, e, fl, tilt]); };
function decalsFor(m) {
  if (m.dec) return m.dec; const L = m.dec = [], a = m.x0, r = rng(7000 + m.i * 31), pick = arr => arr[Math.floor(r() * arr.length)];
  if (m.type === 'pod') {
    POFF.forEach(o => d(L, 'badge', a + o, PODY + .2, .215, .34, .17, .05));
    const cx = a + 2.25, n = String(m.i).padStart(3, '0');
    d(L, 'bay', cx - .42, 3.93, .006, .6, .3, 0, false, (r() - .5) * .03); [...n].forEach((ch, i) => d(L, sub('digits', +ch, 10), cx + .08 + i * .16, 3.93, .006, .15, .3));
    if (r() < .55) d(L, 'streak', a + .3 + r() * 3.9, 3.55, .004, .5 + r() * .4, 1.1 + r() * .6);
    if (m.i % 4 === 0) d(L, 'walk', cx, .006, 2.1, 3.0, .5, 0, true);
    if (r() < .35) d(L, 'hazF', a + .9 + r() * 2.7, .006, 1.1, 1.4, .22, 0, true);
    if (r() < .5) d(L, 'splat', a + r() * 4.5, .007, 3.1 + r() * 2.4, .8 + r() * .8, .8 + r() * .8, 0, true);
    if (m.v === 2) d(L, (m.i >> 2) % 2 ? 'bannerB' : 'bannerA', a + 2.25, 4.98, -.155, 4.0, .5, .5);
    if (m.fg && m.i % 2 === 0) d(L, (m.i >> 1) % 2 ? 'vban0' : 'vban1', a + m.w - 1 + .66, 3.05, 7.0, .66, 1.98, .1);
    if (r() < .2) d(L, 'tag', a + .28, 1.1, .5, .2, .1);
  } else if (m.type === 'service') {
    d(L, POSTERS[m.i % 4], a + 3.45, 3.5, .006, .8, 1.2, .3);
    for (const x of [3.25, 3.65]) d(L, 'gauge', a + x, 2.45, .095, .3, .3, .2);
    d(L, 'ln2', a + 2.45, 1.25, .965, .5, .25, .1); d(L, 'cryo', a + 1.2, 2.2, .965, .36, .36, .1);
    d(L, 'fire', a + .425, 2.2, .006, .38, .38, .15); d(L, 'vent', a + 1.8, 3.62, .006, .5, .25);
    d(L, 'streak', a + 3.0, 1.95, .004, .6, 1.4);
  } else if (m.type === 'gate') {
    d(L, POSTERS[m.wing % 4], a + .55, 2.25, .356, .8, 1.2, .3); d(L, POSTERS[(m.wing + 2) % 4], a + 5.5, 2.85, .356, .8, 1.2, .3);
    d(L, 'volt', a + .55, 3.45, .356, .42, .42, .1); d(L, 'exit', a + 5.5, 3.85, .356, .38, .38, .95);
    d(L, 'bannerB', a + 3, 4.11, .625, 2.4, .3, .25); d(L, 'mark', a + 1.5, .9, .356, .7, .7);
    d(L, 'arrow', a + 4.4, .85, .356, .55, .55);
  } else if (m.type === 'lobby') {
    d(L, 'logoWide', a + 6.2, 4.86, -.234, 8.0, 1.0, .55);
    d(L, 'plaque', a + .78, 2.95, .066, .72, .72, .2);
    d(L, 'pMemory', a + 10.4, 2.55, .066, .8, 1.2, .3); d(L, 'pCapsule', a + 11.3, 2.55, .066, .8, 1.2, .3);
    d(L, 'notice', a + 7.25, 2.4, .105, .7, .35, .25); d(L, 'bannerA', a + 2.5, 3.98, .38, 2.4, .3, .4);
    d(L, 'walk', a + 6, .006, 2.1, 3.0, .5, 0, true); d(L, 'exit', a + .5, 3.6, .066, .36, .36, .95);
    d(L, 'mark', a + 9.7, .8, .066, .7, .7);
  } else if (m.type === 'end') {
    d(L, 'bannerB', a + 3, 4.05, .02, 2.4, .3, .3); d(L, 'volt', a + .8, 2.6, .006, .5, .5, .1); d(L, 'streak', a + 1.4, 3.9, .004, .8, 1.6);
  }
  return L;
}
function fillDecals(mods) {
  let n = 0; const R4 = decGeo.attributes.aRect, EM = decGeo.attributes.aEmit;
  for (const m of mods) for (const [rc, x, y, z, w, h, e, fl, tilt] of decalsFor(m)) {
    if (n >= DCAP) break;
    if (fl) QW.copy(QFL); else QW.setFromAxisAngle(V.set(0, 0, 1), tilt);
    M4.compose(V.set(x, y, z), QW, SC.set(w, h, 1)); decals.setMatrixAt(n, M4);
    R4.setXYZW(n, rc[0], rc[1], rc[2], rc[3]); EM.setX(n, e); n++;
  }
  decals.count = n; decals.instanceMatrix.needsUpdate = R4.needsUpdate = EM.needsUpdate = true;
}
staticS.frustumCulled = staticG.frustumCulled = false; scene.add(staticS, staticG);

/* ================= capsule glass, plates, floor glow: windowed instances ================= */
const AC = 8, AR = 8, CW = 160, CH = 384, PW = 256, PH = 64, SLOTS = AC * AR;
const gCv = canvas(AC * CW, AR * CH, (ctx, w, h) => { ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); }), gs = gCv.getContext('2d');
const pCv = canvas(AC * PW, AR * PH, (ctx, w, h) => { ctx.fillStyle = '#0D0D0C'; ctx.fillRect(0, 0, w, h); }), ps = pCv.getContext('2d');
const gAtlas = tex(gCv), pAtlas = tex(pCv);
for (const t of [gAtlas, pAtlas]) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; renderer.initTexture(t); }
const gSlot = canvas(CW, CH, () => {}), gsl = gSlot.getContext('2d'), gSlotT = new THREE.Texture(gSlot);
const pSlot = canvas(PW, PH, () => {}), psl = pSlot.getContext('2d'), pSlotT = new THREE.Texture(pSlot);
const V2a = new THREE.Vector2();
const slotOwner = new Int32Array(SLOTS).fill(-1), podSlot = new Map(), fontHave = new Set();
// a slot is drawn on a small canvas and only that rectangle is sent to the GPU (a full atlas upload is ~16 MB)
function drawSlot(s, p) {
  const w = WINGS[p.wi], tarn = p.state === 3, gx0 = 0, gy0 = 0, px0 = 0, py0 = 0, gs = gsl, ps = psl;
  gs.fillStyle = '#000'; gs.fillRect(gx0, gy0, CW, CH); gs.fillStyle = '#fff'; gs.textAlign = 'center'; gs.textBaseline = 'middle'; gs.font = '700 130px "Noto Sans JP", sans-serif'; gs.fillText(p.k, gx0 + CW / 2, gy0 + CH / 2 + 4);
  ps.fillStyle = tarn ? '#2A1D14' : '#0D0D0C'; ps.fillRect(px0, py0, PW, PH); ps.fillStyle = tarn ? RUST : w.col; ps.fillRect(px0, py0, 54, PH);
  ps.fillStyle = '#060606'; ps.font = '800 26px Tektur'; ps.textBaseline = 'middle'; ps.textAlign = 'left'; ps.fillText(w.id, px0 + 8, py0 + 33);
  ps.fillStyle = '#ECEAE3'; ps.font = '800 24px Tektur'; ps.fillText(p.num, px0 + 64, py0 + 24);
  ps.fillStyle = p.state === 2 ? w.col : tarn ? RUST : '#8E8D86'; ps.font = '400 14px "M PLUS 1 Code"'; ps.fillText(STATE[p.state], px0 + 64, py0 + 48);
  barcode(ps, px0 + 172, py0 + 12, 74, 40, tarn ? '#5E4634' : '#5C5B56', p.i * 31 + 7);
  if (p.ul) { ps.fillStyle = '#D4FF2A'; ps.fillRect(px0 + 168, py0 + 40, 82, 20); ps.fillStyle = '#060606'; ps.font = '800 13px Tektur'; ps.fillText('UNLOCKED', px0 + 174, py0 + 51); }
  const col0 = s % AC, row = AR - 1 - Math.floor(s / AC);   // atlas rows count from the top in the shader, the GPU counts from the bottom
  renderer.copyTextureToTexture(V2a.set(col0 * CW, row * CH), gSlotT, gAtlas);
  renderer.copyTextureToTexture(V2a.set(col0 * PW, row * PH), pSlotT, pAtlas);
}
function assignSlots(vis) {
  const need = new Set(vis.map(p => p.i)), free = [];
  for (let s = 0; s < SLOTS; s++) if (!need.has(slotOwner[s])) free.push(s);
  const missing = [];
  for (const p of vis) if (!podSlot.has(p.i)) { const s = free.pop(); if (s == null) break; if (slotOwner[s] >= 0) podSlot.delete(slotOwner[s]); slotOwner[s] = p.i; podSlot.set(p.i, s); drawSlot(s, p); if (!fontHave.has(p.k)) missing.push(p.k); }
  if (missing.length) document.fonts.load('700 130px "Noto Sans JP"', missing.join('')).then(() => {
    missing.forEach(k => fontHave.add(k));
    for (let s = 0; s < SLOTS; s++) { const o = slotOwner[s]; if (o >= 0 && missing.includes(PODS[o].k)) drawSlot(s, PODS[o]); }
  }).catch(() => {});
}
function quads(cap, fs, uni, opts = {}) {
  const geo = new THREE.InstancedBufferGeometry().copy(opts.geo || new THREE.PlaneGeometry(1, 1)); geo.instanceCount = cap;
  for (const [k, n] of [['aCell', 1], ['aState', 1], ['aCol', 3], ['aId', 1], ['aTarn', 1], ['aIce', 1], ['aCert', 1]]) geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(cap * n), n));
  const mat = new THREE.ShaderMaterial(Object.assign({ vertexShader: vsInst, fragmentShader: fs, uniforms: Object.assign({ uCam: U.uCam, uHaze: U.uHaze }, uni) }, opts.mat || {}));
  const im = new THREE.InstancedMesh(geo, mat, cap); im.count = 0; im.frustumCulled = false; scene.add(im); return im;
}
const glassMesh = quads(80, fsGlass, { uAtlas: { value: gAtlas }, uGrid: { value: new THREE.Vector2(AC, AR) }, uHover: U.uHover, uFocus: U.uFocus, uTime: U.uTime },
  { geo: new THREE.CylinderGeometry(1, 1, 1, 24, 1, true, -Math.PI / 2, Math.PI) });
const plateMesh = quads(80, fsPlate, { uAtlas: { value: pAtlas }, uGrid: { value: new THREE.Vector2(AC, AR) } });
const decalMesh = quads(80, fsDecal, {}, { mat: { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false } });
const lampDisc = new THREE.InstancedMesh(new THREE.CircleGeometry(.3, 20), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), 30); lampDisc.count = 0; lampDisc.frustumCulled = false;
lampDisc.setColorAt(0, col('#000')); scene.add(lampDisc);

/* ================= capsule unseal / reseal ================= */
// a capsule opened for reading unseals (cold vents from the seams, the glass thaws) and glides out of its bay on a spring;
// on close it glides home, clunks shut and frost blooms over the glass before it slowly thaws again
const CAPS = new Map(), OUT = 1.4;
function capGoal(p, g) {
  if (!p) return; let c = CAPS.get(p.i);
  if (!c) { if (!g) return; c = { o: 0, v: 0, goal: 0, hold: 0, ice: 0, mode: 0, sealed: true }; CAPS.set(p.i, c); }
  if (c.goal === g) return; c.goal = g;
  if (g && c.sealed) { c.sealed = false; c.hold = reduceM ? 0 : .2; c.ice = Math.max(c.ice, .95); c.mode = 0; burst(p, 1); }
}
function placePod(p, n) {
  const c = CAPS.get(p.i), o = c ? c.o : 0, sh = c && c.hold > 0 ? Math.sin(c.hold * 110) * .014 : 0, x = p.cx + sh, z = o * OUT, y = Math.max(0, Math.min(1, o)) * .05;
  setI(IM.kitS, n, x, y, z); setI(IM.kitG, n, x, y, z);
  setI(glassMesh, n, x, PODY + 1.36 + y, .07 + z, Q, SC.set(.52, 2.22, .16)); setI(plateMesh, n, x, .25 + y, .386 + z, Q, SC.set(.64, .16, 1));
  glassMesh.geometry.attributes.aIce.setX(n, c ? c.ice : 0);
}
/* cold mist and ice glitter */
const NF = 520, fP = new Float32Array(NF * 3), fV = new Float32Array(NF * 3), fA = new Float32Array(NF), fZ = new Float32Array(NF), fK = new Float32Array(NF),
  fLf = new Float32Array(NF), fMx = new Float32Array(NF).fill(1), fS0 = new Float32Array(NF); let fHead = 0, fLive = 0;
for (let i = 0; i < NF; i++) { fP[i * 3 + 1] = -50; fLf[i] = 9; }
const fGeo = new THREE.BufferGeometry();
fGeo.setAttribute('position', new THREE.BufferAttribute(fP, 3)); fGeo.setAttribute('aA', new THREE.BufferAttribute(fA, 1));
fGeo.setAttribute('aSz', new THREE.BufferAttribute(fZ, 1)); fGeo.setAttribute('aK', new THREE.BufferAttribute(fK, 1));
const FU = { uPx: { value: 400 } };
const frostPts = new THREE.Points(fGeo, new THREE.ShaderMaterial({ uniforms: FU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `attribute float aA; attribute float aSz; attribute float aK; uniform float uPx; varying float vA; varying float vK;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = min(aSz * uPx / max(0.2, -mv.z), 512.0); vA = aA; vK = aK; }`,
  fragmentShader: `varying float vA; varying float vK;
void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; if (r > 1.0 || vA < 0.002) discard;
  float a; vec3 c;
  if (vK > 0.5) { float x = max(0.0, 1.0 - abs(d.x) * 16.0) * max(0.0, 1.0 - abs(d.y) * 2.2) + max(0.0, 1.0 - abs(d.y) * 16.0) * max(0.0, 1.0 - abs(d.x) * 2.2);
    a = (x + (1.0 - smoothstep(0.0, 0.3, r))) * vA; c = vec3(0.85, 0.97, 1.0); }
  else { float m = 1.0 - r * r; a = m * m * vA; c = vec3(0.62, 0.8, 0.88); }
  gl_FragColor = vec4(c * a, 1.0); }` }));
frostPts.frustumCulled = false; frostPts.renderOrder = 5; scene.add(frostPts);
const rr2 = (a, b) => a + Math.random() * (b - a);
function puff(x, y, z, vx, vy, vz, life, size, k = 0) {
  const i = fHead; fHead = (fHead + 1) % NF;
  fP[i * 3] = x; fP[i * 3 + 1] = y; fP[i * 3 + 2] = z; fV[i * 3] = vx; fV[i * 3 + 1] = vy; fV[i * 3 + 2] = vz;
  fLf[i] = 0; fMx[i] = life; fS0[i] = size; fK[i] = k; fLive = 4;
}
// open: the seal ring vents all round and a cold fog rolls out across the floor; close: the top vents purge, the base exhales, the glass glitters as it ices
function burst(p, open) {
  if (reduceM) return; const x0 = p.cx, y0 = PODY + 1.36, z0 = .14;
  for (let k = 0; k < (open ? 90 : 46); k++) {
    const e = Math.random() * 4, side = e < 2 ? -1 : 1;   // left, bottom, top, right edge of the seal
    let x, y, vx, vy; if (e < 1 || e >= 3) { x = side * .56; y = rr2(-1.3, 1.3); vx = side * rr2(.4, 1.3); vy = rr2(-.15, .25); } else { x = rr2(-.55, .55); y = side * 1.33; vx = rr2(-.25, .25); vy = side * rr2(.3, 1); }
    if (!open && Math.random() < .5) continue;
    puff(x0 + x, y0 + y, z0 + rr2(0, .08), vx, vy, rr2(.3, 1.1), rr2(1.1, 2.4), rr2(.32, .7));
  }
  if (!open) for (let k = 0; k < 20; k++) puff(x0 + rr2(-.3, .3), PODY + 2.95, .12, rr2(-.3, .3), rr2(1.1, 2.1), rr2(.1, .6), rr2(1.2, 2), rr2(.25, .45));
  for (let k = 0; k < (open ? 26 : 16); k++) puff(x0 + rr2(-.6, .6), .1, rr2(.35, .75), rr2(-1, 1), rr2(0, .08), rr2(.35, 1.2), rr2(2, 3.4), rr2(.7, 1.3));
  for (let k = 0; k < (open ? 36 : 54); k++) puff(x0 + rr2(-.5, .5), y0 + rr2(-1.1, 1.1), .26 + rr2(0, .1), rr2(-.2, .2), rr2(-.1, .25), rr2(.05, .4), rr2(.6, 1.6), rr2(.035, .07), 1);
}
function updFrost(dt, t) {
  if (fLive <= 0) return; let any = false;
  for (let i = 0; i < NF; i++) {
    if (fLf[i] >= fMx[i]) { if (fA[i]) { fA[i] = 0; any = true; } continue; }
    any = true; const l = (fLf[i] += dt), u = l / fMx[i], j = i * 3, glit = fK[i] > .5, drag = Math.pow(glit ? .5 : .22, dt);
    fV[j] *= drag; fV[j + 2] *= drag; fV[j + 1] = fV[j + 1] * drag - (glit ? .05 : .32) * dt;   // cold mist is heavy: it sinks and spreads along the deck
    fP[j] += fV[j] * dt; fP[j + 1] += fV[j + 1] * dt; fP[j + 2] += fV[j + 2] * dt;
    if (fP[j + 1] < .06) { fP[j + 1] = .06; fV[j + 1] = 0; fV[j] *= 1.02; }
    if (glit) { fA[i] = (1 - u) * (.35 + .65 * Math.max(0, Math.sin(l * 26 + i))) * .9; fZ[i] = fS0[i]; }
    else { fA[i] = Math.min(1, u / .12) * Math.pow(1 - u, 1.5) * .26; fZ[i] = fS0[i] * (1 + l * 1.3); }
  }
  if (!any) fLive--;
  for (const k of ['position', 'aA', 'aSz', 'aK']) fGeo.attributes[k].needsUpdate = true;
}
function updCaps(dt) {
  if (!CAPS.size) return;
  for (const [i, c] of CAPS) {
    if (c.hold > 0) c.hold -= dt;
    else if (reduceM) { c.o = c.goal; c.v = 0; }
    else { const a = (c.goal ? 62 : 80) * (c.goal - c.o) - (c.goal ? 10.5 : 13) * c.v; c.v += a * dt; c.o += c.v * dt; }
    if (!c.goal && !c.sealed && c.o < .015) { c.sealed = true; c.o = 0; c.v = 0; c.mode = 1; burst(PODS[i], 0); glitch(.14); }
    if (c.mode === 1) { c.ice = Math.min(1, c.ice + dt * 2.4); if (c.ice >= 1) c.mode = 2; }
    else c.ice = Math.max(0, c.ice - dt * (c.mode === 2 ? .32 : .9));
  }
  VIS.pods.forEach((p, n) => { if (CAPS.has(p.i)) placePod(p, n); });
  for (const im of [IM.kitS, IM.kitG, glassMesh, plateMesh]) im.instanceMatrix.needsUpdate = true;
  glassMesh.geometry.attributes.aIce.needsUpdate = true;
  for (const [i, c] of CAPS) if (!c.goal && c.sealed && c.mode !== 1 && c.ice <= 0) CAPS.delete(i);
}

/* ================= the window: refill instances near the camera ================= */
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QF = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2), QD = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), V = new THREE.Vector3(), SC = new THREE.Vector3(1, 1, 1), ONE = new THREE.Vector3(1, 1, 1);
let VIS = { mods: [], pods: [], lamps: [] }, winX = -1e9;
const firstMod = x => { let lo = 0, hi = MODS.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (MODS[mid].x0 <= x) lo = mid; else hi = mid - 1; } return lo; };
function setI(m, n, x, y, z, q = Q, s = ONE) { M4.compose(V.set(x, y, z), q, s); m.setMatrixAt(n, M4); }
const setA = (m, k, n, c) => m.geometry.attributes[k].setXYZ(n, c.r, c.g, c.b);
const WC = WINGS.map(w => col(w.col)), TINT = [col('#FFFFFF'), col('#FFFFFF'), col('#FFFFFF'), col('#7A6452')], LIGHT = [col('#2A2F38'), col('#9CB6C0'), null, col('#FF5A3D')];
function refresh(cx) {
  winX = cx; const a = cx - 26, b = cx + 26;
  const cnt = { podS: [0, 0, 0, 0], srv: 0, kit: 0, lamp: 0, fg: 0 }, mods = [], pods = [], lamps = [];
  for (let i = firstMod(a); i < MODS.length && MODS[i].x0 < b; i++) {
    const m = MODS[i], wc = m.wing == null ? col(P.ice) : WC[m.wing]; mods.push(m);
    if (m.type === 'pod') { const v = m.v, n = cnt.podS[v]++; setI(IM.podS[v], n, m.x0, 0, 0); setI(IM.podG[v], n, m.x0, 0, 0); setA(IM.podS[v], 'aWing', n, wc); setA(IM.podG[v], 'aWing', n, wc); pods.push(...m.pods); }
    if (m.type === 'service') { const n = cnt.srv++; setI(IM.srvS, n, m.x0, 0, 0); setI(IM.srvG, n, m.x0, 0, 0); setA(IM.srvS, 'aWing', n, wc); setA(IM.srvG, 'aWing', n, wc); }
    if (m.lamp) { const n = cnt.lamp++, lx = m.x0 + m.w / 2, lz = 2.4, ly = 5.0; setI(IM.lamp, n, lx, ly, lz); setI(lampDisc, n, lx, ly - .13, lz, QD); lamps.push({ x: lx, y: ly - .15, z: lz, m, n }); }
    if (m.fg && m.type === 'pod') { const n = cnt.fg++; setI(IM.fgS, n, m.x0 + m.w - 1, 0, 7); setI(IM.fgG, n, m.x0 + m.w - 1, 0, 7); setA(IM.fgG, 'aWing', n, wc); }
  }
  IM.podS.forEach((im, v) => { im.count = IM.podG[v].count = cnt.podS[v]; });
  IM.srvS.count = IM.srvG.count = cnt.srv; IM.lamp.count = lampDisc.count = cnt.lamp; IM.fgS.count = IM.fgG.count = cnt.fg;
  assignSlots(pods);
  let nd = 0;
  pods.forEach((p, n) => {
    const wc = WC[p.wi], slot = podSlot.get(p.i) ?? 0;
    placePod(p, n);
    const vs = lit(p);
    setA(IM.kitS, 'aTint', n, TINT[vs]); setA(IM.kitG, 'aWing', n, vs === 3 ? col(RUST) : wc); setA(IM.kitG, 'aAux', n, LIGHT[vs] || wc);
    for (const im of [glassMesh, plateMesh]) { const g = im.geometry.attributes; g.aCell.setX(n, slot); g.aState.setX(n, vs); g.aCol.setXYZ(n, wc.r, wc.g, wc.b); g.aId.setX(n, p.i); g.aTarn.setX(n, p.tarn); g.aCert.setX(n, p.ul ? 1 : 0); }
    if (vs === 2) { setI(decalMesh, nd, p.cx, .015, 1.55, QF, SC.set(1.9, 2.4, 1)); const g = decalMesh.geometry.attributes; g.aCol.setXYZ(nd, wc.r, wc.g, wc.b); nd++; }
  });
  IM.kitS.count = IM.kitG.count = glassMesh.count = plateMesh.count = pods.length; decalMesh.count = nd;
  for (const im of [...IM.podS, ...IM.podG, IM.srvS, IM.srvG, IM.kitS, IM.kitG, IM.lamp, IM.fgS, IM.fgG, glassMesh, plateMesh, decalMesh, lampDisc]) {
    im.instanceMatrix.needsUpdate = true; for (const k in im.geometry.attributes) if (im.geometry.attributes[k].isInstancedBufferAttribute) im.geometry.attributes[k].needsUpdate = true; }
  VIS = { mods, pods, lamps }; fillDecals(mods);
}

/* dust motes around the camera */
const NM = 600, mp = new Float32Array(NM * 3), mv = new Float32Array(NM);
for (let i = 0; i < NM; i++) { mp[i * 3] = (Math.random() - .5) * 40; mp[i * 3 + 1] = Math.random() * 5.5; mp[i * 3 + 2] = -.3 + Math.random() * 6; mv[i] = .03 + Math.random() * .08; }
const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3));
const motes = new THREE.Points(mg, new THREE.PointsMaterial({ color: '#8FA4AA', size: .02, transparent: true, opacity: .4, depthWrite: false })); motes.frustumCulled = false; scene.add(motes);

/* ================= HUD ================= */
const gW = q('gWing'), mapEl = q('map');
gW.innerHTML = WINGS.map((w, i) => `<button data-i="${i}" aria-pressed="false"><span class="sw" style="background:${w.col}"></span>${w.id}</button>`).join('');
const BGX = cfg.bgX ?? 6; let target = BGX, cx = BGX, view = 'art', entered = false, lastRead = '', lastOv = '', ready = false;
const clampX = v => exiting ? v : Math.min(LEN - 3, Math.max(5, v));
api.snapshot = () => { smx = smy = 0; cx = target = BGX; entered = false; cam.position.set(BGX, 2.45, 10.6); cam.lookAt(BGX, 2.15, 0); U.uCam.value.copy(cam.position); refresh(BGX); draw(); return C.toDataURL('image/jpeg', .9); };
gW.onclick = e => { const b = e.target.closest('button'); if (b) target = clampX(WSTART[+b.dataset.i] + 3.6); };
q('mapL').insertAdjacentText('beforeend', ` · ${(LEN / 1000).toFixed(2)} km · ${PODS.length} capsules`);
mapEl.innerHTML = WINGS.map((w, i) => `<b style="left:${WSTART[i] / LEN * 100}%;width:${(WEND[i] - WSTART[i]) / LEN * 100}%;background:${w.col}"><span>${w.id}</span></b>`).join('') + '<i id="mk"></i>';
const mk = q('mk'), segs = [...mapEl.querySelectorAll('b')];
mapEl.setAttribute('aria-valuemin', 0); mapEl.setAttribute('aria-valuemax', Math.round(LEN));
let mapDrag = false;
const mapTo = e => { const r = mapEl.getBoundingClientRect(); target = clampX((e.clientX - r.left) / r.width * LEN); };
mapEl.addEventListener('pointerdown', e => { mapDrag = true; mapEl.setPointerCapture(e.pointerId); mapTo(e); });
mapEl.addEventListener('pointermove', e => { if (mapDrag) mapTo(e); });
mapEl.addEventListener('pointerup', () => { mapDrag = false; });
mapEl.addEventListener('pointercancel', () => { mapDrag = false; });
mapEl.addEventListener('keydown', e => {
  const k = e.key, st = { ArrowRight: LEN / 100, ArrowUp: LEN / 100, ArrowLeft: -LEN / 100, ArrowDown: -LEN / 100, PageUp: LEN / 10, PageDown: -LEN / 10 }[k];
  if (st) target = clampX(target + st); else if (k === 'Home') target = clampX(0); else if (k === 'End') target = clampX(LEN); else return;
  e.preventDefault(); e.stopPropagation(); });
let fxOn = true;
/* telemetry readout: built once, text nodes updated only on change */
const read = q('read');
read.innerHTML = '<div><small>wing</small><b>N5</b></div><div><small>bay</small><b>000</b></div><div><small>x · m</small><b>0.0</b></div><div><small>signal</small><span class="sig">' + '<u></u>'.repeat(7) + '</span></div>';
const RD = [...read.querySelectorAll('b')], sigU = [...read.querySelectorAll('.sig u')], rdLast = ['', '', ''];
const setRd = (i, v) => { if (rdLast[i] !== v) { rdLast[i] = v; RD[i].textContent = v; } };
/* ticker */
const tk = WINGS.map((w, wi) => `<b>${w.id}</b> ${w.jp} · ${byWing[wi].length} capsules · ${byWing[wi].filter(p => p.state === 3).length} tarnished`).join(' &nbsp;//&nbsp; ');
q('tickT').innerHTML = (`+++ <b>フルティガ</b> FRUTIGER INDUSTRIES · ARCHIVAL SYSTEMS DIVISION · MEMORY IS INFRASTRUCTURE · 記憶は基盤である +++ &nbsp;//&nbsp; DECK 01 DECOMMISSIONED 2141.03.11 · ONE MAINTENANCE UNIT ON ROUNDS &nbsp;//&nbsp; KANJI ARCHIVE · ${LIVE ? 'LIVE FROM ' + esc(cfg.live.deck || 'ANKI') : 'SAMPLE STATES'} +++ &nbsp;//&nbsp; ` + tk + ' &nbsp;//&nbsp; ').repeat(2);
/* wing banner */
const ban = q('ban');
function banner(wi) {
  if (reduceM) return; const w = WINGS[wi], list = byWing[wi], aw = list.filter(p => p.state === 2).length;
  ban.style.setProperty('--wc', w.col); q('banI').textContent = w.id; q('banJ').textContent = w.jp;
  q('banS').innerHTML = `wing 0${wi + 1} / 05 · <em>${list.length}</em> capsules · <em>${Math.round(aw / list.length * 100)}%</em> awake`;
  ban.classList.remove('go'); void ban.offsetWidth; ban.classList.add('go'); glitch(.7, 1);
}
const KIT = { lobby: ['MOD.LOBBY', 'workshop + robot dock', 12], gate: ['MOD.GATE', 'vault door + terminal', 6], pod: ['MOD.POD-3', '3 cryo capsules', BAY], service: ['MOD.SERVICE', 'coolant tanks', 4], end: ['MOD.END', 'sealed vault', 6] };
const cnt = t => MODS.filter(m => m.type === t).length;
q('leg').insertAdjacentHTML('beforeend', Object.entries(KIT).map(([t, [n, d, w]]) => `<div><b>${n}</b><span>${d} · ${w} m · ×${cnt(t)}</span></div>`).join('') +
  `<div><b>Pod shell</b><span>4 variants, instanced</span></div><div><b>Deck</b><span>${(LEN / 1000).toFixed(2)} km · ${PODS.length} capsules</span></div>`);
const tip = q('tip');
q('tfS').textContent = LIVE ? `Capsule states: live from ${cfg.live.deck} · awake = 2 words reviewed every 10+ days, or 1 word every 21+ days · tarnished = those cards overdue 7+ days or lapsed` : 'Capsule states, tending dates and integrity are sample values until Anki is connected.';
let exiting = false;
function exitArchive() {
  if (exiting || !cfg.onExit) return; exiting = true; cfg.onPos?.(cx);
  if (isOpen(term)) closeTerm(); if (isOpen(card)) closeCard(); if (isOpen(srch)) closeD(srch);
  entered = false; mx = my = 0; root.classList.remove('on');
  const far = Math.abs(cx - BGX) > 40; target = BGX;
  const t0 = performance.now(), wait = () => {
    if (!alive) return;
    if (far || (Math.abs(cx - BGX) < .03 && Math.abs(smx) + Math.abs(smy) < .01) || performance.now() - t0 > 2500) { root.classList.remove('live'); cfg.onLeaving?.(); setTimeout(() => cfg.onExit(), 480); }
    else requestAnimationFrame(wait);
  };
  wait();
}
if (q('kaExit')) q('kaExit').onclick = exitArchive;

/* ================= dialogs: animated open/close, focus kept inside ================= */
const isOpen = el => el.classList.contains('in');
function openD(el) { clearTimeout(el._t); el.hidden = false; void el.offsetWidth; el.classList.add('in'); glitch(.45); tip.style.display = 'none'; }
function closeD(el) { el.classList.remove('in'); clearTimeout(el._t); el._t = setTimeout(() => { if (!isOpen(el)) el.hidden = true; }, 400); }
function trap(e, el) {
  const f = [...el.querySelectorAll('button,input,[tabindex]')].filter(n => !n.disabled && n.offsetParent !== null); if (!f.length) return;
  const i = f.indexOf(document.activeElement);
  if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
}
/* ================= terminal panel ================= */
const term = q('term'), tGrid = q('tGrid'), tDet = q('tDet'), tQ = q('tQ'), tF = q('tF'), tN = q('tN');
let openWing = -1, lastFocus = null, filt = -1, focusT = 0;
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
const ago = d => d < 0 ? 'never' : d === 0 ? 'today' : d + ' d ago';
tF.innerHTML = [['All', -1], ['Awake', 2], ['Stasis', 1], ['Dormant', 0], ['Tarnished', 3]].map(([n, v]) => `<button data-f="${v}" aria-pressed="${v === -1}">${n}</button>`).join('');
tF.onclick = e => { const b = e.target.closest('button'); if (!b) return; filt = +b.dataset.f; for (const o of tF.children) o.setAttribute('aria-pressed', o === b); renderGrid(); };
let gridRaf = 0; tQ.oninput = () => { cancelAnimationFrame(gridRaf); gridRaf = requestAnimationFrame(renderGrid); };
function renderGrid() {
  const w = WINGS[openWing], q = tQ.value.trim().toLowerCase();
  const list = byWing[openWing].filter(p => (filt < 0 || p.state === filt) && (!q || p.k === q || [p.d[2], p.d[3], p.d[4], p.d[5]].join(' ').toLowerCase().includes(q)));
  tN.textContent = `${list.length} / ${byWing[openWing].length}`;
  const sel = tDet.dataset.id;
  tGrid.innerHTML = list.length ? list.map(p => `<button class="cell s${p.state}${p.ul ? ' cert' : ''}" style="--sc:${sCol(p.state, openWing)}" data-id="${p.i}" aria-pressed="false" aria-label="${esc(p.k)} ${w.id}-${p.num} ${SNAME[p.state]}">
    <span class="kk">${esc(p.k)}</span><span class="ci">${w.id}-${p.num}</span><span class="bar"><u style="width:${p.integ}%"></u></span></button>`).join('') : '<div class="none">no capsule matches</div>';
  if (sel) tGrid.querySelector(`[data-id="${sel}"]`)?.setAttribute('aria-pressed', 'true');
}
function openTerm(wi, sel) {
  openWing = wi; lastFocus = document.activeElement; filt = -1; tQ.value = ''; for (const o of tF.children) o.setAttribute('aria-pressed', o.dataset.f === '-1');
  const w = WINGS[wi], list = byWing[wi], n = s => list.filter(p => p.state === s).length, pct = v => Math.round(v / list.length * 100);
  term.style.setProperty('--wc', w.col);
  q('tId').textContent = w.id; q('tH').textContent = w.jp + ' 端末';
  q('tS').textContent = `wing terminal · cryo deck 01 · ${list.length} capsules · ${n(3)} need tending`;
  const met = list.filter(p => p.state), avg = Math.round(met.reduce((s, p) => s + p.integ, 0) / Math.max(1, met.length));
  q('tStats').innerHTML = [2, 1, 0, 3].map(s => `<div><b style="color:${sCol(s, wi)}">${n(s)}</b><span>${STATE[s]} ${SDESC[s]}</span><i><u style="width:${pct(n(s))}%;background:${sCol(s, wi)}"></u></i></div>`).join('') +
    `<div><b>${avg}%</b><span>mean integrity</span><i><u style="width:${avg}%;background:${w.col}"></u></i></div>` +
    `<div class="cert"><b>${list.filter(p => p.ul).length}</b><span>unlocked in the purge drill · ${list.filter(p => p.ready).length} ready · ${list.filter(p => p.weak).length} need work${window.KoyoPurge && KoyoPurge.streak() ? ' · streak ' + KoyoPurge.streak() + ' d' : ''}</span><i><u style="width:${pct(list.filter(p => p.ul).length)}%;background:var(--acid)"></u></i></div>`;
  const first = sel || list.find(p => p.state === 3) || list[0]; tDet.dataset.id = first.i;
  renderGrid(); openD(term); showDet(first); q('tX').focus({ preventScroll: true });
  tGrid.querySelector(`[data-id="${first.i}"]`)?.scrollIntoView({ block: 'nearest' });
}
const KANGXI = n => n ? String.fromCodePoint(0x2F00 + n - 1) : '';
const SK = {};
const strokeChunk = i => SK[i % 16] || (SK[i % 16] = fetch(`${base}strokes/s${String(i % 16).padStart(2, '0')}.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }));
function drawStrokes(el, p) {
  el.textContent = 'loading strokes…';
  strokeChunk(p.src).then(ch => { const ps = ch[p.k] || [];
    if (!el.isConnected) return;
    el.innerHTML = `<svg viewBox="0 0 109 109" role="img" aria-label="Stroke order of ${esc(p.k)}, ${ps.length} strokes">${ps.map((d, i) => `<path d="${esc(d)}" pathLength="1" style="animation-delay:${(i * .38).toFixed(2)}s"/>`).join('')}</svg><span class="num">${String(ps.length).padStart(2, '0')} STR</span><button class="rp" type="button" aria-label="Replay stroke order">↻</button>`;
    el.querySelector('.rp').onclick = () => drawStrokes(el, p); })
    .catch(() => { el.textContent = 'stroke data unavailable'; });
}
// one block used by the capsule card and by the wing terminal: language first, game status and reference numbers last
const chips = (str, cls = '') => (str || '').split('、').filter(Boolean).map(r => {
  const lim = r.startsWith('（'); r = r.replace(/[（）]/g, '');
  const m = r.match(/^(.*?)\((.*)\)$/), body = m ? esc(m[1]) + '<small>' + esc(m[2]) + '</small>' : esc(r);
  return `<span class="rd ${cls}${lim ? ' lim' : ''}"${lim ? ' title="limited use"' : ''}>${body}</span>`; }).join('') || '<span class="kd-fr">—</span>';
function detailHTML(p, full) {
  const w = WINGS[p.wi], d = p.d, ex = d[9] || [];
  const rows = [['On', chips(d[2])], ['Kun', chips(d[3])], d[13] && ['Other', chips(d[13], 'sm')], d[14] && ['Names', chips(d[14], 'sm')]].filter(Boolean);
  const read = `<div><p class="kd-sec">READINGS</p><table class="tbl"><tbody>${rows.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table></div>`;
  const exs = `<div><p class="kd-sec">WORDS</p><table class="tbl ex"><tbody>${ex.map(e => `<tr class="${e[3] ? '' : 'rare'}"><td>${esc(e[0])}</td><td class="r">${esc(e[1])}</td><td>${esc(e[2])}${e[3] ? '' : '<span class="tag">rare</span>'}</td></tr>`).join('')}</tbody></table></div>`;
  const facts = `<div class="facts"><span><b>${esc(d[6])}</b> strokes</span><span>radical <b class="kj">${KANGXI(d[10])}</b> #${esc(d[10])}</span><span>JLPT <b>${esc(d[12] || '—')}</b>${d[12] ? ' est.' : ''}${d[11] ? ' · old ' + esc(d[11]) + '級' : ''}</span></div>`;
  const stat = `<div class="stat"><span class="st">${STATE[p.state]}</span><span>${w.id}-${p.num}</span><span>${sdesc(p)}</span>
    <span>integrity ${p.state ? p.integ + '%' : '—'}<i><u style="width:${p.integ}%"></u></i></span><span>tended ${ago(p.days)}</span><span class="${p.ul || p.ready ? 'cert' : ''}">purge drill ${p.ul ? (p.weak ? '◆ unlocked · needs work' : '◆ unlocked') : p.ready ? 'ready to unlock' : p.weak ? 'needs work' : p.state ? 'clean ' + p.clean + ' day' + (p.clean === 1 ? '' : 's') : 'clean ' + Math.min(p.clean, 2) + '/2 days'}</span></div>`;
  const meta = `<div class="meta"><span>frequency ${d[8] ? '#' + esc(d[8]) + ' in newspapers' : 'outside top 2,500'}</span><span>jōyō ${d[15] ? 'added ' + esc(d[15]) : 'core list'}</span>
    <span>school grade ${esc(d[7] === 'secondary' ? 'secondary' : d[7])}</span><span>table no. ${esc(d[16])}</span></div>`;
  const top = `<div class="kd-top"><div class="kd-vis"><div class="dk">${esc(p.k)}</div><div class="so" data-i="${p.i}"></div></div>
    <div><p class="kd-mean">${esc(d[4])}</p><p class="kd-fr">${esc(d[5] || 'pas encore de sens en français')}</p><div style="margin-top:12px">${facts}</div></div></div>`;
  const dueTxt = w => w[2] === 0 ? 'not studied yet' : w[2] === 1 ? 'learning' : w[2] === 3 ? 'relearning · lapsed' : w[3] > 0 ? 'overdue ' + w[3] + ' d' : w[3] === 0 ? 'due today' : 'due in ' + (-w[3]) + ' d';
  const yd = p.words && p.words.length ? `<div><p class="kd-sec">IN YOUR DECK · ${esc(cfg.live.deck || '')}</p><table class="tbl ex"><tbody>${p.words.map(w => `<tr><td>${esc(w[0])}</td><td class="r">${w[2] === 2 ? 'every ' + w[1] + ' d' : '—'}</td><td>${dueTxt(w)}${w[4] ? '<span class="tag">' + w[4] + ' lapses</span>' : ''}</td></tr>`).join('')}</tbody></table></div>`
    : LIVE ? `<p class="kd-fr">No card in ${esc(cfg.live.deck || 'your deck')} contains ${esc(p.k)} yet.</p>` : '';
  const br = cfg.onBrowse ? '<button class="kbr" type="button">Show in Anki browser</button>' : '';
  return `<div class="kd">${top}${yd}<div class="kd-cols">${read}${exs}</div>${stat}${br}${meta}</div>`;
}
/* ---- linked kanji: look-alikes and parts from the drill data, same radical, kanji in the words ---- */
const KM = new Map(); PODS.forEach(p => KM.set(p.k, p));
let LINK = null;
const linkData = () => LINK || (LINK = fetch(`${base}drill/choices-drill.json`).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(db => {
  const la = {}, parts = {}, used = {};
  for (const [k, v] of Object.entries(db.kanji || {})) { la[k] = [...(v[6] || '')]; parts[k] = [...(v[7] || '')]; for (const c of parts[k]) (used[c] || (used[c] = [])).push(k); }
  return { la, parts, used }; }).catch(e => { LINK = null; throw e; }));
const gloss = p => (p.d[4] || '').split(',')[0].trim();
const kLink = (c, cls = '') => { const p = KM.get(c); return p ? `<a href="#" class="kl ${cls}" data-k="${esc(c)}" title="${esc(gloss(p))}">${esc(c)}</a>` : esc(c); };
const wordLinks = (w, self) => [...w].map(c => c === self ? `<b class="cur">${esc(c)}</b>` : kLink(c)).join('');
const tile = c => { const p = KM.get(c); return p ? `<a href="#" class="kl kt" data-k="${esc(c)}" style="--sc:${sCol(p.state, p.wi)}"><b>${esc(c)}</b><small>${esc(gloss(p))}</small><i>${WINGS[p.wi].id}</i></a>` : ''; };
const tiles = (title, list) => { list = list.filter(c => KM.has(c)); return list.length ? `<div class="lk"><p class="kd-sec">${title}</p><div class="kts">${list.map(tile).join('')}</div></div>` : ''; };
function fillLinks(el, p) {
  const sameRad = PODS.filter(o => o !== p && o.d[10] === p.d[10]).sort((a, b) => a.freq - b.freq).slice(0, 12).map(o => o.k);
  const put = L => { if (!el.isConnected) return;
    const html = (L ? tiles('LOOKS LIKE', L.la[p.k] || []) + tiles('BUILT FROM', L.parts[p.k] || []) + tiles('APPEARS INSIDE', (L.used[p.k] || []).map(c => KM.get(c)).filter(Boolean).sort((a, b) => a.freq - b.freq).slice(0, 30).map(o => o.k)) : '')
      + tiles(`SAME RADICAL ${KANGXI(p.d[10])}`, sameRad);
    el.innerHTML = html || '<p class="kd-fr">no linked kanji</p>'; };
  put(null); linkData().then(put, () => {});
}
function cardHTML(p) {
  const w = WINGS[p.wi], d = p.d, ex = d[9] || [];
  const rdRow = (lab, html) => `<div class="kf-r1"><span class="lab">${lab}</span><div>${html}</div></div>`;
  const reads = rdRow('KUN', chips(d[3])) + rdRow('ON', chips(d[2])) + (d[13] ? rdRow('OTHER', chips(d[13], 'sm')) : '') + (d[14] ? rdRow('NAMES', chips(d[14], 'sm')) : '');
  const facts = `<div class="facts"><span><b>${esc(d[6])}</b> strokes</span><span>radical <b class="kj">${KANGXI(d[10])}</b> #${esc(d[10])}</span><span>JLPT <b>${esc(d[12] || '—')}</b>${d[12] ? ' est.' : ''}${d[11] ? ' · old ' + esc(d[11]) + '級' : ''}</span><span>grade <b>${esc(d[7] === 'secondary' ? 'sec.' : d[7])}</b></span><span>freq <b>${d[8] ? '#' + esc(d[8]) : '—'}</b></span></div>`;
  const words = `<div><p class="kd-sec">WORDS · ${ex.length}</p><div class="kw">${ex.map(e => `<div class="kwr${e[3] ? '' : ' rare'}"><span class="w">${wordLinks(e[0], p.k)}</span><span class="r">${esc(e[1])}</span><span class="g">${esc(e[2])}${e[3] ? '' : '<span class="tag">rare</span>'}</span></div>`).join('') || '<p class="kd-fr">no example words</p>'}</div></div>`;
  const dueTxt = w => w[2] === 0 ? 'not studied yet' : w[2] === 1 ? 'learning' : w[2] === 3 ? 'relearning · lapsed' : w[3] > 0 ? 'overdue ' + w[3] + ' d' : w[3] === 0 ? 'due today' : 'due in ' + (-w[3]) + ' d';
  const yd = p.words && p.words.length ? `<div><p class="kd-sec">IN YOUR DECK · ${esc(cfg.live.deck || '')}</p><div class="kw">${p.words.map(x => `<div class="kwr"><span class="w">${wordLinks(x[0], p.k)}</span><span class="r">${x[2] === 2 ? 'every ' + x[1] + ' d' : '—'}</span><span class="g">${dueTxt(x)}${x[4] ? '<span class="tag">' + x[4] + ' lapses</span>' : ''}</span></div>`).join('')}</div></div>`
    : LIVE ? `<p class="kd-fr">No card in ${esc(cfg.live.deck || 'your deck')} contains ${esc(p.k)} yet.</p>` : '';
  const stat = `<div class="stat"><span class="st">${STATE[p.state]}</span><span>${w.id}-${p.num}</span><span>${sdesc(p)}</span>
    <span>integrity ${p.state ? p.integ + '%' : '—'}<i><u style="width:${p.integ}%"></u></i></span><span>tended ${ago(p.days)}</span><span class="${p.ul || p.ready ? 'cert' : ''}">purge drill ${p.ul ? (p.weak ? '◆ unlocked · needs work' : '◆ unlocked') : p.ready ? 'ready to unlock' : p.weak ? 'needs work' : p.state ? 'clean ' + p.clean + ' day' + (p.clean === 1 ? '' : 's') : 'clean ' + Math.min(p.clean, 2) + '/2 days'}</span></div>`;
  const meta = `<div class="meta"><span>frequency ${d[8] ? '#' + esc(d[8]) + ' in newspapers' : 'outside top 2,500'}</span><span>jōyō ${d[15] ? 'added ' + esc(d[15]) : 'core list'}</span><span>table no. ${esc(d[16])}</span><span>KANJIDIC2 / JMdict (EDRDG, CC BY-SA 4.0) · KanjiVG</span></div>`;
  const br = cfg.onBrowse ? '<button class="kbr" type="button">Show in Anki browser</button>' : '';
  return `<div class="kd kf"><div class="kf-hero"><div class="kd-vis"><div class="dk">${esc(p.k)}</div><div class="so" data-i="${p.i}"></div></div>
    <div class="kf-main"><p class="kf-mean">${esc(d[4])}</p><p class="kf-fr">${esc(d[5] || 'pas encore de sens en français')}</p><div class="kf-rd">${reads}</div>${facts}</div></div>
    <div class="kf-cols"><div class="kf-l">${words}${yd}</div><div class="kf-rr"><div class="lnk">…</div>${stat}${br}</div></div>${meta}</div>`;
}
function hookDetail(root, p) {
  root.style.setProperty('--sc', sCol(p.state, p.wi)); root.style.setProperty('--wc', WINGS[p.wi].col);
  drawStrokes(root.querySelector('.so'), p); const kb = root.querySelector('.kbr'); if (kb) kb.onclick = () => cfg.onBrowse(p.k);
}
function showDet(p) {
  tDet.dataset.id = p.i; for (const b of tGrid.children) if (b.dataset.id) b.setAttribute('aria-pressed', +b.dataset.id === p.i);
  tDet.innerHTML = detailHTML(p, false) + '<div class="row"><button id="tOpen">⤢ Full page</button><button id="tLoc">Locate capsule →</button></div>';
  hookDetail(tDet, p); q('tOpen').onclick = () => openCard(p, { direct: true });
  q('tLoc').onclick = () => { closeTerm(); locate(p); };
}
const locate = p => { target = clampX(p.cx); U.uFocus.value = p.i; focusT = 7; glitch(.5); };
/* capsule card */
const card = q('card'), cBody = q('cBody'); let cardPod = null, cardFrom = null;
let cardT = 0;
// stand the camera where the foreground pillar does not hide the capsule
const viewX = p => { const m = MODS[p.mod], px = m.x0 + m.w - 1; return m.fg && Math.abs(p.cx - px) < 1.3 ? p.cx - 1.6 : p.cx; };
let cardHist = [];
function openCard(p, o = {}) {
  const was = isOpen(card) || cardT; if (!was) { cardFrom = document.activeElement; cardHist = []; }
  if (o.push && cardPod && cardPod !== p) cardHist.push(cardPod);
  q('cBack').hidden = !cardHist.length; card.classList.toggle('peek', !!o.peek);
  if (cardPod && cardPod !== p) capGoal(cardPod, 0); capGoal(p, 1);
  cardPod = p; if (!o.direct) robot?.tend(p); card.querySelector('.cp').style.setProperty('--wc', WINGS[p.wi].col);
  q('cId').textContent = WINGS[p.wi].id; q('cT').innerHTML = `<b>${WINGS[p.wi].id}-${p.num}</b><span>${STATE[p.state]}</span><span>${sdesc(p)}</span>`;
  cBody.innerHTML = cardHTML(p); hookDetail(cBody, p); fillLinks(cBody.querySelector('.lnk'), p); U.uFocus.value = p.i; focusT = 3;
  q('cPrev').disabled = p.i === 0; q('cNext').disabled = p.i === PODS.length - 1;
  if (was) { card.querySelector('.cp').scrollTop = 0; return; }
  // let the capsule unseal and glide out first when it is on screen, then the card
  const show = () => { cardT = 0; openD(card); q('cX').focus({ preventScroll: true }); };
  if (o.direct || reduceM || Math.abs(p.cx - cx) > 6) show(); else { target = clampX(viewX(p)); cardT = setTimeout(show, 520); }
}
// steps through the whole deck in corridor order, crossing into the next wing at the ends
function stepCard(dir) { const n = PODS[cardPod.i + dir]; if (n) { openCard(n); target = clampX(n.cx); glitch(.18); } }
function closeCard() { clearTimeout(cardT); cardT = 0; cardHist = []; capGoal(cardPod, 0); robot?.release(); closeD(card); if (cardFrom) cardFrom.focus?.({ preventScroll: true }); }
q('cX').onclick = closeCard;
q('cPrev').onclick = () => stepCard(-1);
q('cNext').onclick = () => stepCard(1);
q('cTerm').onclick = () => { const p = cardPod; closeCard(); if (isOpen(srch)) closeSearch(); openTerm(p.wi, p); };
const cardBack = () => { const p = cardHist.pop(); if (p) { openCard(p, { direct: true }); q('cBack').hidden = !cardHist.length; } };
q('cBack').onclick = cardBack;
q('cLoc').onclick = () => { const p = cardPod; closeCard(); if (isOpen(srch)) closeSearch(); if (isOpen(term)) closeTerm(); locate(p); };
q('cFind').onclick = () => { closeCard(); openSearch(); };
cBody.addEventListener('click', e => { const a = e.target.closest('.kl'); if (!a) return; e.preventDefault(); const p = KM.get(a.dataset.k); if (p) openCard(p, { direct: true, push: true }); });
// backdrop closes only when the press also started on it (a tap that opened the card must not close it with its follow-up click)
const backdrop = (el, close) => { let down = false; el.addEventListener('pointerdown', e => { down = e.target === el; }); el.addEventListener('click', e => { if (down && e.target === el) close(); down = false; }); };
backdrop(card, closeCard);
/* ================= search: Space (or /, Ctrl+K) from anywhere ================= */
const srch = q('srch'), sQ = q('sQ'), sR = q('sR'), sN = q('sN');
const fold = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe');
const toHira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const RK = { a:'あ',i:'い',u:'う',e:'え',o:'お',ka:'か',ki:'き',ku:'く',ke:'け',ko:'こ',sa:'さ',si:'し',shi:'し',su:'す',se:'せ',so:'そ',ta:'た',ti:'ち',chi:'ち',tu:'つ',tsu:'つ',te:'て',to:'と',na:'な',ni:'に',nu:'ぬ',ne:'ね',no:'の',ha:'は',hi:'ひ',hu:'ふ',fu:'ふ',he:'へ',ho:'ほ',ma:'ま',mi:'み',mu:'む',me:'め',mo:'も',ya:'や',yu:'ゆ',yo:'よ',ra:'ら',ri:'り',ru:'る',re:'れ',ro:'ろ',wa:'わ',wo:'を',ga:'が',gi:'ぎ',gu:'ぐ',ge:'げ',go:'ご',za:'ざ',zi:'じ',ji:'じ',zu:'ず',ze:'ぜ',zo:'ぞ',da:'だ',di:'ぢ',du:'づ',de:'で',do:'ど',ba:'ば',bi:'び',bu:'ぶ',be:'べ',bo:'ぼ',pa:'ぱ',pi:'ぴ',pu:'ぷ',pe:'ぺ',po:'ぽ',
  kya:'きゃ',kyu:'きゅ',kyo:'きょ',sha:'しゃ',shu:'しゅ',sho:'しょ',sya:'しゃ',syu:'しゅ',syo:'しょ',cha:'ちゃ',chu:'ちゅ',cho:'ちょ',tya:'ちゃ',tyu:'ちゅ',tyo:'ちょ',nya:'にゃ',nyu:'にゅ',nyo:'にょ',hya:'ひゃ',hyu:'ひゅ',hyo:'ひょ',mya:'みゃ',myu:'みゅ',myo:'みょ',rya:'りゃ',ryu:'りゅ',ryo:'りょ',gya:'ぎゃ',gyu:'ぎゅ',gyo:'ぎょ',ja:'じゃ',ju:'じゅ',jo:'じょ',jya:'じゃ',jyu:'じゅ',jyo:'じょ',zya:'じゃ',zyu:'じゅ',zyo:'じょ',bya:'びゃ',byu:'びゅ',byo:'びょ',pya:'ぴゃ',pyu:'ぴゅ',pyo:'ぴょ',dya:'ぢゃ',dyu:'ぢゅ',dyo:'ぢょ',
  xtu:'っ',xtsu:'っ',ltu:'っ',xa:'ぁ',xi:'ぃ',xu:'ぅ',xe:'ぇ',xo:'ぉ',xya:'ゃ',xyu:'ゅ',xyo:'ょ',"n'":'ん','-':'ー' };
function romaji(s) { let o = '', i = 0;
  while (i < s.length) {
    if (s[i] === 'n' && (s[i + 1] === undefined || !'aiueoyn\''.includes(s[i + 1]))) { o += 'ん'; i++; continue; }
    if (s[i] === 'n' && s[i + 1] === 'n') { o += 'ん'; i += 2; continue; }
    if (s[i] === s[i + 1] && /[bcdfghjkmpqrstvwxyz]/.test(s[i])) { o += 'っ'; i++; continue; }
    if (s[i] === 't' && s[i + 1] === 'c') { o += 'っ'; i++; continue; }
    let hit = 0; for (let L = 4; L >= 1; L--) { const k = RK[s.substr(i, L)]; if (k && s.length - i >= L) { o += k; i += L; hit = 1; break; } }
    if (!hit) return null;
  }
  return o; }
// one record per kanji: readings as hiragana (kun keeps the full word and its stem), meanings folded
const SIDX = PODS.map(p => { const d = p.d, rd = [];
  const add = (str, kind) => (str || '').split('、').filter(Boolean).forEach(r => { r = r.replace(/[（）]/g, ''); const h = toHira(r.replace(/[-.]/g, ''));
    const m = h.match(/^(.*?)\((.*)\)$/); rd.push({ kind, show: r, full: m ? m[1] + m[2] : h, stem: m ? m[1] : h }); });
  add(d[2], 'on'); add(d[3], 'kun'); add(d[13], 'other');
  const gl = (str, lang) => (str || '').split(/[,;]/).map(g => g.trim()).filter(Boolean).map(g => ({ lang, show: g, f: fold(g) }));
  return { p, rd, gl: gl(d[4], 'EN').concat(gl(d[5], 'FR')) }; });
const CJK = /[㐀-鿿豈-﫿]/;
function searchAll(raw) {
  const qy = raw.trim(); if (!qy) return [];
  if (CJK.test(qy)) { const seen = new Set(), out = [];
    for (const c of qy) if (KM.has(c) && !seen.has(c)) { seen.add(c); out.push({ p: KM.get(c), why: 'kanji', s: 1000 }); }
    if ([...qy].length > 1) for (const p of PODS) if (!seen.has(p.k) && (p.d[9] || []).some(e => e[0].includes(qy))) { seen.add(p.k); out.push({ p, why: 'in ' + qy, s: 10 }); }
    return out; }
  const f = fold(qy), kana = /^[぀-ヿー]+$/.test(qy) ? toHira(qy) : /^[a-z'\- ]+$/.test(f) ? romaji(f.replace(/\s+/g, '')) : null;
  const re = new RegExp('(^|[^a-z0-9])' + f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const out = [];
  for (const r of SIDX) { let best = 0, why = '';
    if (kana) for (const x of r.rd) { const s = (x.full === kana ? 100 : x.stem === kana ? 92 : x.full.startsWith(kana) ? 46 : 0) - (x.kind === 'other' ? 30 : 0); if (s > best) { best = s; why = x.kind + ' ' + x.show; } }
    if (f.length > 1 || !kana) for (const g of r.gl) { const s = g.f === f ? 120 : g.f.startsWith(f) ? 72 : re.test(g.f) ? 40 : 0; if (s > best) { best = s; why = g.lang + ' ' + g.show; } }
    if (best) out.push({ p: r.p, why, s: best });
  }
  return out.sort((a, b) => b.s - a.s || a.p.freq - b.p.freq).slice(0, 120);
}
let sHits = [], sAct = 0, sFrom = null, sRaf = 0;
function renderSearch() {
  const qy = sQ.value; sHits = searchAll(qy); sAct = 0;
  sN.textContent = qy.trim() ? (sHits.length >= 120 ? '120+' : sHits.length) + ' found' : '';
  if (!qy.trim()) { sR.innerHTML = `<div class="sh0"><p>Type anything you would put in a dictionary.</p><div><kbd>六</kbd> a kanji, or paste a word <kbd>六月</kbd></div><div><kbd>ろく</kbd><kbd>roku</kbd><kbd>むっつ</kbd> a reading, kana or romaji</div><div><kbd>water</kbd><kbd>eau</kbd><kbd>école</kbd> an English or French meaning</div></div>`; return; }
  if (!sHits.length) { sR.innerHTML = '<div class="sh0"><p>No kanji matches that. Try a shorter meaning or another reading.</p></div>'; return; }
  sR.innerHTML = sHits.map((h, i) => { const p = h.p, d = p.d;
    return `<div class="sr${i === 0 ? ' on' : ''}" role="option" id="sr${i}" aria-selected="${i === 0}" data-n="${i}" style="--wc:${WINGS[p.wi].col};--sc:${sCol(p.state, p.wi)}">
      <b class="sk2">${esc(p.k)}</b><span class="smn"><span class="m1">${esc(d[4])}</span><span class="m2">${esc(d[5] || '')}</span></span>
      <span class="srd"><span>${esc((d[3] || '').split('、').slice(0, 3).join('、'))}</span><span>${esc((d[2] || '').split('、').slice(0, 3).join('、'))}</span></span>
      <span class="sw"><i>${WINGS[p.wi].id}</i><em>${SNAME[p.state]}</em><small>${esc(h.why)}</small></span></div>`; }).join('');
  sQ.setAttribute('aria-activedescendant', 'sr0');
}
function setAct(n, scroll) { if (!sHits.length) return; n = Math.max(0, Math.min(sHits.length - 1, n));
  sR.querySelector('.sr.on')?.classList.remove('on'); sR.querySelector('.sr[aria-selected=true]')?.setAttribute('aria-selected', 'false');
  const el = q('sr' + n); el.classList.add('on'); el.setAttribute('aria-selected', 'true'); sQ.setAttribute('aria-activedescendant', 'sr' + n); sAct = n;
  if (scroll) el.scrollIntoView({ block: 'nearest' }); }
function openSearch() {
  if (isOpen(srch)) { sQ.focus(); sQ.select(); return; }
  sFrom = document.activeElement; if (!sQ.value) renderSearch(); openD(srch); sQ.focus({ preventScroll: true }); sQ.select();
}
function closeSearch() { closeD(srch); if (sFrom && !isOpen(card)) sFrom.focus?.({ preventScroll: true }); }
const openHit = n => { const h = sHits[n]; if (h) openCard(h.p, { direct: true }); };
sQ.oninput = () => { cancelAnimationFrame(sRaf); sRaf = requestAnimationFrame(renderSearch); };
sQ.addEventListener('keydown', e => {
  if (e.key === 'ArrowDown') { e.preventDefault(); setAct(sAct + 1, true); } else if (e.key === 'ArrowUp') { e.preventDefault(); setAct(sAct - 1, true); }
  else if (e.key === 'PageDown') { e.preventDefault(); setAct(sAct + 8, true); } else if (e.key === 'PageUp') { e.preventDefault(); setAct(sAct - 8, true); }
  else if (e.key === 'Enter') { e.preventDefault(); cancelAnimationFrame(sRaf); if (sQ.value && !sR.querySelector('.sr')) renderSearch(); openHit(sAct); } });
sR.addEventListener('click', e => { const kb = e.target.closest('.sh0 kbd'); if (kb) { sQ.value = kb.textContent; renderSearch(); sQ.focus(); return; } const r = e.target.closest('.sr'); if (r) { setAct(+r.dataset.n); openHit(+r.dataset.n); } });
sR.addEventListener('pointermove', e => { const r = e.target.closest('.sr'); if (r && +r.dataset.n !== sAct) setAct(+r.dataset.n); });
q('kaFind').onclick = openSearch;
backdrop(srch, closeSearch);
function closeTerm() { closeD(term); openWing = -1; if (lastFocus) lastFocus.focus?.({ preventScroll: true }); }
// on a phone the detail pane sits below a long grid, so a tap opens the capsule card over the terminal instead
tGrid.onclick = e => { const b = e.target.closest('.cell'); if (!b) return; const p = PODS[+b.dataset.id]; showDet(p); openCard(p, { direct: true }); };
q('tX').onclick = closeTerm;
backdrop(term, closeTerm);

/* ================= input ================= */
let mx = 0, my = 0, smx = 0, smy = 0, curWing = -1, hoverTerm = -1, hoverGuide = false;
const guideOpen = () => !!(window.KoyoBestiary && KoyoBestiary.isOpen());
on(window, 'wheel', e => { if (guideOpen()) return; if (SD) { e.preventDefault(); if (SD.ph === 'win') win.pan((Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 16 : 1) * .006); return; } if (drilling) { e.preventDefault(); return; } if (isOpen(term) || isOpen(card) || !entered) return; e.preventDefault(); const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
  // the wheel can only run a short way ahead of the camera, so a hard flick never builds up a long, fast glide
  const lead = e.shiftKey ? TWMIN - 1 : 16, nt = target + d * (e.deltaMode ? 16 : 1) * (e.shiftKey ? .08 : .015);
  target = clampX(Math.max(cx - lead, Math.min(cx + lead, nt))); }, { passive: false });
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), PK = new THREE.Vector2(); let ptrIn = false, ptrPos = [0, 0];
// what is under a screen point: a wing terminal first, else a capsule
function pick(x, y) {
  PK.set(x / innerWidth * 2 - 1, -(y / innerHeight * 2 - 1)); ray.setFromCamera(PK, cam);
  const th = ray.intersectObjects(TERMS.filter(o => Math.abs(o.x - cx) < 20).map(o => o.hit))[0];
  if (th) return { term: TERMS.findIndex(o => o.hit === th.object), pod: -1 };
  if (GUIDE.hit && Math.abs(GUIDE.x - cx) < 20 && ray.intersectObject(GUIDE.hit)[0]) return { term: -1, pod: -1, guide: true };
  const gh = ray.intersectObjects(GATES.filter(o => Math.abs(o.x - cx) < 20).map(o => o.hit))[0];
  if (gh) return { term: -1, pod: -1, gate: GATES.findIndex(o => o.hit === gh.object) };
  const hit = ray.intersectObject(glassMesh)[0]; return { term: -1, pod: hit ? VIS.pods[hit.instanceId]?.i ?? -1 : -1 };
}
let drag = null, moved = 0, sdrag = null;
// picking happens at press time, so a tap on a touch screen (no hover beforehand) opens what was tapped
on(C, 'pointerdown', e => { if (SD) { if (SD.ph === 'win' && e.isPrimary && e.button <= 0) { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; ptr.set(mx, -my); sdrag = { fire: 1 }; C.setPointerCapture(e.pointerId); } return; } if (drilling || !e.isPrimary || e.button > 0) return; if (wild && wild.press(e.clientX, e.clientY)) return; drag = { x: e.clientX, y: e.clientY, t: target, ...pick(e.clientX, e.clientY) }; moved = 0; C.setPointerCapture(e.pointerId); });
on(C, 'pointerup', () => { if (sdrag) { sdrag = null; return; } const d = drag, click = d && moved < 7; drag = null; C.classList.remove('drag'); if (SD) return;
  if (click && d.guide && window.KoyoBestiary) KoyoBestiary.open();
  else if (click && d.term >= 0) openTerm(TERMS[d.term].wi); else if (click && d.gate >= 0) enterSide(d.gate); else if (click && d.pod >= 0) openCard(PODS[d.pod]);
  else if (click && robot) { const fx = laneX(d.x, d.y); if (robot.following) tapX = fx; else robot.goTo(fx); } });
on(C, 'pointercancel', () => { drag = null; sdrag = null; C.classList.remove('drag'); });
on(C, 'pointerleave', e => { if (e.pointerType === 'mouse') ptrIn = false; });
on(window, 'blur', () => { ptrIn = false; drag = null; });
on(window, 'pointermove', e => {
  mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; ptr.set(mx, -my); ptrPos = [e.clientX, e.clientY];
  ptrIn = e.target === C && e.pointerType === 'mouse';   // no hover through the HUD, none from touch
  if (sdrag) return;
  if (drag) { moved = Math.max(moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y)); if (moved > 6) C.classList.add('drag'); target = clampX(drag.t - (e.clientX - drag.x) * (12 / innerWidth)); }
});
// on the deck: A/D or the arrows walk the unit (held), the pointer aims, a press fires
const WALK = { arrowleft: -1, a: -1, q: -1, arrowright: 1, d: 1 }, sdKeys = new Set();
on(window, 'keyup', e => { const w = WALK[e.key.toLowerCase()]; if (w) sdKeys.delete(w); });
on(window, 'blur', () => { sdKeys.clear(); sdrag = null; });
on(window, 'keydown', e => { if (guideOpen()) return;
  if (SD) { if (e.key === 'Escape') leaveSide(); else if (SD.ph === 'win' && WALK[e.key.toLowerCase()]) { e.preventDefault(); sdKeys.add(WALK[e.key.toLowerCase()]); } return; }
  if (drilling) { if (e.key === 'Escape') endDrill(); return; }
  const inField = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable;
  if (!(wild && wild.asking) && !inField && ((e.key === ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) || (e.key === '/' && !e.ctrlKey && !e.metaKey)) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
    e.preventDefault(); if (isOpen(card)) closeCard(); openSearch(); return; }
  if (isOpen(card)) { if (e.key === 'Backspace' && cardHist.length) { e.preventDefault(); cardBack(); return; } if (e.key === 'Tab') trap(e, card); if (e.key === 'Escape') closeCard(); if (e.key === 'ArrowLeft') { e.preventDefault(); stepCard(-1); } if (e.key === 'ArrowRight') { e.preventDefault(); stepCard(1); } return; }
  if (isOpen(srch)) { if (e.key === 'Tab') trap(e, srch); if (e.key === 'Escape') { e.preventDefault(); if (sQ.value) { sQ.value = ''; renderSearch(); } else closeSearch(); } return; }
  if (isOpen(term)) { if (e.key === 'Tab') trap(e, term); if (e.key === 'Escape') { if (e.target === tQ && tQ.value) return; closeTerm(); } return; }
  if (e.key === 'Escape') { exitArchive(); return; }
  if (e.target.tagName === 'INPUT' || e.target === mapEl || e.altKey || e.ctrlKey || e.metaKey) return;
  const step = e.shiftKey ? 24 : 2;
  if (e.key === 'ArrowRight') target = clampX(target + step); if (e.key === 'ArrowLeft') target = clampX(target - step);
  const n = '12345'.indexOf(e.key); if (n >= 0) target = clampX(WSTART[n] + 3.6);
  // Enter: the wing terminal if one is close, else the capsule nearest the centre of the view
  if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') { e.preventDefault(); const tm = TERMS.find(o => Math.abs(o.x - cx) < 4), gi = GATES.findIndex(o => Math.abs(o.x - cx) < 1.2);
    if (gi >= 0) enterSide(gi); else if (tm) openTerm(tm.wi); else { let best = null, bd = 3; for (const p of VIS.pods) { const d = Math.abs(p.cx - cx); if (d < bd) { bd = d; best = p; } } if (best) openCard(best); } }
});
let fxR = 1;
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); sizeRT(); cam.aspect = w / h; cam.fov = w / h < 1 ? 60 : 38; cam.updateProjectionMatrix();
  fxR = Math.min(devicePixelRatio || 1, 2); FX.width = Math.round(w * fxR); FX.height = Math.round(h * fxR); fx.setTransform(fxR, 0, 0, fxR, 0, 0); lastOv = ''; }
on(window, 'resize', () => { resize(); purge?.resize(); }); resize();
const reduce = reduceM;

/* ================= overlay ================= */
const proj = (x, y, z) => { V.set(x, y, z).project(cam); return [(V.x + 1) / 2 * innerWidth, (1 - V.y) / 2 * innerHeight, V.z < 1 && V.x > -1.2 && V.x < 1.2]; };
// callout: square anchor, elbow leader, colour tab + label; kept clear of the HUD bands
function label(x, y, text, c, anchor, hi) {
  const W = innerWidth, Hh = innerHeight, narrow = W < 760;
  fx.font = '600 11px "M PLUS 1 Code", monospace'; const w = fx.measureText(text).width + 30;
  x = Math.max(narrow ? 12 : 84, Math.min(x, W - w - 28)); y = Math.max(narrow ? 150 : 112, Math.min(y, Hh - 150));
  if (anchor) {
    const [ax, ay] = anchor, ex = x < ax ? x + w : x, mxp = ax + (ex - ax) * .35;
    fx.strokeStyle = 'rgba(236,234,227,.6)'; fx.lineWidth = 1; fx.beginPath(); fx.moveTo(ax, ay); fx.lineTo(mxp, y); fx.lineTo(ex, y); fx.stroke();
    fx.fillStyle = c; fx.fillRect(ax - 3, ay - 3, 6, 6); fx.strokeStyle = '#060606'; fx.strokeRect(ax - 3.5, ay - 3.5, 7, 7);
  }
  fx.fillStyle = hi ? '#ECEAE3' : 'rgba(6,6,6,.9)'; fx.fillRect(x, y - 11, w, 22);
  if (!hi) { fx.strokeStyle = '#45443F'; fx.strokeRect(x + .5, y - 10.5, w - 1, 21); }
  fx.fillStyle = c; fx.fillRect(x, y - 11, 14, 22); fx.fillStyle = '#060606'; fx.fillRect(x + 5, y - 2, 4, 4);
  fx.fillStyle = hi ? '#060606' : '#ECEAE3'; fx.fillText(text, x + 21, y + 4);
}
function overlay() {
  const w = innerWidth, h = innerHeight, narrow = w < 760; fx.clearRect(0, 0, w, h);
  if (drilling || isOpen(term) || isOpen(card)) return;
  if (view === 'mod') {
    fx.setLineDash([5, 4]);
    VIS.mods.forEach(m => { const [x0, y0, v0] = proj(m.x0, H, .6), [x1, y1, v1] = proj(m.x0 + m.w, 0, .6); if (!v0 && !v1) return;
      const c = m.wing == null ? '#DDEFF5' : WINGS[m.wing].col; fx.strokeStyle = c; fx.strokeRect(x0 + 2, y0, x1 - x0 - 4, y1 - y0);
      fx.setLineDash([]); label(x0 + 6, y1 + 16, KIT[m.type][0] + (m.type === 'pod' ? '·' + 'ABCD'[m.v] : '') + ' · ' + m.w.toFixed(1) + ' M', c); fx.setLineDash([5, 4]); });
    fx.setLineDash([]);
  } else {
    LOBBY_LABELS.forEach(([x, y, z, t, c]) => { const [ax, ay, v] = proj(x, y, z); if (v) label(ax + 30, ay - 60, t, c, [ax, ay]); });
    if (GUIDE.hit) { const [ax, ay, v] = proj(GUIDE.x - .5, 3.7, .1); if (v) label(ax - 330, ay - 40, hoverGuide ? '[$access] OPEN ERRATA FIELD GUIDE ↵' : 'ERRATA FIELD GUIDE · ' + (narrow ? 'TAP' : 'CLICK'), '#FF2E6E', [ax, ay], hoverGuide); }
    GATES.forEach((g, i) => { const [ax, ay, v] = proj(g.x, 5.4, .45); if (!v) return; const wg = WINGS[g.wi]; label(ax + 40, Math.max(76, ay - 46), hoverGate === i ? '[$access] OPEN SEAL · OBSERVATION DECK ↵' : 'GATE ' + wg.id + ' · ' + wg.jp + ' · VAULT SEAL', wg.col, [ax, ay], hoverGate === i); });
    TERMS.forEach((t, i) => { const [ax, ay, v] = proj(t.x, 1.5, t.z); if (!v) return; label(ax + 50, ay - 70, hoverTerm === i ? '[$access] OPEN WING TERMINAL ↵' : 'WING TERMINAL · ' + (narrow ? 'TAP' : 'CLICK / ENTER'), WINGS[t.wi].col, [ax, ay], hoverTerm === i); });
    if (!narrow) { let best = null, bd = 1e9; VIS.pods.forEach(p => { if (p.state !== 3) return; const d = Math.abs(p.cx - cx + 2); if (d < bd && d < 5) { bd = d; best = p; } });
      if (best) { const [ax, ay] = proj(best.cx - .4, 2.6, .2); label(ax - 300, ay - 30, `[!tarnished] ${WINGS[best.wi].id}-${best.num} · ${best.days} D UNTENDED`, RUST, [ax, ay]); } }
  }
}

/* ================= the maintenance unit (robot.js): follows the cursor, works on opened capsules, charges at the lobby dock ================= */
const LANE = 2.4, DOCKX = MODS[0].x0 + 2.5;
const robot = window.KoyoRobot ? KoyoRobot.create({ THREE, scene, U, chunks: { common, litChunk }, lane: LANE, dock: { x: DOCKX, z: .78 }, reduce: reduceM, base, glitch: a => glitch(a) }) : null;
let tapX = null, uStLast = '';
const RL = new THREE.Vector3(), PL = new THREE.Vector2();
// x on the walking lane under a screen point
function laneX(sx, sy) { PL.set(sx / innerWidth * 2 - 1, -(sy / innerHeight * 2 - 1)); ray.setFromCamera(PL, cam); const o = ray.ray.origin, d = ray.ray.direction; return o.x + d.x * (LANE - o.z) / (Math.abs(d.z) > 1e-4 ? d.z : -1e-4); }
const gU = q('gUnit'), uSt = q('uSt');
function unitBtns() { if (!robot) return; for (const b of gU.children) { const u = b.dataset.u; if (u !== 'find') b.setAttribute('aria-pressed', u === 'patrol' ? !!patrol : patrol ? false : u === 'follow' ? robot.following : robot.mode === 'dock' || robot.mode === 'todock'); } }
if (!robot) q('gUnitG').remove();
else gU.onclick = e => { const b = e.target.closest('button'); if (!b) return; const u = b.dataset.u;
  if (u === 'patrol') { if (patrol) stopPatrol(); else if (performance.now() - patStop > 450) startPatrol(); unitBtns(); return; }
  if (u === 'follow') robot.follow(!robot.following); else if (u === 'dock') { robot.dock(); target = clampX(DOCKX + 3.5); } else target = clampX(robot.x);
  unitBtns(); glitch(.2); };
if (robot && cfg.robot && cfg.robot.glb) robot.loadModel(base + cfg.robot.glb, cfg.robot.map, cfg.robot).catch(e => console.warn('robot model:', e.message));


/* ================= patrol: the unit does its rounds on its own and the view follows it ================= */
// it strolls along its wing, stops at a capsule now and then to scan it (sometimes unsealing it, sometimes showing its card),
// and every few stops takes a vault gate to another wing. Any click, key or wheel hands control back.
const IDLE = cfg.idle ?? 60;
let patrol = null, idleT = 0, patStop = 0;
const patS = q('patS');
const wingAt = x => { const m = MODS[firstMod(x)]; return m.wing ?? (m.type === 'lobby' ? 0 : 4); };
function startPatrol() {
  if (!robot || patrol || drilling || exiting) return;
  if (isOpen(term)) closeTerm(); if (isOpen(card)) closeCard(); if (isOpen(srch)) closeD(srch);
  patrol = { follow: robot.following, dir: 1, ph: 'pick', t: 0, stops: 0, next: 3 + (Math.random() * 4 | 0), p: null, card: false, open: false, x: 0, wi: wingAt(robot.x) };
  robot.follow(false); root.classList.add('patrol'); unitBtns(); glitch(.25);
}
function stopPatrol() {
  if (!patrol) return; const P = patrol; patrol = null; patStop = performance.now(); idleT = 0;
  if (P.card && (isOpen(card) || cardT)) closeCard(); else if (P.open) capGoal(P.p, 0);
  robot.release(); if (P.follow) robot.follow(true); else robot.goTo(robot.x);
  root.classList.remove('patrol'); unitBtns(); uStLast = '';
}
function endStop(P) {
  if (P.card) { if (isOpen(card) || cardT) closeCard(); } else { if (P.open) capGoal(P.p, 0); robot.release(); }
  P.p = null; P.card = P.open = false; P.stops++; P.ph = 'pause'; P.t = rr2(.5, 1.8);
}
function patrolStep(dt) {
  const P = patrol; P.t -= dt;
  if (P.ph === 'pick') {
    if (P.stops >= P.next) {   // through a vault gate into another wing: a fast run, the view jumps with it
      P.stops = 0; P.next = 3 + (Math.random() * 5 | 0);
      let w = P.wi; while (w === P.wi) w = Math.random() * 5 | 0;
      P.wi = w; P.x = WSTART[w] + rr2(9, Math.min(140, WEND[w] - WSTART[w] - 9)); P.dir = Math.random() < .5 ? -1 : 1;
      robot.goTo(P.x); target = clampX(P.x); P.ph = 'warp'; P.t = 6; return;
    }
    if (Math.random() < .15) P.dir *= -1;
    const list = byWing[P.wi], rx = robot.x, ahead = d => list.filter(p => { const g = (p.cx - rx) * d; return g > 2.5 && g < 14; });
    let c = ahead(P.dir); if (!c.length) { P.dir *= -1; c = ahead(P.dir); }
    if (!c.length) { let b = list[0]; for (const p of list) if (Math.abs(p.cx - rx) < Math.abs(b.cx - rx)) b = p; c = [b]; P.dir = Math.sign(b.cx - rx) || 1; }
    // untended capsules draw the unit's attention
    const wt = c.map(p => p.state === 3 ? 4 : p.state === 2 ? 1.5 : 1); let r = Math.random() * wt.reduce((a, b) => a + b, 0), i = 0;
    while (i < c.length - 1 && (r -= wt[i]) > 0) i++;
    P.p = c[i]; robot.stroll(P.p.cx + .98, rr2(1.05, 1.45)); P.ph = 'walk'; P.t = 40;
  } else if (P.ph === 'walk') {
    if (Math.abs(robot.x - (P.p.cx + .98)) < .3 || P.t <= 0) {
      const roll = Math.random(); robot.tend(P.p, .9); P.ph = 'scan'; P.t = rr2(2.8, 4.6);
      if (roll < .15 && !CCTV) { P.card = true; P.t = rr2(5.5, 7.5); openCard(P.p, { peek: true }); }
      else if (roll < .5) { P.open = true; capGoal(P.p, 1); }
    }
  } else if (P.ph === 'scan') {
    if (robot.status === 'working') { U.uFocus.value = P.p.i; focusT = .25; }   // the scan light sweeps while it works
    if (P.t <= 0) endStop(P);
  } else if (P.ph === 'pause') { if (P.t <= 0) P.ph = 'pick'; }
  else if (P.ph === 'warp') { if ((Math.abs(robot.x - P.x) < .6 && robot.speed < .4) || P.t <= 0) { P.ph = 'pause'; P.t = rr2(.8, 1.6); } }
  if (P.ph !== 'warp' && !cardT && !isOpen(card)) target = clampX(robot.x + P.dir * .9);
  const s = P.ph === 'scan' ? (P.card ? 'reading ' + P.p.k : 'scanning ' + WINGS[P.p.wi].id + '-' + P.p.num) : P.ph === 'warp' ? 'heading to wing ' + WINGS[P.wi].id : 'on rounds in ' + WINGS[P.wi].id;
  if (patS.textContent !== 'Unit 01 ' + s) { patS.textContent = 'Unit 01 ' + s; cfg.onCam?.({ unit: s }); }
}
// any input counts as presence; while patrolling, a press, key or wheel only takes control back and does nothing else
const poke = e => { if (CCTV) return; idleT = 0; if (!patrol || e.type === 'pointermove') return; stopPatrol(); if (e.type === 'wheel') e.preventDefault(); e.stopPropagation(); };
on(window, 'pointerdown', poke, true); on(window, 'keydown', poke, true); on(window, 'pointermove', poke, true); on(window, 'wheel', poke, { capture: true, passive: false });
function idleStep(dt) {
  if (patrol) { patrolStep(dt); return; }
  if (!robot || !IDLE || !entered || drilling || exiting || SD || isOpen(term) || isOpen(card) || guideOpen() || document.hidden || cfg.busy?.()) { idleT = 0; return; }
  if ((idleT += dt) > IDLE) startPatrol();
}

/* ================= purge drill (purge.js): launched from a wing terminal, fought in that wing's corridor with the unit ================= */
let drilling = null;
const purge = window.KoyoPurge ? KoyoPurge.create({ root, base, reduce: reduceM, proj, robot, cx: () => cx,
  pods: () => VIS.pods, wingKanji: wi => byWing[wi].map(p => p.k), wingCol: wi => WINGS[wi].col, wingName: wi => WINGS[wi].id + ' · ' + WINGS[wi].jp,
  glitch: a => glitch(a), flashPod: i => { U.uFocus.value = i; focusT = 1.6; },
  onClear: k => refreshDrill(k), stateOf: k => { const p = PODS.find(x => x.k === k); return p ? p.state : 0; },
  onEnd: () => endDrill() }) : null;
if (!purge || GUEST) q('tDrill').remove();
// a save merged from another browser: recount certification without restarting the corridor
function refreshDrill(k) { for (const p of k ? PODS.filter(x => x.k === k) : PODS) { const was = p.ul; drillOf(p); if (was !== p.ul) { const sl = podSlot.get(p.i); if (sl != null) drawSlot(sl, p); } } winX = -1e9; }
api.certs = () => refreshDrill();
on(window, 'errata:unlock', e => refreshDrill(e.detail.k));
function startDrill(wi) {
  if (!purge || GUEST) return; stopPatrol(); const tm = TERMS.find(o => o.wi === wi); closeTerm();
  drilling = { wi, x: clampX(tm.x + 7.6), follow: robot ? robot.following : false };
  target = drilling.x; root.classList.add('drill'); tip.style.display = 'none'; glitch(.5);
  if (robot) { robot.follow(false); robot.goTo(drilling.x - 3.6); }
  purge.start(wi);
}
function endDrill() {
  if (!drilling) return; purge.stop(); root.classList.remove('drill'); lastOv = '';
  if (robot && drilling.follow) robot.follow(true);
  const wi = drilling.wi; drilling = null; openTerm(wi);
}
if (q('tDrill')) q('tDrill').onclick = () => startDrill(openWing);

/* ================= wild mites (wild.js): paper mites roaming the wings outside drills, each carrying a dormant kanji ================= */
const wild = window.KoyoWild && window.KoyoPurge ? KoyoWild.create({ root, base, proj, scene, after: FX, canvas: C, cx: () => cx,
  pods: () => VIS.pods, wingPods: wi => byWing[wi], wingOf: x => MODS[firstMod(Math.max(0, x))].wing ?? -1,
  onClear: k => refreshDrill(k), off: () => !!drilling || !entered || exiting || !!SD,
  paused: () => isOpen(term) || isOpen(card) || guideOpen() || document.hidden }) : null;

/* ================= port side: each vault seal rolls aside onto the observation deck across the spine (window-side.js) ================= */
let win = null, SD = null, hoverGate = -1, sdHL = '', sdHurt = false;
const sideEl = q('side'), sdS = q('sdS'), sdH = q('sdH'), WARM = col('#FFE6C2'), CL = new THREE.Vector3(), CT = new THREE.Vector3();
const ease3 = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(2 - 2 * u, 3) / 2, sm = u => u * u * (3 - 2 * u), cl01 = u => Math.max(0, Math.min(1, u));
function enterSide(gi) {
  if (SD || !window.KoyoWindow || drilling || exiting) return;
  if (patrol) stopPatrol();
  const g = GATES[gi]; SD = { g, ph: 'open', t: 0, a: 0, k: 1, fade: 0 };
  target = clampX(g.x); g.goal = 1; root.classList.add('side'); tip.style.display = 'none'; tipFor = -1; U.uHover.value = -1;
  q('sdT').textContent = WINGS[g.wi].id; sdS.textContent = ''; glitch(.25);
}
function leaveSide() { if (!SD || SD.ph !== 'win') return; SD.ph = 'leave'; SD.t = 0; sideEl.classList.remove('on'); sdrag = null; sdKeys.clear(); }
q('sdX').onclick = leaveSide;
api.stopSide = () => { if (win) win.dispose(); };
// open: the seal spins its bolts free and rolls aside · push: the view dollies into the light · hold: black while the deck is built (first time only)
// arrive: the deck's view pulls back from the glass · leave / back / close: the same in reverse
function stepSide(dt) {
  const S = SD, g = S.g; S.t += dt;
  if (S.ph === 'open') { if (S.t > (reduce ? .3 : 1.0)) { S.ph = 'push'; S.t = 0; } }
  else if (S.ph === 'push') { const u = cl01(S.t / (reduce ? .3 : .8)); S.a = u; S.fade = cl01((u - .72) / .28); if (u > .5) glitch(.15 + .5 * (u - .5)); if (u >= 1) { S.ph = 'hold'; S.t = 0; } }
  else if (S.ph === 'hold') { S.fade = 1;
    if (!win) { win = KoyoWindow.create(renderer, { reduce }); }
    if (!S.wait) { S.wait = 1; if (!win.ready) { sdS.textContent = '+ equalising pressure +'; sideEl.classList.add('busy'); }
      setTimeout(() => win.build().then(() => { win.ready = true; S.ready = true; }), 60); }
    if (S.ready) { S.ph = 'arrive'; S.t = 0; win.reset(); win.resize(); sideEl.classList.remove('busy'); sdS.textContent = ''; glitch(.7, 1); } }
  else if (S.ph === 'arrive') { const u = cl01(S.t / (reduce ? .3 : 1.15)); S.k = 1 - u; S.fade = cl01(1 - S.t / .35); if (u >= 1) { S.ph = 'win'; sideEl.classList.add('on'); } }
  else if (S.ph === 'win') { S.k = 0; S.fade = 0; }
  else if (S.ph === 'leave') { const u = cl01(S.t / (reduce ? .3 : .7)); S.k = u; S.fade = cl01((u - .6) / .4); if (u > .5) glitch(.4); if (u >= 1) { S.ph = 'back'; S.t = 0; S.a = 1; glitch(.6, 1); } }
  else if (S.ph === 'back') { const u = cl01(S.t / (reduce ? .3 : .95)); S.a = 1 - u; S.fade = cl01(1 - S.t / .3); if (u >= 1) { S.ph = 'close'; S.t = 0; g.goal = 0; } }
  else if (S.ph === 'close') { S.a = 0; S.fade = 0; if (S.t > .35) { SD = null; root.classList.remove('side'); } }
}
// the seal: a quarter turn frees the bolts, then it rolls 3.95 m aside into the wall slot
function stepDoors(dt) {
  GATES.forEach(g => { if (g.open === g.goal) return; const r = reduce ? 4 : 1 / .95; g.open = g.goal > g.open ? Math.min(g.goal, g.open + dt * r) : Math.max(g.goal, g.open - dt * r);
    const s1 = sm(cl01(g.open / .3)), s2 = sm(cl01((g.open - .3) / .7)), x = 3.95 * s2;
    g.door.position.x = g.x + x; g.door.rotation.z = -s1 * Math.PI / 2 - x / 1.9; });
}

/* ================= loop ================= */
const HOT = col('#FF2E6E'), BRANDC = col('#B6E020'), clock = new THREE.Clock(), LC = new THREE.Color(), ON = col('#E4F0EE'), ICE = col('#A9CDD6');
let tw = null; const TWMIN = 24;
let vel = 0, lean = 0, tipFor = -2, zone = '', sigT = 0, mkLast = '', ariaLast = '';
let camF = 0;
renderer.setAnimationLoop(() => {
  if (!alive) return;
  // camera feed: a choppy 12 frames a second, like a real security camera, and far lighter on the page around it
  if (CCTV) { const n = performance.now(); if (n - camF < 1000 / 12) return; camF = n; }
  const raw = clock.getDelta(), dt = Math.min(raw, CCTV ? .1 : .05), t = clock.elapsedTime;
  // keep the frame rate: drop the render resolution when frames get slow, raise it again when there is headroom
  ema += (Math.min(raw, .1) * 1000 - ema) * .08; tune += raw;
  if (tune > 1 && !CCTV) { const nd = ema > 19 && dpr > .6 ? Math.max(.6, dpr - .25) : ema < 11.5 && dpr < maxDpr && t > 8 ? Math.min(maxDpr, dpr + .25) : dpr;
    if (nd !== dpr) { dpr = nd; renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); sizeRT(); } tune = 0; }
  // long trips (wing buttons, map, locate) are timed ease-in-out moves that arrive in under a second at any distance;
  // short ones (wheel, drag, arrows) follow closely with a gentle speed cap, so input is tracked without a whip
  if (drilling) target = drilling.x; else idleStep(Math.min(raw, .25));
  const gap = target - cx, px = cx;
  if (tw && target !== tw.b) { if (Math.abs(gap) <= TWMIN) tw = null; else tw.b = target; }
  if (!tw && !reduce && Math.abs(gap) > TWMIN) { const d = Math.abs(gap); tw = { a: cx, b: target, t: 0, d: Math.min(.8, .3 + Math.sqrt(d) * .03) }; if (d > 150) glitch(.5); }
  if (reduce) cx = target;
  else if (tw) { tw.t += dt; const u = Math.min(1, tw.t / tw.d), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(2 - 2 * u, 3) / 2; cx = tw.a + (tw.b - tw.a) * e; if (u >= 1) tw = null; }
  else { const st = gap * (1 - Math.pow(.0006, dt)), cap = 40 * dt; cx += Math.max(-cap, Math.min(cap, st)); }
  if (Math.abs(cx - winX) > 1.5) refresh(cx);
  // frame-rate independent parallax, plus a little lean and lens stretch when the deck moves fast
  const ks = 1 - Math.pow(.006, dt);
  if (entered || exiting) { smx += (mx - smx) * ks; smy += (my - smy) * ks; }
  if (dt > 0) vel += ((cx - px) / dt - vel) * Math.min(1, dt * 8);
  lean = 0;
  const fov = innerWidth / innerHeight < 1 ? 60 : 38;
  if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
  cam.position.set(cx + smx * .5, 2.45 - smy * .25, 10.6); CT.set(cx + smx * .12, 2.15, 0);
  if (SD) { stepSide(dt); if (SD && SD.a > 0) { const e = ease3(SD.a), g = SD.g; cam.position.lerp(CL.set(g.x, g.y, 1.2), e); CT.lerp(CL.set(g.x, g.y, -1), e); } }
  cam.lookAt(CT); stepDoors(dt);
  U.uCam.value.copy(cam.position); U.uTime.value = t; PU.uTime.value = t;
  glT *= Math.pow(.004, dt); flT *= Math.pow(.02, dt); PU.uGl.value = glT; PU.uFlash.value = flT;
  if (focusT > 0) { focusT -= dt; if (focusT <= 0) U.uFocus.value = -1; }
  updCaps(dt); FU.uPx.value = DB.y / (2 * Math.tan(cam.fov * Math.PI / 360)); updFrost(dt, t);
  // ceiling lamps: rare, some flicker
  VIS.lamps.forEach(l => { let k2 = l.m.lamp.on ? 1 : 0; if (l.m.lamp.flick && !reduce) k2 *= (Math.sin(t * 23 + l.m.i) > -.2 && Math.sin(t * 3.1 + l.m.i * 2) > -.6) ? 1 : .06; l.k = k2;
    lampDisc.setColorAt(l.n, LC.copy(ON).multiplyScalar(.08 + .92 * k2)); });
  if (lampDisc.instanceColor) lampDisc.instanceColor.needsUpdate = true;
  const nl = VIS.lamps.slice().sort((a, b) => Math.abs(a.x - cx) - Math.abs(b.x - cx));
  for (let j = 0; j < 8; j++) { const l = nl[j]; if (l) U.uL.value[j].set(l.x, l.y, l.z, l.k); else U.uL.value[j].set(0, -50, 0, 0); }
  if (robot) {
    const half = Math.tan(cam.fov * Math.PI / 360) * (cam.position.z - LANE) * cam.aspect;
    const px = drilling || patrol ? null : tapX != null ? tapX : ptrIn && !drag && entered ? laneX(ptrPos[0], ptrPos[1]) : null; tapX = null;
    robot.update(dt, t, { cx, ptrX: px, half });
    const us = patrol ? 'patrol' : robot.status; if (us !== uStLast) { uStLast = us; uSt.textContent = us; unitBtns(); }
  }
  // neons: awake capsules, vault rings, terminals, ledge strips
  const em = [];
  if (robot && Math.abs(robot.x - cx) < 20) em.push([robot.x, 1.75, robot.z + .25, robot.light, ICE]);
  VIS.pods.forEach(p => { const c = CAPS.get(p.i), o = c ? Math.max(0, c.o) : 0, z = .6 + o * OUT;
    if (lit(p) === 2) em.push([p.cx, 1.8, z, .9, WC[p.wi]]); else if (p.state === 1) em.push([p.cx, 1.8, z, .18, ICE]);
    if (c) em.push([p.cx, 1.9, z + .5, .55 * o + .5 * c.ice, ICE]); });   // an opened capsule spills cold light
  GATES.forEach(g => { if (Math.abs(g.x - cx) < 20) { em.push([g.x, 2.1, .4, 1.15, WC[g.wi]]); if (g.open > .3) em.push([g.x, 2.1, -.1, 3.2 * (g.open - .3) / .7, WARM]); } });
  TERMS.forEach(tm => { if (Math.abs(tm.x - cx) < 20) em.push([tm.x, 1.3, tm.z + .3, .7, WC[tm.wi]]); });
  VIS.mods.forEach(m => { if (m.strip || m.type === 'gate') em.push([m.x0 + m.w / 2, 4.1, .4, .35, ICE]); if (m.type === 'lobby') LOBBY_EM.forEach(e => em.push(e));
    if (m.type === 'pod' && m.v === 2) em.push([m.x0 + 2.25, 4.9, .5, .45, BRANDC]);
    if (m.type === 'end') em.push([m.x0 + 3, 2.1, 1.2, .9 + (reduce ? 0 : .25 * Math.sin(t * 2.4)), HOT]); });
  em.sort((a, b) => Math.abs(a[0] - cx) / a[3] - Math.abs(b[0] - cx) / b[3]);
  for (let j = 0; j < 16; j++) { const e = em[j]; if (e) { U.uN.value[j].set(e[0], e[1], e[2], e[3]); U.uNC.value[j].copy(e[4]); } else U.uN.value[j].set(0, -50, 0, 0); }
  for (let i = 0; i < NM; i++) { if (!reduce) { mp[i * 3 + 1] += mv[i] * dt; if (mp[i * 3 + 1] > 5.5) mp[i * 3 + 1] = 0; } if (mp[i * 3] < cx - 20) mp[i * 3] += 40; else if (mp[i * 3] > cx + 20) mp[i * 3] -= 40; } mg.attributes.position.needsUpdate = true;
  let hid = -1; hoverTerm = -1; hoverGuide = false; hoverGate = -1;
  if (ptrIn && !drag && !SD && !drilling && !isOpen(term) && !isOpen(card) && !isOpen(srch) && !(wild && wild.hovering)) {
    ray.setFromCamera(ptr, cam);
    const th = ray.intersectObjects(TERMS.filter(o => Math.abs(o.x - cx) < 20).map(o => o.hit))[0];
    if (th) hoverTerm = TERMS.findIndex(o => o.hit === th.object);
    else if (GUIDE.hit && Math.abs(GUIDE.x - cx) < 20 && ray.intersectObject(GUIDE.hit)[0]) hoverGuide = true;
    else { const gh = ray.intersectObjects(GATES.filter(o => Math.abs(o.x - cx) < 20).map(o => o.hit))[0];
      if (gh) hoverGate = GATES.findIndex(o => o.hit === gh.object);
      else { const hit = ray.intersectObject(glassMesh)[0]; if (hit) hid = VIS.pods[hit.instanceId]?.i ?? -1; } }
  }
  TERMS.forEach((tt, i) => tt.scr.material.color.setScalar(i === hoverTerm ? 1.1 : .82 + .06 * Math.sin(t * 2 + i)));
  C.classList.toggle('pt', hoverTerm >= 0 || hid >= 0 || hoverGuide || hoverGate >= 0 || !!(wild && wild.hovering));
  U.uHover.value = hid;
  if (hid >= 0) { const p = PODS[hid], wg = WINGS[p.wi];
    if (tipFor !== hid) { tipFor = hid; tip.style.setProperty('--front', wg.col); tip.style.setProperty('--sc', sCol(p.state, p.wi));
      tip.innerHTML = `<span class="k">${esc(p.k)}</span><b>${wg.id}-${p.num}</b><span class="st">${STATE[p.state]}</span>${esc(p.d[4].split(',')[0])}${p.state ? ' · ' + p.integ + '%' : ''} · ${ago(p.days)}`; tip.style.display = 'block'; }
    const tx = Math.min(ptrPos[0] + 18, innerWidth - tip.offsetWidth - 10), ty = ptrPos[1] + 20 + tip.offsetHeight > innerHeight - 8 ? ptrPos[1] - tip.offsetHeight - 14 : ptrPos[1] + 20;
    tip.style.transform = `translate(${tx}px,${ty}px)`; }
  else if (tipFor !== -1) { tipFor = -1; tip.style.display = 'none'; }
  const m = MODS[firstMod(cx)], wi = m.wing ?? (m.type === 'lobby' ? 0 : 4);
  if (wi !== curWing) { curWing = wi; root.style.setProperty('--front', WINGS[wi].col); PU.uFront.value.set(WINGS[wi].col);
    for (const b of gW.children) b.setAttribute('aria-pressed', +b.dataset.i === wi); segs.forEach((s, i) => s.classList.toggle('cur', i === wi)); }
  const z = m.type === 'lobby' ? 'L' : m.type === 'end' ? 'E' : 'W' + wi;
  if (z !== zone) { const was = zone; zone = z; if (entered && was && z[0] === 'W') banner(wi); }
  const mkv = (cx / LEN * 100).toFixed(2) + '%'; if (mkv !== mkLast) { mkLast = mkv; mk.style.left = mkv; }
  const av = `Wing ${WINGS[wi].id}, ${Math.round(cx)} of ${Math.round(LEN)} metres`;
  if (av !== ariaLast) { ariaLast = av; mapEl.setAttribute('aria-valuenow', Math.round(cx)); mapEl.setAttribute('aria-valuetext', av); }
  setRd(0, WINGS[wi].id); setRd(1, String(m.i).padStart(3, '0')); setRd(2, cx.toFixed(1));
  if ((sigT -= dt) <= 0) { sigT = .12; sigU.forEach((u, i) => { u.style.height = (25 + 75 * Math.abs(Math.sin(t * (1.3 + i * .37) + i * 2.1)) * (reduce ? .6 : 1)).toFixed(0) + '%'; }); }
  if (SD && win && win.ready && (SD.ph === 'arrive' || SD.ph === 'win' || SD.ph === 'leave')) {
    const wk = SD.ph === 'win' ? (sdKeys.has(1) ? 1 : 0) - (sdKeys.has(-1) ? 1 : 0) : 0;
    win.frame(dt, { mx, my, k: SD.k, gl: glT, fade: SD.fade, ax: ptr.x, ay: ptr.y, fire: SD.ph === 'win' && !!sdrag, walk: wk });
    const st = win.stats; if (st) {
      if (st.hurt && !sdHurt) glitch(st.down ? .9 : .3); sdHurt = st.hurt;
      const sv = st.down ? 'UNIT DOWN · REBOOTING' : `UNIT ${String(st.hp).padStart(3, '0')}% · WAVE ${String(st.wave).padStart(2, '0')} · DOWN ${String(st.downs).padStart(2, '0')} · BREACH ${st.breach}${st.alert ? ' · ENGAGED' : ''}`;
      if (sv !== sdHL) { sdHL = sv; sdH.textContent = sv; sdH.classList.toggle('hot', st.alert || st.down || st.hp < 35); } } }
  else { PU.uFade.value = SD ? SD.fade : 0; draw(); }
  if (purge && purge.active) purge.update(dt, t);
  if (wild) wild.update(dt);
  const ok = `${cam.position.x.toFixed(3)},${cam.position.y.toFixed(3)},${cam.fov.toFixed(2)},${lean.toFixed(3)},${view},${hoverTerm},${hoverGuide},${hoverGate},${!!SD},${innerWidth},${isOpen(term) || isOpen(card)}`;
  if (ok !== lastOv) { lastOv = ok; overlay(); }
  // first frame: same pose as the picture behind Anki's deck list, so the switch to live 3D is invisible
  if (!ready) { ready = true; let shot = null; if (cfg.onReady) try { shot = C.toDataURL('image/jpeg', .86); } catch (e) {} root.classList.add('live'); cfg.onReady?.(shot);
    setTimeout(() => { entered = true; target = clampX(cfg.startX ?? BGX + 1.6); }, cfg.onReady ? 650 : 0); }
});
}

function stop() {
  alive = false; api.stopSide?.();
  for (const [t, ty, fn, o] of LST) t.removeEventListener(ty, fn, o);
  if (renderer) { renderer.setAnimationLoop(null); renderer.dispose(); renderer.forceContextLoss(); }
  root.innerHTML = ''; root.classList.remove('on');
}
}
window.KanjiArchive = { start };
})();
