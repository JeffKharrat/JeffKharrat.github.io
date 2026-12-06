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
const hemi = new THREE.HemisphereLight(0x8d97ab, 0x15171b, 0.55); scene.add(hemi);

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
const STEP = 3.2, WW = 2.4, WH = 3.0, WY = .85, CH = .38, HALL = 16, BAYX = [];
for (let x = -12.8; x <= 12.8 + 1e-6; x += STEP) BAYX.push(x);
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
const strips = []; for (let i = -5; i < 5; i++) { const s = box(3, .07, .26, M.white, i * 3.2 + 1.6, 4.57, 1.1, false); s.material = M.white.clone(); strips.push(s); }
strips[2].material.color.setHex(0x222222); const flick = strips[6];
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
  const R = rnd(100 + i * 13), k = PIERK[i] || 'blank';
  box(.08, .1, .3, M.ink, x, 1.02, .15, false);                                      // handrail bracket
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
  const L = '4' + 'ABCDEFGHI'[i], type = HEAD[i], R = rnd(700 + i);
  if (type === 'none') return;
  if (type === 'full') plank(2.4, .42, (g, w, h) => { g.fillStyle = '#EAEAEA'; g.font = `800 ${h * .83}px ${F}`; g.fillText(L, 0, h * .81);
    g.font = `700 ${h * .11}px ${F}`; g.fillText(`OBS.PORT ${String(i + 1).padStart(2, '0')}/09`, w * .3, h * .33); g.font = `500 ${h * .1}px ${F}`; g.fillStyle = '#8b9099'; g.fillText('FRUTIGER IND. // SECTOR 4 // PRESSURE HULL', w * .3, h * .49);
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
let drone = null, board = null;
function life() {
  // a timetable board hung from the ceiling, scrolling
  box(.02, .5, .02, M.steel, -5.6, 4.35, 1.7, false); box(.02, .5, .02, M.steel, -4.0, 4.35, 1.7, false); box(1.7, .3, .06, M.ink, -4.8, 3.95, 1.7);
  const bt = canvasTex(2048, 64, (g, w, h) => { g.fillStyle = '#05070a'; g.fillRect(0, 0, w, h); g.fillStyle = '#CCFF00'; g.font = `700 34px ${F}`; g.fillText('NEXT // FRUTIGER HQ STATION 04 MIN   ·   LAP 0412   ·   ', 10, 44); g.font = `700 32px ${JP}`; g.fillText('次は 本社駅   ·   ', 1150, 44); g.fillStyle = '#EAEAEA'; g.font = `700 34px ${F}`; g.fillText('HULL 98%  ·  ', 1500, 44); });
  bt.wrapS = THREE.RepeatWrapping; board = decal(1.62, .22, bt, -4.8, 3.95, 1.731); board.material.map.repeat.set(.45, 1);
  // a planter by the shrine pier
  box(.7, .45, .34, M.ink, 4.8, .225, .45); leaves(4.62, .42, .45, .26, 4); leaves(4.95, .42, .42, .2, 3); leaves(4.8, .42, .55, .3, 3);
  // a maintenance cart with crates
  box(1.0, .06, .55, M.steel, -6.6, .32, 2.6); [[-.42, -.22], [.42, -.22], [-.42, .22], [.42, .22]].forEach(([a, b]) => box(.06, .3, .06, M.ink, -6.6 + a, .15, 2.6 + b, false));
  box(.42, .32, .38, lam(0x3a3f4a), -6.82, .51, 2.6); box(.36, .24, .34, lam(0x5a606c), -6.36, .47, 2.62); box(.3, .12, .3, M.verm, -6.82, .73, 2.6, false);
  plank(.36, .12, (g, w, h) => { g.fillStyle = '#EAEAEA'; g.font = `800 ${h * .7}px ${F}`; g.fillText('C-12', w * .05, h * .8); }, -6.82, .5, 2.791, 300);
  box(.04, .9, .04, M.steel, -6.1, .78, 2.38, false); box(.3, .04, .04, M.steel, -6.24, 1.22, 2.38, false);
  // things left on the benches
  box(.06, .1, .06, lam(0xE4E4E0), -.4, .55, .55, false); box(.22, .03, .16, lam(0x2a4a6a), .3, .515, .5, false);
  const helm = new THREE.Mesh(new THREE.SphereGeometry(.14, 16, 8, 0, 6.3, 0, 1.7), lam(0xD8D8D2)); helm.position.set(6.1, .5, .6); helm.castShadow = true; IN.add(helm);
  box(.2, .04, .03, M.ink, 6.1, .56, .74, false);
  // a cleaning drone doing its rounds
  drone = new THREE.Group(); const d1 = new THREE.Mesh(new THREE.CylinderGeometry(.2, .22, .09, 20), lam(0x2c3038)); d1.position.y = .06; d1.castShadow = true;
  const d2 = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .02, 8), M.acid.clone()); d2.position.set(.12, .115, 0); drone.add(d1, d2); drone.userData.lamp = d2; IN.add(drone);
}
function bay(i, x) {
  const R = rnd(500 + i * 7);
  header(i, x);
  if ([0, 2, 4, 6].includes(i)) {                                                   // a bench under the glass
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

/* ---------- sky events: one cheap system, each event a short recipe ----------
   A single painted canvas on a plane 400 m out (behind the near and mid towers, in front of the far ones), redrawn only while
   something is happening. Ships are three flat silhouettes, recoloured; effects are bolts, blasts, rings, debris and smoke.
   An event is a function that schedules steps on a timeline; a seed varies paths and timing so repeats never match. */
const EVZ = -400, EVW = 520, EVH = 290, EVR = LITE ? 1.6 : 2.8, HZ = -17, SC = 2.6;   // SC: ships and effects are drawn big, they read from far   // plane size (m), canvas px per m, horizon height on the plane
// two layers share one virtual frame (each plane is scaled by its distance, so a point projects the same on both):
// 0 = the air, 110 m out, in front of the mid towers; 1 = the ground, 400 m out, behind them, and anchored to it (drifts back with the train)
const LAY = [-110, EVZ].map(z => { const cv = document.createElement('canvas'); cv.width = Math.round(EVW * EVR); cv.height = Math.round(EVH * EVR);
  const tex = new THREE.CanvasTexture(cv), k = (10.6 - z) / (10.6 - EVZ), m = new THREE.Mesh(new THREE.PlaneGeometry(EVW * k, EVH * k), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false }));
  m.position.set(0, 2.45, z); m.visible = false; scene.add(m); return { cv, g: cv.getContext('2d'), tex, m, dirty: false }; });
const evMesh = { get visible() { return LAY[0].m.visible || LAY[1].m.visible; }, set visible(v) { LAY.forEach(L => L.m.visible = v && L.dirty); } };
let eg = LAY[0].g;
const HULL = '#14161B', EDGE = '#C9CDD6';
const SHIP = {   // unit silhouettes, nose at +x
  fighter: { s: 9, p: [[1, 0], [.2, .18], [-.3, .55], [-.55, .55], [-.35, .12], [-.7, .1], [-.7, -.1], [-.35, -.12], [-.55, -.55], [-.3, -.55], [.2, -.18]], eng: [[-.7, 0]] },
  dart: { s: 8, p: [[1, 0], [-.6, .32], [-.4, 0], [-.6, -.32]], eng: [[-.45, 0]] },
  freighter: { s: 34, p: [[.62, .1], [.5, .2], [-.1, .2], [-.15, .26], [-.6, .26], [-.66, .12], [-.66, -.14], [-.5, -.2], [.55, -.2], [.66, -.06]], eng: [[-.66, .06], [-.66, -.08]], fins: true } };
let EV = [], P = [], flash = 0, nextEv = 14;
const eR = rnd(97), ER = (a, b) => a + (b - a) * eR(), EP = a => a[Math.floor(eR() * a.length)];
const sx = x => (x + EVW / 2) * EVR, sy = y => (EVH / 2 - y) * EVR;
function drawShip(k, x, y, ang, col, sc = 1) {
  const S = SHIP[k], z = S.s * EVR * sc * SC; eg.save(); eg.translate(sx(x), sy(y)); eg.rotate(-ang); if (Math.abs(ang) > Math.PI / 2) eg.scale(1, -1); eg.beginPath();
  S.p.forEach(([a, b], i) => i ? eg.lineTo(a * z, b * z) : eg.moveTo(a * z, b * z)); eg.closePath(); eg.fillStyle = HULL; eg.fill();
  eg.strokeStyle = EDGE; eg.lineWidth = Math.max(1, z * .03); eg.stroke();
  if (S.fins) { eg.fillStyle = col; eg.fillRect(-.1 * z, -.2 * z, .08 * z, .4 * z); eg.fillStyle = EDGE; for (let i = 0; i < 5; i++) eg.fillRect((.12 + i * .07) * z, -.04 * z, .04 * z, .08 * z); }
  eg.fillStyle = col; S.eng.forEach(([a, b]) => { eg.beginPath(); eg.arc(a * z, b * z, Math.max(1.5, z * .07), 0, 7); eg.fill(); });
  eg.restore();
}
// particles: k 0 smoke puff, 1 debris, 2 bolt, 3 blast, 4 ring, 5 tracer
const part = o => P.push(Object.assign({ vx: 0, vy: 0, a: 0, life: 1, t: 0, g: 0 }, o));
function blast(x, y, r, col, big, l = 0) {
  part({ k: 3, x, y, r, col, l, life: big ? 1.4 : .5 }); part({ k: 4, x, y, l, r: r * 1.2, col: EDGE, life: big ? 1.1 : .45 });
  for (let i = 0; i < (big ? 26 : 9); i++) { const a = ER(0, 6.28), v = ER(8, big ? 60 : 30) * SC * .7; part({ k: 1, x, y, l, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 8, g: 22, life: ER(1, 3), r: ER(.6, big ? 3 : 1.4) }); }
  for (let i = 0; i < (big ? 14 : 4); i++) part({ k: 0, l, x: x + ER(-r, r) * .5, y: y + ER(-r, r) * .5, vx: ER(-3, 3), vy: ER(2, big ? 9 : 4), r: r * ER(.4, .9), grow: big ? 9 : 4, life: ER(4, big ? 14 : 7) });
  flash = Math.max(flash, big ? 1 : .25);
}
// ships fly along a path fn(t) -> [x, y]; a ship can trail smoke, fire bolts at a target, or die
function ship(k, col, path, o = {}) { return { k, col, path, t: 0, alive: true, x: 0, y: 0, ang: 0, ...o }; }
const RECIPES = {
  // two or three fighters chase across the sky, trading bolts; one usually goes down trailing smoke
  dogfight(seed) { const dir = eR() < .5 ? 1 : -1, y0 = ER(10, 40), sp = ER(55, 80), wob = ER(6, 14), n = eR() < .5 ? 2 : 3, ships = [];
    for (let i = 0; i < n; i++) { const lag = i * ER(.5, .9), ph = ER(0, 6), ky = i === 0 ? 'dart' : 'fighter';
      ships.push(ship(ky, i === 0 ? '#00F0FF' : '#FF3300', t => [dir * (-300 + (t - lag) * sp), y0 + Math.sin((t - lag) * 1.3 + ph) * wob - i * 3], { shooter: i > 0, cd: ER(.3, 1), dieAt: i === 0 && eR() < .75 ? ER(3, 6) : 0 })); }
    return { ships, dur: 600 / sp + 3 }; },
  // a freighter limps in high, burning, and comes down beyond the skyline: a slow dome flash and a smoke column that stays
  crash(seed) { const dir = eR() < .5 ? 1 : -1, T = ER(9, 13), x1 = ER(-60, 160), x0 = x1 - dir * ER(240, 320), y0 = ER(40, 60);
    const f = ship('freighter', '#FF3300', t => { const u = Math.min(1, t / T); return [x0 + (x1 - x0) * u, y0 + (HZ - y0) * u * u]; }, { smoke: .05, dieAt: T, big: true, ground: true, flip: dir < 0 });
    return { ships: [f], dur: T + 26 }; },
  // distant flak: tracers climb from below the horizon, air bursts bloom and leave dark puffs, a ship may cross through it
  flak(seed) { const cx = ER(-150, 150), T = ER(8, 12), steps = [];
    for (let t = 0; t < T; t += ER(.04, .18)) steps.push([t, e => { const x = cx + ER(-60, 60); part({ k: 5, x, y: HZ - 3, vx: ER(-10, 10), vy: ER(70, 110), life: ER(.5, .9), col: eR() < .7 ? '#FFD9A0' : '#CCFF00' }); }]);
    for (let t = .4; t < T; t += ER(.06, .22)) steps.push([t, e => { const x = cx + ER(-70, 70), y = ER(15, 55); part({ k: 3, x, y, r: ER(2, 4), col: '#FFE6C2', life: .25 }); part({ k: 0, x, y, r: ER(2, 3.5), grow: 2, life: ER(5, 9), vy: .6, dark: true }); }]);
    const ships = eR() < .6 ? [ship('dart', '#CCFF00', t => [cx - 300 + t * 70, ER(20, 45) + Math.sin(t) * 3], { dieAt: eR() < .5 ? ER(3.5, 5) : 0 })] : [];
    return { ships, steps, dur: T + 10 }; } };
function startEvent(name) { const r = RECIPES[name] ? name : EP(Object.keys(RECIPES)); const e = RECIPES[r](eR() * 1e9 | 0); e.t = 0; e.name = r; (e.steps || []).sort((a, b) => a[0] - b[0]); EV.push(e); return r; }
function stepEvents(dt, scroll) {
  if (!opts.noEvents && (nextEv -= dt) <= 0) { if (EV.length < 2 && t > 8) startEvent(); nextEv = ER(30, 75); }
  flash *= Math.pow(.05, dt);
  if (!EV.length && !P.length) { LAY.forEach(L => { L.m.visible = L.dirty = false; }); return; }
  LAY.forEach(L => L.g.clearRect(0, 0, L.cv.width, L.cv.height)); eg = LAY[0].g; LAY[0].dirty = true;
  // everything out there is anchored to the ground below, so it all drifts back with the train
  P.forEach(q => { q.t += dt; q.x += (q.vx - (q.l ? scroll : 0)) * dt; q.y += q.vy * dt; q.vy -= q.g * dt; if (q.grow) q.r += q.grow * dt / q.life; });
  P = P.filter(q => q.t < q.life);
  EV.forEach(e => { e.t += dt;
    e.dx = (e.dx || 0) + scroll * dt;
    while (e.steps && e.steps.length && e.steps[0][0] <= e.t) e.steps.shift()[1](e);
    e.ships.forEach(s => { if (!s.alive) return; s.t += dt; const [nx, y] = s.path(s.t); s.ang = Math.atan2(y - s.y, nx - s.x) || 0; s.x = nx; s.y = y;
      if (s.smoke || s.hit) { s.sm = (s.sm || 0) - dt; if (s.sm <= 0) { s.sm = s.smoke || .06; part({ k: 0, x: s.x, y: s.y, r: s.big ? 1.6 : .8, grow: s.big ? 2.6 : 1.4, life: s.big ? 7 : 3.5, vy: .8, dark: true }); } }
      if (s.shooter) { s.cd -= dt; if (s.cd <= 0) { s.cd = ER(.25, .9); const c = Math.cos(s.ang), d = Math.sin(s.ang); part({ k: 2, x: s.x + c * 6 * SC, y: s.y + d * 6 * SC, vx: c * 260, vy: d * 260, life: .5, col: s.col }); } }
      if (s.dieAt && s.t > s.dieAt * .7 && !s.hit && !s.big) { s.hit = true; part({ k: 3, x: s.x, y: s.y, r: 2.5, col: '#FFE6C2', life: .3 }); }
      if (s.dieAt && s.t >= s.dieAt) { s.alive = false; blast(s.x, s.ground ? HZ : s.y, s.big ? 26 : 5, s.big ? '#FFE6C2' : '#FF3300', s.big, s.ground ? 1 : 0);
        if (s.ground) for (let i = 0; i < 18; i++) part({ k: 0, l: 1, x: s.x + ER(-12, 12), y: HZ + i * 2.4, r: ER(6, 11), grow: 10, vy: ER(1.5, 4), life: ER(14, 24), dark: true }); }
      if (s.alive && s.x > -EVW / 2 - 30 && s.x < EVW / 2 + 30) drawShip(s.k, s.x, s.y, s.flip ? s.ang : s.ang, s.col); }); });
  EV = EV.filter(e => e.t < e.dur);
  P.forEach(q => { const u = q.t / q.life, X = sx(q.x), Y = sy(q.y); eg = LAY[q.l || 0].g; LAY[q.l || 0].dirty = true;
    if (q.k === 0) { eg.fillStyle = q.dark ? `rgba(14,16,20,${.85 * (1 - u)})` : `rgba(90,96,108,${.6 * (1 - u)})`; eg.beginPath(); eg.arc(X, Y, q.r * EVR * SC, 0, 7); eg.fill(); }
    else if (q.k === 1) { eg.fillStyle = u < .3 ? '#FFD9A0' : HULL; eg.fillRect(X, Y, q.r * EVR * SC, q.r * EVR * SC * .6); }
    else if (q.k === 2 || q.k === 5) { eg.strokeStyle = q.col; eg.lineWidth = (q.k === 2 ? 1.6 : 1.1) * SC * .8; eg.globalAlpha = 1 - u * .6; const l = (q.k === 2 ? .035 : .06) * SC * .6; eg.beginPath(); eg.moveTo(X, Y); eg.lineTo(X - q.vx * l * EVR, Y + q.vy * l * EVR); eg.stroke(); eg.globalAlpha = 1; }
    else if (q.k === 3) { eg.fillStyle = u < .25 ? '#FFFFFF' : q.col; eg.globalAlpha = 1 - u; eg.beginPath(); eg.arc(X, Y, q.r * EVR * SC * (.6 + u * 1.4), 0, 7); eg.fill(); eg.globalAlpha = 1; }
    else if (q.k === 4) { eg.strokeStyle = q.col; eg.lineWidth = 2 * SC * .7; eg.globalAlpha = 1 - u; eg.beginPath(); eg.arc(X, Y, q.r * EVR * SC * (.5 + u * 3), 0, 7); eg.stroke(); eg.globalAlpha = 1; } });
  LAY.forEach(L => { L.m.visible = L.dirty; if (L.dirty) L.tex.needsUpdate = true; });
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
const PAN = 6.4, clampP = v => Math.max(-PAN, Math.min(PAN, v));
const sunP = new THREE.Vector3(); let t = +(opts.t || 0), dist = t * V, cx = 0, tx = 0, smx = 0, smy = 0, moving = !reduce && !opts.still, speed = moving ? 1 : 0;
const inMats = [];
const E3 = u => u * u * (3 - 2 * u);
// mx, my: pointer in -1..1; k: 0 at rest, 1 = camera pushed up against the glass (the arrival/leave dolly); gl: glitch; fade: 0..1 to black
function frame(dt, { mx = 0, my = 0, k = 0, gl = 0, fade = 0, draw = true } = {}) {
  t += dt;
  speed += ((moving ? 1 : 0) - speed) * Math.min(1, dt * 1.2); dist += V * speed * dt;
  cards.forEach(c => c.U.uOff.value = (dist / c.wM) % 1);
  limbU.uSpin.value = -(dist / 40000) % 6.283; TIME.value = t;
  if (drone) { const u = (t * .07) % 2, p = u < 1 ? u : 2 - u; drone.position.set(-9 + p * 18, 0, 1.25 + Math.sin(t * .4) * .15); drone.rotation.y = u < 1 ? 0 : Math.PI; drone.userData.lamp.material.color.setHex(Math.sin(t * 6) > 0 ? 0xCCFF00 : 0x223300); }
  stepEvents(dt, V * speed); hemi.intensity = .55 + flash * .7;
  if (board) board.material.map.offset.x = (t * .05) % 1;
  flick.material.color.setScalar(reduce || (Math.sin(t * 23) > -.2 && Math.sin(t * 3.1) > -.6) ? .95 : .08);
  const ks = 1 - Math.pow(.006, dt);
  cx += (tx - cx) * Math.min(1, dt * 6); smx += (mx - smx) * ks; smy += (my - smy) * ks;
  const e = E3(Math.max(0, Math.min(1, k)));
  cam.position.set(cx + smx * .5 * (1 - e), 2.45 - smy * .25 * (1 - e) - .3 * e, 10.6 - 7.6 * e); cam.lookAt(cx + smx * .12 * (1 - e), 2.15, 0);
  if (!draw) return;
  sunTarget.position.set(cx, 1, 2); sun.position.copy(sunTarget.position).addScaledVector(sunDir, 60);
  renderer.setRenderTarget(rtS); renderer.render(scene, cam);
  sky.visible = host.visible = stars.visible = false; const evOn = evMesh.visible; evMesh.visible = false; const bg = scene.background; scene.background = WHITE; OCC.value = 1; inMats.forEach(([o]) => o.material = blackMat);
  renderer.setRenderTarget(rtO); renderer.render(scene, cam);
  inMats.forEach(([o, m]) => o.material = m); OCC.value = 0; scene.background = bg; sky.visible = host.visible = stars.visible = true; evMesh.visible = evOn;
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
    buildDecals(); inMats.length = 0; IN.traverse(o => { if (o.isMesh) inMats.push([o, o.material]); });
    resize(); renderer.compile(scene, cam);
  });
}
function dispose() {
  scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? [].concat(o.material) : []; ms.forEach(m => { if (m.map) m.map.dispose(); if (m.uniforms && m.uniforms.map) m.uniforms.map.value.dispose(); m.dispose(); }); });
  [rtS, rtO, rtR].forEach(r => r.dispose()); postMat.dispose(); rayMat.dispose(); blackMat.dispose();
}
return { build, frame, resize, dispose, cam, event: startEvent,
  pan: d => { tx = clampP(tx + d); }, get panX() { return tx; }, set panX(v) { tx = clampP(v); },
  reset() { cx = tx = 0; smx = smy = 0; }, setMoving(v) { moving = v && !reduce; } };
}
window.KoyoWindow = { create };
})();
