/* Karatto to look at: the .bin model, its materials in the shared light, the sign in front of its face, the marker on the floor.
   Every vertex belongs to one joint, so the vertex shader needs one matrix (three rows in uJ) and no bones. */
import * as T from '../../lib/three.module.js';
const rgb = h => new T.Color(h);
// the blue of the mustard goes a little below zero further down: the tone mapping would wash it out to beige
// colour, roughness, metalness, glow. Matte: only plain, rough values
const PAL = { shell: ['#d6d6d1', .74, 0, 0], amber: ['#d9a300', .62, 0, 0], gunmetal: ['#4a4d52', .56, .45, 0], steel: ['#8D9092', .5, .6, 0], glow: ['#ffb400', .6, 0, 1], black: ['#17181a', .72, .1, 0], glass: ['#08090a', .38, 0, 0], graphite: ['#2f3135', .66, .2, 0], rubber: ['#101011', .86, 0, 0] };

export async function loadModel(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('Karatto model: ' + r.status + ' ' + url); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), at = 8 + n, geo = {};
  for (const [name, s] of Object.entries(head.sets)) {
    const P = new Int16Array(b, at + s.P, s.n * 3), N = new Int8Array(b, at + s.N, s.n * 3), A = new Uint8Array(b, at + s.A, s.n * 2), p = new Int16Array(s.n * 4), q = new Int8Array(s.n * 4), a = new Uint8Array(s.n * 4);
    for (let i = 0; i < s.n; i++) { for (let e = 0; e < 3; e++) { p[i * 4 + e] = P[i * 3 + e]; q[i * 4 + e] = N[i * 3 + e]; } a[i * 4] = A[i * 2]; a[i * 4 + 1] = A[i * 2 + 1]; }
    const g = geo[name] = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 4)); g.setAttribute('normal', new T.BufferAttribute(q, 4, true)); g.setAttribute('aA', new T.BufferAttribute(a, 4)); if (s.U != null) g.setAttribute('uv', new T.BufferAttribute(new Uint16Array(b, at + s.U, s.n * 2).slice(), 2, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(b, at + s.I, s.t * 3).slice(), 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 3);
  }
  return { joints: head.joints, mats: head.mats, geo };
}

export async function createBody({ scene, base, quality }) {
  const dir = base + 'karatto/', high = quality !== 'low', tl = new T.TextureLoader(), tex = u => new Promise(k => tl.load(u, k, undefined, () => { console.warn('Karatto: picture not found', u); k(new T.DataTexture(new Uint8Array(4), 1, 1)); }));
  const [lo, hi, ink, sym] = await Promise.all([loadModel(dir + 'karatto-low.bin'), high ? loadModel(dir + 'karatto-high.bin') : null, tex(dir + 'karatto-ink.webp'), tex(dir + 'holo-symbols.png')]);
  const joints = lo.joints, NJ = joints.length, rows = new Float32Array(NJ * 12), main = hi || lo; ink.flipY = false; ink.colorSpace = T.SRGBColorSpace; ink.anisotropy = high ? 8 : 2; ink.needsUpdate = true;
  const U = { uJ: { value: rows }, uCut: { value: 2 }, uFade: { value: 1 }, uGlow: { value: .95 }, uPal: { value: main.mats.map(m => { const c = rgb(PAL[m][0]); if (m === 'amber' || m === 'glow') c.b = -.07; return c; }) }, uPm: { value: main.mats.map(m => new T.Vector3(...PAL[m].slice(1))) } };
  const VERT = `attribute vec4 aA; uniform vec4 uJ[${NJ * 3}]; varying vec3 vCell;
vec3 kPos(vec3 p, vec3 n, float out_){ int j = int(aA.x + 0.5) * 3; vec4 a = uJ[j], b = uJ[j + 1], c = uJ[j + 2], q = vec4(p * ${(200 / 32767).toExponential(8)}, 1.0); vCell = q.xyz; return (vec3(dot(a, q), dot(b, q), dot(c, q)) + n * out_) * 0.01; }
vec3 kNor(vec3 n){ int j = int(aA.x + 0.5) * 3; return normalize(vec3(dot(uJ[j].xyz, n), dot(uJ[j + 1].xyz, n), dot(uJ[j + 2].xyz, n))); }\n`;
  const CUT = 'uniform float uCut; varying vec3 vCell; float kHash(){ vec3 p = floor(vCell / 7.0); return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }\n', FADE = 'uniform float uFade; float kBay(vec2 p){ return fract(52.9829189 * fract(dot(floor(p), vec2(0.06711056, 0.00583715)))); }\n';
  // the joints, the colours of the parts, the square cells of a weapon that comes or goes, the fade when the camera is very near
  const patch = (m, { own = 0, out = 0, pal = false, depth = false }) => { m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
      s.vertexShader = (pal ? `uniform vec3 uPal[${main.mats.length}]; uniform vec3 uPm[${main.mats.length}]; varying vec3 vPc; varying vec3 vPm;\n` : '') + VERT + s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = kNor(normal);').replace('#include <begin_vertex>', `vec3 transformed = kPos(position, kNor(normal), ${out.toFixed(3)});${pal ? ' int km = int(aA.y + 0.5); vPc = uPal[km]; vPm = uPm[km];' : ''}`);
      let f = s.fragmentShader; const cut = own ? 'float kh = kHash(); if (kh > uCut) discard;\n' : ''; f = f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + cut + (depth ? '' : 'if (uFade < 0.999 && kBay(gl_FragCoord.xy) >= uFade) discard;\n'));
      if (pal) f = f.replace('#include <color_fragment>', 'diffuseColor.rgb = vPc;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vPm.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vPm.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vPc * vPm.z * uGlow;' + (own ? ' if (uCut < 1.0 && kh > uCut - 0.14) totalEmissiveRadiance += vec3(1.0, 0.5, -0.05) * 0.9;' : ''));
      s.fragmentShader = CUT + (depth ? '' : FADE) + (pal ? 'varying vec3 vPc; varying vec3 vPm; uniform float uGlow;\n' : '') + f; }; m.customProgramCacheKey = () => ['karatto', own, out, pal, depth].join(); return m; };
  const skin = own => patch(new T.MeshStandardMaterial({ side: T.DoubleSide, shadowSide: T.DoubleSide }), { own, pal: true }), print = own => patch(new T.MeshStandardMaterial({ map: ink, transparent: true, depthWrite: false, roughness: .78, side: T.FrontSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { own, out: high ? .06 : .2 }), deep = own => patch(new T.MeshDepthMaterial({ side: T.DoubleSide }), { own, depth: true });
  const M = [skin(0), skin(1)], I = [print(0), print(1)], Dm = [deep(0), deep(1)], group = new T.Group(); group.name = 'karatto'; group.matrixAutoUpdate = false; scene.add(group); const mesh = {}, noRay = () => {};
  const add = (g, m, o) => { const q = new T.Mesh(g, m); Object.assign(q, { frustumCulled: false, matrixAutoUpdate: false, raycast: noRay }, o); group.add(q); return q; };
  const ghost = high && new T.ShaderMaterial({ vertexShader: 'void main(){ gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }', fragmentShader: 'void main(){ discard; }', colorWrite: false, depthWrite: false });      // only for the shadow
  for (const n of ['body', 'spear', 'laser']) { const o = n === 'body' ? 0 : 1; mesh[n] = [add(main.geo[n], M[o], { receiveShadow: true, castShadow: !high, customDepthMaterial: Dm[o] }), add(main.geo[n + 'Ink'], I[o], { receiveShadow: true, renderOrder: 2 })]; if (high) mesh[n].push(add(lo.geo[n], ghost, { castShadow: true, customDepthMaterial: Dm[o] })); }

  /* the sign in front of its face: Jeff's smallest size, green #A8F000, close to the head */
  sym.minFilter = T.LinearMipmapLinearFilter; sym.needsUpdate = true; const fu = { m: { value: sym }, uA: { value: 20 }, uB: { value: 20 }, uP: { value: 1 }, uT: { value: 0 }, uFade: U.uFade, uC: { value: rgb('#A8F000') } };
  const face = add(new T.PlaneGeometry(27 * .4, 27 * .4), new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, toneMapped: false, uniforms: fu, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D m; uniform float uA, uB, uP, uT, uFade; uniform vec3 uC; varying vec2 vU; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float s(float n){ vec2 q = gl_FrontFacing ? vU : vec2(1.0 - vU.x, vU.y); return texture2D(m, (vec2(mod(n, 8.0), 4.0 - floor(n / 8.0)) + q) / vec2(8.0, 5.0)).r; }
      void main(){ float a = h(floor(vU * 12.0)) < uP ? s(uB) : s(uA); a *= 0.84 + 0.16 * step(0.3, fract(vU.y * 26.0 - uT)); gl_FragColor = vec4(mix(uC * 0.05, uC, clamp(a * 1.1, 0.0, 1.0)), (a * 0.78 + 0.2) * uFade);\n#include <colorspace_fragment>\n }` }), { renderOrder: 5 });
  const FM = new T.Matrix4().makeScale(.01, .01, .01), FP = new T.Matrix4().setPosition(0, 173.2, 32), fm = new T.Matrix4(), IDLE = [20, 10, 26, 1, 20, 8, 25, 6]; let symT = 0, symN = 0;

  /* a soft dark spot under each foot: keeps it on the floor when the shadow is far or off */
  const spotG = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), spotM = new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { a: { value: .36 } }, vertexShader: 'varying vec2 v; varying float k; void main(){ v = uv - 0.5; k = instanceMatrix[1][1]; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform float a; varying vec2 v; varying float k; void main(){ gl_FragColor = vec4(0.0, 0.0, 0.0, a * k * smoothstep(0.5, 0.05, length(v))); }' });
  const spots = new T.InstancedMesh(spotG, spotM, 3); Object.assign(spots, { frustumCulled: false, raycast: noRay, renderOrder: 1 }); scene.add(spots); const sm = new T.Matrix4(), e = sm.elements;
  function spot(i, x, z, yaw, w, l, k) { const c = Math.cos(yaw), s = Math.sin(yaw); e[0] = c * w; e[2] = -s * w; e[8] = s * l; e[10] = c * l; e[5] = k; e[12] = x; e[13] = .006; e[14] = z; spots.setMatrixAt(i, sm); }

  /* the marker where it walks to: a square that closes, with a cross */
  const mark = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { t: { value: 0 }, a: { value: 1 }, c: { value: rgb('#DBA511') } }, vertexShader: 'varying vec2 v; void main(){ v = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float t, a; uniform vec3 c; varying vec2 v; float box(vec2 p, float r, float w){ float d = max(abs(p.x), abs(p.y)); return step(r - w, d) * step(d, r); }
      void main(){ vec2 p = abs(v); float r = mix(0.48, 0.30, 1.0 - pow(1.0 - min(t * 3.0, 1.0), 3.0)); float k = box(v, r, 0.035) * step(r * 0.42, min(p.x, p.y)) + step(max(p.x, p.y), 0.045); if (k < 0.5) discard; gl_FragColor = vec4(c, a);\n#include <colorspace_fragment>\n }` })); Object.assign(mark, { visible: false, renderOrder: 3, raycast: noRay, frustumCulled: false }); mark.position.y = .012; mark.scale.setScalar(.62); scene.add(mark);

  let cut = 1, shown = 'spear';
  function show(w) { shown = w; for (const n of ['spear', 'laser']) for (const q of mesh[n]) q.visible = n === w; }
  show('spear');
  return { joints, group, mark, fade: U.uFade, triangles: Object.fromEntries(Object.entries(main.geo).map(([n, g]) => [n, g.index.count / 3])), get shown() { return shown; },
    setCut(v) { cut = v; U.uCut.value = v >= 1 ? 2 : v; }, show, set visible(v) { group.visible = spots.visible = v; },
    draw(m, dt, t, sign) {
      const J = m.J, st = m.st; for (let i = 0, k = 0; i < NJ; i++, k += 12) { const a = J[joints[i]].elements; rows[k] = a[0]; rows[k + 1] = a[4]; rows[k + 2] = a[8]; rows[k + 3] = a[12]; rows[k + 4] = a[1]; rows[k + 5] = a[5]; rows[k + 6] = a[9]; rows[k + 7] = a[13]; rows[k + 8] = a[2]; rows[k + 9] = a[6]; rows[k + 10] = a[10]; rows[k + 11] = a[14]; }
      group.matrix.makeRotationY(st.yaw).setPosition(st.x, 0, st.z); group.matrixWorldNeedsUpdate = true;
      fu.uT.value = t; fu.uP.value = Math.min(1, fu.uP.value + dt * 4); if (t - symT > 3.4 || t < symT) { symT = t; symN++; } const n = sign ?? IDLE[symN % IDLE.length]; if (n !== fu.uB.value && fu.uP.value >= 1) { fu.uA.value = fu.uB.value; fu.uB.value = n; fu.uP.value = 0; }
      face.matrix.copy(FM).multiply(fm.copy(J.head).multiply(FP)); face.matrixWorldNeedsUpdate = true;
      for (const f of m.feet) { const k = 1 - Math.min(1, (f.lift || 0) / .16); spot(f.i, f.x, f.z, f.yaw, .3, .48, .35 + .65 * k); } spot(2, st.x, st.z, st.yaw, 1.15, 1.0, .5); spots.instanceMatrix.needsUpdate = true;
    },
    dispose() { for (const o of [group, spots, mark]) scene.remove(o); for (const g of [lo, hi]) if (g) for (const n in g.geo) g.geo[n].dispose(); for (const m of [...M, ...I, ...Dm]) m.dispose(); ink.dispose(); sym.dispose(); } };
}
