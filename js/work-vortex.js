/* work-vortex.js: the vortex at the end of the Work grid, and the 3D way of browsing it opens (no libraries, WebGL 2).
   The last square of the grid holds a small black hole made of the site's flat square cells. Pressing it opens a layer over the
   page: the vortex grows out of its tile, the page clears by cells around it, and every thumbnail leaves the grid as a plane,
   the corner nearest the vortex first, makes one turn around it and settles in orbit. Closing runs the same clock backwards,
   so each plane lands on its own thumbnail. The normal grid never changes.
   Everything that passes behind the hole (cells and work planes) is bent by it in the vertex shader with the thin lens equation,
   b' = (b ± sqrt(b² + 4θ²)) / 2: the + image makes the ring of light, the - image is the small mirrored one inside it.
   World units are CSS pixels and the plane z = 0 is the page, so a plane at rest sits exactly on its thumbnail.
   index.html hands over its helpers in window.WORK and calls WorkVortex.tile(ul) each time it draws the grid. */
(() => {
'use strict';
const W = window.WORK; if (!W) return;
const D = document, TAU = Math.PI * 2, still = matchMedia('(prefers-reduced-motion: reduce)'), fine = matchMedia('(hover: hover) and (pointer: fine)');
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, ss = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const wrap = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
const el = (tag, cls, text) => { const n = D.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const TX = {
  en: { t: 'Enter the vortex', s: 'Browse the work in 3D', dlg: 'Work, browsed in 3D', open: 'Open project', x: 'Back to the grid', prev: 'Previous', next: 'Next', hint: 'Drag, scroll or use the arrow keys', hintT: 'Swipe to turn the orbit' },
  ja: { t: '渦の中へ', s: '作品を3Dで見る', dlg: '作品を3Dで見る', open: '作品を見る', x: '一覧に戻る', prev: '前へ', next: '次へ', hint: 'ドラッグ、スクロール、矢印キーで回転', hintT: 'スワイプで回転' } };
const tx = k => (TX[D.documentElement.lang] || TX.en)[k];

const css = el('style'); css.textContent = `
.vx-tile{width:100%;padding:calc(var(--pad) * .75);border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.vx-sq{display:block;position:relative;aspect-ratio:1;border:1px solid var(--line);overflow:hidden;background:var(--ground)}
.vx-sq canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.vx-tile:hover .vx-sq,.vx-tile:focus-visible .vx-sq{border-color:var(--ink)}
.vx-tile:hover b{text-decoration:underline;text-decoration-color:var(--accent);text-decoration-thickness:.18em;text-underline-offset:.28em}
.vx-on .fill,.vx-on .vx-sq canvas{visibility:hidden}
@media (hover:hover) and (prefers-reduced-motion:no-preference){#tiles .gtile .fill{transition:translate .5s cubic-bezier(.2,.7,.2,1),rotate .5s cubic-bezier(.2,.7,.2,1),border-color .12s}}
.vx-on .gtile .fill{transition:none!important}
.vx{position:fixed;inset:0;z-index:90;color:var(--ink);touch-action:none;user-select:none;-webkit-user-select:none;overscroll-behavior:contain;cursor:grab;outline:0}
.vx.drag{cursor:grabbing}.vx.hit{cursor:pointer}
.vx>canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.vx-ui{position:absolute;inset:0;pointer-events:none;visibility:hidden;opacity:0;transition:opacity .18s linear,visibility 0s .18s}
.vx.ready .vx-ui{visibility:visible;opacity:1;transition:opacity .25s linear}
.vx-ui button,.vx-ui a{pointer-events:auto}
.vx-top{position:absolute;left:0;right:0;top:env(safe-area-inset-top,0px);display:flex;gap:1rem;justify-content:space-between;align-items:flex-start;padding:1.25rem var(--rail)}
.vx-top .chips{min-width:0;margin:0;padding:0}
.vx-x{flex:none;min-height:2.6rem;padding:.5rem 1rem;gap:.6rem}
.vx-x svg{width:.8rem;height:.8rem}
.vx-cap{position:absolute;display:grid;gap:.7rem;justify-items:start}
.vx-cap h2{margin:0;font-size:clamp(1.5rem,2.5vw,2.5rem);line-height:1.02;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.vx-cap p{margin:0}
.vx-n{color:var(--ink);font-variant-numeric:tabular-nums}
.vx-act{display:flex;gap:.5rem;margin-top:.35rem}
.vx-act .sq{width:2.9rem;height:2.9rem}.vx-act .sq svg{width:1rem;height:1rem}
.vx-hint{position:absolute;right:var(--rail);bottom:calc(1.4rem + env(safe-area-inset-bottom,0px));margin:0}
@media (max-width:63.99rem){
  .vx-top{padding:.8rem var(--pad);align-items:center;gap:.6rem}
  .vx-top .chips{flex:1;-webkit-mask-image:none;mask-image:none;overflow-x:auto;touch-action:pan-x;pointer-events:auto}
  .vx-x span{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  .vx-x{width:44px;min-height:44px;padding:0}
  .vx-cap h2{font-size:clamp(1.3rem,5.6vw,2rem);-webkit-line-clamp:2}
  .vx-cap .label{font-size:.75rem}
  .vx-act .btn{flex:1}.vx-act{width:100%}
  .vx-hint{display:none}
}`; D.head.append(css);

/* ---------- shaders ---------- */
const COMMON = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uD; uniform vec3 uH; uniform float uE;
const float TAU = 6.2831853;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
vec4 clip(vec2 s, float d){ float n = 20., f = 9000.; return vec4(s / (uRes * .5) * d, (f + n) / (f - n) * d - 2. * f * n / (f - n), d); }
/* where a point is seen on screen once the hole has bent its light; img 1: main image, -1: the second, mirrored one */
vec4 see(vec3 p, float img){
  float d = max(uD - p.z, 21.), dh = uD - uH.z, back = d - dh;
  vec2 s = p.xy * uD / d, h = uH.xy * uD / dh;
  if (back <= 0.) return img < 0. ? vec4(2., 2., 2., 1.) : clip(s, d);
  vec2 b = s - h; float r = max(length(b), .001), t2 = uE * uE * back / (back + uE * 2.5);
  return clip(h + b / r * img * .5 * (sqrt(r * r + 4. * t2) + img * r), d);
}
`;
const CELL_V = COMMON + `
layout(location=0) in vec4 aS;
uniform float uT, uR, uOut, uPx, uImg; uniform mat3 uM;
uniform vec3 cInk, cMid, cLow, cAcc;
flat out vec3 vC;
void main(){
  float r, a, size, hot; vec3 p;
  float q = h1(aS.x * 91.7 + aS.y * 13.3), q2 = h1(aS.z * 57.3 + aS.w * 7.9);
  if (aS.w < .8) {                                                  // four arms that fall in along a logarithmic spiral
    float life = fract(aS.x + uT * .03 * (.75 + .5 * aS.z)), k = pow(life, .72);
    r = mix(uOut, 1.18, k);
    a = floor(aS.y * 3.) / 3. * TAU + 2.1 * log(uOut / r) + (aS.z + q - 1.) * mix(.5, .85, k) + uT * .16;
    hot = k; size = mix(1.5, .62, k) * smoothstep(0., .04, life);
  } else {                                                            // loose cells on circular orbits, faster near the hole
    r = mix(1.25, uOut * 1.06, pow(aS.x, 1.25));
    a = aS.y * TAU + uT * 1.5 * pow(r, -1.5);
    hot = 1. - r / uOut; size = .72;
  }
  size *= q2 < .1 ? 2.3 : q2 < .4 ? 1.25 : .75;
  p = vec3(cos(a) * r, (aS.z - .5) * .05 * r, -sin(a) * r);
  float toward = cos(a);                                              // the side that turns towards us is the bright one
  vec3 w = uH + uM * (p * uR);
  float d = uD - w.z;
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) - .5;
  float lit = q + toward * .34 + hot * .3;
  vC = q2 > .86 - hot * .22 ? cAcc : lit > .62 ? cInk : lit > .26 ? cMid : cLow;
  vec4 o = see(w, uImg);
  float s = max(size * uPx * uD / d, 1.);
  if (uImg < 0.) s *= .6;
  o.xy += c * s / (uRes * .5) * o.w;
  gl_Position = o;
}`;
const CELL_F = `#version 300 es
precision mediump float; flat in vec3 vC; out vec4 o; void main(){ o = vec4(vC, 1.); }`;
const HOLE_V = COMMON + `
uniform float uR; out vec2 vP;
void main(){ vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; float d = uD - uH.z; vP = c * 1.1;
  gl_Position = clip(uH.xy * uD / d + c * uR * 1.1 * uD / d, d); }`;
const HOLE_F = `#version 300 es
precision highp float; in vec2 vP; uniform vec3 cHole, cAcc; out vec4 o;
void main(){ float r = length(vP), w = fwidth(r); if (r > 1.04 + w) discard; o = vec4(mix(cHole, cAcc, smoothstep(1. - w, 1., r)), 1.); }`;
const COVER_V = `#version 300 es
void main(){ gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., .9999, 1.); }`;
const COVER_F = `#version 300 es
precision highp float; uniform vec2 uPix; uniform float uCell, uK, uFar; uniform vec2 uO; uniform vec3 cGround, cAcc; out vec4 o;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){ vec2 c = floor(vec2(gl_FragCoord.x, uPix.y - gl_FragCoord.y) / uCell);
  float v = length((c + .5) * uCell - uO) / uFar * .62 + h2(c) * .38;
  if (uK < v) discard; o = vec4(uK - v < .06 && uK < 1.06 ? cAcc : cGround, 1.); }`;
const PLANE_V = COMMON + `
layout(location=0) in vec2 aV;
uniform vec4 uA; uniform vec3 uB; uniform mat3 uBm; uniform vec2 uTile; uniform float uP, uG, uImg, uBend, uTurn, uT;
out vec2 vUv;
void main(){
  vUv = vec2(aV.x + .5, .5 - aV.y);
  vec2 to = uTile - uA.xy; to /= max(length(to), 1.);
  float lag = .5 - dot(aV, to) * .7;                                  // 0 at the corner nearest the vortex, 1 at the far one
  float e = clamp(uP * 1.28 - lag * .28, 0., 1.); e = e * e * e * (e * (e * 6. - 15.) + 10.);
  vec3 C = mix(vec3(uA.xyz), uB, e);
  vec2 h = mix(uTile, uH.xy, e);
  float hump = sin(3.14159 * e);
  C.xy = h + rot(-TAU * uTurn * e) * (C.xy - h) * (1. - .42 * hump * uTurn);
  C.z += hump * 160. * uTurn;
  vec3 v = vec3(aV, 0.);
  v.z = uBend * (.25 - aV.x * aV.x) + .012 * sin(aV.x * 5. + uT * 1.3) * e;
  vec3 p = C + mix(vec3(aV * uA.w, 0.), uBm * v, e);
  if (uG > 0.) {                                                      // swallowed: the near edge goes first, the plane is drawn out into a thread
    vec3 b = uB - uH; vec3 n = normalize(b);
    float g = clamp(uG * 1.3 - .3 * (.5 + dot(uBm * v, n) / max(length(uBm[0]), 1.)), 0., 1.); g = g * g * (3. - 2. * g);
    vec3 r = p - uH; r.xz = rot(-TAU * .7 * g * g) * r.xz; p = uH + r * (1. - .985 * (1. - (1. - g) * (1. - g)));
  }
  gl_Position = see(p, uImg);
}`;
const PLANE_F = `#version 300 es
precision highp float; in vec2 vUv; uniform sampler2D uTex, uVid; uniform vec3 cGround, cLine, cAcc, cTile; uniform float uFog, uSize, uFocus, uV, uHas; uniform vec2 uVs; out vec4 o;
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec3 c = uHas > .5 ? texture(uTex, vUv).rgb : cTile;
  if (uV > 0.) { vec2 g = floor(vUv * 11.); float v = g.y / 11. * .45 + h2(g) * .5;
    if (uV > v) c = uV - v < .08 && uV < 1.05 ? cAcc : texture(uVid, (vUv - .5) * uVs + .5).rgb; }
  vec2 m = min(vUv, 1. - vUv) * uSize; float n = min(m.x, m.y), x = max(m.x, m.y);
  if (n < 1.) c = cLine;
  c = mix(c, cGround, uFog);
  if (uFocus > .5 && n < 4. && x < 26.) c = cAcc;
  o = vec4(c, 1.);
}`;

function program(gl, v, f) {
  const p = gl.createProgram();
  [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); });
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join());
  const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}
const hex = s => { s = s.trim().replace('#', ''); if (s.length === 3) s = [...s].map(c => c + c).join(''); const n = parseInt(s, 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
function colours() {
  const cs = getComputedStyle(D.documentElement), g = n => hex(cs.getPropertyValue(n)), m = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const ground = g('--ground'), ink = g('--ink'), dark = ground[0] < .5;
  return { ground, ink, acc: g('--accent'), line: g('--line'), tile: g('--tile'), mid: m(ground, ink, dark ? .5 : .46), low: m(ground, ink, .2), hole: dark ? [0, 0, 0] : ink };
}
const MAX = 9000;
const tilt = (t, r) => { const c = Math.cos(t), s = Math.sin(t), a = Math.cos(r), b = Math.sin(r); return [a, b, 0, -b * c, a * c, s, b * s, -a * s, c]; };   // column-major Rz(r) · Rx(t)
const apply = (m, x, y, z) => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];

/* the vortex itself: used by the small tile and by the open layer */
function Engine(canvas, alpha) {
  const gl = canvas.getContext('webgl2', { alpha, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) return null;
  const cells = program(gl, CELL_V, CELL_F), hole = program(gl, HOLE_V, HOLE_F);
  const vao = gl.createVertexArray(), none = gl.createVertexArray(), buf = gl.createBuffer(), seed = new Float32Array(MAX * 4);
  let s = 7; for (let i = 0; i < seed.length; i++) { s = (s * 16807) % 2147483647; seed[i] = s / 2147483647; }
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, seed, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(0, 1); gl.bindVertexArray(none);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  const E = { gl, none, w: 0, h: 0, dpr: 1,
    size(w, h, dpr) { E.w = w; E.h = h; E.dpr = dpr; canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); gl.viewport(0, 0, canvas.width, canvas.height); },
    lens(u, v) { gl.uniform2f(u.uRes, E.w, E.h); gl.uniform1f(u.uD, v.D); gl.uniform3fv(u.uH, v.H); gl.uniform1f(u.uE, v.R * 1.8 * v.D / (v.D - v.H[2])); },
    draw(v, C) {                                                      // v: D camera distance, H centre, R hole radius, out disc radius, M tilt, n cells, px cell size, t time
      gl.useProgram(hole.p); gl.bindVertexArray(none); E.lens(hole.u, v); gl.uniform1f(hole.u.uR, v.R); gl.uniform3fv(hole.u.cHole, C.hole); gl.uniform3fv(hole.u.cAcc, C.acc);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const u = cells.u; gl.useProgram(cells.p); gl.bindVertexArray(vao); E.lens(u, v);
      gl.uniform1f(u.uT, v.t); gl.uniform1f(u.uR, v.R); gl.uniform1f(u.uOut, v.out); gl.uniform1f(u.uPx, v.px); gl.uniformMatrix3fv(u.uM, false, v.M);
      gl.uniform3fv(u.cInk, C.ink); gl.uniform3fv(u.cMid, C.mid); gl.uniform3fv(u.cLow, C.low); gl.uniform3fv(u.cAcc, C.acc);
      gl.uniform1f(u.uImg, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, v.n);
      gl.uniform1f(u.uImg, -1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, v.n >> 1);
      gl.bindVertexArray(none);
    } };
  return E;
}

/* ---------- the tile ---------- */
const T = { cv: el('canvas'), t: 40, sp: 1, want: 1, eng: undefined, raf: 0, seen: false, box: null };
T.cv.setAttribute('aria-hidden', 'true');
const tileView = s => ({ D: s * 1.5, H: [0, 0, 0], R: s * .1, out: 4.9, M: tilt(.8, -.3), n: 2400, px: s * .0125, t: T.t });
function drawTile() {
  const s = T.box && T.box.clientWidth; if (!s || !T.eng) return;
  const dpr = Math.min(2, devicePixelRatio || 1), E = T.eng, gl = E.gl, C = colours();
  if (E.w !== s || E.dpr !== dpr) E.size(s, s, dpr);
  gl.clearColor(C.ground[0], C.ground[1], C.ground[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  E.draw(tileView(s), C);
}
let tLast = 0;
function tickTile(now) {
  T.raf = 0; if (!T.seen || V || D.hidden) return;
  const dt = Math.min(.05, (now - tLast) / 1000 || 0); tLast = now;
  T.sp += (T.want - T.sp) * Math.min(1, dt * 4); T.t += dt * T.sp; drawTile();
  if (!still.matches) T.raf = requestAnimationFrame(tickTile);
}
const wake = () => { if (!T.raf && T.seen && !V) T.raf = requestAnimationFrame(tickTile); };
const io = new IntersectionObserver(es => { T.seen = es[es.length - 1].isIntersecting; wake(); }, { rootMargin: '80px' });
D.addEventListener('visibilitychange', wake); addEventListener('resize', wake);
new MutationObserver(wake).observe(D.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-accent'] });
function pull(on) {                                                   // while the pointer is on the tile, the thumbnails lean towards it
  if (still.matches || !fine.matches) return;
  const o = T.box.getBoundingClientRect(), ox = o.left + o.width / 2, oy = o.top + o.height / 2;
  D.querySelectorAll('#tiles a.gtile .fill').forEach(f => {
    if (!on) { f.style.translate = f.style.rotate = ''; return; }
    const r = f.getBoundingClientRect(), x = ox - r.left - r.width / 2, y = oy - r.top - r.height / 2, d = Math.hypot(x, y) || 1, k = 9 * Math.min(1, o.width * 1.3 / d);
    f.style.translate = (x / d * k).toFixed(1) + 'px ' + (y / d * k).toFixed(1) + 'px'; f.style.rotate = (x / d * k * .09).toFixed(2) + 'deg';
  });
}
function tile(ul) {
  if (T.eng === undefined) { try { T.eng = Engine(T.cv, false); } catch (e) { console.warn('work-vortex', e); T.eng = null; } }
  if (!T.eng) return;
  const li = el('li'), b = el('button', 'gtile vx-tile'), cap = el('span', 'gcap');
  T.box = el('span', 'vx-sq'); T.box.append(T.cv); cap.append(el('b', '', tx('t')), el('span', 'label', tx('s')));
  b.type = 'button'; b.setAttribute('aria-haspopup', 'dialog'); b.append(T.box, cap); li.append(b); ul.append(li);
  const on = () => { T.want = 3.4; pull(true); }, off = () => { T.want = 1; if (!V) pull(false); };
  b.addEventListener('pointerenter', on); b.addEventListener('focus', () => { T.want = 3.4; });
  b.addEventListener('pointerleave', off); b.addEventListener('blur', off);
  b.addEventListener('click', () => open());
  io.disconnect(); io.observe(T.box);
}

/* ---------- the open layer ---------- */
let V = null;                                                        // everything about the open layer; null while it is closed
const N = 22, END = 2.75;                                            // grid of each plane; length of the opening in seconds
const LIST = () => W.list();
function slots() {                                                    // where each project's thumbnail is on the page now
  const m = {}, cx = innerWidth / 2, cy = innerHeight / 2;
  D.querySelectorAll('#tiles a.gtile').forEach(a => { const f = a.querySelector('.fill'); if (!f) return; const r = f.getBoundingClientRect();
    m[a.dataset.route.slice(2)] = { x: r.left + r.width / 2 - cx, y: cy - r.top - r.height / 2, s: r.width, img: f }; });
  const r = T.box.getBoundingClientRect();
  return { m, tile: { x: r.left + r.width / 2 - cx, y: cy - r.top - r.height / 2, s: r.width } };
}
function open(o = {}) {
  if (V) { if (V.closing && !V.going) { V.closing = false; } return; }
  pull(false); D.querySelectorAll('#tiles .fill').forEach(f => { f.style.transition = 'none'; });   // measured at rest
  const root = el('div', 'vx'), cv = el('canvas'); let eng;
  try { eng = Engine(cv, true); if (!eng) return; } catch (e) { console.warn('work-vortex', e); return; }
  const gl = eng.gl, P = program(gl, PLANE_V, PLANE_F), K = program(gl, COVER_V, COVER_F);
  const grid = [], idx = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) grid.push(i / N - .5, j / N - .5);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1); }
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(grid), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); gl.bindVertexArray(null);

  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', tx('dlg')); root.tabIndex = -1; cv.setAttribute('aria-hidden', 'true');
  const ui = el('div', 'vx-ui'), top = el('div', 'vx-top'), chips = el('div', 'chips'), x = el('button', 'btn btn--line vx-x'), cap = el('div', 'vx-cap');
  x.type = 'button'; x.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3l14 14M17 3L3 17"/></svg>'; x.append(el('span', '', tx('x')));
  const n = el('p', 'label vx-n'), h = el('h2', 'disp'), k = el('p', 'label'), act = el('div', 'vx-act'), go = el('a', 'btn'), arrow = (d, t) => { const b = el('button', 'sq'); b.type = 'button'; b.setAttribute('aria-label', t); b.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><path d="' + d + '"/></svg>'; return b; };
  const prev = arrow('M13 3 6 10l7 7', tx('prev')), next = arrow('m7 3 7 7-7 7', tx('next'));
  go.append(el('span', '', tx('open'))); act.append(go, prev, next); cap.append(n, h, k, act); cap.setAttribute('aria-live', 'polite');
  top.append(chips, x); ui.append(top, cap, el('p', 'label vx-hint', tx(fine.matches ? 'hint' : 'hintT'))); root.append(cv, ui);

  V = { root, cv, eng, gl, P, K, vao, ui, chips, cap, n, ttl: h, k, go, items: [], rot: 0, want: 0, vel: 0, k0: 0, clock: 0, last: 0, t: T.t, mx: 0, my: 0, px: 0, py: 0, slow: 0, frames: 0, cur: null, tex: {}, C: colours(), tile: null };
  D.body.append(root);
  V.inert = [...D.body.children].filter(c => c !== root && c.id !== 'wipe' && !c.inert && !/^(SCRIPT|STYLE)$/.test(c.tagName)); V.inert.forEach(c => { c.inert = true; });
  layout(); measure(); arrange(o.at);
  if (o.at || still.matches) V.clock = END;
  D.getElementById('tiles').classList.add('vx-on');
  if (!o.keep) { try { history.pushState({ vx: 1 }, '', location.hash || '#work'); } catch (e) { /* sandboxed */ } }
  x.addEventListener('click', () => close()); prev.addEventListener('click', () => step(-1)); next.addEventListener('click', () => step(1));
  go.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); enter(); });
  chips.addEventListener('click', e => { const c = e.target.closest('.chip'); if (!c) return; e.stopPropagation(); W.setFilter(c.dataset.cat); measure(); arrange(); const f = chips.querySelector('[aria-pressed=true]'); if (f) f.focus(); });
  input(root); root.focus({ preventScroll: true });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); kill(); });
  V.raf = requestAnimationFrame(frame);
}
function measure() { const s = slots(); V.slots = s.m; V.tile = s.tile; }
function arrange(at) {                                                // who is in orbit, and at which angle; the others are swallowed
  const list = LIST(), all = W.projects, was = at || (V.cur && V.cur.p.id);
  if (!V.items.length) V.items = all.map(p => ({ p, base: 0, g: 1, in: false, pos: [0, 0, 0], size: 0, fresh: true }));
  V.list = list.map(p => V.items.find(i => i.p === p)); V.step = TAU / Math.max(list.length, 1);
  const f = Math.max(0, V.list.findIndex(i => i.p.id === was)), first = !V.cur;
  V.items.forEach(it => {
    const i = V.list.indexOf(it); it.in = i >= 0;
    if (it.in) { it.to = i * V.step; if (first || it.g >= 1) it.base = it.to + V.rot - f * V.step; if (first) it.g = 0; texture(it); }
  });
  const turn = f * V.step; V.items.forEach(it => { it.base += turn - V.rot; }); V.rot = V.want = turn; V.vel = 0;
  const o = V.tile, far = V.list.map(it => { const s = V.slots[it.p.id]; return s ? Math.hypot(s.x - o.x, s.y - o.y) : 0; }), top = Math.max(1, ...far);
  V.list.forEach((it, i) => { it.delay = far[i] / top * .75; });
  V.chips.textContent = '';
  W.chips().forEach(([c, t]) => { const b = el('button', 'chip', t); b.type = 'button'; b.dataset.cat = c; b.setAttribute('aria-pressed', String(c === W.filter())); V.chips.append(b); });
  V.cur = null; focus();
}
function texture(it) {
  if (V.tex[it.p.id]) { it.tex = V.tex[it.p.id]; return; }
  const gl = V.gl, t = it.tex = V.tex[it.p.id] = { id: gl.createTexture(), ok: false }, v = V;
  const put = img => { if (V !== v) return; const s = innerWidth < 900 ? 512 : 800, c = el('canvas'); c.width = c.height = s;
    const g = c.getContext('2d'), m = Math.min(img.naturalWidth, img.naturalHeight); g.imageSmoothingQuality = 'high'; g.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, s, s);
    gl.bindTexture(gl.TEXTURE_2D, t.id); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); t.ok = true; };
  const s = V.slots[it.p.id], d = s && s.img;
  if (d && d.complete && d.naturalWidth) put(d); else if (it.p.thumb && !/\.(mp4|webm)$/.test(it.p.thumb)) { const i = new Image(); i.onload = () => put(i); i.src = it.p.thumb; }
}
function layout() {
  const w = V.root.clientWidth, h = V.root.clientHeight, wide = w >= 1024 || w > h * 1.25;
  V.w = w; V.h = h; V.wide = wide; V.dpr = V.dpr || Math.min(w < 900 ? 1.75 : 2, devicePixelRatio || 1); V.eng.size(w, h, V.dpr);
  const D0 = V.D = h * 1.25, at = (x, y, z) => [(x - w / 2) * (D0 - z) / D0, (h / 2 - y) * (D0 - z) / D0, z];
  if (wide) {
    const F = V.F = Math.min(w * .32, h * .49), z = -h * .55; V.fx = w * .05 + F * .55; V.fy = Math.max(h * .4, F / 2 + 88);
    V.main = { H: at(w * .64, h * .43, z), R: h * .108, out: 5.6, n: 8600 }; V.ring = { r: Math.min(w * .4, h * .74), a: -.95, s: F * .5 };
  } else {
    const F = V.F = Math.min(w * .7, h * .36), z = -h * .36; V.fx = w / 2; V.fy = h * .55;
    V.main = { H: at(w * .5, h * .245, z), R: Math.min(w * .125, h * .07), out: 5.6, n: 5600 }; V.ring = { r: w * .78, a: 0, s: F * .5 };
  }
  V.focusAt = at(V.fx, V.fy, 0);
  const c = V.cap.style; c.left = Math.round(wide ? V.fx - V.F / 2 : w * .06) + 'px'; c.top = Math.round(V.fy + V.F / 2 + (wide ? 22 : 16)) + 'px'; c.width = Math.round(wide ? Math.max(V.F, 380) : w * .88) + 'px';
}
function focus() {                                                    // the plane in front: its title, its clip
  let b = null, m = 9; V.list.forEach(it => { const d = Math.abs(wrap(it.to - V.want)); if (d < m) { m = d; b = it; } });
  if (!b || b === V.cur) return;
  stopClip(V.cur); V.cur = b; V.since = performance.now();
  const p = b.p; V.n.textContent = String(V.list.indexOf(b) + 1).padStart(2, '0') + ' / ' + String(V.list.length).padStart(2, '0');
  if (V.ttl._sc) V.ttl._txt = W.L(p.title); else V.ttl.textContent = W.L(p.title); V.k.textContent = W.label(p); V.go.href = '#p-' + p.id; if (!still.matches) W.scramble(V.ttl);
}
function step(d) { V.want = Math.round(V.want / V.step) * V.step + d * V.step; V.vel = 0; focus(); }
function enter() { if (!V || V.going || !V.cur) return; V.going = true; stopClip(V.cur); W.go('p-' + V.cur.p.id); }

/* the clip of the plane in front, in by cells like the home page's previews (mouse screens only, to spare phone data) */
function startClip(it) {
  if (it.v || still.matches || !fine.matches || (navigator.connection && navigator.connection.saveData)) return;
  const c = (it.p.media || []).find(m => typeof m.src === 'string' && /\.(mp4|webm)$/i.test(m.src)); if (!c) return;
  const v = it.v = el('video'); v.muted = v.loop = v.playsInline = true; v.preload = 'auto';
  v.addEventListener('loadedmetadata', () => { if (isFinite(v.duration)) v.currentTime = Math.min(v.duration * .12, 6); }, { once: true });
  v.src = c.src; v.play().catch(() => {}); it.vk = 0;
}
function stopClip(it) { if (it && it.v) { it.v.pause(); it.v.removeAttribute('src'); it.v.load(); it.v = null; it.vk = 0; } }

function input(root) {
  let down = null, wheel = 0, wt = 0;
  const free = () => V && !V.closing && !V.going && V.clock >= END * .8, k = () => V.step / (V.wide ? 260 : V.w * .5);
  root.addEventListener('pointerdown', e => { if (e.button || e.target.closest('button,a') || !free()) return; down = { x: e.clientX, y: e.clientY, lx: e.clientX, t: e.timeStamp, move: 0, rot: V.want }; root.setPointerCapture(e.pointerId); });
  root.addEventListener('pointermove', e => {
    if (!V) return; V.mx = e.clientX / V.w - .5; V.my = e.clientY / V.h - .5;
    if (!down) { if (e.pointerType === 'mouse') root.classList.toggle('hit', free() && !!hit(e.clientX, e.clientY)); return; }
    const dx = e.clientX - down.x; down.move = Math.max(down.move, Math.abs(dx), Math.abs(e.clientY - down.y)); if (down.move < 7) return;
    root.classList.add('drag'); const dt = Math.max(1, e.timeStamp - down.t); V.vel = mix(V.vel, (down.lx - e.clientX) / dt, .4); down.lx = e.clientX; down.t = e.timeStamp;
    V.want = down.rot - dx * k(); V.held = true; focus();
  });
  const up = e => {
    if (!down || !V) return; const d = down; down = null; V.held = false; root.classList.remove('drag');
    if (d.move < 7 && e.type === 'pointerup') { const it = hit(e.clientX, e.clientY); if (it === V.cur && it) enter(); else if (it) { V.want += wrap(it.to - V.want); focus(); } return; }
    const fling = e.timeStamp - d.t < 90 ? V.vel * 190 : 0; let t = Math.round((V.want + fling * k()) / V.step);
    const s = Math.round(d.rot / V.step); if (t === s && d.move > 36) t += d.x > d.lx ? 1 : -1; V.want = t * V.step; focus();
  };
  root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
  root.addEventListener('wheel', e => { e.preventDefault(); if (!free()) return; const now = e.timeStamp; if (now - wt > 220) wheel = 0; wt = now;
    wheel += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY * (e.deltaMode ? 30 : 1); if (Math.abs(wheel) > 60) { step(Math.sign(wheel)); wheel = 0; wt = now; } }, { passive: false });
  root.addEventListener('keydown', e => {
    if (!V) return; const a = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (e.key === 'Escape') { e.preventDefault(); close(); } else if (a) { e.preventDefault(); if (free()) step(a); } else if (e.key === 'Enter' && !e.target.closest('button,a')) { if (free()) enter(); }
    else if (e.key === 'Tab') { const f = [...root.querySelectorAll('button,a')].filter(b => b.offsetParent), i = f.indexOf(D.activeElement); if (!f.length) return;
      if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } }
  });
}
function hit(x, y) { let b = null; V.list.forEach(it => { if (it.sx == null) return; const s = it.ss / 2; if (Math.abs(x - it.sx) < s && Math.abs(y - it.sy) < s && (!b || it.pos[2] > b.pos[2])) b = it; }); return b; }

function frame(now) {
  if (!V) return; const v = V, gl = v.gl; v.raf = requestAnimationFrame(frame);
  const raw = (now - (v.last || now)) / 1000, dt = Math.min(.05, raw); v.last = now;
  if (raw > 0 && raw < .5) { v.slow = mix(v.slow, raw, .06); if (++v.frames > 50 && v.slow > .027 && v.dpr > 1) { v.dpr = Math.max(1, v.dpr * .8); v.frames = 0; v.slow = .016; layout(); } }   // a slow machine gets fewer pixels
  if (still.matches) v.clock = v.closing ? 0 : END; else v.clock = clamp(v.clock + (v.closing ? -dt * 1.3 : dt), 0, END);
  if (v.closing && v.clock <= 0) { kill(true); return; }
  if (v.hold != null) v.clock = v.hold;                                 // tests: freeze the opening at one moment
  const k = v.clock, hp = ss((k - .1) / 1.8), rest = k >= END;
  v.root.classList.toggle('ready', k > 2.05 && !v.closing);
  const sp = mix(1, 2.2, Math.sin(Math.PI * clamp(k / END))) + Math.min(3, Math.abs(v.want - v.rot) * 2);
  if (!still.matches) v.t += dt * sp;
  const r0 = v.rot; v.rot = still.matches ? v.want : mix(v.rot, v.want, 1 - Math.exp(-dt * (v.held ? 14 : 5.2)));
  const spin = dt ? (v.rot - r0) / dt : 0; v.bend = mix(v.bend || 0, clamp(spin * .16, -.5, .5), .18);
  v.px = mix(v.px, still.matches ? 0 : v.mx, .05); v.py = mix(v.py, still.matches ? 0 : v.my, .05);

  // the vortex, on its way between its tile and the middle of the orbit
  const ts = v.tile.s, tv = tileView(ts), m = v.main, H = [0, 1, 2].map(i => mix([v.tile.x, v.tile.y, 0][i], m.H[i], hp)), R = Math.exp(mix(Math.log(tv.R), Math.log(m.R), hp));
  const ta = mix(.8, .4, hp) + v.py * .16 * hp, ra = mix(-.3, -.16, hp) - v.px * .1 * hp, M = tilt(ta, ra);
  const view = { D: v.D, H, R, out: mix(tv.out, m.out, hp), M, n: Math.round(mix(tv.n, m.n, hp)), px: mix(tv.px, (v.wide ? .0072 : .0044) * v.h, hp), t: v.t };
  if (now - (v.ct || 0) > 400) { v.C = colours(); v.ct = now; }
  const C = v.C;
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

  // the page gives way to the ground by cells, outwards from the tile
  const c = v.K, far = Math.hypot(v.w / 2 + Math.abs(v.tile.x), v.h / 2 + Math.abs(v.tile.y));
  gl.useProgram(c.p); gl.bindVertexArray(v.eng.none);
  gl.uniform2f(c.u.uPix, v.cv.width, v.cv.height); gl.uniform1f(c.u.uCell, Math.ceil(v.w / (v.w < 900 ? 14 : 28)) * v.dpr); gl.uniform1f(c.u.uK, k / 1.15 * 1.07);
  gl.uniform1f(c.u.uFar, far * v.dpr); gl.uniform2f(c.u.uO, (v.w / 2 + v.tile.x) * v.dpr, (v.h / 2 - v.tile.y) * v.dpr); gl.uniform3fv(c.u.cGround, C.ground); gl.uniform3fv(c.u.cAcc, C.acc);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  v.eng.draw(view, C);

  // the work planes
  const u = v.P.u; gl.useProgram(v.P.p); gl.bindVertexArray(v.vao); v.eng.lens(u, view);
  gl.uniform2f(u.uTile, v.tile.x, v.tile.y); gl.uniform1f(u.uT, v.t); gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uVid, 1);
  gl.uniform3fv(u.cGround, C.ground); gl.uniform3fv(u.cLine, C.line); gl.uniform3fv(u.cAcc, C.acc); gl.uniform3fv(u.cTile, C.tile);
  const Mr = tilt((v.wide ? .36 : .3) + v.py * .1, -.1 - v.px * .06);
  v.items.forEach((it, i) => {
    it.g = still.matches ? (it.in ? 0 : 1) : clamp(it.g + (it.in ? -dt : dt) / 1.05);
    if (it.g >= 1 || !it.tex) { it.sx = null; return; }
    if (it.in) it.base = still.matches ? it.to : mix(it.base, it.to, 1 - Math.exp(-dt * 4));
    const th = wrap(it.base - v.rot), st = v.step || 1, w = ss(1 - Math.abs(th) / Math.min(st, 1.1)), a = v.ring.a - th * -1;
    const o = apply(Mr, Math.sin(a) * v.ring.r, Math.sin(v.t * .5 + i * 2.1) * v.h * .012, Math.cos(a) * v.ring.r), q = [0, 1, 2].map(n => mix(m.H[n] + o[n], v.focusAt[n], w));
    q[2] += Math.sin(Math.PI * w) * 40; q[1] += Math.sin(v.t * .7) * 3 * w;
    const s = mix(v.ring.s, v.F, w), yaw = mix(Math.sin(a) * -.62, (v.wide ? .2 : 0) + v.px * .3, w), pit = mix(-.1, v.py * .2, w), rol = mix(-Math.sin(a) * .14 - .05, 0, w);
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pit), sp2 = Math.sin(pit), cr = Math.cos(rol), sr = Math.sin(rol);
    const X = [cy * cr + sy * sp2 * sr, cp * sr, -sy * cr + cy * sp2 * sr], Y = [-cy * sr + sy * sp2 * cr, cp * cr, sy * sr + cy * sp2 * cr], Z = [sy * cp, -sp2, cy * cp];
    it.pos = q; const sl = v.slots[it.p.id], pr = it.in && sl ? clamp((k - .12 - it.delay) / (END - .95)) : 1, per = v.D / (v.D - q[2]);
    it.sx = v.w / 2 + q[0] * per; it.sy = v.h / 2 - q[1] * per; it.ss = s * per; if (it.g > .2 || q[2] < H[2] && Math.hypot(q[0] * per - H[0] * v.D / (v.D - H[2]), q[1] * per - H[1] * v.D / (v.D - H[2])) < R) it.sx = null;
    gl.uniform4f(u.uA, sl ? sl.x : 0, sl ? sl.y : 0, 0, sl ? sl.s : s); gl.uniform3fv(u.uB, q); gl.uniformMatrix3fv(u.uBm, false, [...X, ...Y, ...Z].map(n => n * s));
    gl.uniform1f(u.uP, pr); gl.uniform1f(u.uG, it.g); gl.uniform1f(u.uBend, v.bend * (1 - w * .5) + (1 - w) * .12); gl.uniform1f(u.uTurn, 1);
    gl.uniform1f(u.uFog, clamp((-q[2] - v.h * .45) / (v.h * 2.1), 0, .5) * ss(pr * 2 - 1)); gl.uniform1f(u.uSize, mix(sl ? sl.s : s, it.ss, pr)); gl.uniform1f(u.uFocus, rest && w > .985 && it === v.cur ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, it.tex.id); gl.uniform1f(u.uHas, it.tex.ok ? 1 : 0);
    let vid = 0;
    if (it === v.cur && rest && !v.going) {
      if (w > .97 && now - v.since > 650) startClip(it);
      const f = it.v; if (f && f.readyState >= 2 && !f.seeking && f.videoWidth) {
        it.vk = Math.min(1.1, (it.vk || 0) + dt * 1.6); vid = it.vk; gl.activeTexture(gl.TEXTURE1); v.vt = v.vt || gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, v.vt);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const r = f.videoWidth / f.videoHeight; gl.uniform2f(u.uVs, r > 1 ? 1 / r : 1, r > 1 ? 1 : r);
      }
    }
    gl.uniform1f(u.uV, vid); gl.uniform1f(u.uImg, 1); gl.drawElements(gl.TRIANGLES, N * N * 6, gl.UNSIGNED_SHORT, 0);
    if (q[2] < H[2] || pr < 1 || it.g > 0) { gl.uniform1f(u.uImg, -1); gl.drawElements(gl.TRIANGLES, N * N * 6, gl.UNSIGNED_SHORT, 0); }
  });
  gl.bindVertexArray(null);
}

function close(now) {
  if (!V || V.closing || V.going) return;
  if (!now && history.state && history.state.vx) { V.closing = true; history.back(); } else V.closing = true;    // the browser's Back button closes it too
  stopClip(V.cur); V.root.classList.remove('ready'); T.box.scrollIntoView({ block: 'nearest', behavior: 'instant' }); measure();
  V.list.forEach(it => { it.base = it.to; });
}
function kill(back) {
  if (!V) return; const v = V; V = null; cancelAnimationFrame(v.raf); stopClip(v.cur); v.inert.forEach(c => { c.inert = false; });
  const ul = D.getElementById('tiles'); ul.classList.remove('vx-on'); ul.querySelectorAll('.fill').forEach(f => { f.style.transition = ''; });
  T.t = v.t; T.sp = 2; drawTile(); v.root.remove(); const x = v.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext();
  if (back === true) { const b = T.box.closest('button'); if (b) b.focus({ preventScroll: true }); } T.want = 1; wake();
}
addEventListener('resize', () => { if (V) { layout(); measure(); } });
let lastId = null;
addEventListener('popstate', e => { const vx = e.state && e.state.vx; if (V && !vx && !V.going) close(true); else if (!V && vx && W.current() === 'work') open({ keep: true }); });
D.addEventListener('viewchange', () => {                              // a project was opened from the orbit: Back returns to the orbit, on the same plane
  if (V) { lastId = V.cur && V.cur.p.id; kill(); }
  else if (W.current() === 'work' && history.state && history.state.vx) { const at = lastId; setTimeout(() => { if (!V && W.current() === 'work') open({ keep: true, at: at || LIST()[0].id }); }, 0); }
});
window.WorkVortex = { tile, open, close, get state() { return V; } };
if (W.current() === 'work') W.render();
})();
