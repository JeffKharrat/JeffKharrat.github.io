/* Kanji Archive: MAINT. UNIT 01, the maintenance robot of the cryo deck.
   A placeholder body (original, blocky, one skinned draw call) on a small standard skeleton, driven by procedural animation:
   foot IK stepping, a speed-driven gait (walk, run, sprint), secondary motion, arm IK when it works on a capsule.
   Every pose is computed on a canonical joint list in "character space" (Y up, +Z forward, metres, T-pose = identity),
   then written onto whichever skeleton is bound: the placeholder's, or an artist's .glb through a joint-name map.
   See ROBOT-RIG-SPEC.md for the joint list and the export settings. */
(function () {
'use strict';

/* ================= canonical skeleton ================= */
// [name, parent, rest position in character space (metres, T-pose, feet on the floor at the origin, facing +Z)]
const JOINTS = [
  ['root', null, [0, 0, 0]],
  ['pelvis', 'root', [0, .97, 0]],
  ['spine_01', 'pelvis', [0, 1.08, 0]],
  ['spine_02', 'spine_01', [0, 1.21, 0]],
  ['chest', 'spine_02', [0, 1.34, 0]],
  ['neck', 'chest', [0, 1.57, 0]],
  ['head', 'neck', [0, 1.65, 0]],
  ['clavicle_l', 'chest', [.05, 1.48, 0]], ['upperarm_l', 'clavicle_l', [.2, 1.47, 0]], ['lowerarm_l', 'upperarm_l', [.46, 1.47, 0]], ['hand_l', 'lowerarm_l', [.72, 1.47, 0]],
  ['clavicle_r', 'chest', [-.05, 1.48, 0]], ['upperarm_r', 'clavicle_r', [-.2, 1.47, 0]], ['lowerarm_r', 'upperarm_r', [-.46, 1.47, 0]], ['hand_r', 'lowerarm_r', [-.72, 1.47, 0]],
  ['thigh_l', 'pelvis', [.1, .93, 0]], ['calf_l', 'thigh_l', [.1, .53, 0]], ['foot_l', 'calf_l', [.1, .1, 0]], ['toe_l', 'foot_l', [.1, .03, .13]],
  ['thigh_r', 'pelvis', [-.1, .93, 0]], ['calf_r', 'thigh_r', [-.1, .53, 0]], ['foot_r', 'calf_r', [-.1, .1, 0]], ['toe_r', 'foot_r', [-.1, .03, .13]]];
const REQUIRED = ['pelvis', 'chest', 'head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r'];
const NAMES = JOINTS.map(j => j[0]), PARENT = Object.fromEntries(JOINTS.map(j => [j[0], j[1]]));

// names other rigs commonly use, so an unmapped .glb still has a fair chance (an explicit map always wins)
const ALIAS = {
  root: ['root', 'master', 'world', 'c_root', 'root_jnt'], pelvis: ['pelvis', 'hips', 'hip', 'cog', 'c_pelvis', 'c_hips'],
  spine_01: ['spine_01', 'spine1', 'spine', 'spine_1', 'spinea'], spine_02: ['spine_02', 'spine2', 'spine_2', 'spineb'], chest: ['chest', 'spine_03', 'spine3', 'upperchest', 'spine_3', 'ribcage'],
  neck: ['neck', 'neck_01', 'neck1'], head: ['head'],
  clavicle: ['clavicle', 'clav', 'collar'], upperarm: ['upperarm', 'arm', 'upper_arm', 'shoulder'], lowerarm: ['lowerarm', 'forearm', 'elbow', 'lower_arm'], hand: ['hand', 'wrist'],
  thigh: ['thigh', 'upleg', 'upperleg', 'hip', 'upper_leg'], calf: ['calf', 'leg', 'shin', 'knee', 'lowerleg', 'lower_leg'], foot: ['foot', 'ankle'], toe: ['toe', 'toebase', 'ball', 'toes'] };
const norm = s => String(s).toLowerCase().replace(/^.*[:|]/, '').replace(/^(mixamorig|def|drv|bind|jnt|jt|bn|b)[_-]?/, '').replace(/[_-]?(jnt|jt|joint|bn|bind)$/, '');
function sideOf(n) {
  if (/(^|[_.\s-])l($|[_.\s-])|left|^l(?=[A-Z_])|_l$|\.l$/i.test(n)) return 'l';
  if (/(^|[_.\s-])r($|[_.\s-])|right|^r(?=[A-Z_])|_r$|\.r$/i.test(n)) return 'r';
  return '';
}
const strip = n => norm(n).replace(/left|right/g, '').replace(/(^|[_.\s-])(c|m|cn|ctr|mid)(?=$|[_.\s-])/g, '$1').replace(/(^|[_.\s-])[lr](?=$|[_.\s-])/g, '$1').replace(/[_.\s-]+/g, '_').replace(/^_|_$/g, '');
// best guess canonical -> rig name; returns { map, missing }
function autoMap(boneNames) {
  const map = {};
  for (const c of NAMES) {
    const sided = /_[lr]$/.test(c), side = sided ? c.slice(-1) : '', base = sided ? c.slice(0, -2) : c, al = ALIAS[base] || [base];
    const hit = boneNames.find(n => (sideOf(n) === side || (!sided && !sideOf(n))) && al.includes(strip(n)));
    if (hit && !Object.values(map).includes(hit)) map[c] = hit;
  }
  return { map, missing: REQUIRED.filter(c => !map[c]) };
}

/* ================= small math ================= */
let T;   // THREE, set in create
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, sstep = k => k * k * (3 - 2 * k);
const D2R = Math.PI / 180;
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ================= the placeholder body ================= */
// Frutiger maintenance unit: bone-white shell plates on a dark frame, one wide visor slit, a battery spine with a status bar.
// Hands are single blocks (no finger joints).
const C = { shell: '#C9C7BF', shell2: '#A9A79F', frame: '#2B2B2E', joint: '#1C1F25', slate: '#4A4945', brand: '#C2EA22', visor: '#E4F0EE', acid: '#D4FF2A', dust: '#8E8C86' };
function buildBody() {
  const parts = [], idx = Object.fromEntries(NAMES.map((n, i) => [n, i]));
  const put = (geo, joint, color, em = 0, grp = 0) => parts.push({ geo, j: idx[joint], c: new T.Color(color), em, grp });
  const box = (j, w, h, d, x, y, z, c, em, grp, rx = 0, ry = 0, rz = 0) => { const g = new T.BoxGeometry(w, h, d); if (rx || ry || rz) g.rotateX(rx).rotateY(ry).rotateZ(rz); g.translate(x, y, z); put(g, j, c, em, grp); };
  const cyl = (j, r0, r1, h, x, y, z, c, axis = 'y', seg = 10, em = 0) => { const g = new T.CylinderGeometry(r0, r1, h, seg); if (axis === 'x') g.rotateZ(Math.PI / 2); if (axis === 'z') g.rotateX(Math.PI / 2); g.translate(x, y, z); put(g, j, c, em); };
  const ball = (j, r, x, y, z, c) => { const g = new T.IcosahedronGeometry(r, 1); g.translate(x, y, z); put(g, j, c); };
  // head: rounded block, recessed visor slit, jaw, side discs, one antenna
  box('head', .19, .18, .21, 0, 1.765, .005, C.shell);
  box('head', .17, .04, .2, 0, 1.87, -.005, C.shell2);
  box('head', .2, .075, .03, 0, 1.765, .105, C.frame);
  box('head', .165, .026, .012, 0, 1.768, .123, C.visor, 1, 1);
  box('head', .15, .055, .17, 0, 1.665, .005, C.slate);
  for (const s of [-1, 1]) cyl('head', .042, .042, .03, s * .105, 1.76, -.01, s > 0 ? C.brand : C.frame, 'x', 12);
  cyl('head', .007, .007, .16, .07, 1.93, -.07, C.frame, 'y', 6); box('head', .018, .018, .018, .07, 2.015, -.07, C.acid, 1, 2);
  cyl('neck', .045, .05, .12, 0, 1.6, 0, C.joint);
  // torso: chest shell, collar, vents, brand tab, battery spine with status bar, rib segments, hip block with belt
  box('chest', .38, .2, .24, 0, 1.45, .005, C.shell);
  box('chest', .3, .07, .2, 0, 1.33, .0, C.shell2);
  box('chest', .22, .04, .19, 0, 1.565, 0, C.slate);
  box('chest', .13, .035, .012, -.06, 1.42, .127, C.frame); box('chest', .13, .035, .012, -.06, 1.37, .112, C.frame);
  box('chest', .05, .07, .012, .11, 1.48, .127, C.brand);
  box('chest', .24, .3, .1, 0, 1.4, -.16, C.frame);
  box('chest', .02, .22, .012, .07, 1.4, -.212, C.acid, 1, 2);
  for (const s of [-1, 1]) box('chest', .05, .07, .05, s * .08, 1.25, -.19, C.joint), box('chest', .04, .02, .03, s * .08, 1.21, -.19, C.slate);
  for (const [j, y] of [['spine_02', 1.235], ['spine_01', 1.15]]) { cyl(j, .1, .11, .06, 0, y, 0, C.joint, 'y', 10); cyl(j, .115, .115, .015, 0, y + .035, 0, C.slate, 'y', 10); }
  cyl('spine_01', .08, .08, .1, 0, 1.07, 0, C.joint, 'y', 10);
  box('pelvis', .29, .13, .19, 0, .965, 0, C.frame);
  box('pelvis', .17, .025, .012, 0, 1.0, .1, C.brand);
  box('pelvis', .1, .08, .03, 0, .93, .1, C.shell2);
  for (const s of [-1, 1]) {
    const L = s > 0 ? 'l' : 'r';
    // arms (T-pose along ±X): shoulder ball, pauldron, upper arm, elbow, forearm shell, one-piece hand
    ball('clavicle_' + L, .055, s * .17, 1.48, 0, C.joint);
    box('upperarm_' + L, .13, .1, .15, s * .235, 1.5, 0, C.shell);
    box('upperarm_' + L, .04, .035, .152, s * .3, 1.5, 0, C.brand);
    cyl('upperarm_' + L, .042, .038, .2, s * .36, 1.47, 0, C.joint, 'x', 8);
    cyl('lowerarm_' + L, .05, .05, .08, s * .46, 1.47, 0, C.frame, 'z', 10);
    box('lowerarm_' + L, .22, .085, .095, s * .595, 1.47, 0, C.shell);
    box('lowerarm_' + L, .1, .02, .097, s * .62, 1.5, 0, C.slate);
    box('hand_' + L, .085, .04, .08, s * .765, 1.465, 0, C.frame);
    box('hand_' + L, .075, .03, .075, s * .84, 1.46, .002, C.slate, 0, 0, 0, 0, s * .12);
    box('hand_' + L, .045, .028, .028, s * .76, 1.462, .055, C.slate);
    // legs: hip ball, thigh shell, knee, shin, shin guard, ankle, foot, toe cap
    ball('thigh_' + L, .06, s * .1, .925, 0, C.joint);
    box('thigh_' + L, .14, .3, .16, s * .1, .74, .005, C.shell);
    box('thigh_' + L, .145, .03, .165, s * .1, .82, .005, C.slate);
    cyl('calf_' + L, .055, .055, .11, s * .1, .53, 0, C.frame, 'x', 10);
    cyl('calf_' + L, .045, .055, .34, s * .1, .32, -.005, C.joint, 'y', 8);
    box('calf_' + L, .1, .28, .035, s * .1, .36, .055, C.shell);
    box('calf_' + L, .1, .03, .036, s * .1, .45, .056, C.brand);
    cyl('foot_' + L, .045, .045, .09, s * .1, .1, 0, C.frame, 'x', 8);
    box('foot_' + L, .11, .07, .18, s * .1, .04, .01, C.slate);
    box('foot_' + L, .06, .02, .05, s * .1, .025, -.09, C.brand);
    box('toe_' + L, .11, .045, .07, s * .1, .025, .135, C.shell2);
  }
  // merge into one non-indexed geometry with rigid skin weights
  let n = 0; const gs = parts.map(p => { const g = p.geo.index ? p.geo.toNonIndexed() : p.geo; n += g.attributes.position.count; return g; });
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), colr = new Float32Array(n * 3), em = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  let o = 0;
  gs.forEach((g, i) => { const p = parts[i], c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3);
    for (let k = 0; k < c; k++) { const q = o + k; colr[q * 3] = p.c.r; colr[q * 3 + 1] = p.c.g; colr[q * 3 + 2] = p.c.b; em[q * 2] = p.em; em[q * 2 + 1] = p.grp; si[q * 4] = p.j; sw[q * 4] = 1; }
    o += c; g.dispose(); p.geo.dispose(); });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('color', new T.BufferAttribute(colr, 3));
  geo.setAttribute('aEm', new T.BufferAttribute(em, 2)); geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  geo.computeBoundingSphere(); geo.boundingSphere.radius = 3;
  return geo;
}

/* ================= material: the corridor's banded light, skinned ================= */
const FALLBACK = {
  common: `uniform vec3 uCam, uHaze;
vec3 haze(vec3 c, vec3 w){ float d = length(w - uCam); return mix(c, uHaze, smoothstep(11.0, 34.0, d) * 0.9); }`,
  litChunk: `uniform vec3 uKey, uLC; uniform vec4 uL[8]; uniform vec4 uN[16]; uniform vec3 uNC[16];
float aoAt(vec3 w, vec3 n){ return mix(0.55, 1.0, smoothstep(0.0, 1.1, w.y)); }
vec3 light(vec3 b, vec3 n, vec3 w, float ao){
  float band = floor(max(dot(n, normalize(uKey)), 0.0) * 3.0 + 0.5) / 3.0;
  float L = 0.0; for (int i = 0; i < 8; i++) { vec3 dv = uL[i].xyz - w; L += uL[i].w * exp(-dot(dv, dv) / 8.0) * (0.3 + 0.7 * max(dot(n, normalize(dv)), 0.0)); }
  L = floor(min(L, 1.4) * 4.0 + 0.5) / 4.0;
  vec3 N = vec3(0.0); for (int i = 0; i < 16; i++) { vec3 dv = uN[i].xyz - w; float a = uN[i].w / (1.0 + dot(dv, dv) * 1.6) * (0.2 + 0.8 * max(dot(n, normalize(dv)), 0.0)); N += uNC[i] * (floor(a * 6.0 + 0.5) / 6.0); }
  return b * (0.045 + 0.075 * band) * ao + b * uLC * L * 0.62 + b * N * 0.9;
}` };
// stand-alone uniforms (bench page): a key light and one overhead lamp
function benchUniforms() {
  const U = { uCam: { value: new T.Vector3() }, uHaze: { value: new T.Color('#060606') }, uKey: { value: new T.Vector3(-.45, .8, .55) }, uLC: { value: new T.Color('#CFE6EE') },
    uL: { value: Array.from({ length: 8 }, () => new T.Vector4(0, -50, 0, 0)) }, uN: { value: Array.from({ length: 16 }, () => new T.Vector4(0, -50, 0, 0)) }, uNC: { value: Array.from({ length: 16 }, () => new T.Color(0, 0, 0)) } };
  U.uL.value[0].set(0, 4.5, 2.5, 1); return U;
}
function makeMat(U, chunks, base) {
  chunks = chunks || FALLBACK;
  const vs = `
#include <common>
#include <skinning_pars_vertex>
attribute vec2 aEm;
varying vec3 vW; varying vec3 vN; varying vec3 vC; varying vec2 vE; varying vec2 vUv;
uniform vec3 uBase;
void main(){
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vec4 w = modelMatrix * vec4(transformed, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * objectNormal);
  #ifdef USE_COLOR
  vC = color; vE = aEm;
  #else
  vC = uBase; vE = vec2(0.0);
  #endif
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
  const fs = chunks.common + chunks.litChunk + `
varying vec3 vW; varying vec3 vN; varying vec3 vC; varying vec2 vE; varying vec2 vUv;
uniform float uVisor, uStatus, uThrust, uFade; uniform vec3 uVisC; uniform sampler2D uMap; uniform float uHasMap;
void main(){
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
  vec3 b = vC; if (uHasMap > 0.5) b *= texture2D(uMap, vUv).rgb;
  vec3 c = light(b, n, vW, aoAt(vW, n));
  // a soft fill and a cool rim so the unit reads against the dark deck
  vec3 v = normalize(uCam - vW);
  c += b * 0.05 * max(n.y, 0.0) + vec3(0.55, 0.7, 0.75) * 0.12 * pow(1.0 - max(dot(n, v), 0.0), 3.0) * b;
  float g = vE.y < 0.5 ? 0.0 : vE.y < 1.5 ? uVisor : vE.y < 2.5 ? uStatus : uThrust;
  vec3 ec = vE.y < 1.5 ? uVisC : vC;
  c = mix(c, ec * (0.25 + 1.1 * g), vE.x * clamp(0.25 + g, 0.0, 1.0));
  c = mix(c, uHaze, uFade);
  gl_FragColor = vec4(haze(c, vW), 1.0);
}`;
  const m = new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, vertexColors: !base, extensions: { derivatives: true },
    uniforms: { uCam: U.uCam, uHaze: U.uHaze, uL: U.uL, uN: U.uN, uNC: U.uNC, uKey: U.uKey, uLC: U.uLC,
      uVisor: { value: 1 }, uStatus: { value: 1 }, uThrust: { value: 0 }, uFade: { value: 0 }, uVisC: { value: new T.Color(C.visor) },
      uBase: { value: new T.Color(base ? base.color || '#B5B3AC' : '#FFFFFF') }, uMap: { value: base && base.map || null }, uHasMap: { value: base && base.map ? 1 : 0 } } });
  return m;
}

/* ================= binding: canonical character-space rotations -> a skeleton's local transforms ================= */
// Every joint's pose is W[j]: its rotation in character space relative to its T-pose. For a bone whose rest local rotation is qL and
// rest rotation in character space is qW, local = qL * qW^-1 * (W[parent]^-1 * W[j]) * qW. Joint orients and axis conventions of the rig
// therefore do not matter, only that it rests in a T-pose facing +Z.
function bindSkeleton(holder, boneOf, unit) {
  holder.updateMatrixWorld(true);
  const inv = new T.Matrix4().copy(holder.matrixWorld).invert(), B = {}, M = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3();
  for (const n of NAMES) {
    const b = boneOf[n]; if (!b) continue;
    M.multiplyMatrices(inv, b.matrixWorld).decompose(P, Q, S);
    const pm = new T.Matrix4().multiplyMatrices(inv, b.parent.matrixWorld);
    B[n] = { b, qL: b.quaternion.clone(), pL: b.position.clone(), qW: Q.clone(), qWi: Q.clone().invert(), pos: P.clone().multiplyScalar(unit), pInv: pm.invert() };
  }
  return B;
}

/* ================= create ================= */
function create(o) {
  T = o.THREE;
  const U = o.U || benchUniforms(), scene = o.scene, reduce = !!o.reduce, LANE = o.lane ?? 2.4, DOCK = o.dock, glitch = o.glitch || (() => {});
  const holder = new T.Group(); holder.name = 'MAINT_UNIT_01'; scene.add(holder);
  const R = {};     // rest positions in character space, from the bound rig
  let BIND = null, body = null, mats = [];

  /* ---- placeholder rig ---- */
  function usePlaceholder() {
    const bones = {}, list = [];
    for (const [n, p, rp] of JOINTS) { const b = new T.Bone(); b.name = n; bones[n] = b; list.push(b);
      const pp = p ? JOINTS.find(j => j[0] === p)[2] : [0, 0, 0]; b.position.set(rp[0] - pp[0], rp[1] - pp[1], rp[2] - pp[2]); if (p) bones[p].add(b); }
    const mat = makeMat(U, o.chunks), mesh = new T.SkinnedMesh(buildBody(), mat); mesh.frustumCulled = false;
    mesh.add(bones.root); mesh.bind(new T.Skeleton(list));
    setBody(mesh, bones, 1, [mat]);
  }
  function setBody(obj, bones, unit, ms) {
    if (body) { holder.remove(body); body.traverse(x => { if (x.geometry) x.geometry.dispose(); }); mats.forEach(m => m.dispose()); }
    body = obj; mats = ms; holder.add(obj);
    BIND = bindSkeleton(holder, bones, unit);
    for (const [n, , rp] of JOINTS) R[n] = BIND[n] ? BIND[n].pos.clone() : null;
    // joints the rig lacks get a position from their neighbours, so the solver can still run
    for (const [n, p, rp] of JOINTS) if (!R[n]) { const pr = p && R[p] ? R[p] : new T.Vector3(); const d = new T.Vector3(...rp).sub(new T.Vector3(...(JOINTS.find(j => j[0] === p) || [0, 0, [0, 0, 0]])[2])); R[n] = pr.clone().add(d); }
    LEN.thigh = R.thigh_l.distanceTo(R.calf_l); LEN.calf = R.calf_l.distanceTo(R.foot_l); LEN.upper = R.upperarm_l.distanceTo(R.lowerarm_l); LEN.lower = R.lowerarm_l.distanceTo(R.hand_l);
    LEN.hipW = Math.abs(R.thigh_l.x); LEN.ankle = R.foot_l.y;
  }
  const LEN = {};

  /* ---- an artist's .glb, through a joint-name map ---- */
  async function loadModel(url, map, opts = {}) {
    if (!T.GLTFLoader) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = (o.base || '') + 'vendor/GLTFLoader.js'; s.onload = ok; s.onerror = () => no(new Error('GLTFLoader.js missing')); document.head.appendChild(s); });
    const gl = await new Promise((ok, no) => new T.GLTFLoader().load(url, ok, undefined, no));
    return useModel(gl.scene, map, opts);
  }
  function useModel(root, map, opts = {}) {
    const all = []; root.traverse(x => { if (x.isBone || x.type === 'Object3D' || x.isGroup) all.push(x); });
    const names = all.map(x => x.name), m = Object.assign({}, autoMap(names).map, map || {});
    const bones = {}, missing = [];
    for (const c of NAMES) { const b = m[c] && root.getObjectByName(m[c]); if (b) bones[c] = b; else if (REQUIRED.includes(c)) missing.push(c); }
    if (missing.length) throw new Error('robot: joints not found for ' + missing.join(', '));
    // normalise size: feet on the floor, height in metres (default 1.85)
    root.updateMatrixWorld(true);
    const box = new T.Box3().setFromObject(root), h = box.max.y - box.min.y, s = (opts.height || 1.85) / (h || 1);
    const wrap = new T.Group(); wrap.scale.setScalar(s); wrap.position.y = -box.min.y * s; wrap.add(root);
    const ms = [];
    root.traverse(x => { if (x.isMesh) { const old = x.material; x.material = makeMat(U, o.chunks, { color: old.color && '#' + old.color.getHexString(), map: old.map }); ms.push(x.material); x.frustumCulled = false; } });
    setBody(wrap, bones, 1, ms);
    return { map: m, scale: s };
  }

  /* ---- state ---- */
  const pos = new T.Vector3(DOCK.x, 0, DOCK.z), vel = new T.Vector3(), goal = new T.Vector3(DOCK.x, 0, DOCK.z);
  let pace = 0, yaw = 0, yawV = 0, mode = 'dock', follow = true, off = 0, offSet = false, phase = 0, speedS = 0, sprintK = 0, skidK = 0, dustT = 0, runK = 0, tendP = null, tendK = 0, dockK = 1, holdT = 0;
  let accS = 0, accC = 0, bank = 0, wakeT = 0, t0 = 0, status = 'charging', look = new T.Vector3(0, 1.6, 6), lookW = new T.Vector3();
  const feet = ['l', 'r'].map((s, i) => ({ s, i, sg: s === 'l' ? 1 : -1, plant: new T.Vector3(DOCK.x + (s === 'l' ? .1 : -.1), 0, DOCK.z), yaw: 0, sw: null, lift: 0, pitch: 0 }));
  const arm = { l: { sw: 0, v: 0 }, r: { sw: 0, v: 0 } };
  const W = {}; NAMES.forEach(n => W[n] = new T.Quaternion());
  const PP = {}; NAMES.forEach(n => PP[n] = new T.Vector3());
  const pelvisC = new T.Vector3();
  // aim (the deck's gun): a world point the unit points a two-handed weapon at; the grip pose is handed back for the weapon mesh
  // hs: which shoulder takes the stock, 1 right / -1 left (whichever faces the camera)
  let aimP = null, aimK = 0, kick = 0, hs = 1; const gripW = new T.Vector3(0, 1.3, 0), dirW = new T.Vector3(1, 0, 0), dirC = new T.Vector3();

  // scratch
  const v1 = new T.Vector3(), v2 = new T.Vector3(), v3 = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), e1 = new T.Euler(), m1 = new T.Matrix4();
  const qe = (x, y, z, ord = 'XYZ') => new T.Quaternion().setFromEuler(e1.set(x * D2R, y * D2R, z * D2R, ord));
  const qYaw = a => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), a);
  const toChar = (w, out) => out.copy(w).sub(pos).applyAxisAngle(UPV, -yaw);
  const UPV = new T.Vector3(0, 1, 0);

  /* ---- two-bone IK: joint positions for a chain from a to target t with a bend pole ---- */
  function twoBone(a, t, l1, l2, pole, outK, outT) {
    v1.copy(t).sub(a); let d = v1.length(); const dir = v1.divideScalar(d || 1);
    d = clamp(d, Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-4); outT.copy(a).addScaledVector(dir, d);
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
    v2.copy(pole).addScaledVector(dir, -pole.dot(dir)).normalize();
    outK.copy(a).addScaledVector(dir, x).addScaledVector(v2, h);
  }
  // rotation whose -Y points along dir and whose +Z leans toward fwd (legs: bone points down at rest, knee forward)
  function aimDown(dir, fwd, out) {
    const y = v1.copy(dir).negate().normalize(), z = v2.copy(fwd).addScaledVector(y, -fwd.dot(y)).normalize(), x = v3.crossVectors(y, z);
    m1.makeBasis(x, y, z); return out.setFromRotationMatrix(m1);
  }
  // rotation that turns a rest bone axis (±X for arms) onto dir with the least twist, then rolls it so its up leans toward up
  function aimAlong(rest, dir, out) { return out.setFromUnitVectors(rest, v1.copy(dir).normalize()); }

  /* ---- forward kinematics of the canonical chain, from W and the pelvis position ---- */
  function fk(from) {
    for (const [n, p] of JOINTS) { if (!p || (from && !from.has(n))) continue;
      if (n === 'pelvis') { PP.pelvis.copy(pelvisC); continue; }
      PP[n].copy(R[n]).sub(R[p]).applyQuaternion(W[p]).add(PP[p]); }
  }
  const setW = (n, q) => W[n].copy(q);
  const childOf = (p, q) => new T.Quaternion().copy(W[p]).multiply(q);

  /* ---- controller: where the unit wants to be ---- */
  function cmdFollow(on) { if (on) pace = 0; follow = on; if (on && mode === 'dock') wake(); if (!on && mode === 'free') holdT = 0; }
  function wake() { if (mode === 'dock') { mode = 'free'; wakeT = .55; } }
  function dock() { pace = 0; follow = false; mode = 'todock'; tendP = null; goal.set(DOCK.x, 0, DOCK.z); }
  function goTo(x) { pace = 0; if (mode === 'dock') wake(); mode = 'free'; follow = false; tendP = null; goal.set(x, 0, LANE); }
  function tend(p, v = 0) { pace = v; if (mode === 'dock') wake(); mode = 'tend'; tendP = p; goal.set(p.cx + .98, 0, 2.08); }
  // a walk at a capped, unhurried speed (m/s): no run, no sprint, however far the goal
  function stroll(x, v = 1.2) { goTo(x); pace = v; }
  function release() { if (mode === 'tend') { mode = 'free'; tendP = null; holdT = .8; } }

  function update(dt, t, io) {
    if (!body || dt <= 0) return;
    t0 = t;
    // ---- goal
    if (io.ptrX != null) { off = clamp(io.ptrX - io.cx, -io.half * .85, io.half * .85); offSet = true; }
    if (mode === 'free' && follow) {
      // the goal rides with the camera, so a fast trip along the deck drags the unit along with it
      if (offSet && holdT <= 0) goal.set(io.cx + off, 0, LANE);
    }
    if (mode === 'dock' && follow && offSet && Math.abs(io.cx + off - DOCK.x) > 1.6) wake();
    if (holdT > 0) holdT -= dt;
    if (wakeT > 0) wakeT -= dt;
    // ---- locomotion: steer toward the goal, with a dead zone so it is not glued to the cursor
    const dx = goal.x - pos.x, dz = goal.z - pos.z, dist = Math.hypot(dx, dz);
    const precise = mode !== 'free', far = dist > 9 && !pace;
    const moving = speedS > .05 || dist > (precise ? .04 : (vel.lengthSq() > .01 ? .25 : .75));
    let tvx = 0, tvz = 0;
    if (wakeT <= 0 && moving && dist > .015) {
      const fast = far || sprintK > .3, k = fast ? 3.2 : 1.9, top = fast ? 1e5 : (precise ? 4.2 : 4.6), sp = Math.min(top, dist * k, precise && !fast ? dist * 3 + .2 : 1e9);
      const sp2 = pace ? Math.min(sp, pace) : sp; tvx = dx / dist * sp2; tvz = dz / dist * sp2;
    }
    const acc = far || sprintK > .3 ? Math.max(60 + dist * 6, speedS * 12) : 7.5, ax = tvx - vel.x, az = tvz - vel.z, al = Math.hypot(ax, az), lim = acc * dt;
    const k2 = al > lim ? lim / al : 1; vel.x += ax * k2; vel.z += az * k2;
    pos.x += vel.x * dt; pos.z += vel.z * dt;
    if (precise && dist < .015 && vel.length() < .2) { vel.multiplyScalar(.5); }
    const speed = Math.hypot(vel.x, vel.z);
    accS += ((speed - speedS) / Math.max(dt, 1e-3) - accS) * Math.min(1, dt * 6); speedS = speed; accC = clamp(accS, -6, 6) * (1 - sprintK);
    if (mode === 'todock' && dist < .03 && speed < .15) mode = 'dock';
    // ---- facing: travel direction when moving, else a resting heading
    let face;
    aimK += ((aimP ? 1 : 0) - aimK) * Math.min(1, dt * 10); kick *= Math.pow(.0005, dt);
    // aiming: a three-quarter stance toward the target, so the body never shows its back to the camera
    if (aimP) { face = Math.atan2(aimP.x - pos.x, Math.max(aimP.z - pos.z, 0) + 2.2);
      // switch shoulders when the target crosses over, so the weapon stays on the camera side; it dips and comes back up
      const want = aimP.x - pos.x > .35 ? 1 : aimP.x - pos.x < -.35 ? -1 : hs; if (want !== hs) { hs = want; aimK = Math.min(aimK, .35); } }
    else if (speed > .35) face = Math.atan2(vel.x, vel.z);
    else if (mode === 'tend' && tendP) face = Math.atan2(tendP.cx + .3 - pos.x, 1.75 - pos.z);
    else if (mode === 'dock' || mode === 'todock' && dist < .3) face = 0;
    else face = clamp((look.x - pos.x) * .35, -.7, .7);
    const dy = wrapA(face - yaw), rate = (sprintK > .3 || aimP ? 14 : 7) * dt;
    const yawPrev = yaw; yaw += clamp(dy, -rate, rate); const turn = wrapA(yaw - yawPrev) / dt;
    bank += (clamp(-turn * speed * .05, -.35, .35) - bank) * Math.min(1, dt * 5);
    holder.position.copy(pos); holder.rotation.y = yaw;
    // ---- gait weights from speed: walk -> run -> sprint
    runK += (sstep(clamp((speed - 2.2) / 1.6, 0, 1)) - runK) * Math.min(1, dt * 6);
    sprintK += ((speed > 7 ? 1 : speed < 5 ? 0 : sprintK) - sprintK) * Math.min(1, dt * (speed > 7 ? 8 : 3));
    // skid: a hard stop out of a sprint plants the feet and leans back, kicking up dust
    const brake = clamp((-accS - 12) / 40, 0, 1) * (speed > .8 && speed < 9 ? 1 : 0);
    skidK = Math.max(skidK - dt * 2.2, brake * Math.max(sprintK, runK));
    tendK += ((mode === 'tend' && dist < .12 ? 1 : 0) - tendK) * Math.min(1, dt * 4);
    dockK += ((mode === 'dock' ? 1 : 0) - dockK) * Math.min(1, dt * (mode === 'dock' ? 1.5 : 6));
    const st = mode === 'dock' ? 'charging' : wakeT > 0 ? 'waking' : skidK > .3 ? 'skidding' : sprintK > .6 ? 'sprinting' : mode === 'tend' ? (tendK > .5 ? 'working' : 'to capsule') : mode === 'todock' ? 'returning'
      : speed > 2.4 ? 'running' : speed > .25 ? 'walking' : follow ? 'following' : 'standing by';
    status = st;
    // ---- look target (world): cursor on the lane, the capsule being worked, or the floor when charging
    if (aimP) look.copy(aimP);
    else if (mode === 'tend' && tendP) look.set(tendP.cx + .35, 1.3, 1.9);
    else if (io.ptrX != null && mode !== 'dock') look.set(io.ptrX, 1.4, LANE + 1);
    else look.set(pos.x + Math.sin(yaw) * 3, 1.5, pos.z + Math.cos(yaw) * 3 + 2);
    solve(dt, t, speed);
    write();
    // ---- glow
    const m = mats[0]; if (m) { const u = m.uniforms;
      u.uVisor.value = mix(1, .35 + .2 * Math.sin(t * 1.4), dockK) * (wakeT > 0 ? (Math.sin(t * 60) > 0 ? 1 : .2) : 1);
      u.uStatus.value = mode === 'dock' ? .5 + .5 * Math.sin(t * 2.2) : .9; }
    if (shadow) { shadow.position.set(pos.x, .012, pos.z); shadow.material.opacity = .55; }
    // motion smear: a few fading after-images trailing the body at sprint speed (one draw call, no extra skinning)
    if (smear) { const on = sprintK > .05 && !reduce; smear.visible = on;
      if (on) { const dir = Math.sign(vel.x) || 1, len = .5 + 2.6 * sprintK * Math.min(1, speed / 25);
        smear.position.set(pos.x - dir * (len / 2 + .1), .95, pos.z - .05); smear.scale.set(len, 1.6, 1); smear.material.uniforms.uA.value = .28 * sprintK; smear.material.uniforms.uDir.value = dir; } }
    // dust: kicked up by sprint foot strikes and skids
    if (dust && !reduce) { dustT -= dt; const rate = sprintK * .5 + skidK * 1.4;
      if (rate > .05 && dustT <= 0) { dustT = .03 / rate; const f = feet[(Math.random() * 2) | 0], fx = pos.x + f.sg * .1 * Math.cos(yaw);
        puff(fx, pos.z + (Math.random() - .5) * .3, -vel.x * (.04 + skidK * .05), skidK); }
      tickDust(dt); }
  }

  /* ---- the pose: procedural body, solved each frame ---- */
  const KNEE = new T.Vector3(0, 0, 1), ELB = { l: new T.Vector3(.4, -.5, -1), r: new T.Vector3(-.4, -.5, -1) }, AX = { l: new T.Vector3(1, 0, 0), r: new T.Vector3(-1, 0, 0) };
  const POLE = new T.Vector3(), K = new T.Vector3(), Tg = new T.Vector3(), hip = new T.Vector3(), ank = new T.Vector3(), fwd = new T.Vector3();
  function home(f, out) { return out.set(f.sg * (LEN.hipW || .1), 0, .01).applyAxisAngle(UPV, yaw).add(pos); }
  function solve(dt, t, speed) {
    const walkK = clamp(speed / 1.2, 0, 1) * (1 - sprintK) * (1 - skidK);
    // gait clock: cadence grows with speed; a run spends more of the cycle in the air
    const cad = clamp(.85 + .38 * speed, .85, 2.7), swingF = mix(.4, .62, runK);
    if (speed > .2) phase = (phase + mix(cad, 4.2, sprintK) * dt) % 1;
    const stance = (1 - swingF) / cad;
    // ---- feet: planted in the world, swung to a predicted landing spot, settle steps when standing
    let swinging = feet.some(f => f.sw);
    for (const f of feet) {
      const hm = home(f, v3.set(0, 0, 0)).clone();
      if (sprintK > .5 || skidK > .3) { f.plant.copy(hm); f.yaw = yaw; f.sw = null; f.cur = (f.cur || new T.Vector3()).copy(hm); f.curYaw = yaw; f.lift = 0; f.pitch = 0; continue; }
      const u = (phase - (f.i ? .5 : 0) + 1) % 1;
      if (speed > .2) {
        if (u < swingF && !f.sw) f.sw = { from: f.plant.clone(), fy: f.yaw, s: u / swingF, timed: false };
        if (f.sw && !f.sw.timed) { if (u < swingF) f.sw.s = Math.max(f.sw.s, u / swingF); else f.sw.s = 1; }
      } else if (f.sw && !f.sw.timed) f.sw.timed = true;
      if (!f.sw && speed <= .2 && !swinging && (f.plant.distanceTo(hm) > .09 || Math.abs(wrapA(f.yaw - yaw)) > .35)) { f.sw = { from: f.plant.clone(), fy: f.yaw, s: 0, timed: true }; swinging = true; }
      if (f.sw) {
        if (f.sw.timed) f.sw.s += dt / .3;
        const s = clamp(f.sw.s, 0, 1), left = (1 - s) * swingF / cad;
        const land = hm.clone().addScaledVector(vel, left + stance * .5);
        const k = sstep(s); f.cur = (f.cur || new T.Vector3()).lerpVectors(f.sw.from, land, k);
        f.lift = Math.sin(Math.PI * Math.pow(s, .75)) * (.07 + .035 * Math.min(speed, 4) + (f.sw.timed ? 0 : .02));
        f.curYaw = f.sw.fy + wrapA(yaw - f.sw.fy) * k; f.pitch = Math.sin(Math.PI * s) * (s < .5 ? .45 : -.3) * (1 + runK * .5);
        if (s >= 1) { f.plant.copy(land); f.yaw = yaw; f.sw = null; f.lift = 0; f.pitch = 0; }
      }
      if (!f.sw) { f.cur = (f.cur || new T.Vector3()).copy(f.plant); f.curYaw = f.yaw; f.lift = 0; f.pitch = 0; }
    }
    // ---- pelvis: lower with speed, bob twice per cycle, sway over the stance foot, crouch when charging
    const bob = walkK * (mix(.018, .05, runK) * Math.cos(phase * 4 * Math.PI) - mix(.01, .05, runK));
    const sway = walkK * (1 - runK) * .022 * Math.sin(phase * 2 * Math.PI);
    const sbob = sprintK * (.035 * Math.cos(phase * 4 * Math.PI) - .06) - skidK * .14;
    pelvisC.set(sway, R.pelvis.y + bob * (1 - sprintK) + sbob - .035 * dockK - .02 * tendK, -.02 * runK - skidK * .08);
    if (wakeT > 0) pelvisC.y -= .03 * Math.sin(wakeT / .55 * Math.PI);
    // keep both feet in reach: drop the pelvis rather than overstretch
    const reach = (LEN.thigh + LEN.calf) * .985;
    if (sprintK < .5 && skidK < .3) for (const f of feet) { toChar(f.cur, ank); ank.y = LEN.ankle + f.lift;
      const hd2 = (ank.x - pelvisC.x - f.sg * LEN.hipW) ** 2 + (ank.z - pelvisC.z) ** 2;
      const top = ank.y + Math.sqrt(Math.max(reach * reach - hd2, .01)) - (R.thigh_l.y - R.pelvis.y);
      if (pelvisC.y > top) pelvisC.y = top; }
    // ---- spine: lean into speed and acceleration, twist against the hips, bank into turns
    const lean = mix(.04, .3, runK) * walkK + clamp(accC * .02, -.12, .15) + sprintK * .5 - skidK * .75 + dockK * .08 + tendK * .1;
    const twist = walkK * mix(.1, .16, runK) * Math.sin(phase * 2 * Math.PI);
    setW('root', new T.Quaternion());
    setW('pelvis', qe(lean * 12, twist * 40, bank * 30));
    setW('spine_01', childOf('pelvis', qe(lean * 15, -twist * 18, 0)));
    setW('spine_02', childOf('spine_01', qe(lean * 15 + Math.sin(t * 1.6) * 1.2, -twist * 16, -bank * 8)));
    setW('chest', childOf('spine_02', qe(lean * 10 + Math.sin(t * 1.6 + .6) * 1.5, -twist * 14, -bank * 10)));
    // ---- head: steadied, looks at the target with limits, nods when charging
    fk();
    lookW.copy(look); toChar(lookW, v3); v3.sub(PP.chest);
    const lyaw = clamp(Math.atan2(v3.x, v3.z), -1.1, 1.1) * (1 - sprintK * .7), lpit = clamp(-Math.atan2(v3.y - .3, Math.hypot(v3.x, v3.z)), -.5, .6);
    const hq = qe(lpit / D2R * .6 + dockK * 22 - lean * 20 + (wakeT > 0 ? -18 * Math.sin(wakeT / .55 * Math.PI) : 0), lyaw / D2R * .55, 0, 'YXZ');
    setW('neck', qe(lpit / D2R * .4 + dockK * 10 - lean * 12, lyaw / D2R * .45, 0, 'YXZ'));
    setW('head', hq.multiply(qe(0, 0, -bank * 10)));
    // ---- arms: pendulums driven by the gait, pumped when running, pumped hard in a sprint; IK onto the capsule when working
    for (const s of ['l', 'r']) {
      const sg = s === 'l' ? 1 : -1, opp = feet[s === 'l' ? 1 : 0];
      const target = (walkK * mix(18, 45, runK) + sprintK * 68) * Math.sin(phase * 2 * Math.PI + (s === 'l' ? .7 : -.3) * Math.PI) - accC * 1.5;
      const a = arm[s]; a.v += ((target - a.sw) * 90 - a.v * 14) * dt; a.sw += a.v * dt;
      const down = mix(mix(74, 68, runK), 70, sprintK) - dockK * 4 - skidK * 25, back = dockK * 8 - skidK * 30;
      const elbow = mix(mix(14, 85, runK), 95, sprintK) + dockK * 6 + 3 * Math.sin(t * 1.3 + sg);
      setW('clavicle_' + s, childOf('chest', qe(0, 0, sg * (runK * -4 - sprintK * 4))));
      setW('upperarm_' + s, childOf('clavicle_' + s, qe(back - a.sw, 0, -sg * down)));
      setW('lowerarm_' + s, childOf('upperarm_' + s, qe(0, -sg * elbow, 0)));
      setW('hand_' + s, childOf('lowerarm_' + s, qe(0, 0, -sg * 6)));
    }
    if (tendK > .01 && tendP) {
      fk();
      // working on the side panel of the opened capsule: one hand taps through a small pattern, the other steadies on the rim
      const cyc = Math.floor(t / .7), ph = (t % .7) / .7, tap = Math.max(0, Math.sin(ph * Math.PI * 2)) * .03;
      const spots = [[.0, 1.28], [.04, 1.2], [-.03, 1.34], [.02, 1.14]], sp = spots[cyc % 4];
      const HT = { r: new T.Vector3(tendP.cx + .47 + tap, sp[1], 1.78 + sp[0]), l: new T.Vector3(tendP.cx + .5, 1.5, 2.12) };
      for (const s of ['l', 'r']) {
        toChar(HT[s], Tg); const sh = PP['upperarm_' + s];
        twoBone(sh, Tg, LEN.upper, LEN.lower, ELB[s], K, ank);
        const wu = aimAlong(AX[s], v1.copy(K).sub(sh), new T.Quaternion()), wl = aimAlong(AX[s], v1.copy(ank).sub(K), new T.Quaternion());
        W['upperarm_' + s].slerp(wu, tendK); W['lowerarm_' + s].slerp(wl, tendK);
        W['hand_' + s].slerp(childOf('lowerarm_' + s, qe(0, 0, s === 'l' ? -20 : 25)), tendK);
      }
    }
    // ---- aim: a shouldered two-hand hold. The chest turns into the shot, the stock sits in the right shoulder pocket,
    // the right hand on the grip under it, the left hand forward on the handguard; both elbows bent and tucked down.
    if (aimK > .01) {
      fk();
      toChar(aimP || lookW, Tg); v2.copy(Tg).sub(PP.chest);
      const tw = aimP ? clamp(Math.atan2(v2.x, v2.z), -.9, .9) * aimK : 0;
      // twist the upper body toward the target (spine_02 and chest share it) and lean a little into the weapon
      const qa = qYaw(tw * .45).multiply(qe(4 * aimK, 0, 0));
      W.spine_02.premultiply(qa); W.chest.premultiply(qa); W.chest.premultiply(qYaw(tw * .1));
      for (const s of ['l', 'r']) { W['clavicle_' + s].premultiply(qYaw(tw * .55)); }
      fk();
      // the shoulder pocket: just inside and below the stock-side shoulder joint, a touch forward
      const th = hs > 0 ? 'r' : 'l', sh2 = hs > 0 ? 'l' : 'r';
      const pocket = v3.copy(PP['upperarm_' + th]).add(new T.Vector3(.07 * hs, -.07, .07).applyQuaternion(W.chest));
      dirC.copy(Tg).sub(pocket).normalize(); if (!aimP) dirC.set(-.2 * hs, -.75, 1).normalize();
      const up = new T.Vector3(0, 1, 0).addScaledVector(dirC, -dirC.y).normalize();
      const back = kick * .07;
      const HT = { [th]: pocket.clone().addScaledVector(dirC, .24 - back).addScaledVector(up, -.07 + kick * .02),
                   [sh2]: pocket.clone().addScaledVector(dirC, .43 - back).addScaledVector(up, -.08 + kick * .03) };
      // elbow poles: the trigger elbow out to the side and down, the support elbow down under the handguard
      const PO = { [th]: new T.Vector3(-hs, -1.2, -.3).applyQuaternion(W.chest), [sh2]: new T.Vector3(.35 * hs, -1, 0).applyQuaternion(W.chest) };
      for (const s of ['l', 'r']) {
        const sh = PP['upperarm_' + s]; twoBone(sh, HT[s], LEN.upper, LEN.lower, PO[s], K, ank);
        if (s === th) gripW.copy(ank);
        const wu = aimAlong(AX[s], v1.copy(K).sub(sh), new T.Quaternion()), wl = aimAlong(AX[s], v1.copy(ank).sub(K), new T.Quaternion());
        W['upperarm_' + s].slerp(wu, aimK); W['lowerarm_' + s].slerp(wl, aimK);
        // the hands close around the weapon: aligned with it, not with the forearm
        W['hand_' + s].slerp(aimAlong(AX[s], dirC, new T.Quaternion()), aimK);
      }
      // char space -> world
      gripW.applyAxisAngle(UPV, yaw).add(pos); dirW.copy(dirC).applyAxisAngle(UPV, yaw);
    }
    // ---- legs: two-bone IK onto the feet, knees toward the heading; cycled in place in a sprint
    fk();
    for (const f of feet) {
      const s = f.s; hip.copy(PP['thigh_' + s]);
      toChar(f.cur, ank); ank.y = LEN.ankle + f.lift;
      const fy = wrapA(f.curYaw - yaw);
      fwd.set(Math.sin(fy) * .5, 0, 1).normalize();
      twoBone(hip, ank, LEN.thigh, LEN.calf, POLE.copy(fwd), K, Tg);
      const wt = aimDown(v2.copy(K).sub(hip), fwd, new T.Quaternion()), wc = aimDown(v2.copy(Tg).sub(K), fwd, new T.Quaternion());
      const wf = qYaw(fy).multiply(qe(f.pitch / D2R, 0, 0));
      // sprint: past a few metres a second the stride outruns real footsteps, so the legs cycle in place
      // (high knee drive, heel kick) while the body skims along the ground; a skid braces both legs forward
      const sk = Math.max(sprintK, skidK);
      if (sk > .001) { const u = (phase - (f.i ? .5 : 0) + 1) % 1, a = u * Math.PI * 2;
        let th = -55 * Math.sin(a) - 12, kn = 18 + 85 * (.5 + .5 * Math.sin(a - 2.2)), ft = -10 + 25 * Math.sin(a + .6);
        if (skidK > 0) { th = mix(th, f.i ? -18 : -48, skidK); kn = mix(kn, f.i ? 55 : 22, skidK); ft = mix(ft, -12, skidK); }
        const tt = W.pelvis.clone().multiply(qe(th, 0, f.sg * -3)), tc = tt.clone().multiply(qe(kn, 0, 0));
        wt.slerp(tt, sk); wc.slerp(tc, sk); wf.slerp(tc.clone().multiply(qe(ft, 0, 0)), sk); }
      W['thigh_' + s].copy(wt); W['calf_' + s].copy(wc); W['foot_' + s].copy(wf);
      W['toe_' + s].copy(wf).multiply(qe(f.sw ? -f.pitch / D2R * .5 : 0, 0, 0));
    }
  }

  /* ---- write the canonical pose onto the bound skeleton ---- */
  function write() {
    for (const [n, p] of JOINTS) {
      const B = BIND[n]; if (!B || !p) continue;
      // delta in the parent's posed frame, re-expressed in the bone's own rest frame
      q1.copy(W[p]).invert().multiply(W[n]);
      q2.copy(B.qWi).multiply(q1).multiply(B.qW);
      B.b.quaternion.copy(B.qL).multiply(q2);
      if (n === 'pelvis') B.b.position.copy(pelvisC).applyMatrix4(B.pInv);
    }
  }

  /* ---- cheap extras: a contact shadow, a sprint smear, dust ---- */
  const shadow = new T.Mesh(new T.CircleGeometry(.42, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .5, depthWrite: false }));
  shadow.scale.set(1, 1, .7); shadow.renderOrder = 1; scene.add(shadow);
  // smear: horizontal speed lines fading away from the body, broken into scan rows like the print pass
  const smear = reduce ? null : new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { uA: { value: 0 }, uDir: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uA, uDir; varying vec2 vUv;
      float h(float x){ return fract(sin(x * 91.7) * 43758.5); }
      void main(){ float x = uDir > 0.0 ? vUv.x : 1.0 - vUv.x; float row = floor(vUv.y * 22.0);
        float len = 0.35 + 0.65 * h(row), on = step(1.0 - len, x) * step(0.5, h(row + 7.0));
        float a = on * x * x * uA * (1.0 - abs(vUv.y - 0.5) * 1.6);
        gl_FragColor = vec4(vec3(0.72, 0.74, 0.72), a); }` }));
  if (smear) { smear.visible = false; smear.renderOrder = 2; scene.add(smear); }
  const ND = 90, dust = reduce ? null : (() => {
    const g = new T.BufferGeometry(), p = new Float32Array(ND * 3).fill(-50), a = new Float32Array(ND);
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aA', new T.BufferAttribute(a, 1));
    const m = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: new T.Color(C.dust) } },
      vertexShader: 'attribute float aA; varying float vA; void main(){ vA = aA; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = (14.0 + 30.0 * (1.0 - aA)) / -mv.z * 6.0; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform vec3 uC; varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d); if (r > 0.25) discard; gl_FragColor = vec4(uC, vA * 0.5 * (1.0 - r * 4.0)); }' }));
    m.frustumCulled = false; scene.add(m); return { m, p, a, v: new Float32Array(ND * 3), life: new Float32Array(ND), n: 0 }; })();
  function puff(x, z, vx, big) { if (!dust) return; const i = dust.n++ % ND;
    dust.p[i * 3] = x; dust.p[i * 3 + 1] = .03; dust.p[i * 3 + 2] = z; dust.v[i * 3] = vx + (Math.random() - .5) * .6; dust.v[i * 3 + 1] = .25 + Math.random() * (.4 + big * .5); dust.v[i * 3 + 2] = (Math.random() - .3) * .5; dust.life[i] = .6 + big * .5; }
  function tickDust(dt) { let any = false;
    for (let i = 0; i < ND; i++) { if (dust.life[i] <= 0) { dust.a[i] = 0; continue; } any = true; dust.life[i] -= dt;
      for (let k = 0; k < 3; k++) dust.p[i * 3 + k] += dust.v[i * 3 + k] * dt; dust.v[i * 3] *= Math.pow(.05, dt); dust.v[i * 3 + 1] -= .3 * dt; dust.a[i] = Math.max(0, Math.min(1, dust.life[i] / .6)); }
    if (any || dust.m.visible) { dust.m.geometry.attributes.position.needsUpdate = true; dust.m.geometry.attributes.aA.needsUpdate = true; } }

  usePlaceholder();
  // settle the first pose
  for (let i = 0; i < 3; i++) update(1 / 60, 0, { cx: pos.x, ptrX: null, half: 5 });

  return {
    get x() { return pos.x; }, get z() { return pos.z; }, get mode() { return mode; }, get status() { return status; }, get following() { return follow; },
    U, get light() { return mode === 'dock' ? .35 : .5; },
    get goalX() { return goal.x; }, get speed() { return speedS; },
    // aim(p): point the weapon at world point p (null lowers it); grip: where the right hand holds it, its pointing direction, how raised it is
    aim(p) { if (p) { (aimP = aimP || new T.Vector3()).copy(p); if (mode === 'dock') wake(); } else aimP = null; },
    recoil(k = 1) { kick = Math.min(1.5, kick + k); }, get grip() { return { p: gripW, d: dirW, k: aimK }; },
    update, follow: cmdFollow, dock, goTo, stroll, tend, release, loadModel, useModel, holder,
    dispose() { scene.remove(holder, shadow); if (smear) scene.remove(smear); if (dust) scene.remove(dust.m); mats.forEach(m => m.dispose()); }
  };
}

window.KoyoRobot = { create, JOINTS, REQUIRED, autoMap };
})();
