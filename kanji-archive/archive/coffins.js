/* The coffins of the archive: KAN-01 (white, hard) and KAN-01V (the same one, vacuum sealed in mustard film).
   Built from the project's own models by work/coffins/build/*.py. One shader per type and level, everything instanced:
   an instance is only (item number, fade); position, turn and variation sit in one small data texture. */
import * as T from '../lib/three.module.js';

const H_HOOK = 3.10, FOOT = .24, CELLS = 21, PER = CELLS * CELLS, TW = 256;      // see work/coffin-size.md
const VERT = /* glsl */`
attribute vec4 aX; attribute vec3 aI; uniform highp sampler2D uD; uniform float uTime, uLife; uniform vec4 uHi, uOp, uSe; uniform vec3 uCam; flat varying float vS;
varying vec3 vO; varying vec2 vQ; varying vec2 vAT; flat varying float vK; flat varying float vF; flat varying vec4 vI; flat varying vec4 vV; flat varying vec3 vRx, vRy;
mat3 cR; vec3 cP; vec3 cT;
void cof(){
  int i = int(aI.x + .5); ivec2 b = ivec2((i % ${TW}) * 3, i / ${TW}); vec4 a = texelFetch(uD, b, 0), c = texelFetch(uD, b + ivec2(1, 0), 0); vV = texelFetch(uD, b + ivec2(2, 0), 0);
  float hi = float(i) == uHi.x ? uHi.y : float(i) == uHi.z ? uHi.w : 0., op = float(i) == uOp.x ? uOp.y : float(i) == uOp.z ? uOp.w : 0.;
  vS = float(i) == uSe.x ? uSe.y : float(i) == uSe.z ? uSe.w : 2.; vK = aX.x; vF = aI.y; vI = vec4(c.z, c.w, hi, op); vO = position * 1e-4; vQ = uv; vAT = aX.yw / 255.; cP = vO; float pt = aX.z;
  if (pt > .5 && pt < 1.5) { float s1 = smoothstep(0., .4, op), s2 = smoothstep(.3, 1., op); cP.z += .115 * s1; cP.y -= .415 * s2; }
  else if (pt > 1.5) { if (op < .002) cP = vec3(0., ${H_HOOK - .05}, 0.); else if (pt > 2.5) { vec2 m = vec2(0., ${FOOT + 1.0075}); float g = smoothstep(.35, 1., op); cP.xy = m + (cP.xy - m) * (.55 + .45 * g); cP.z += .02 * sin(uTime * 1.1); cP.y += .008 * sin(uTime * .8); } }
  float ph = c.w * 37., near = 1. - smoothstep(14., 24., distance(uCam, a.xyz)), sw = near * vV.w;
  #ifdef FILM
  if (vS < 1. && vK > 9.5) { float lo = 1. - .52 * smoothstep(.46, .53, vS) - .48 * smoothstep(.62, .69, vS), sh = smoothstep(-.1, .5, cP.y) * smoothstep(2.62, 2.1, cP.y), sg = vK > 10.5 ? -1. : 1., pull = (smoothstep(.45, .47, vS) * (1. - smoothstep(.53, .57, vS)) + smoothstep(.61, .63, vS) * (1. - smoothstep(.69, .73, vS))) * .5;
    cP.x *= 1. + .05 * lo * sh; cP.z += sg * lo * sh * (.10 + .10 * (1. - smoothstep(.0, .5, abs(cP.x))) + .018 * sin(uTime * 5. + cP.y * 6. + cP.x * 9.)) + pull * .012 * sin(uTime * 46. + cP.y * 30.); }
  { float loose = (1. - vAT.y) * smoothstep(2.3, .3, cP.y) * near; cP.z += loose * .0045 * sin(uTime * 1.7 + cP.y * 5. + cP.x * 7. + ph) ; }
  #endif
  float rx = c.x + sw * (.0065 + .016 * uLife) * sin(uTime * .83 + ph), rz = c.y + aI.z + sw * (.0045 + .012 * uLife) * sin(uTime * .61 + ph * 1.7), ry = a.w + sw * (.012 + .03 * uLife) * sin(uTime * .37 + ph * 2.3);
  float cx = cos(rx), sx = sin(rx), cz = cos(rz), sz = sin(rz), cy = cos(ry), sy = sin(ry);
  cR = mat3(cy, 0., -sy, 0., 1., 0., sy, 0., cy) * mat3(1., 0., 0., 0., cx, sx, 0., -sx, cx) * mat3(cz, sz, 0., -sz, cz, 0., 0., 0., 1.);
  vRx = cR[0]; vRy = cR[1]; cT = a.xyz + vec3(0., ${H_HOOK.toFixed(2)}, 0.) + cR * (cP - vec3(0., ${H_HOOK.toFixed(2)}, 0.));
}
`;
const FADE = /* glsl */`if (vF < .999) { float n = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); if (vF > 0. ? n >= vF : n < -vF) discard; }`;
const FRAG = /* glsl */`
flat varying float vS; varying vec3 vO; varying vec2 vQ; varying vec2 vAT; flat varying float vK; flat varying float vF; flat varying vec4 vI; flat varying vec4 vV; flat varying vec3 vRx, vRy;
uniform highp sampler2DArray uG; uniform sampler2D uC, uN, uA, uPr, uC2, uN2, uDs; uniform float uTime;
float gR, gM, gAO, gLen; vec3 gE; 
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
// one glyph. q = place in the cell (0..1, y up), g = number in the atlas. Result: share of ink
float glyph(float g, vec2 q, vec2 dx, vec2 dy, float soft){
  if (any(lessThan(q, vec2(.01))) || any(greaterThan(q, vec2(.99)))) return 0.;
  float l = floor(g / ${PER}. + .0001), k = g - l * ${PER}., r = floor(k / ${CELLS}. + .0001), c = k - r * ${CELLS}.; vec3 u = vec3((c + q.x) / ${CELLS}., (r + 1. - q.y) / ${CELLS}., l);
  vec2 gx = vec2(dx.x, -dx.y) / ${CELLS}., gy = vec2(dy.x, -dy.y) / ${CELLS}.; float m = 14. / 2016.; gx *= min(1., m / max(length(gx), 1e-7)); gy *= min(1., m / max(length(gy), 1e-7));
  float s = textureGrad(uG, u, gx, gy).r - .503; float w = max(.5 * (length(dx) + length(dy)), .004) + soft; return clamp(.5 + s * (14. / 96.) / w, 0., 1.);
}
`;
const NORM = `{ mat3 R = mat3(vRx, vRy, cross(vRx, vRy)); vec3 nn = NMAP; if (dot(nn, nn) > 0.) normal = normalize(mat3(viewMatrix) * (R * nn)); }`;
const TAIL = /* glsl */`
{ float nv = saturate(dot(normal, normalize(vViewPosition))); outgoingLight += vI.z * (pow(1. - nv, 2.2) * vec3(1., .93, .80) * .75 + diffuseColor.rgb * vec3(1., .97, .90) * .22); }
#include <opaque_fragment>`;
// Filmic curves turn mustard into sand. Here the curve only sets the brightness; the colour itself is kept, and very bright gloss runs out to white
const TONE = /* glsl */`
#if defined( TONE_MAPPING )
{ vec3 c = max(gl_FragColor.rgb, vec3(0.)); const vec3 W = vec3(.2126, .7152, .0722); float y = max(dot(c, W), 1e-5), yt = dot(toneMapping(vec3(y)), W); yt = pow(yt, 1.30) * 1.08; vec3 o = c / y * yt; float m = max(o.r, max(o.g, o.b)); if (m > 1.) o = mix(o / m, vec3(1.), clamp((m - 1.) * .55, 0., 1.)); vec3 a = toneMapping(c); a *= yt / max(dot(a, W), 1e-5); gl_FragColor.rgb = mix(a, o, .85); }
#endif`;
// the ink of the kanji: on the big field in front, or on the face plate
const KAN_GLYPH = /* glsl */`
vec2 P = vec2(vO.x, vO.y - ${FOOT}); vec2 Px = dFdx(P), Py = dFdy(P); float ink = 0.; bool big = abs(P.x) < .262 && abs(P.y - 1.0075) < .262 && vO.z > .06; bool fc = abs(P.x) < .06 && abs(P.y - 1.845) < .06 && vO.z > .09;
if (big) ink = glyph(vI.x, (P - vec2(0., 1.0075)) / .53 + .5, Px / .53, Py / .53, .0); else if (fc) ink = glyph(vI.x, (P - vec2(0., 1.845)) / .112 + .5, Px / .112, Py / .112, 0.);`;
const KAN_NEAR = /* glsl */`
{ int k = int(vK + .5); vec3 c = vec3(.013, .013, .0145); gR = .5; gM = 0.; gE = vec3(0.); gAO = vAT.x; gLen = 1.; ${KAN_GLYPH}
  if (k == 0) {
    float ao = texture2D(uA, vQ).r; gAO = ao; c = vec3(.60, .605, .58) * vV.x; gR = .56; bool fr = vO.z > .03;
    float ch = P.y < .10 ? .036 : P.y < 1.35 ? mix(.036, .060, (P.y - .10) / 1.25) : P.y < 1.52 ? .060 : mix(.060, .044, (P.y - 1.52) / .20);
    float g1 = vn(vec2(vO.x * 9. + vI.y * 50., vO.y * 2.2 + vO.z * 5.)), g2 = vn(vec2(vO.x * 60. + vI.y * 90., vO.y * 7. + vO.z * 40.)); float dirt = vV.z * (.30 + .9 * g1 * g2 + .9 * (1. - ao)); c = mix(c, c * vec3(.70, .64, .53), clamp(dirt, 0., .8)); gR += .12 * (g2 - .5);
    if (fr) { vec2 q = (P - vec2(-.16, .20)) / vec2(.40, 1.74); vec4 lb = vec4(-.146, -.062, .710, .745); if (P.x > lb.x && P.x < lb.y && P.y > lb.z && P.y < lb.w) c = vec3(.65, .365, .008);
      if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) if (!big) ink = max(ink, texture2D(uPr, q).r); c = mix(c, vec3(.007), ink * .96); }
    if ((fr && abs(P.x) < ch && P.y > .0905 && P.y < 1.76 && vO.z < .20) && vAT.x > -1.) { float in_ = big ? 0. : smoothstep(ch, ch - .003, abs(P.x)); c = mix(c, vec3(.012), in_); }
    if (P.y < .0745) c = vec3(.012, .012, .013);
  }
  else if (k == 1) { c *= .8 + .5 * vV.x * h21(floor(P * vec2(9., 20.))); if (big && abs(P.x) < .075) c = mix(vec3(.60, .605, .58) * vV.x, vec3(.007), ink * .96); }
  else if (k == 2) { c = vec3(.50, .51, .52); gR = .42; gM = .6; }
  else if (k == 3) { c = vec3(.65, .365, .008); }
  else if (k == 4) { c = vec3(.65, .365, .008) * (.96 + .06 * vV.x); gR = .48; if (!fc) { vec2 q = (P - vec2(-.16, .20)) / vec2(.40, 1.74); ink = texture2D(uPr, q).r; } c = mix(c, vec3(.007), ink * .97); }
  else if (k == 5) { vec3 d = texture2D(uDs, vQ).rgb; c = vec3(.01); gE = d * vec3(1.7, 1.9, 1.5); gR = .2; }
  else if (k == 6) { float o = smoothstep(.1, .8, vI.w), h = (P.y - .80) / .415; float ed = exp(-pow((abs(vO.x) - .150) / .055, 2.)); float gl = glyph(vI.x, (P - vec2(0., 1.0075)) / .50 + .5, vec2(.09, 0.), vec2(0., .09), .10); float rib = smoothstep(.0, .06, abs(fract(P.y * 24.) - .5)); c = vec3(.45, .30, .16); gE = o * vec3(1., .46, .09) * .50 * (.22 + 1.5 * ed + .55 * gl + .25 * (1. - abs(h - .5) * 2.)) * (.72 + .28 * rib) * vAT.x; }
  else if (k == 8) { c = vec3(.5); gE = vec3(1., .74, .38) * 5. * smoothstep(.1, .6, vI.w); }
  else if (k == 7) { float a = glyph(vI.x, (vQ - .5) * 1.0 + .5, dFdx(vQ), dFdy(vQ), 0.); if (a < .5) discard; c = vec3(.3); gE = vec3(1., .80, .42) * 1.9 * smoothstep(.3, .9, vI.w); }
  gR = clamp(gR, .1, 1.); c *= mix(1., gAO, .55); diffuseColor.rgb = c; }`;
const KAN_FAR = /* glsl */`
{ int k = int(vK + .5); vec3 c = vec3(.013, .013, .0145); gR = .5; gM = 0.; gE = vec3(0.); gAO = vAT.x; gLen = 1.; ${KAN_GLYPH}
  if (k == 9) { c = texture2D(uC2, vQ).rgb; float lu = dot(c, vec3(.34)), wh = smoothstep(.02, .06, c.b); gAO = 1.; float g1 = vn(vec2(vO.x * 9. + vI.y * 50., vO.y * 2.2 + vO.z * 5.)); c *= mix(vec3(1.), mix(vec3(vV.x), vec3(vV.x) * vec3(.70, .64, .53), clamp(vV.z * (.40 + .3 * g1), 0., .8)), wh); gR = .56;
    if (big) c = vec3(.58, .585, .56) * vV.x; if (big || fc) c = mix(c, vec3(.007), ink * .95); }
  else if (k == 2) { c = vec3(.50, .51, .52); gM = .6; gR = .42; } else if (k == 3) c = vec3(.65, .365, .008);
  c *= mix(1., gAO, .55); diffuseColor.rgb = c; }`;
const BAG = /* glsl */`
if (vS < .46) { float hem = mix(2.8, -.08, smoothstep(0., .42, vS)); if (vO.y < hem) discard; }
{ int k = int(vK + .5); vec3 c = vec3(.013, .013, .0145); gR = .5; gM = 0.; gE = vec3(0.); gAO = vAT.x; gLen = 1.;
  if (k > 9) { bool fr = k == 10; c = (fr ? texture2D(uC, vQ) : texture2D(uC2, vQ)).rgb; gAO = 1.; float t = vAT.y;
    c *= mix(vec3(1.), vec3(1.02, .985, 1.), vV.y) * vec3(.97, 1.03, 1.) * vV.x; float g1 = vn(vec2(vQ.x * 7. + vI.y * 40., vQ.y * 5.)); c *= 1. - .16 * vV.z * g1;
    if (fr) { vec2 P = vec2(vQ.x * 1.12 - .56, vQ.y * 2.64 - .22), Px = dFdx(P), Py = dFdy(P); float ink = texture2D(uPr, vQ).r, gi = 0.;
      if (abs(P.x) < .32 && abs(P.y - .955) < .31) { gi = glyph(vI.x, (P - vec2(0., .955)) / .60 + .5, Px / .60, Py / .60, 0.); ink *= step(.295, max(abs(P.x), abs(P.y - .955))); }
      else if (P.x > .18 && P.x < .486 && P.y > 2.13 && P.y < 2.27) { float n = floor(vI.y * 998.) + 1., s = (.486 - P.x) / .098, d = floor(s), v = floor(n / pow(10., d) + .001); if (v > .5) gi = glyph(1. + mod(v, 10.), vec2(1. - fract(s) - .5, 0.) * .098 / .135 + vec2(.5, (P.y - 2.2) / .135 + .5), Px / .135, Py / .135, 0.); }
      else { vec2 Q = vec2(vO.x, vO.y - ${FOOT} - 1.845); if (abs(Q.x) < .06 && abs(Q.y) < .06) gi = .72 * glyph(vI.x, Q / .112 + .5, Px / .112, Py / .112, .012); }
      if (vS < 1.) { bool st = abs(P.x) < .32 && abs(P.y - .955) < .31; float pr = smoothstep(.84, .87, vS); if (st) { gi *= pr; gE += vec3(1., .62, .06) * 1.8 * pr * (1. - smoothstep(.87, 1., vS)) * step(.05, gi); } }
      ink = max(ink, gi); c = mix(c, vec3(.0085, .008, .0075), ink * .965); }
    if (vS < .46 && vO.y < mix(2.8, -.08, smoothstep(0., .42, vS)) + .035) c = vec3(.9, .88, .8);
    gR = .15; }
  else if (k == 2) { c = vec3(.50, .51, .52); gM = .6; gR = .42; } else if (k == 3) c = vec3(.65, .365, .008);
  c *= mix(1., gAO, .6); diffuseColor.rgb = c; }`;

export async function createCoffins({ scene, renderer, quality = 'high', base = new URL('.', import.meta.url).href }) {
  const HQ = quality !== 'low', B = base + 'coffins/', MAX = 2560, aniso = Math.min(HQ ? 8 : 4, renderer.capabilities.getMaxAnisotropy());
  const ok = r => { if (!r.ok) throw new Error('coffins: ' + r.url + ' ' + r.status); return r; }, get = f => fetch(B + f).then(ok);
  const bmp = async (f, w, flip = true) => createImageBitmap(await (await get(f)).blob(), { imageOrientation: flip ? 'flipY' : 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(w && !HQ ? { resizeWidth: w, resizeQuality: 'high' } : {}) });
  const tex = async (f, w, o = {}) => { const t = new T.Texture(await bmp(f, w)); t.flipY = false; t.colorSpace = o.srgb ? T.SRGBColorSpace : T.NoColorSpace; if (o.one) { t.format = T.RedFormat; } t.anisotropy = o.a || aniso; t.wrapS = o.rep ? T.RepeatWrapping : T.ClampToEdgeWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const atlas = async () => { const n = 5, S = 2016, d = new Uint8Array(S * S * n), cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d', { willReadFrequently: true }); const bs = await Promise.all([0, 1, 2, 3, 4].map(i => bmp(`glyph${i}.webp`, 0, false)));
    bs.forEach((b, l) => { const h = b.height; g.drawImage(b, 0, 0); b.close(); const p = g.getImageData(0, 0, S, h).data; for (let i = 0, o = l * S * S, m = S * h; i < m; i++) d[o + i] = p[i * 4]; });
    cv.width = cv.height = 1; const t = new T.DataArrayTexture(d, S, S, n); t.format = T.RedFormat; t.type = T.UnsignedByteType; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.anisotropy = Math.min(4, aniso); t.needsUpdate = true; return t; };
  const [bin, list, G, kn, ka, kp, kf, kfn, bn, bnb, bp, bc, bcb, ds] = await Promise.all([get('coffins.bin').then(r => r.arrayBuffer()), get('glyphs.txt').then(r => r.text()), atlas(),
    tex('kan-normal.webp', 512, { rep: 1 }), tex('kan-ao.webp', 512, { rep: 1, one: 1 }), tex('kan-print.webp', 0, { one: 1 }), tex('kan-far.webp', 0, { srgb: 1 }), tex('kan-far-normal.webp', 0), tex('bag-normal-front.webp', 512), tex('bag-normal-back.webp', 256), tex('bag-print.webp', 800, { one: 1 }), tex('bag-color-front.webp', 512, { srgb: 1 }), tex('bag-color-back.webp', 0, { srgb: 1 }), tex('display.webp', 0, { srgb: 1 })]);
  const num = new Map(); [...list].forEach((k, i) => num.set(k, i + 11));           // 0 = the 永 mark, 1..10 = digits, then the kanji

  /* ---- item data ---- */
  const data = new Float32Array(TW * 3 * Math.ceil(MAX / TW) * 4), dt_ = new T.DataTexture(data, TW * 3, Math.ceil(MAX / TW), T.RGBAFormat, T.FloatType); dt_.needsUpdate = true;
  const X = new Float32Array(MAX), Y = new Float32Array(MAX), Z = new Float32Array(MAX), RY = new Float32Array(MAX), type = new Uint8Array(MAX), cur = new Uint8Array(MAX).fill(255), old = new Uint8Array(MAX), fade = new Float32Array(MAX).fill(1); let n = 0, dirty = true;
  const U = { uD: { value: dt_ }, uTime: { value: 0 }, uLife: { value: 1 }, uHi: { value: new T.Vector4(-1, 0, -1, 0) }, uOp: { value: new T.Vector4(-1, 0, -1, 0) }, uSe: { value: new T.Vector4(-1, 2, -1, 2) }, uCam: { value: new T.Vector3() }, uG: { value: G }, uDs: { value: ds } };
  const uk = { ...U, uN: { value: kn }, uA: { value: ka }, uPr: { value: kp }, uC2: { value: kf }, uN2: { value: kfn } }, ub = { ...U, uC: { value: bc }, uC2: { value: bcb }, uN: { value: bn }, uN2: { value: bnb }, uPr: { value: bp } };

  /* ---- materials ---- */
  const vertex = (s, film) => { s.vertexShader = (film ? '#define FILM\n' : '') + VERT + s.vertexShader.replace('void main() {', 'void main() {\ncof();').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = cR * normal;').replace('#include <begin_vertex>', 'vec3 transformed = cT;'); };
  const mat = (name, u, color, nmap, o = {}) => { const m = new (o.film && HQ ? T.MeshPhysicalMaterial : T.MeshStandardMaterial)({ roughness: .5, metalness: 0 }); if (o.film && HQ) { m.ior = 1.62; m.envMapIntensity = 1.5; } m.name = 'coffin-' + name;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); vertex(s, o.film); let f = s.fragmentShader.replace('#include <color_fragment>', (HQ ? FADE : '') + color).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = gM;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gE;')
      .replace('#include <normal_fragment_maps>', NORM.replace('NMAP', nmap) + (o.film ? 'if (vK > 9.5) { float l = clamp(gLen, .5, 1.); roughnessFactor = sqrt(roughnessFactor * roughnessFactor + .55 * (1. - l) / l); }' : ''))
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>' + (o.film ? '\nif (vK > 9.5) material.specularF90 = .5;' : '')).replace('#include <aomap_fragment>', `reflectedLight.indirectSpecular *= mix(1., gAO, .8); reflectedLight.indirectDiffuse *= mix(1., gAO, .5);` + (o.film ? `
        if (vK > 9.5) { float sl = dot(reflectedLight.indirectSpecular, vec3(.33)); reflectedLight.indirectSpecular *= mix(.55, mix(2.2, .8, smoothstep(5., 20., length(vViewPosition))), smoothstep(.03, .22, sl)); float th = 1. - vAT.y; vec3 back = vec3(0.);
        #if NUM_DIR_LIGHTS > 0
          back += directionalLights[0].color * (.10 + .30 * saturate(dot(-normal, directionalLights[0].direction)));
        #endif
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1., .96, .6) * back * (.25 + .75 * th) * .55; }` : '')).replace('#include <opaque_fragment>', TAIL).replace('#include <tonemapping_fragment>', TONE);
      s.fragmentShader = FRAG + f; }; m.customProgramCacheKey = () => 'coffin-' + name + HQ; return m; };
  const nTex = (t, extra = '') => `texture2D(${t}, vQ).xyz * 2. - 1.${extra}`;
  const M = { near: mat('near', uk, KAN_NEAR, `vK < .5 ? ${nTex('uN')} : vec3(0.)`), far: mat('far', uk, KAN_FAR, `vK > 8.5 ? ${nTex('uN2')} : vec3(0.)`), bag: mat('bag', ub, BAG, `vK > 10.5 ? ${nTex('uN2')} : vK > 9.5 ? ${nTex('uN')} : vec3(0.); gLen = dot(nn, nn) > 0. ? length(nn) : 1.`, { film: 1 }) };
  const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); depth.onBeforeCompile = s => { Object.assign(s.uniforms, U); vertex(s, false); }; depth.customProgramCacheKey = () => 'coffin-depth'; const nothing = new T.MeshBasicMaterial();

  /* ---- geometry ---- */
  const hl = new Uint32Array(bin, 0, 1)[0], meta = JSON.parse(new TextDecoder().decode(new Uint8Array(bin, 4, hl))), off = 4 + hl, group = new T.Group(); group.name = 'coffins';
  const attrs = {}, geo = (k, cap) => { const m = meta[k], o = off + m.o, g = new T.InstancedBufferGeometry(); attrs[k] ||= { position: new T.BufferAttribute(new Int16Array(bin, o, m.n * 4), 4), normal: new T.BufferAttribute(new Int8Array(bin, o + m.n * 8, m.n * 4), 4, true), uv: new T.BufferAttribute(new Uint16Array(bin, o + m.n * 12, m.n * 2), 2, true), aX: new T.BufferAttribute(new Uint8Array(bin, o + m.n * 16, m.n * 4), 4), index: new T.BufferAttribute(m.i32 ? new Uint32Array(bin, o + m.n * 20, m.t * 3) : new Uint16Array(bin, o + m.n * 20, m.t * 3), 1) };
    for (const a in attrs[k]) a === 'index' ? g.setIndex(attrs[k][a]) : g.setAttribute(a, attrs[k][a]); const I = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3); I.setUsage(T.DynamicDrawUsage); g.setAttribute('aI', I); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e6); return { g, I, a: I.array, cap, n: 0, tris: m.t, range: { start: 0, count: 0 } }; };
  const add = (L, m, order) => { const o = new T.Mesh(L.g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; o.receiveShadow = true; o.renderOrder = order; o.raycast = () => {}; group.add(o); L.mesh = o; return L; };
  const caps = [96, 1024, 4096, MAX], LOD = [caps.map((c, l) => add(geo('k' + l, c), l < 2 ? M.near : M.far, l)), caps.map((c, l) => add(geo('b' + l, c), M.bag, l))];
  for (const s of LOD[0]) if (s === LOD[0][0]) s.g.setDrawRange(0, meta.k0.closed * 3);
  // casters: simple levels, drawn only into the shadow map
  const SH = ['k1', 'b1', 'k2', 'b2'].map(k => { const L = add(geo(k, 512), nothing, 9); L.mesh.castShadow = true; L.mesh.receiveShadow = false; L.mesh.customDepthMaterial = depth; L.mesh.onBeforeShadow = () => { L.g.instanceCount = L.n; }; L.mesh.onAfterShadow = () => { L.g.instanceCount = 0; }; return L; });
  scene.add(group);

  /* ---- levels ---- */
  const K = HQ ? { d: [6.2, 14, 32], cap: [11, 60], max: 140, sh: 12, shn: 4 } : { d: [3.4, 7.5, 18], cap: [3, 22], max: 90, sh: 7, shn: 0 }; let d0 = K.d[0], d1 = K.d[1]; const D2 = K.d[2];
  const fr = new T.Frustum(), pm = new T.Matrix4(), lastM = new Float64Array(16), hiT = new Float32Array(2), opT = new Float32Array(2); let busy = 0, ms = 0, opIdx = -1;
  const put = (L, i, f) => { if (L.n >= L.cap) return; const o = L.n++ * 3; L.a[o] = i; L.a[o + 1] = f; L.a[o + 2] = sw[i]; };
  const flush = L => { L.g.instanceCount = L.n; L.mesh.visible = L.n > 0; if (L.n) { L.range.count = L.n * 3; L.I.updateRanges.length = 0; L.I.updateRanges.push(L.range); L.I.needsUpdate = true; } };
  const upload = i => { const o = i * 12, h = (k) => { const s = Math.sin((i + 1) * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); }; const kan = type[i] === 0; data[o] = X[i]; data[o + 1] = Y[i]; data[o + 2] = Z[i]; data[o + 3] = RY[i] + (h(1) - .5) * (kan ? .05 : .07); data[o + 4] = (h(2) - .5) * (kan ? .010 : .018); data[o + 5] = (h(3) - .5) * (kan ? .008 : .014); data[o + 7] = Math.min(.9995, h(4)); const t = tone[i]; data[o + 8] = (kan ? .95 : .93) + .10 * h(5) - .10 * t; data[o + 9] = h(6); data[o + 10] = Math.min(1, .15 + .55 * h(7) * h(8) + .5 * t); data[o + 11] = kan ? .22 : 1; };
  const tone = new Float32Array(MAX);
  // coffins that were set swinging: a damped pendulum along the rail
  const sw = new Float32Array(MAX), sv = new Float32Array(MAX), moving = new Set(), swing = dt => { if (!moving.size) return; dirty = true; for (const i of moving) { for (let k = 0, h = Math.min(dt, .1) / 4; k < 4; k++) { sv[i] -= (sw[i] * 9.2 + sv[i] * .95) * h; sw[i] += sv[i] * h; } if (Math.abs(sw[i]) < 4e-4 && Math.abs(sv[i]) < 1e-3) { sw[i] = sv[i] = 0; moving.delete(i); } } };

  const api = {
    group, hookHeight: H_HOOK,
    /* items = [{x, y, z, ry, type: 'kan'|'bag', kanji, tone}]; tone 0..1 = age: darker and dirtier (0 if left out) */
    set(items) { n = Math.min(items.length, MAX); if (items.length > MAX) console.warn('coffins: only', MAX, 'items'); for (let i = 0; i < n; i++) { const q = items[i]; X[i] = q.x; Y[i] = q.y; Z[i] = q.z; RY[i] = q.ry || 0; type[i] = q.type === 'kan' ? 0 : 1; tone[i] = Math.min(1, Math.max(0, +q.tone || 0)); data[i * 12 + 6] = q.kanji ? num.get(q.kanji) ?? 0 : 0; upload(i); } cur.fill(255); fade.fill(1); U.uHi.value.set(-1, 0, -1, 0); U.uOp.value.set(-1, 0, -1, 0); hiT.fill(0); opT.fill(0); opIdx = -1; dt_.needsUpdate = true; dirty = true; },
    setState(i, t) { if (!(i >= 0 && i < n)) return; const v = t === 'kan' ? 0 : 1; if (type[i] === v) return; type[i] = v; cur[i] = 255; fade[i] = 1; upload(i); dt_.needsUpdate = true; dirty = true; },
    highlight(i) { const h = U.uHi.value; if (i === (hiT[0] ? h.x : -1)) return; if (i >= 0 && h.z === i) { const v = h.w; h.z = h.x; h.w = h.y; h.x = i; h.y = v; } else { h.z = h.x; h.w = h.y; h.x = i; h.y = 0; } hiT[0] = i >= 0 ? 1 : 0; dirty = true; },
    /* vacuum sealing, k 0..1: the film comes down over the white coffin, the air goes out, the kanji is stamped on it. Two at a time */
    seal(i, k) { if (!(i >= 0 && i < n)) return; const o = U.uSe.value; if (type[i] !== 1) { type[i] = 1; cur[i] = 255; } if (o.x !== i && o.z !== i) { if (o.x < 0) o.x = i; else { o.z = o.x; o.w = o.y; o.x = i; } } const d = k >= 1; if (o.x === i) { o.y = k; if (d) { o.x = -1; o.y = 2; } } else { o.w = k; if (d) { o.z = -1; o.w = 2; } } dirty = true; },
    /* carry one item to another place */
    move(i, x, y, z, ry) { if (X[i] === x && Y[i] === y && Z[i] === z) return; if (ry !== undefined) RY[i] = ry; X[i] = x; Y[i] = y; Z[i] = z; upload(i); dt_.needsUpdate = true; dirty = true; },
    /* v = push in rad/s along the rail, + = to its own right */
    push(i, v) { if (!(i >= 0 && i < n)) return; sv[i] = Math.max(-.26, Math.min(.26, sv[i] + v)); moving.add(i); }, get swinging() { return moving.size; },
    glyphs: G, glyphOf: k => num.get(k) ?? 0, glyphGrid: { cells: CELLS, per: PER },
    open(i, k) { if (!(i >= 0 && i < n) || type[i] !== 0) return; const o = U.uOp.value; if (o.x !== i && o.z !== i) { if (o.y > o.w && o.w >= 0) { o.z = o.x; o.w = o.y; } o.x = i; o.y = 0; } if (o.x === i) o.y = k; else o.w = k; dirty = true; },
    update(camera, dt = 0, t = 0) {
      const t0 = performance.now(); swing(dt); U.uTime.value = t; const h = U.uHi.value, a = Math.min(1, dt * 7); if (h.y !== hiT[0] || h.w) { h.y += (hiT[0] - h.y) * a; if (Math.abs(h.y - hiT[0]) < .01) h.y = hiT[0]; h.w *= 1 - a; if (h.w < .01) { h.w = 0; h.z = -1; } }
      const o = U.uOp.value; if (o.w <= .001) o.z = -1; const anyOpen = o.y > .001 || o.w > .001; LOD[0][0].g.drawRange.count = (anyOpen ? meta.k0.t : meta.k0.closed) * 3;
      camera.updateMatrixWorld(); pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); const e = pm.elements; let same = !dirty && !busy; for (let i = 0; i < 16; i++) { if (Math.abs(e[i] - lastM[i]) > 1e-5) same = false; lastM[i] = e[i]; } if (same) { ms = performance.now() - t0; return; }
      dirty = false; fr.setFromProjectionMatrix(pm); const P = fr.planes, cw = camera.matrixWorld.elements, cx = cw[12], cy = cw[13], cz = cw[14]; U.uCam.value.set(cx, cy, cz);
      const p0 = P[0], p1 = P[1], p2 = P[2], p3 = P[3], p5 = P[5], ax = p0.normal.x, ay = p0.normal.y, az = p0.normal.z, bx = p1.normal.x, by = p1.normal.y, bz = p1.normal.z, qx = p2.normal.x, qy = p2.normal.y, qz = p2.normal.z, rx = p3.normal.x, ry = p3.normal.y, rz = p3.normal.z, nx = p5.normal.x, ny = p5.normal.y, nz = p5.normal.z, a0 = p0.constant, b0 = p1.constant, q0 = p2.constant, r0 = p3.constant, n0 = p5.constant, R = -1.72;
      for (let s = 0; s < 2; s++) for (let l = 0; l < 4; l++) LOD[s][l].n = 0; for (let s = 0; s < 4; s++) SH[s].n = 0;
      const m2 = K.max * K.max, step = dt / .28, k0 = d0 * d0, k1 = d1 * d1, k2 = D2 * D2, s2 = K.sh * K.sh, sn2 = K.shn * K.shn, oi = o.y > .001 ? o.x : -1, oj = o.w > .001 ? o.z : -1; let c0 = 0, c1 = 0; busy = 0;
      for (let i = 0; i < n; i++) {
        const x = X[i], y = Y[i] + 1.55, z = Z[i], dx = x - cx, dy = y - cy, dz = z - cz, d2 = dx * dx + dy * dy + dz * dz; if (d2 > m2) continue;
        const vis = !(qx * x + qy * y + qz * z + q0 < R || rx * x + ry * y + rz * z + r0 < R || ax * x + ay * y + az * z + a0 < R || bx * x + by * y + bz * z + b0 < R || nx * x + ny * y + nz * z + n0 < R), ty = type[i];
        if (d2 < s2 && (vis || d2 < 36)) put(SH[d2 < sn2 ? ty : 2 + ty], i, 1);
        if (!vis) { cur[i] = 255; fade[i] = 1; continue; }
        let c = cur[i], w; if (i === oi || i === oj || i === U.uSe.value.x || i === U.uSe.value.z) w = 0; else if (c === 255) w = d2 < k0 ? 0 : d2 < k1 ? 1 : d2 < k2 ? 2 : 3; else { const lo = .85, up = 1.17; w = c; if (c === 0) { if (d2 > k0 * up) w = 1; } else if (c === 1) { if (d2 < k0 * lo) w = 0; else if (d2 > k1 * up) w = 2; } else if (c === 2) { if (d2 < k1 * lo) w = 1; else if (d2 > k2 * up) w = 3; } else if (d2 < k2 * lo) w = 2; }
        if (c === 255 || !HQ) { cur[i] = c = w; fade[i] = 1; } else if (w !== c && fade[i] >= 1) { old[i] = c; cur[i] = c = w; fade[i] = 0; }
        if (c === 0) c0++; else if (c === 1) c1++; const L = LOD[ty]; if (ty === 1 && (i === U.uSe.value.x && U.uSe.value.y < .74 || i === U.uSe.value.z && U.uSe.value.w < .74)) put(LOD[0][c], i, 1);
        if (fade[i] < 1) { fade[i] = Math.min(1, fade[i] + step); const f = fade[i]; busy = 1; if (f < 1) { put(L[old[i]], i, -f); put(L[c], i, Math.max(.001, f)); continue; } } put(L[c], i, 1);
      }
      if (c0 > K.cap[0]) { d0 = Math.max(K.d[0] * .5, d0 * .97); busy = 1; } else if (c0 < K.cap[0] - 2 && d0 < K.d[0]) d0 = Math.min(K.d[0], d0 * 1.01); if (c1 > K.cap[1]) { d1 = Math.max(d0 + 2, d1 * .97); busy = 1; } else if (c1 < K.cap[1] - 6 && d1 < K.d[1]) d1 = Math.min(K.d[1], d1 * 1.01);
      for (let s = 0; s < 2; s++) for (let l = 0; l < 4; l++) flush(LOD[s][l]); for (let s = 0; s < 4; s++) { flush(SH[s]); SH[s].g.instanceCount = 0; } ms = performance.now() - t0;
    },
    /* nearest item hit by the ray (a box of the item's size), or -1 */
    raycast(rc) { const O = rc.ray.origin, D = rc.ray.direction; let best = Math.min(rc.far ?? 1e9, 200), hit = -1; for (let i = 0; i < n; i++) { const dx = X[i] - O.x, dy = Y[i] + 1.4 - O.y, dz = Z[i] - O.z, b = dx * D.x + dy * D.y + dz * D.z; if (b < -1.6 || b - 1.6 > best || dx * dx + dy * dy + dz * dz - b * b > 2.4) continue;
        const kan = type[i] === 0, c = Math.cos(RY[i]), s = Math.sin(RY[i]), ox = -(dx * c - dz * s), oz = -(dx * s + dz * c), oy = -dy, vx = D.x * c - D.z * s, vz = D.x * s + D.z * c, vy = D.y, hx = kan ? .35 : .57, hy = kan ? 1.1 : 1.3, hz = .23; let t0 = rc.near || 0, t1 = best; for (let q = 0; q < 3; q++) { const oo = q === 0 ? ox : q === 1 ? oy : oz, vv = q === 0 ? vx : q === 1 ? vy : vz, hh = q === 0 ? hx : q === 1 ? hy : hz; if (Math.abs(vv) < 1e-9) { if (Math.abs(oo) > hh) { t0 = 1e9; break; } continue; } const u = (-hh - oo) / vv, w = (hh - oo) / vv; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); } if (t0 <= t1 && t0 < best) { best = t0; hit = i; } } return hit; },
    /* where the big kanji of item i is, for cameras and lines; out = Vector3 */
    kanjiPoint(i, out) { return out.set(X[i] + Math.sin(RY[i]) * .2, Y[i] + FOOT + 1.01, Z[i] + Math.cos(RY[i]) * .2); },
    stats() { let tris = 0, draws = 0, sh = 0; const lod = LOD.map(L => L.map(l => { tris += l.n * l.tris; if (l.n) draws++; return l.n; })); for (const l of SH) { sh += l.n * l.tris; if (l.n) draws++; } return { items: n, kan: lod[0], bag: lod[1], tris, shadowTris: sh, draws, ms }; },
    dispose() { scene.remove(group); for (const s of [...LOD.flat(), ...SH]) s.g.dispose(); for (const m of [...Object.values(M), depth, nothing]) m.dispose(); for (const t of [G, kn, ka, kp, kf, kfn, bn, bnb, bp, bc, bcb, ds, dt_]) t.dispose(); },
  };
  return api;
}
