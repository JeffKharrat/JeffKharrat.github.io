/* Kanji Archive · port-side observation deck (window side), reached through a wing's vault seal.
   KoyoWindow.create(renderer, opts) builds it on the archive's renderer; build() paints the skyline (slow, ~1 s) and resolves when ready.
   Interior: 3D, the archive's camera and print pass, per-bay variation. Outside: motion design, not 3D. Flat painted cards at three
   depths scroll past at one ground speed, so perspective alone gives the parallax; behind them a shader card draws the moon's curved
   limb seen from high up. Towers are painted in the style of the Industrial planet on Jeff's About page. */
(function () {
'use strict';
function create(renderer, opts = {}) {
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const reduce = !!opts.reduce;
const LITE = innerWidth < 760 || (navigator.deviceMemory && navigator.deviceMemory <= 4);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x06070a);
const cam = new THREE.PerspectiveCamera(38, 1, .1, 9000);
const rnd = seed => { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
const F = '"Helvetica Neue", Helvetica, Arial, sans-serif', JP = '"Noto Sans JP", sans-serif';

/* the Industrial planet's palette (js/about-gen.js COL) */
const COL = { light: '#C9CDD6', mid: '#5A606C', dark: '#2F333C', bone: '#E7E7E2', slate: '#3A3F4A', steel: '#8A909C', ink: '#E9EBF0', deep: '#22252C', panel: '#16191F', sign: '#F3EEDF', paint: '#14161B' };
const WORDS = ['営業中', '立入禁止', '非常口', '高圧注意', '出口', '駐車場', '東口', '喫茶', '電気', '薬', '湯', '安全第一', '整備中', '回送', '第二工場', '小道具', '組立', '出荷口', '資材置場', '研究棟', '図書館', '実験室'];
const ACC = ['#FF3300', '#CCFF00', '#00F0FF'];

/* ---------- light ---------- */
const sunDir = new THREE.Vector3(-0.42, 0.36, -1).normalize();
const sun = new THREE.DirectionalLight(0xfff0dc, 1.9);
const sunTarget = new THREE.Object3D(); sunTarget.position.set(0, 0, 0); scene.add(sunTarget); sun.target = sunTarget;
sun.castShadow = true; const ms = Math.min(4096, renderer.capabilities.maxTextureSize); sun.shadow.mapSize.set(ms, ms);
Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 120 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun);
scene.add(new THREE.HemisphereLight(0x8d97ab, 0x15171b, 0.55));

/* ---------- outside: painted cards ---------- */
function canvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); draw(g, w, h); const t = new THREE.CanvasTexture(cv); t.anisotropy = 4; return t; }
const OCC = { value: 0 }, TIME = { value: 0 };
const cardVS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
const cardFS = `uniform sampler2D map; uniform float uOff, uOcc, uRep; varying vec2 vUv;
  void main(){ vec4 c = texture2D(map, vec2(vUv.x * uRep + uOff, vUv.y)); if (c.a < .5) discard; gl_FragColor = uOcc > .5 ? vec4(0., 0., 0., 1.) : vec4(c.rgb, 1.); }`;
const cards = [];
function card(tex, wM, hM, z, yC, rep) {
  tex.wrapS = THREE.RepeatWrapping; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const U = { map: { value: tex }, uOff: { value: 0 }, uOcc: OCC, uRep: { value: rep } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wM * rep, hM), new THREE.ShaderMaterial({ uniforms: U, vertexShader: cardVS, fragmentShader: cardFS }));
  m.position.set(0, yC, z); scene.add(m); cards.push({ m, U, wM }); return m; }

/* one skyscraper, flat-painted: a lit front, a shaded side, the cell grid, recessed windows, bone ledges, setbacks, fins, roof kit, signs */
function tower(g, R, x, base, w, h, px, o) {
  const cell = 3 * px, side = Math.max(2, Math.round(w * (o.side || .16)));
  const levels = 1 + (R() * 3 | 0); let y = base, ww = w, xx = x;
  const alb = o.pal[R() * o.pal.length | 0], win = o.allWin || R() < .75;
  for (let L = 0; L < levels && y > base - h; L++) {
    const lh = L === levels - 1 ? (y - (base - h)) : Math.max(cell * 4, (h / levels) * (.7 + R() * .6));
    const top = Math.max(base - h, y - lh);
    g.fillStyle = alb; g.fillRect(xx, top, ww - side, y - top);
    g.fillStyle = shade(alb, .55); g.fillRect(xx + ww - side, top, side, y - top);
    if (o.detail > 0) {
      // the cell grid
      g.fillStyle = shade(alb, .82);
      for (let gx = xx + cell; gx < xx + ww - side; gx += cell) g.fillRect(gx, top, Math.max(1, px * .12), y - top);
      for (let gy = y - cell; gy > top; gy -= cell) g.fillRect(xx, gy, ww - side, Math.max(1, px * .12));
      // storey bands every five cells
      g.fillStyle = shade(alb, .7);
      for (let gy = y - cell * 5; gy > top; gy -= cell * 5) g.fillRect(xx, gy, ww - side, cell * .35);
      // windows: a recessed opening per cell, some lit
      if (win) for (let gy = y - cell; gy >= top; gy -= cell) for (let gx = xx; gx + cell <= xx + ww - side + 1; gx += cell) {
        if (R() < .12) continue;
        const ox = gx + cell * .2, oy = gy + cell * .26, ow = cell * .6, oh = cell * .6;
        g.fillStyle = shade(alb, .35); g.fillRect(ox, oy, ow, oh);
        const r = R(); g.fillStyle = r < .1 ? COL.ink : r < .2 ? '#9AA1B0' : r < .205 ? ACC[R() * 3 | 0] : COL.panel;
        g.fillRect(ox + ow * .14, oy + oh * .12, ow * .86, oh * .88);
      }
      if (o.detail > 1 && R() < .4) { g.fillStyle = COL.bone; const n = 2 + (R() * 3 | 0); for (let f = 0; f < n; f++) g.fillRect(xx + (ww - side) * (f + .5) / n - px * .3, top + cell, px * .6, y - top - cell * 2); }   // fins
      if (o.detail > 1 && R() < .3) { g.fillStyle = COL.mid; g.fillRect(xx + ww - side - px * 1.4, top, px * 1.2, y - top); }   // a pipe down the wall
    }
    g.fillStyle = COL.bone; g.fillRect(xx - px * .6, top - px * .5, ww + px * 1.2, px * 1.2);   // the ledge
    y = top; const cut = Math.round(ww * (.12 + R() * .2)); xx += cut * (R() < .5 ? 1 : .5); ww -= cut;
  }
  // roof kit
  if (o.detail > 0) {
    const n = 1 + (R() * 3 | 0);
    for (let i = 0; i < n; i++) { const k = R(), rx = xx + R() * (ww * .7), rw = ww * (.1 + R() * .2);
      if (k < .4) { g.fillStyle = COL.dark; g.fillRect(rx, y - cell * (1 + R() * 2), rw, cell * 3); }
      else if (k < .7) { g.fillStyle = COL.bone; g.beginPath(); g.ellipse(rx + rw / 2, y - rw * .45, rw / 2, rw * .45, 0, Math.PI, 0); g.lineTo(rx + rw, y); g.lineTo(rx, y); g.fill(); }
      else { const mh = cell * (3 + R() * 6); g.fillStyle = COL.bone; g.fillRect(rx, y - mh, px * .5, mh); g.fillStyle = R() < .5 ? COL.ink : ACC[0]; g.fillRect(rx - px * .4, y - mh - px, px * 1.3, px * 1.1); } }
  }
  // signs: a vertical blade with a word, or a painted plate
  if (o.signs && R() < .55) {
    const word = WORDS[R() * WORDS.length | 0], lit = R() < .6, fs = Math.max(10, cell * (.7 + R() * .5));
    const sx = x + (R() < .5 ? -fs * 1.3 : w - side * .5), sy = base - h * (.25 + R() * .5), sh = fs * 1.15 * word.length + fs * .5;
    g.fillStyle = lit ? COL.sign : COL.paint; g.fillRect(sx, sy, fs * 1.3, sh);
    g.fillStyle = lit ? (R() < .3 ? ACC[0] : COL.deep) : COL.bone; g.font = `700 ${fs}px ${JP}`; g.textAlign = 'center'; g.textBaseline = 'top';
    for (let i = 0; i < word.length; i++) g.fillText(word[i], sx + fs * .65, sy + fs * .25 + i * fs * 1.15);
    g.fillStyle = COL.mid; g.fillRect(sx + fs * .5, sy + sh, fs * .3, fs);
  }
  if (o.signs && R() < .3) {    // a sector numeral painted big on the side, Marathon-style
    g.fillStyle = R() < .5 ? COL.bone : ACC[R() * 3 | 0]; g.font = `800 ${cell * 3}px ${F}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText(String(1 + (R() * 98 | 0)).padStart(2, '0'), x + cell * .4, base - h * (.1 + R() * .3));
  }
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16), r = (n >> 16) * k, gg = ((n >> 8) & 255) * k, b = (n & 255) * k; return `rgb(${r | 0},${gg | 0},${b | 0})`; }
function layer(W, H, o) {
  return canvasTex(W, H, (g) => {
    const R = rnd(o.seed); let x = R() * 40;
    while (true) {
      const w = (o.w[0] + R() * (o.w[1] - o.w[0])) * o.px; if (x + w > W - 20) break;
      const h = H * (o.h[0] + R() * (o.h[1] - o.h[0]));
      tower(g, R, x, H + 2, w, h, o.px, o);
      if (o.bridge && R() < .25) { const by = H - h * (.3 + R() * .4); g.fillStyle = COL.deep; g.fillRect(x + w, by, o.px * 30, o.px * 2.4); g.fillStyle = COL.bone; g.fillRect(x + w, by - o.px * .4, o.px * 30, o.px * .5); }   // skybridge
      x += w + (o.gap[0] + R() * (o.gap[1] - o.gap[0])) * o.px;
    }
    if (o.haze) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = o.haze; g.fillRect(0, 0, W, H); }
  });
}

/* the moon from high up: a shader card. Below the limb, the city's grid and lights in perspective; on the limb, the far skyline */
const LIMB = { R: 4200, yH: -82, z: -2000 };
const limbU = { uOcc: OCC, uTime: TIME, uR: { value: LIMB.R }, uC: { value: new THREE.Vector2(0, LIMB.yH - LIMB.R) }, uSpin: { value: 0 } };
const limb = new THREE.Mesh(new THREE.PlaneGeometry(9000, 2600), new THREE.ShaderMaterial({ uniforms: limbU, transparent: true, depthWrite: false,
  vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform float uOcc, uTime, uR, uSpin; uniform vec2 uC; varying vec2 vP;
  float h1(float x){ return fract(sin(x * 127.1) * 43758.5453); }
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main(){
    vec2 d = vP - uC; float r = length(d), a = atan(d.x, d.y) + uSpin, k = uR - r;
    vec3 col; float al = 1.;
    if (k > 0.) {                                            // the ground, seen from altitude
      float dep = log(1. + k / 5.) * 9.;                     // rows crowd toward the limb
      vec2 g = vec2(a * uR / 26., dep);
      vec2 f = fract(g), id = floor(g); float fw = fwidth(g.x) + fwidth(g.y);
      float line = 1. - smoothstep(0., fw * 1.5 + .02, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)));
      float blk = h2(id); vec3 base = mix(vec3(.05, .055, .07), vec3(.11, .12, .145), step(.6, blk));
      vec2 sub = fract(g * 4.), sid = floor(g * 4.);
      float lit = step(.93, h2(sid + 7.)) * step(.25, sub.x) * step(sub.x, .75) * step(.25, sub.y) * step(sub.y, .75);
      float tw = step(.5, h2(sid + floor(uTime * .3 + h2(sid) * 9.)));
      col = base + vec3(.16, .17, .2) * line * .55 + mix(vec3(.6, .63, .7), vec3(1., .2, 0.), step(.97, h2(sid + 3.))) * lit * (.4 + .6 * tw) * smoothstep(0., 30., k);
      col = mix(col, vec3(.16, .18, .22), exp(-k / 26.));    // haze along the limb
    } else {                                                 // the far skyline standing on the limb, then the thin atmosphere
      float up = -k, ci = floor(a * uR / 9.), cl = h1(floor(ci / 7.)), hh = (h1(ci) * .7 + .3) * (8. + 70. * cl * cl);
      if (up < hh) { col = vec3(.12, .135, .165); vec2 w = fract(vec2(a * uR / 2.2, up / 2.6)); col += vec3(.35, .37, .42) * step(.86, h2(floor(vec2(a * uR / 2.2, up / 2.6)))) * step(.3, w.x) * step(.4, w.y); }
      else { col = vec3(.2, .23, .29); al = exp(-(up - 0.) / 50.) * .85; }
    }
    if (uOcc > .5) { if (al < .5) discard; gl_FragColor = vec4(0., 0., 0., 1.); return; }
    gl_FragColor = vec4(col, al);
  }`, extensions: { derivatives: true } }));
limb.position.set(0, 0, LIMB.z); scene.add(limb);

/* sky: stars and the host body */
const sky = new THREE.Mesh(new THREE.SphereGeometry(8000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: 'varying vec3 vP; void main(){ vec3 c = mix(vec3(.07,.08,.1), vec3(.02,.024,.03), smoothstep(-.05, .3, vP.y)); gl_FragColor = vec4(c, 1.); }' }));
scene.add(sky);
const stars = (() => { const n = 900, p = new Float32Array(n * 3), r = rnd(7);
  for (let i = 0; i < n; i++) { const a = r() * 6.283, y = .03 + r() * .9, c = Math.sqrt(1 - y * y); p.set([Math.cos(a) * c * 7500, y * 7500, Math.sin(a) * c * 7500], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); return new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9aa3b5, size: 1.6, sizeAttenuation: false })); })();
scene.add(stars);
const host = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(1024, 1024, (g, w) => {
  const c = w / 2, r = 400; g.save(); g.beginPath(); g.arc(c, c, r, 0, 7); g.clip(); g.fillStyle = '#121419'; g.fillRect(0, 0, w, w);
  [[330, 3], [372, 10], [430, 2], [470, 18], [540, 4], [602, 9], [680, 2]].forEach(([y, t]) => { g.fillStyle = '#191c22'; g.fillRect(0, y, w, t); });
  const gr = g.createRadialGradient(c + 150, c - 120, r * .6, c + 150, c - 120, r * 1.25); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(210,220,235,.28)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); g.restore();
  g.strokeStyle = '#CCFF00'; g.lineWidth = 3; g.beginPath(); [[c, 40, c, 100], [c, w - 100, c, w - 40], [40, c, 100, c], [w - 100, c, w - 40, c]].forEach(([a, b, d, e]) => { g.moveTo(a, b); g.lineTo(d, e); }); g.stroke();
  g.font = `700 24px ${F}`; g.fillStyle = '#CCFF00'; g.fillText('HOST BODY // 0.41 AU', c + 190, c + 340); }) }));
host.position.set(-2400, 1100, -7000); scene.add(host);

/* ---------- interior ---------- */
const IN = new THREE.Group(); scene.add(IN);
const STEP = 3.2, WW = 2.4, WH = 3.0, WY = .85, CH = .38, HALL = 48, BAYX = [];
// 29 bays, ~96 m. The original nine (4A-4I) stay in the middle; c = bay index relative to 4A, so sector = 4 + floor(c / 9)
for (let x = -44.8; x <= 44.8 + 1e-6; x += STEP) BAYX.push(x);
const C0 = BAYX.findIndex(x => Math.abs(x + 12.8) < 1e-6), mod = (a, n) => ((a % n) + n) % n, secOf = c => 4 + Math.floor(c / 9);
const lam = c => new THREE.MeshLambertMaterial({ color: c }), basic = c => new THREE.MeshBasicMaterial({ color: c });
const M = { wall: lam(0x2c3038), wall2: lam(0x262a31), ink: lam(0x0b0b0c), steel: lam(0x4a505b), floor: lam(0x2a2c31), dark: lam(0x17191d), verm: lam(0xd42a00), acid: basic(0xCCFF00), white: basic(0xF2F2F2), cyan: basic(0x00F0FF) };
const octa = (cx, y, w, h, c, path) => { const p = path || new THREE.Shape(), x = cx - w / 2;
  p.moveTo(x + c, y); p.lineTo(x + w - c, y); p.lineTo(x + w, y + c); p.lineTo(x + w, y + h - c); p.lineTo(x + w - c, y + h); p.lineTo(x + c, y + h); p.lineTo(x, y + h - c); p.lineTo(x, y + c); p.lineTo(x + c, y); return p; };
const ext = (s, d) => new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 1 });
const add = (o, cast = true, recv = true) => { o.castShadow = cast; o.receiveShadow = recv; IN.add(o); return o; };
const box = (w, h, d, m, x, y, z, cast = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); return add(o, cast); };
const cylX = (r, len, m, x, y, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), m); o.rotation.z = Math.PI / 2; o.position.set(x, y, z); return add(o); };
const cylY = (r, len, m, x, y, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), m); o.position.set(x, y, z); return add(o); };
const wallS = new THREE.Shape(); wallS.moveTo(-HALL, -.2); wallS.lineTo(HALL, -.2); wallS.lineTo(HALL, 4.9); wallS.lineTo(-HALL, 4.9); wallS.lineTo(-HALL, -.2);
BAYX.forEach(x => wallS.holes.push(octa(x, WY, WW, WH, CH, new THREE.Path())));
add(new THREE.Mesh(ext(wallS, .35), M.wall)).position.z = -.35;
BAYX.forEach(x => { const s = octa(x, WY - .17, WW + .34, WH + .34, CH + .14); s.holes.push(octa(x, WY, WW, WH, CH, new THREE.Path()));
  add(new THREE.Mesh(ext(s, .58), M.ink)).position.z = -.46;
  const s2 = octa(x, WY + .05, WW - .1, WH - .1, CH - .03); s2.holes.push(octa(x, WY + .075, WW - .15, WH - .15, CH - .045, new THREE.Path()));
  const lip = new THREE.Mesh(ext(s2, .02), basic(0x3a3e46)); lip.position.z = -.3; IN.add(lip); });
box(HALL * 2, .2, 14, M.floor, 0, -.1, 6.65); box(HALL * 2, .4, 14, lam(0x08090a), 0, 4.8, 6.65);
box(HALL * 2, .5, .14, M.ink, 0, .25, .07);
box(.4, 5, 14, M.ink, -HALL, 2.4, 6.65); box(.4, 5, 14, M.ink, HALL, 2.4, 6.65);
/* services along the ceiling line: a cable tray, two pipes on brackets, a light strip in segments (one dead, one flickering) */
box(HALL * 2, .06, .5, M.dark, 0, 4.52, 2.3); for (let x = -HALL + .2; x < HALL; x += .45) box(.04, .1, .5, M.steel, x, 4.55, 2.3, false);
cylX(.06, HALL * 2, M.steel, 0, 4.53, .14); cylX(.04, HALL * 2, lam(0x6a3a22), 0, 4.54, .32);
const BR = rnd(4);
for (let x = -HALL + .8; x < HALL; x += 1.6) if (BR() > .15) box(.06, .1, .45, M.ink, x, 4.55, .24, false);
const strips = []; for (let i = -15; i < 15; i++) { const s = box(3, .07, .26, M.white, i * 3.2 + 1.6, 4.57, 1.1, false); s.material = M.white.clone(); strips.push(s); }
// a few dead tubes and one flickering one, never on a beat (index 12 / 16 = the old dead and flickering ones in the middle)
const DEAD = new Set([3, 12, 23, 27]); DEAD.forEach(i => strips[i].material.color.setHex(0x222222)); const flick = strips[16], FLK = 16;
/* the handrail, on brackets at each pier */
cylX(.03, HALL * 2, lam(0x8a909c), 0, 1.02, .3);
const decal = (w, h, tex, x, y, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); o.position.set(x, y, z); IN.add(o); return o; };
const chevTex = col => { const t = canvasTex(256, 64, g => { g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, 256, 64); g.fillStyle = col;
  for (let x = -64; x < 256; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x + 64, 32); g.lineTo(x + 32, 64); g.lineTo(x, 64); g.lineTo(x + 32, 32); g.fill(); } }); t.wrapS = THREE.RepeatWrapping; return t; };
const PK = rnd(31), pick = a => a[Math.floor(PK() * a.length)];
function barcode(g, x, y, h) { let bx = x; for (let i = 0; i < 30; i++) { const w = pick([2, 2, 4, 6]); g.fillRect(bx, y, w, h); bx += w + pick([2, 4]); } }
/* each pier gets its own kit, so no two bays read the same */
const PIERK = ['poster', 'fire', 'rib', 'shrine', 'vend', 'term', 'coat', 'rib'];
/* a painted plank; wall art never paints over the glass: the window openings are cut out of its canvas */
function plank(w, h, draw, x, y, z, res = 360, lit = false) {
  const tex = canvasTex(Math.round(res * w), Math.round(res * h), (g, cw, ch) => { draw(g, cw, ch); if (z > .01) return;
    g.globalCompositeOperation = 'destination-out'; g.beginPath();
    BAYX.forEach(bx => { const p = octa(bx, WY - .17, WW + .34, WH + .34, CH + .14).getPoints(); p.forEach((q, n) => { const u = (q.x - (x - w / 2)) / w * cw, v = ((y + h / 2) - q.y) / h * ch; n ? g.lineTo(u, v) : g.moveTo(u, v); }); g.closePath(); });
    g.fill(); g.globalCompositeOperation = 'source-over'; });
  if (!lit) return decal(w, h, tex, x, y, z);
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, transparent: true })); o.position.set(x, y, z); o.receiveShadow = true; IN.add(o); return o;
}
function pier(i, x) {
  const c = i - C0, sec = secOf(c), R = rnd(100 + c * 13);
  // the middle sector keeps its hand-placed kits; the others rotate them, sparser, with a heavy bulkhead at each sector seam
  let k = sec === 4 ? (PIERK[c] || 'blank') : PIERK[(mod(c, 8) + sec * 3) % 8];
  if (mod(c, 9) === 8) k = 'bulk'; else if (sec !== 4 && R() < .3) k = 'blank';
  box(.08, .1, .3, M.ink, x, 1.02, .15, false);                                      // handrail bracket
  if (k === 'bulk') {                                                               // a sector seam: a heavy frame across wall, ceiling and floor
    box(.9, 4.9, .55, M.ink, x, 2.35, .28); box(.94, .5, 13.5, lam(0x111215), x, 4.42, 6.8); box(.96, .08, .6, M.verm, x, 3.9, .3, false);
    const hz = decal(13.5, .9, chevTex('#FF3300'), x, .006, 6.8); hz.rotation.x = -Math.PI / 2; hz.rotation.z = Math.PI / 2; hz.material.map.repeat.set(13.5 / .9 / 4, 1);
    const a = String(sec).padStart(2, '0'), b = String(sec + 1).padStart(2, '0');
    plank(.5, 2.2, (g, w, h) => { g.fillStyle = '#EAEAEA'; g.font = `800 ${w * .62}px ${F}`; g.fillText(a, w * .08, h * .2); g.fillStyle = '#FF3300'; g.fillRect(w * .08, h * .26, w * .7, h * .012);
      g.save(); g.translate(w * .3, h * .33); g.rotate(Math.PI / 2); g.fillStyle = '#8b9099'; g.font = `700 ${w * .16}px ${F}`; g.fillText(`SECTOR ${a} // ${b} SEAM`, 0, 0); g.restore();
      g.fillStyle = '#EAEAEA'; g.font = `800 ${w * .62}px ${F}`; g.fillText(b, w * .08, h * .97); }, x, 2.3, .556, 300);
    return;
  }
  if (k === 'rib') {                                                                 // a structural rib breaks the rhythm
    box(.62, 4.7, .42, M.ink, x, 2.35, .21); box(.66, .12, .46, lam(0x1c1e22), x, 4.1, .23);
    plank(.4, 1.2, (g, w, h) => { g.fillStyle = '#5a606c'; g.font = `800 ${w * .55}px ${F}`; g.save(); g.translate(w * .72, h * .05); g.rotate(Math.PI / 2); g.fillText('R-' + String(i).padStart(2, '0'), 0, 0); g.restore(); }, x, 2.9, .425);
  } else if (k === 'fire') {
    box(.42, .6, .14, M.verm, x, 1.6, .07);
    decal(.36, .5, canvasTex(144, 200, g => { g.fillStyle = '#EAEAEA'; g.font = `700 40px ${JP}`; g.fillText('消', 10, 52); g.fillText('火', 10, 102); g.fillText('器', 10, 152); g.font = `800 22px ${F}`; g.fillText('F-0' + (i % 9), 70, 186); }), x, 1.6, .142);
  } else if (k === 'term') {
    box(.44, .7, .1, M.dark, x, 2.0, .05);
    decal(.36, .4, canvasTex(144, 160, g => { g.fillStyle = '#05080a'; g.fillRect(0, 0, 144, 160); g.fillStyle = '#00F0FF'; g.font = `700 13px ${F}`;
      ['LINE 04 // OK', 'P ' + (R() * 99 | 0) + ' kPa', 'LAP ' + (400 + (R() * 99 | 0)), 'HULL ' + (90 + (R() * 9 | 0)) + '%'].forEach((s, j) => g.fillText(s, 10, 26 + j * 30)); }), x, 2.08, .102);
  } else if (k === 'poster') {                                                       // company propaganda, Swiss grid
    plank(.46, .72, (g, w, h) => { g.fillStyle = '#E4E4E0'; g.fillRect(0, 0, w, h); g.fillStyle = '#0a0a0a'; g.fillRect(0, h * .62, w, h * .38);
      g.font = `800 ${w * .2}px ${F}`; g.fillText('WE', w * .06, h * .2); g.fillText('KEEP', w * .06, h * .33); g.fillText('WHAT', w * .06, h * .46); g.fillText('YOU', w * .06, h * .59);
      g.fillStyle = '#FF3300'; g.fillRect(w * .72, h * .06, w * .2, w * .2); g.fillStyle = '#E4E4E0'; g.font = `800 ${w * .2}px ${F}`; g.fillText('KNOW', w * .06, h * .76);
      g.font = `700 ${w * .07}px ${JP}`; g.fillText('記憶は財産です', w * .06, h * .87); g.font = `500 ${w * .05}px ${F}`; g.fillText('FRUTIGER INDUSTRIES // ARCHIVAL DIV.', w * .06, h * .95); }, x, 2.1, .006);
  } else if (k === 'shrine') {                                                       // a small kamidana someone keeps
    box(.62, .04, .26, lam(0x8a7a62), x, 3.25, .13); box(.03, .14, .2, M.ink, x - .26, 3.17, .1, false); box(.03, .14, .2, M.ink, x + .26, 3.17, .1, false);
    box(.26, .22, .14, lam(0xb8a58a), x, 3.38, .1); box(.34, .04, .2, lam(0x5a4a3a), x, 3.51, .1, false);
    box(.06, .08, .06, M.white, x - .2, 3.31, .16, false); box(.06, .08, .06, M.white, x + .2, 3.31, .16, false);
    plank(.36, .12, (g, w, h) => { g.fillStyle = '#F2F2F2'; for (let z = 0; z < 4; z++) { const x0 = w * (.1 + z * .22); g.beginPath(); g.moveTo(x0, 0); g.lineTo(x0 + w * .06, h * .35); g.lineTo(x0, h * .55); g.lineTo(x0 + w * .06, h); g.lineTo(x0 + w * .1, h); g.lineTo(x0 + w * .04, h * .55); g.lineTo(x0 + w * .1, h * .35); g.lineTo(x0 + w * .04, 0); g.fill(); } }, x, 3.17, .27);
    leaves(x - .2, 3.32, .16, .14, 3); leaves(x + .2, 3.32, .16, .14, 3);
  } else if (k === 'vend') {                                                         // a drinks machine, lit
    box(.92, 1.95, .55, lam(0x1a1c21), x, .975, .4); box(.94, .08, .57, M.ink, x, 1.97, .4, false);
    plank(.78, 1.2, (g, w, h) => { g.fillStyle = '#0d1014'; g.fillRect(0, 0, w, h); const cols = ['#E9EBF0', '#00F0FF', '#FF3300', '#CCFF00', '#8A909C'];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) { const bx = w * (.06 + c * .18), by = h * (.05 + r * .23); g.fillStyle = '#20242b'; g.fillRect(bx, by, w * .15, h * .19);
        g.fillStyle = cols[(r * 5 + c * 3) % 5]; g.fillRect(bx + w * .04, by + h * .03, w * .07, h * .12); g.fillStyle = '#E9EBF0'; g.fillRect(bx + w * .02, by + h * .165, w * .11, h * .012); }
      g.fillStyle = '#E9EBF0'; g.font = `800 ${w * .07}px ${F}`; g.fillText('DRINKS // 飲料', w * .06, h * .985); }, x - .03, 1.25, .677).material.color.setScalar(1.1);
    box(.1, .26, .02, M.dark, x + .38, 1.25, .68, false); box(.5, .12, .03, M.ink, x - .03, .35, .68, false);
  } else if (k === 'coat') {                                                         // a jacket left on a hook
    box(.04, .04, .12, M.steel, x, 2.62, .08, false);
    const j = box(.36, .62, .07, lam(0x3d4236), x, 2.28, .16); j.rotation.z = .04; box(.12, .1, .09, lam(0x2e322a), x, 2.6, .15, false);
    box(.08, .5, .06, lam(0x34382e), x - .2, 2.2, .17, false); box(.06, .06, .075, M.verm, x + .1, 2.4, .2, false);
  }
  if (k !== 'rib' && k !== 'poster' && k !== 'vend') decal(.3, 2.2, canvasTex(96, 700, g => { g.strokeStyle = '#EAEAEA'; g.lineWidth = 2; g.beginPath(); g.arc(48, 60, 18, 0, 7); g.moveTo(20, 60); g.lineTo(76, 60); g.moveTo(48, 32); g.lineTo(48, 88); g.stroke();
    g.save(); g.translate(40, 140); g.rotate(Math.PI / 2); g.fillStyle = '#8b9099'; g.font = `700 18px ${F}`; g.fillText(pick(['DO NOT DRILL', 'SEALED SEAM', 'NO MAGNETS', 'PRESSURE HULL']) + ' // ' + (1 + i) + '-' + (R() * 90 | 0), 0, 0); g.restore(); }), x, 2.6, .004);
}
/* leaves: crossed cards of a few blades */
const leafTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#3f5a3c'; for (let b = 0; b < 7; b++) { const a = -.5 + b * .16; g.save(); g.translate(w / 2, h); g.rotate(a); g.beginPath(); g.ellipse(0, -h * .45, w * .08, h * .45, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#577a50'; g.fillRect(w * .48, h * .3, 2, h * .7); });
function leaves(x, y, z, s, n) { for (let k = 0; k < n; k++) { const o = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 2), new THREE.MeshLambertMaterial({ map: leafTex, transparent: true, alphaTest: .5, side: THREE.DoubleSide })); o.position.set(x, y + s, z); o.rotation.y = k * Math.PI / n; o.castShadow = true; IN.add(o); } }
/* headers: each bay its own layout, a few with none */
const HEAD = ['full', 'none', 'tag', 'huge', 'right', 'none', 'stack', 'tag', 'full'];
function header(i, x) {
  const c = i - C0, sec = secOf(c), L = sec + 'ABCDEFGHI'[mod(c, 9)], type = HEAD[(mod(c, 9) + (sec - 4) * 4 + 18) % 9], R = rnd(700 + c);
  if (type === 'none') return;
  if (type === 'full') plank(2.4, .42, (g, w, h) => { g.fillStyle = '#EAEAEA'; g.font = `800 ${h * .83}px ${F}`; g.fillText(L, 0, h * .81);
    g.font = `700 ${h * .11}px ${F}`; g.fillText(`OBS.PORT ${String(i + 1).padStart(2, '0')}/${BAYX.length}`, w * .3, h * .33); g.font = `500 ${h * .1}px ${F}`; g.fillStyle = '#8b9099'; g.fillText('FRUTIGER IND. // SECTOR 4 // PRESSURE HULL', w * .3, h * .49);
    g.font = `700 ${h * .1}px ${JP}`; g.fillText('観測窓 · 気密等級 A', w * .3, h * .63); g.fillStyle = '#EAEAEA'; barcode(g, w * .74, h * .24, h * .4); }, x, 4.27, .004, 420);
  else if (type === 'tag') plank(.7, .26, (g, w, h) => { g.fillStyle = '#E4E4E0'; g.fillRect(0, 0, w * .42, h); g.fillStyle = '#0a0a0a'; g.font = `800 ${h * .7}px ${F}`; g.fillText(L, w * .03, h * .8);
    g.fillStyle = '#8b9099'; g.font = `700 ${h * .17}px ${F}`; g.fillText('OBS', w * .48, h * .3); g.fillText('/' + String(i + 1).padStart(2, '0'), w * .48, h * .55); g.fillText('A-CLASS', w * .48, h * .8); }, x - .85 + R() * .4, 4.2, .004, 420);
  else if (type === 'huge') plank(2.2, 1.1, (g, w, h) => { g.fillStyle = '#626874'; g.font = `800 ${h * 1.05}px ${F}`; g.fillText(L, -w * .02, h * 1.12); }, x + .3, 4.3, .003, 300, true);   // cropped by the frame and the ceiling
  else if (type === 'right') plank(2.4, .42, (g, w, h) => { g.textAlign = 'right'; g.fillStyle = '#EAEAEA'; g.font = `800 ${h * .6}px ${F}`; g.fillText(L, w, h * .7);
    g.textAlign = 'left'; barcode(g, 0, h * .3, h * .3); g.fillStyle = '#8b9099'; g.font = `500 ${h * .1}px ${F}`; g.fillText('LIMB VIEW // ALT 412 M', w * .25, h * .45); g.fillStyle = '#00F0FF'; g.fillRect(w * .25, h * .55, w * .05, h * .04); }, x, 4.27, .004, 420);
  else if (type === 'stack') plank(.3, .9, (g, w, h) => { g.fillStyle = '#EAEAEA'; g.font = `800 ${w * .62}px ${F}`; g.fillText(L[0], w * .1, h * .3); g.fillText(L[1], w * .1, h * .6);
    g.fillStyle = '#8b9099'; g.font = `700 ${w * .16}px ${JP}`; g.fillText('展望', w * .1, h * .75); g.fillText('窓', w * .1, h * .87); }, x + 1.45, 3.4, .005, 420);
}
/* uneven Marathon art: a few supergraphics, cropped by frames, never on a regular beat */
function supergraphics() {
  [2, 3, 5, 6].forEach(sec => { const ox = (sec - 4) * 9 * STEP, R = rnd(900 + sec);
    plank(3.4, 3.2, (g, w, h) => { g.fillStyle = '#626874'; g.font = `800 ${h * .95}px ${F}`; g.fillText('0' + sec, -w * .05, h * .86); }, -5.0 + ox + (R() - .5) * 3, 2.1, .002, 160, true);
    if (R() < .7) plank(.05, 2.6, (g, w, h) => { g.fillStyle = R() < .5 ? '#FF3300' : '#00F0FF'; g.fillRect(0, 0, w, h); }, 9.75 + ox - R() * 6, 2.3, .004, 200);
    plank(1.6, .5, (g, w, h) => { g.strokeStyle = '#8a909c'; g.lineWidth = 3; g.beginPath(); g.arc(w * .1, h * 1.6, h * 1.45, -1.2, -.2); g.stroke(); g.fillStyle = '#8a909c'; g.font = `700 ${h * .12}px ${F}`; g.fillText(`SECTOR 0${sec} // OBS`, w * .4, h * .3); }, -1.6 + ox + (R() - .5) * 4, .58, .004, 300, true); });
  plank(3.4, 3.2, (g, w, h) => { g.fillStyle = '#626874'; g.font = `800 ${h * .95}px ${F}`; g.fillText('04', -w * .05, h * .86); }, -5.0, 2.1, .002, 160, true);
  plank(1.3, .22, (g, w, h) => { g.fillStyle = '#E4E4E0'; g.fillRect(0, 0, w, h); g.fillStyle = '#0a0a0a'; g.font = `800 ${h * .5}px ${F}`; g.fillText('FRUTIGER // OBS', w * .04, h * .68); g.font = `700 ${h * .42}px ${JP}`; g.fillText('観測', w * .78, h * .66); }, -9.9, .6, .005, 300);
  plank(.9, .7, (g, w, h) => { g.strokeStyle = '#00F0FF'; g.lineWidth = 2; const c = [w * .22, h * .35], r = w * .1; g.beginPath(); g.arc(c[0], c[1], r, 0, 7); g.moveTo(c[0] - r * 1.8, c[1]); g.lineTo(c[0] + r * 1.8, c[1]); g.moveTo(c[0], c[1] - r * 1.8); g.lineTo(c[0], c[1] + r * 1.8); g.stroke();
    g.fillStyle = '#8b9099'; g.font = `700 ${h * .06}px ${F}`; ['SEG 04-F', 'TOL ±0.25', 'CHK 22:05', 'REF LIMB'].forEach((s, j) => g.fillText(s, w * .45, h * (.25 + j * .1))); }, 3.95, .62, .004, 300);
  plank(.7, .16, (g, w, h) => { g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, w, h); g.fillStyle = '#E4E4E0'; for (let x = -h; x < w; x += h * .7) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h * .35, h); g.lineTo(x + h * .35 + h, 0); g.lineTo(x + h, 0); g.fill(); } }, 7.3, .62, .004, 300);
  plank(.05, 2.6, (g, w, h) => { g.fillStyle = '#FF3300'; g.fillRect(0, 0, w, h); }, 9.75, 2.3, .004, 200);
  plank(.6, .6, (g, w, h) => { g.fillStyle = '#E4E4E0'; g.beginPath(); g.moveTo(0, h); g.lineTo(w, h); g.lineTo(w, 0); g.fill(); g.fillStyle = '#0a0a0a'; g.font = `800 ${h * .22}px ${F}`; g.fillText('4', w * .66, h * .9); }, 11.1, 4.12, .004, 300);
  plank(1.6, .5, (g, w, h) => { g.strokeStyle = '#8a909c'; g.lineWidth = 3; g.beginPath(); g.arc(w * .1, h * 1.6, h * 1.45, -1.2, -.2); g.stroke(); g.fillStyle = '#8a909c'; g.font = `700 ${h * .12}px ${F}`; g.fillText('R 600 // ORBIT LINE', w * .4, h * .3); }, -1.6, .58, .004, 300, true);
}
/* the things that say people live here */
let drone = null, board = null, sleeper = null, icom = null;
function life() {
  // a timetable board hung from the ceiling, scrolling
  box(.02, .5, .02, M.steel, -5.6, 4.35, 1.7, false); box(.02, .5, .02, M.steel, -4.0, 4.35, 1.7, false); box(1.7, .3, .06, M.ink, -4.8, 3.95, 1.7);
  const bt = canvasTex(2048, 64, () => {}); bt.wrapS = THREE.RepeatWrapping; board = decal(1.62, .22, bt, -4.8, 3.95, 1.731); board.material.map.repeat.set(.45, 1);
  // an intercom high on the shrine pier: a grille, a call lamp, and a dot strip that spells out what it says
  box(.34, .24, .08, M.dark, -1.6, 3.95, .04); box(.36, .03, .1, M.ink, -1.6, 4.085, .05, false);
  decal(.26, .14, canvasTex(104, 56, g => { g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, 104, 56); g.fillStyle = '#3a3e46'; for (let y = 6; y < 52; y += 7) for (let x = 6; x < 100; x += 7) g.fillRect(x, y, 4, 4); }), -1.63, 3.96, .081);
  const lamp = box(.03, .03, .02, M.acid.clone(), -1.47, 4.02, .085, false);
  const it = canvasTex(1024, 48, () => {}); it.wrapS = THREE.RepeatWrapping; const strip = decal(1.1, .09, it, -1.6, 3.74, .006); strip.material.map.repeat.set(.4, 1);
  icom = { lamp, strip, cv: it.image, tex: it, say: null, t: 0, next: 9 };
  // a passenger asleep on the bench under 4E: slumped back, head on the shoulder, breathing
  sleeper = new THREE.Group(); const coat = lam(0x30343a), skin = lam(0x8c7a6a), dk = lam(0x1a1c20);
  const sp = (geo, m, x, y, z, rx = 0, rz = 0, p = sleeper) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; };
  const torso = new THREE.Group(); torso.position.set(0, .52, .45); torso.rotation.set(-.32, 0, .06); sleeper.add(torso);
  sp(new THREE.BoxGeometry(.38, .5, .22), coat, 0, .25, 0, 0, 0, torso);
  sp(new THREE.BoxGeometry(.4, .14, .26), lam(0x6a3a22), 0, .47, .01, 0, 0, torso);                    // a rust scarf
  sp(new THREE.SphereGeometry(.105, 14, 10), skin, .07, .63, .03, .2, -.5, torso);
  sp(new THREE.SphereGeometry(.112, 14, 8, 0, 6.3, 0, 1.4), dk, .08, .67, .03, .1, -.5, torso);        // a knit cap
  for (const s2 of [-1, 1]) { sp(new THREE.BoxGeometry(.13, .12, .44), coat, s2 * .1, .56, .7, .1);            // thighs, shins, boots
    sp(new THREE.BoxGeometry(.12, .44, .12), dk, s2 * .1 + s2 * .03, .3, .9, -.15); sp(new THREE.BoxGeometry(.13, .09, .22), M.ink, s2 * .13, .045, .97);
    sp(new THREE.BoxGeometry(.09, .4, .1), coat, s2 * .2, .16, .05, 0, s2 * .1, torso); }                // arms hang loose
  sp(new THREE.BoxGeometry(.2, .14, .08), lam(0x3d4236), -.32, .55, .62);                               // a bag beside them
  sleeper.position.set(.55, 0, 0); IN.add(sleeper); sleeper.userData.torso = torso;
  // a planter by the shrine pier
  box(.7, .45, .34, M.ink, 4.8, .225, .45); leaves(4.62, .42, .45, .26, 4); leaves(4.95, .42, .42, .2, 3); leaves(4.8, .42, .55, .3, 3);
  // a maintenance cart with crates
  box(1.0, .06, .55, M.steel, -6.6, .32, 2.6); [[-.42, -.22], [.42, -.22], [-.42, .22], [.42, .22]].forEach(([a, b]) => box(.06, .3, .06, M.ink, -6.6 + a, .15, 2.6 + b, false));
  box(.42, .32, .38, lam(0x3a3f4a), -6.82, .51, 2.6); box(.36, .24, .34, lam(0x5a606c), -6.36, .47, 2.62); box(.3, .12, .3, M.verm, -6.82, .73, 2.6, false);
  plank(.36, .12, (g, w, h) => { g.fillStyle = '#EAEAEA'; g.font = `800 ${h * .7}px ${F}`; g.fillText('C-12', w * .05, h * .8); }, -6.82, .5, 2.791, 300);
  box(.04, .9, .04, M.steel, -6.1, .78, 2.38, false); box(.3, .04, .04, M.steel, -6.24, 1.22, 2.38, false);
  // things left on the benches
  box(.06, .1, .06, lam(0xE4E4E0), -.4, .55, .55, false); box(.22, .03, .16, lam(0x2a4a6a), -.05, .515, .5, false);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 8, 0, 6.3, 0, 1.7), lam(0xD8D8D2)); helm.position.set(6.1, .5, .6); helm.castShadow = true; IN.add(helm);
  box(.2, .04, .03, M.ink, 6.1, .56, .74, false);
  // a cleaning drone doing its rounds
  drone = new THREE.Group(); const d1 = new THREE.Mesh(new THREE.CylinderGeometry(.2, .22, .09, 20), lam(0x2c3038)); d1.position.y = .06; d1.castShadow = true;
  const d2 = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .02, 8), M.acid.clone()); d2.position.set(.12, .115, 0); drone.add(d1, d2); drone.userData.lamp = d2; IN.add(drone);
}
function bay(i, x) {
  const c = i - C0, R = rnd(500 + c * 7);
  header(i, x);
  if (secOf(c) === 4 ? [0, 2, 4, 6].includes(c) : R() < .45) {                                                   // a bench under the glass
    box(1.7, .08, .42, M.ink, x, .46, .55); box(.06, .42, .06, M.steel, x - .75, .23, .65); box(.06, .42, .06, M.steel, x + .75, .23, .65);
  }
  if (R() < .5) decal(.9, .9, canvasTex(256, 256, g => { g.strokeStyle = '#3a3e46'; g.lineWidth = 6; g.strokeRect(6, 6, 244, 244); g.beginPath(); g.moveTo(6, 128); g.lineTo(250, 128); g.stroke();
    g.fillStyle = '#5a606c'; g.font = `800 34px ${F}`; g.fillText('HATCH ' + (i + 1), 24, 100); }), x + (R() - .5) * 1.2, .005, 2.3 + R() * 1.4).rotation.x = -Math.PI / 2;
}
function buildDecals() {
  // floor seams and a grating strip along the wall
  const fl = canvasTex(512, 512, g => { g.clearRect(0, 0, 512, 512); g.strokeStyle = 'rgba(10,10,12,.7)'; g.lineWidth = 3; g.strokeRect(0, 0, 512, 512); g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke(); });
  fl.wrapS = fl.wrapT = THREE.RepeatWrapping; const fd = decal(HALL * 2, 12, fl, 0, .003, 6.4); fd.rotation.x = -Math.PI / 2; fd.material.map.repeat.set(HALL * 2 / 1.6, 12 / 1.6);
  const gr = canvasTex(256, 64, g => { g.fillStyle = '#121316'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#26292f'; for (let x = 0; x < 256; x += 16) g.fillRect(x, 4, 8, 56); });
  gr.wrapS = THREE.RepeatWrapping; const gd = decal(HALL * 2, .5, gr, 0, .004, .45); gd.rotation.x = -Math.PI / 2; gd.material.map.repeat.set(HALL * 2 / .5, 1);
  BAYX.forEach((x, i) => { bay(i, x); if (i < BAYX.length - 1) pier(i, x + STEP / 2); });
  supergraphics(); life();
}

/* ---------- the deck's routine: a lap clock on the timetable, the intercom, the sleeper ---------- */
// the lap count runs off the real clock, so every visit agrees: Frutiger HQ comes round every LAPS seconds
const LAPS = 300, pad = (n, k = 2) => String(n).padStart(k, '0');
const SAY = ['ご乗車ありがとうございます · THANK YOU FOR RIDING WITH FRUTIGER INDUSTRIES', 'ARCHIVE CREW: CAPSULE CYCLE CHECK AT 04:00 · 点検', 'PLEASE DO NOT TAP THE GLASS · 窓を叩かないでください',
  'LOST PROPERTY: ONE HELMET, BENCH 4G · お忘れ物', 'PRESSURE HULL WORKS IN SECTOR 2 · 整備中', 'QUIET CAR · PLEASE LET THE SLEEPING SLEEP · 静粛に', 'DRINKS MACHINE 4D IS OUT OF 緑茶 · SORRY'];
let lapLast = '', passing = 0, flipT = 0, sayN = 0;
function paintBoard(msg, hot) {
  const g = board.material.map.image.getContext ? board.material.map.image.getContext('2d') : null; if (!g) return; const w = 2048, h = 64;
  g.fillStyle = hot ? '#CCFF00' : '#05070a'; g.fillRect(0, 0, w, h); g.fillStyle = hot ? '#05070a' : '#CCFF00'; g.font = `700 34px ${F}`; g.textBaseline = 'alphabetic';
  let x = 10; for (const [s, jp, c] of msg) { if (c && !hot) g.fillStyle = c; g.font = jp ? `700 32px ${JP}` : `700 34px ${F}`; g.fillText(s, x, 44); x += g.measureText(s).width; g.fillStyle = hot ? '#05070a' : '#CCFF00'; }
  board.material.map.needsUpdate = true;
}
function say(text) { icom.say = text; icom.t = 0; icom.next = 40 + Math.random() * 50; }
function liveDeck(dt) {
  const now = Date.now() / 1000, lap = Math.floor(now / LAPS), left = Math.ceil(LAPS - now % LAPS), lapN = pad(lap % 10000, 4);
  // the timetable: a countdown to HQ; inside the last eight seconds it flips to PASSING, then the lap ticks over
  const pass = left <= 8, key = pass ? 'P' + lapN : lapN + ':' + Math.floor(left / 60) + ':' + pad(left % 60);
  if (pass && !passing) { flipT = .35; say(`NOW PASSING FRUTIGER HQ · 本社駅 通過中 · LAP ${pad((lap + 1) % 10000, 4)}`); }
  if (!pass && passing) flipT = .35;
  passing = pass;
  if (key !== lapLast) { lapLast = key;
    paintBoard(pass ? [['PASSING // FRUTIGER HQ   ·   '], ['本社駅 通過中   ·   ', 1], [`LAP ${lapN} → ${pad((lap + 1) % 10000, 4)}   ·   `]]
      : [[`NEXT // FRUTIGER HQ  ${Math.floor(left / 60)}:${pad(left % 60)}   ·   `], ['次は 本社駅   ·   ', 1], [`LAP ${lapN}   ·   `], ['HULL 98%  ·  ', 0, '#EAEAEA']], pass && Math.floor(now * 2) % 2 === 0); }
  if (pass && Math.floor(now * 4) % 2 !== Math.floor((now - dt) * 4) % 2) lapLast = '';      // the PASSING board blinks
  if (flipT > 0) { flipT = Math.max(0, flipT - dt); board.scale.y = Math.abs(Math.cos((1 - flipT / .35) * Math.PI)); } else board.scale.y = 1;   // a split-flap turn
  // the intercom: a crackle (lamp and lights stutter, static on the strip), then the line crawls past twice
  icom.next -= dt; if (icom.next <= 0 && !icom.say) say(SAY[sayN++ % SAY.length]);
  const g = icom.cv.getContext('2d'), W = icom.cv.width, Hh = icom.cv.height;
  if (icom.say) { icom.t += dt; const crack = icom.t < .9;
    g.fillStyle = '#05070a'; g.fillRect(0, 0, W, Hh);
    if (crack) { for (let i = 0; i < 160; i++) { g.fillStyle = Math.random() < .5 ? '#3a3e46' : '#EAEAEA'; g.fillRect(Math.random() * W, Math.random() * Hh, 3, 3); } icom.strip.material.map.offset.x = 0; }
    else { g.fillStyle = '#EAEAEA'; g.font = `700 30px ${JP}`; g.fillText(icom.say + '   ·   ', 8, 36); icom.strip.material.map.offset.x = ((icom.t - .9) * .09) % 1; }
    icom.tex.needsUpdate = true; icom.lamp.material.color.setHex(crack ? (Math.random() < .5 ? 0xCCFF00 : 0x223300) : (Math.sin(icom.t * 8) > 0 ? 0xCCFF00 : 0x4a5a10));
    icom.crack = crack; if (icom.t > 14) { icom.say = null; g.fillStyle = '#05070a'; g.fillRect(0, 0, W, Hh); icom.tex.needsUpdate = true; icom.lamp.material.color.setHex(0x223300); icom.crack = false; } }
  // the sleeper breathes, slowly; now and then they shift
  const tor = sleeper.userData.torso, b = Math.sin(t * 1.3); tor.scale.set(1 + b * .012, 1 + b * .02, 1 + b * .03); tor.rotation.z = .06 + Math.max(0, Math.sin(t * .05)) ** 30 * .12;
}

/* ---------- combat: MAINT. UNIT 01 on the deck with a gun, aiming at the pointer; placeholder practice targets ----------
   Everything here lives in ACT, which the light-shaft occlusion pass hides. The real raiders replace the targets later. */
const ACT = new THREE.Group(); scene.add(ACT);
const LANE = 3.4, TZ = 2.0, XLIM = HALL - 2.5;                // the unit walks z = LANE; targets hover on the plane z = TZ, where aim rays land
let robot = null, gun = null, walk = 0, firing = false, cool = 0, shots = 0, downs = 0, flashT = 0;
const RU = { light: null }, aimP = new THREE.Vector3(), rayC = new THREE.Raycaster(), NDC = new THREE.Vector2(), PLANE = new THREE.Plane(new THREE.Vector3(0, 0, 1), -TZ);
const muzzle = new THREE.Vector3(), qG = new THREE.Quaternion(), ZF = new THREE.Vector3(0, 0, 1);
function makeGun() {
  // a compact carbine in the deck's palette: graphite receiver, steel barrel, a bone stock, an acid stripe and a cyan sight
  const g = new THREE.Group(), part = (w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
  part(.07, .1, .38, lam(0x1d2026), 0, .02, .08); part(.035, .035, .3, M.steel, 0, .04, .4); part(.05, .05, .06, M.ink, 0, .04, .56);
  part(.06, .09, .16, lam(0xC9C7BF), 0, .0, -.18); part(.04, .12, .05, M.ink, 0, -.07, .0); part(.04, .1, .06, M.ink, 0, -.06, .17);
  part(.072, .014, .2, M.acid, 0, .074, .1); part(.03, .03, .05, M.cyan, 0, .1, .02);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (c, w) => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,240,1)'); r.addColorStop(.25, 'rgba(230,255,120,.9)'); r.addColorStop(1, 'rgba(255,80,0,0)'); c.fillStyle = r;
    c.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, rr = i % 2 ? 22 : 64; c.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr); } c.fill(); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  fl.position.z = .66; fl.visible = false; g.add(fl); g.userData.flash = fl; return g;
}
/* tracers, sparks and debris: small pools */
const TR = [], NT = 40;
const trMat = new THREE.MeshBasicMaterial({ color: 0xE9FF8A }), trGeo = new THREE.BoxGeometry(.025, .025, .5);
for (let i = 0; i < NT; i++) { const m = new THREE.Mesh(trGeo, trMat); m.visible = false; ACT.add(m); TR.push({ m, p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 }); }
const NS = 260, sp = { p: new Float32Array(NS * 3).fill(-99), v: new Float32Array(NS * 3), c: new Float32Array(NS * 3), life: new Float32Array(NS), n: 0 };
const spG = new THREE.BufferGeometry(); spG.setAttribute('position', new THREE.BufferAttribute(sp.p, 3)); spG.setAttribute('color', new THREE.BufferAttribute(sp.c, 3));
const sparks = new THREE.Points(spG, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sparks.frustumCulled = false; ACT.add(sparks);
const SPC = { hot: new THREE.Color(0xFFD27A), acid: new THREE.Color(0xCCFF00), glass: new THREE.Color(0x00F0FF), verm: new THREE.Color(0xFF3300) };
function spark(p, n, col, f = 1, up = 0) { for (let k = 0; k < n; k++) { const i = sp.n++ % NS, a = Math.random() * 6.283, b = Math.random() * 2 - 1, s = (1.5 + Math.random() * 4) * f;
  sp.p.set([p.x, p.y, p.z], i * 3); sp.v.set([Math.cos(a) * Math.sqrt(1 - b * b) * s, b * s + up, Math.abs(Math.sin(a)) * s * .6 + .4], i * 3); col.toArray(sp.c, i * 3); sp.life[i] = .25 + Math.random() * .35; } }
const ND = 90, deb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), ND), DB2 = [];
deb.instanceMatrix.setUsage(THREE.DynamicDrawUsage); deb.castShadow = true; deb.frustumCulled = false; ACT.add(deb);
const dM = new THREE.Matrix4(), dQ = new THREE.Quaternion(), dE = new THREE.Euler(), dS = new THREE.Vector3(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
for (let i = 0; i < ND; i++) { DB2.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), s: new THREE.Vector3(), life: 0 }); deb.setMatrixAt(i, HIDE); deb.setColorAt(i, SPC.hot); }
let dn = 0;
function chunk(p, v, size, col, life = 3) { const i = dn++ % ND, d = DB2[i]; d.p.copy(p); d.v.copy(v); d.s.copy(size); d.r.set(Math.random() * 6, Math.random() * 6, 0); d.w.set((Math.random() - .5) * 20, (Math.random() - .5) * 20, (Math.random() - .5) * 10); d.life = life; deb.setColorAt(i, col); deb.instanceColor.needsUpdate = true; }
/* scorch marks where rounds hit the wall */
const NSC = 36, scTex = canvasTex(64, 64, c => { const r = c.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(0,0,0,.95)'); r.addColorStop(.35, 'rgba(10,10,12,.7)'); r.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); c.fillStyle = '#FF7a30'; c.fillRect(30, 30, 4, 4); });
const SC = []; for (let i = 0; i < NSC; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.16, .16), new THREE.MeshBasicMaterial({ map: scTex, transparent: true, depthWrite: false })); m.visible = false; ACT.add(m); SC.push(m); } let scn = 0;
/* placeholder targets: hovering practice boards. Not the raiders: a stand-in to test aim, hits and kills */
const TG = [], tgTex = canvasTex(256, 256, (c, w) => { c.fillStyle = '#E4E4E0'; c.fillRect(0, 0, w, w); c.lineWidth = 14;
  [[100, '#0a0a0a'], [70, '#E4E4E0'], [46, '#0a0a0a'], [24, '#FF3300']].forEach(([r, f]) => { c.fillStyle = f; c.beginPath(); c.arc(128, 128, r, 0, 7); c.fill(); });
  c.strokeStyle = '#0a0a0a'; c.lineWidth = 3; c.beginPath(); c.moveTo(128, 6); c.lineTo(128, 250); c.moveTo(6, 128); c.lineTo(250, 128); c.stroke();
  c.fillStyle = '#0a0a0a'; c.font = `800 22px ${F}`; c.fillText('PRACTICE', 14, 30); c.font = `700 20px ${JP}`; c.fillText('演習標的', 150, 244); });
function makeTarget(i) {
  const g = new THREE.Group(), face = new THREE.Mesh(new THREE.PlaneGeometry(.56, .56), new THREE.MeshLambertMaterial({ map: tgTex }));
  const rim = new THREE.Mesh(ext(octa(0, -.32, .64, .64, .14), .06), M.ink); rim.position.z = -.065; face.position.z = .001;
  const pod = new THREE.Mesh(new THREE.BoxGeometry(.24, .1, .16), lam(0x2c3038)); pod.position.set(0, -.38, -.03);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(.18, .02, .02), M.acid.clone()); lamp.position.set(0, -.44, .05);
  [rim, pod, face].forEach(o => o.castShadow = true); g.add(rim, face, pod, lamp); ACT.add(g);
  return { g, face, lamp, hp: 3, dead: 0, hitT: 0, x0: 0, y0: 2, a: 1, w: .4, ph: i * 1.7, vx: 0, tilt: 0 };
}
function spawn(T, first) {
  const cxr = robot ? robot.x : 0; let x; do { x = cxr + (Math.random() * 2 - 1) * 5.2; } while (Math.abs(x - cxr) < 1.4);
  T.x0 = Math.max(-XLIM - 2, Math.min(XLIM + 2, x)); T.y0 = 1.2 + Math.random() * 2.5; T.a = .3 + Math.random() * 1.2; T.w = .25 + Math.random() * .5; T.hp = 3; T.dead = 0; T.hitT = 0;
  T.in = first ? 1 : 0; T.g.visible = true; T.g.scale.setScalar(1); }
function kill(T, p) {
  T.dead = 2.6; T.g.visible = false; downs++; flashT = Math.max(flashT, .15);
  spark(p, 40, SPC.hot, 1.4, 1); spark(p, 16, SPC.verm, 1);
  const cols = [new THREE.Color(0xE4E4E0), new THREE.Color(0x0a0a0a), new THREE.Color(0xFF3300), new THREE.Color(0x2c3038)];
  for (let k = 0; k < 12; k++) chunk(p, new THREE.Vector3((Math.random() - .5) * 5, 1 + Math.random() * 3, (Math.random() - .2) * 3), new THREE.Vector3(.05 + Math.random() * .12, .05 + Math.random() * .12, .02), cols[k % 4]);
}
function buildCombat() {
  if (!window.KoyoRobot) return;
  robot = KoyoRobot.create({ THREE, scene: ACT, reduce, lane: LANE, dock: { x: 0, z: LANE } });
  robot.follow(false); robot.holder.traverse(o => { if (o.isMesh) o.castShadow = true; });
  RU.U = robot.U; RU.U.uKey.value.set(-.3, .75, .6); RU.U.uHaze.value.set(0x06070a);
  gun = makeGun(); gun.visible = false; ACT.add(gun);
  RU.light = new THREE.PointLight(0xFFE9A8, 0, 7, 2); ACT.add(RU.light);
  for (let i = 0; i < 5; i++) { const T = makeTarget(i); spawn(T, true); TG.push(T); }
}
const segP = new THREE.Vector3(), cl = new THREE.Vector3(), dv = new THREE.Vector3();
function fire() {
  const G = robot.grip; if (G.k < .7) return;
  shots++; robot.recoil(.9); flashT = .06; cool = .13;
  muzzle.copy(G.p).addScaledVector(G.d, .64);
  const B = TR.find(b => b.life <= 0) || TR[0], spread = .012;
  B.p.copy(muzzle); B.v.copy(aimP).sub(muzzle).normalize().add(new THREE.Vector3((Math.random() - .5) * spread, (Math.random() - .5) * spread, 0)).normalize().multiplyScalar(70); B.life = .6; B.m.visible = true;
  // the spent case kicks out of the right side and rattles on the floor
  const side = new THREE.Vector3(G.d.z, 0, -G.d.x).normalize();
  chunk(G.p.clone().addScaledVector(G.d, .1).add(new THREE.Vector3(0, .06, 0)), side.multiplyScalar(1.5 + Math.random()).add(new THREE.Vector3(0, 2 + Math.random(), 0)), new THREE.Vector3(.02, .02, .05), new THREE.Color(0xC8A24A), 1.6);
}
function inWindow(x, y) { return BAYX.some(bx => Math.abs(x - bx) < WW / 2 - .05 && y > WY + .05 && y < WY + WH - .05); }
function impact(p, nz) {
  if (nz) {   // the back wall or the glass
    if (inWindow(p.x, p.y)) { spark(p, 14, SPC.glass, .8); return; }   // the pressure glass shrugs it off
    const m = SC[scn++ % NSC]; m.position.set(p.x, p.y, .012); m.rotation.z = Math.random() * 6; m.visible = true; }
  spark(p, 12, SPC.hot, 1);
}
function stepCombat(dt, ax, ay, wantFire, w) {
  if (!robot) return;
  // aim: the pointer's ray onto the target plane
  NDC.set(ax, ay); rayC.setFromCamera(NDC, cam); if (!rayC.ray.intersectPlane(PLANE, aimP)) aimP.set(robot.x + 3, 2, TZ);
  aimP.y = Math.max(.15, Math.min(4.4, aimP.y));
  robot.aim(aimP);
  // walk
  if (w) robot.stroll(Math.max(-XLIM, Math.min(XLIM, robot.x + w * 1.6)), 3.2);
  else if (walk) robot.goTo(Math.max(-XLIM, Math.min(XLIM, robot.x + robot.speed * .12 * walk)));
  walk = w;
  robot.update(dt, t, { cx, ptrX: null, half: 5 });
  // the gun sits in the right hand, pointing along the aim line
  const G = robot.grip; gun.visible = G.k > .05; gun.position.copy(G.p); qG.setFromUnitVectors(ZF, G.d); gun.quaternion.copy(qG); gun.scale.setScalar(Math.min(1, G.k * 1.4));
  cool -= dt; if (wantFire && cool <= 0) fire();
  flashT -= dt; const fl = gun.userData.flash; fl.visible = flashT > 0 && !reduce; if (fl.visible) { fl.rotation.z = Math.random() * 6; fl.scale.setScalar(.7 + Math.random() * .6); }
  muzzle.copy(G.p).addScaledVector(G.d, .64);
  RU.light.position.copy(muzzle); RU.light.intensity = flashT > 0 ? 4 : 0;
  // tracers: swept against the targets, then the room
  for (const B of TR) { if (B.life <= 0) continue; B.life -= dt; segP.copy(B.p); B.p.addScaledVector(B.v, dt);
    let hit = false;
    for (const T of TG) { if (T.dead || T.in < .5) continue; const c = T.g.position, d = cl.copy(B.p).sub(segP), L2 = d.lengthSq();
      const u = Math.max(0, Math.min(1, dv.copy(c).sub(segP).dot(d) / (L2 || 1))), q = segP.clone().addScaledVector(d, u);
      if (q.distanceTo(c) < .36) { T.hp--; T.hitT = .12; T.vx += B.v.x * .02; spark(q, 10, SPC.acid, .8); if (T.hp <= 0) kill(T, c.clone()); hit = true; break; } }
    if (!hit && B.p.z < .02) { const k = (segP.z - .02) / (segP.z - B.p.z || 1); B.p.lerpVectors(segP, B.p, k); impact(B.p, true); hit = true; }
    else if (!hit && (B.p.y < .01 || B.p.y > 4.5 || Math.abs(B.p.x) > HALL - .3)) { impact(B.p, false); hit = true; }
    if (hit || B.life <= 0) { B.life = 0; B.m.visible = false; continue; }
    B.m.position.copy(B.p); B.m.quaternion.setFromUnitVectors(ZF, cl.copy(B.v).normalize()); }
  // targets: hover and drift; a hit flashes and shoves them; dead ones come back after a beat
  for (const T of TG) {
    if (T.dead) { T.dead -= dt; if (T.dead <= 0) spawn(T); continue; }
    T.in = Math.min(1, T.in + dt * 1.5); T.ph += dt; T.vx *= Math.pow(.05, dt); T.x0 += T.vx * dt;
    const x = T.x0 + Math.sin(T.ph * T.w) * T.a, y = T.y0 + Math.sin(T.ph * 1.3) * .18 + (1 - T.in) * 2.5;
    T.g.position.set(x, y, TZ); T.g.rotation.z = -T.vx * .3 + Math.sin(T.ph * .9) * .05; T.g.rotation.y = Math.sin(T.ph * .7) * .25;
    T.hitT -= dt; T.face.material.emissive = T.face.material.emissive || new THREE.Color(); T.face.material.emissive.setScalar(T.hitT > 0 ? .8 : .22);
    T.lamp.material.color.setHex(T.hp > 1 ? 0xCCFF00 : (Math.sin(t * 20) > 0 ? 0xFF3300 : 0x330800));
    if (Math.abs(x - robot.x) > 9) spawn(T); }
  // sparks and debris
  for (let i = 0; i < NS; i++) { if (sp.life[i] <= 0) continue; sp.life[i] -= dt; const j = i * 3;
    if (sp.life[i] <= 0) { sp.p[j + 1] = -99; continue; } sp.v[j + 1] -= 9 * dt; for (let k = 0; k < 3; k++) sp.p[j + k] += sp.v[j + k] * dt; for (let k = 0; k < 3; k++) sp.c[j + k] *= Math.pow(.06, dt); }
  spG.attributes.position.needsUpdate = true; spG.attributes.color.needsUpdate = true;
  for (let i = 0; i < ND; i++) { const d = DB2[i]; if (d.life <= 0) continue; d.life -= dt;
    if (d.life <= 0) { deb.setMatrixAt(i, HIDE); continue; }
    d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < d.s.y / 2) { d.p.y = d.s.y / 2; d.v.y *= -.35; d.v.x *= .6; d.v.z *= .6; d.w.multiplyScalar(.6); }
    if (d.p.z < .05) { d.p.z = .05; d.v.z *= -.4; } d.r.addScaledVector(d.w, dt);
    deb.setMatrixAt(i, dM.compose(d.p, dQ.setFromEuler(dE.set(d.r.x, d.r.y, d.r.z)), dS.copy(d.s).multiplyScalar(Math.min(1, d.life * 3)))); }
  deb.instanceMatrix.needsUpdate = true;
  // the unit's own light: the nearest ceiling strips, the windows' cool fill, the muzzle flash, the target lamps
  const U = RU.U; let j = 0;
  strips.map((s, i) => [s, Math.abs(s.position.x - robot.x)]).sort((a, b) => a[1] - b[1]).slice(0, 8).forEach(([s]) => U.uL.value[j++].set(s.position.x, 4.2, 2.6, s.material.color.r > .5 ? 1 : 0));
  U.uN.value[0].set(robot.x, 2.2, .4, .7); U.uNC.value[0].set(0x9FB0C8);
  U.uN.value[1].set(muzzle.x, muzzle.y, muzzle.z, flashT > 0 ? 2.2 : 0); U.uNC.value[1].set(0xEFFFB0);
  TG.slice(0, 5).forEach((T, i) => { U.uN.value[2 + i].set(T.g.position.x, T.g.position.y - .44, TZ + .1, T.dead ? 0 : .3); U.uNC.value[2 + i].set(0xCCFF00); });
  U.uCam.value.copy(cam.position);
}

/* ---------- post: the archive's print pass + light shafts, plus the transition glitch and fade ---------- */
const rtS = new THREE.WebGLRenderTarget(4, 4, { samples: renderer.capabilities.isWebGL2 ? 2 : 0 });
const rtO = new THREE.WebGLRenderTarget(4, 4), rtR = new THREE.WebGLRenderTarget(4, 4);
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false;
const pScene = new THREE.Scene(); pScene.add(quad); const pCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const rayMat = new THREE.ShaderMaterial({ uniforms: { tO: { value: rtO.texture }, uSun: { value: new THREE.Vector2() } }, vertexShader: VS, depthTest: false,
  fragmentShader: `uniform sampler2D tO; uniform vec2 uSun; varying vec2 vUv;
  void main(){ vec2 uv = vUv; vec2 d = (uv - uSun) * (0.92 / 80.0); float ill = 1.0, s = 0.0;
    for (int i = 0; i < 80; i++) { uv -= d; s += texture2D(tO, clamp(uv, 0.001, 0.999)).r * ill; ill *= 0.968; }
    gl_FragColor = vec4(vec3(s / 22.0), 1.0); }` });
const XU = { tD: { value: rtS.texture }, tR: { value: rtR.texture }, uTime: { value: 0 }, uPx: { value: 1 }, uOn: { value: 1 }, uRay: { value: 1 }, uGl: { value: 0 }, uFade: { value: 0 } };
const postMat = new THREE.ShaderMaterial({ uniforms: XU, vertexShader: VS, depthTest: false,
  fragmentShader: `uniform sampler2D tD, tR; uniform float uTime, uPx, uOn, uRay, uGl, uFade; varying vec2 vUv;
float h(float x){ return fract(sin(x * 91.17) * 43758.5453); }
float b2(vec2 a){ a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float b4(vec2 a){ return b2(0.5 * a) * 0.25 + b2(a); }
void main(){
  vec2 uv = vUv;
  if (uGl > 0.002) { float row = floor(uv.y * 42.0) + floor(uTime * 20.0) * 7.0; uv.x += step(1.0 - 0.55 * uGl, h(row)) * (h(row + 3.1) - 0.5) * 0.14 * uGl; }
  vec2 d = uv - 0.5; float r2 = dot(d, d);
  vec2 o = d * ((0.004 + 0.02 * uGl) * uOn * (0.35 + 2.4 * r2) + 0.012 * uGl);
  vec3 c = vec3(texture2D(tD, uv - o).r, texture2D(tD, uv).g, texture2D(tD, uv + o).b);
  c += vec3(1.0, 0.93, 0.82) * texture2D(tR, uv).r * uRay * 0.34;
  if (uOn > 0.5) {
    vec2 cell = floor(gl_FragCoord.xy / uPx);
    float bd = b4(cell) - 0.5;
    vec3 s = sqrt(max(c, 0.0));
    s = floor(s * 10.0 + bd + 0.5) / 10.0;
    c = s * s;
    c *= 0.9 + 0.1 * step(0.34, fract(gl_FragCoord.y / (uPx * 3.0)));
    c += (h(cell.x * 1.37 + cell.y * 57.13 + fract(uTime * 7.0) * 311.0) - 0.5) * 0.03;
  }
  gl_FragColor = vec4(c * (1.0 - uFade), 1.0);
}` });
const blackMat = new THREE.MeshBasicMaterial({ color: 0x000000 }), WHITE = new THREE.Color(1, 1, 1), DB = new THREE.Vector2();
function resize() { renderer.getDrawingBufferSize(DB); rtS.setSize(DB.x, DB.y); rtO.setSize(DB.x >> 1, DB.y >> 1); rtR.setSize(DB.x >> 1, DB.y >> 1);
  XU.uPx.value = Math.max(1, Math.round(renderer.getPixelRatio())); const w = innerWidth, h = innerHeight; cam.aspect = w / h; cam.fov = w / h < 1 ? 60 : 38; cam.updateProjectionMatrix(); }

/* ---------- loop: the archive calls frame() while this side is on screen ---------- */
const V = 34;                                       // ground speed, m/s: every card moves at it, perspective does the rest
const PAN = HALL - 5, clampP = v => Math.max(-PAN, Math.min(PAN, v));
const sunP = new THREE.Vector3(); let t = +(opts.t || 0), dist = t * V, cx = 0, tx = 0, smx = 0, smy = 0, moving = !reduce && !opts.still, speed = moving ? 1 : 0;
const inMats = [];
const E3 = u => u * u * (3 - 2 * u);
// mx, my: pointer in -1..1; k: 0 at rest, 1 = camera pushed up against the glass (the arrival/leave dolly); gl: glitch; fade: 0..1 to black
// ax, ay: the pointer in normalised device coords (aim); fire: trigger held; walk: -1, 0, 1
function frame(dt, { mx = 0, my = 0, k = 0, gl = 0, fade = 0, ax = .3, ay = 0, fire = false, walk: w = 0 } = {}) {
  t += dt;
  speed += ((moving ? 1 : 0) - speed) * Math.min(1, dt * 1.2); dist += V * speed * dt;
  cards.forEach(c => c.U.uOff.value = (dist / c.wM) % 1);
  limbU.uSpin.value = -(dist / 40000) % 6.283; TIME.value = t;
  if (drone) { const u = (t * .016) % 2, p = u < 1 ? u : 2 - u; drone.position.set(-40 + p * 80, 0, 1.45 + Math.sin(t * .4) * .15); drone.rotation.y = u < 1 ? 0 : Math.PI; drone.userData.lamp.material.color.setHex(Math.sin(t * 6) > 0 ? 0xCCFF00 : 0x223300); }
  if (board) board.material.map.offset.x = (t * .05) % 1;
  liveDeck(dt);
  flick.material.color.setScalar(reduce || (Math.sin(t * 23) > -.2 && Math.sin(t * 3.1) > -.6) ? .95 : .08);
  if (icom && icom.crack && !reduce) strips.forEach((s2, i) => !DEAD.has(i) && Math.abs(s2.position.x) < 20 && s2.material.color.setScalar(Math.random() < .25 ? .55 : .95)); else if (icom) strips.forEach((s2, i) => !DEAD.has(i) && i !== FLK && s2.material.color.setScalar(.95));
  const ks = 1 - Math.pow(.006, dt);
  if (robot) { tx = clampP(robot.x); stepCombat(dt, ax, ay, fire && k < .05, k < .05 ? w : 0); }
  cx += (tx - cx) * Math.min(1, dt * 6); smx += (mx - smx) * ks; smy += (my - smy) * ks;
  const e = E3(Math.max(0, Math.min(1, k)));
  cam.position.set(cx + smx * .5 * (1 - e), 2.45 - smy * .25 * (1 - e) - .3 * e, 10.6 - 7.6 * e); cam.lookAt(cx + smx * .12 * (1 - e), 2.15, 0);
  sunTarget.position.set(cx, 1, 2); sun.position.copy(sunTarget.position).addScaledVector(sunDir, 60);
  renderer.setRenderTarget(rtS); renderer.render(scene, cam);
  sky.visible = host.visible = stars.visible = false; const bg = scene.background; scene.background = WHITE; OCC.value = 1; ACT.visible = false; inMats.forEach(([o]) => o.material = blackMat);
  renderer.setRenderTarget(rtO); renderer.render(scene, cam);
  inMats.forEach(([o, m]) => o.material = m); ACT.visible = true; OCC.value = 0; scene.background = bg; sky.visible = host.visible = stars.visible = true;
  sunP.copy(cam.position).addScaledVector(sunDir, 1000).project(cam); rayMat.uniforms.uSun.value.set(sunP.x * .5 + .5, sunP.y * .5 + .5);
  quad.material = rayMat; renderer.setRenderTarget(rtR); renderer.render(pScene, pCam);
  XU.uTime.value = t; XU.uGl.value = gl; XU.uFade.value = fade; quad.material = postMat; renderer.setRenderTarget(null); renderer.render(pScene, pCam);
}
let built = null;
function build() {
  if (built) return built;
  const fontsReady = Promise.race([Promise.all(['700 20px "Noto Sans JP"'].map(f => document.fonts.load(f, '観'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
  return built = fontsReady.then(() => {
    const S = LITE ? .5 : 1;
    /* far: hazed silhouettes with dotted windows; mid: full facades and signs; near: huge faces we pass between */
    card(layer(4096 * S, 1024 * S, { seed: 3, px: 2 * S, w: [25, 80], h: [.45, .95], gap: [8, 70], pal: [COL.mid, COL.slate, COL.dark], detail: 1, side: .1, haze: 'rgba(30,34,42,.62)' }), 2000, 500, -520, -110, 2);
    card(layer(4096 * S, 1536 * S, { seed: 5, px: 6.8 * S, w: [20, 50], h: [.45, 1.0], gap: [14, 80], pal: [COL.steel, COL.mid, COL.slate, COL.light], detail: 2, signs: true, bridge: true, haze: 'rgba(22,25,31,.42)' }), 600, 225, -160, -12, 1);
    card(layer(6144 * S, 1536 * S, { seed: 9, px: 25.6 * S, w: [14, 30], h: [.55, 1.1], gap: [90, 220], pal: [COL.dark, COL.slate, COL.deep, COL.mid], allWin: true, detail: 2, signs: true, haze: 'rgba(8,9,12,.18)' }), 240, 60, -26, 1.5, 1);
    buildDecals(); buildCombat(); inMats.length = 0; IN.traverse(o => { if (o.isMesh) inMats.push([o, o.material]); });
    resize(); renderer.compile(scene, cam);
  });
}
function dispose() {
  scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? [].concat(o.material) : []; ms.forEach(m => { if (m.map) m.map.dispose(); if (m.uniforms && m.uniforms.map) m.uniforms.map.value.dispose(); m.dispose(); }); });
  if (robot) robot.dispose();
  [rtS, rtO, rtR].forEach(r => r.dispose()); postMat.dispose(); rayMat.dispose(); blackMat.dispose();
}
return { build, frame, resize, dispose, cam,
  // pan: with the unit on the deck, a scroll walks it; the camera follows the unit
  pan: d => { if (robot) robot.goTo(Math.max(-XLIM, Math.min(XLIM, robot.goalX + d))); else tx = clampP(tx + d); }, get panX() { return tx; }, set panX(v) { tx = clampP(v); },
  get stats() { return { shots, downs }; }, get targets() { return TG.filter(T => !T.dead).map(T => T.g.position); },
  reset() { cx = tx = 0; smx = smy = 0; }, setMoving(v) { moving = v && !reduce; } };
}
window.KoyoWindow = { create };
})();
