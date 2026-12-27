// Mesh builder and shaders for the hall: everything opaque goes into few merged meshes with one material.
import * as T from '../../lib/three.module.js';
import { MARKS } from './marks.js';
const rgb = {}; const col = c => rgb[c] ??= [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
// a paint: colour, roughness, metalness, glow (0..1 = 0..8 x colour)
export const paint = (c, r = .7, m = 0, e = 0, ao = 1) => [...col(c), Math.round(r * 255), Math.round(m * 255), Math.round(e * 255), Math.round(ao * 255)];

export class Builder {
  low = Builder.LOW;
  static LOW = false; static Y = 0; // height added to everything that is built
  constructor() { this.n = 0; this.ni = 0; this.cap = 1024; this.pos = new Float32Array(3072); this.nor = new Int8Array(4096); this.col = new Uint8Array(4096); this.aux = new Uint8Array(4096); this.uv = new Float32Array(2048); this.idx = new Uint32Array(4096); this.frame(0, 0, 0); }
  frame(x, y, z, ux = 1, uy = 0, uz = 0, vx = 0, vy = 1, vz = 0) { this.f = [x, y, z, ux, uy, uz, vx, vy, vz, uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; return this; }
  // a frame standing on the floor whose +z looks along angle a
  stand(x, y, z, a) { return this.frame(x, y, z, Math.cos(a), 0, -Math.sin(a)); }
  grow() { this.cap *= 2; for (const [k, s] of [['pos', 3], ['nor', 4], ['col', 4], ['aux', 4], ['uv', 2]]) { const o = this[k], n = new o.constructor(this.cap * s); n.set(o); this[k] = n; } }
  v(x, y, z, nx, ny, nz, p, u = 0, w = 0) { if (this.n >= this.cap) this.grow(); const f = this.f, i = this.n, a = i * 3, b = i * 4;
    this.pos[a] = f[0] + f[3] * x + f[6] * y + f[9] * z; this.pos[a + 1] = Builder.Y + f[1] + f[4] * x + f[7] * y + f[10] * z; this.pos[a + 2] = f[2] + f[5] * x + f[8] * y + f[11] * z;
    this.nor[b] = 127 * (f[3] * nx + f[6] * ny + f[9] * nz); this.nor[b + 1] = 127 * (f[4] * nx + f[7] * ny + f[10] * nz); this.nor[b + 2] = 127 * (f[5] * nx + f[8] * ny + f[11] * nz);
    this.col[b] = p[0]; this.col[b + 1] = p[1]; this.col[b + 2] = p[2]; this.col[b + 3] = 255; this.aux[b] = p[3]; this.aux[b + 1] = p[4]; this.aux[b + 2] = p[5]; this.aux[b + 3] = p[6]; this.uv[i * 2] = u; this.uv[i * 2 + 1] = w; return this.n++; }
  tri(a, b, c) { if (this.ni + 3 > this.idx.length) { const n = new Uint32Array(this.idx.length * 2); n.set(this.idx); this.idx = n; } this.idx[this.ni++] = a; this.idx[this.ni++] = b; this.idx[this.ni++] = c; }
  quad(a, b, c, d, p, p2 = p) { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [d[0] - a[0], d[1] - a[1], d[2] - a[2]]; let x = e[1] * g[2] - e[2] * g[1], y = e[2] * g[0] - e[0] * g[2], z = e[0] * g[1] - e[1] * g[0]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    const i = this.v(...a, x, y, z, p, 0, 0), j = this.v(...b, x, y, z, p, 1, 0), k = this.v(...c, x, y, z, p2, 1, 1), m = this.v(...d, x, y, z, p2, 0, 1); this.tri(i, j, k); this.tri(i, k, m); }
  // box around (x,y,z); b = bevel; skip = faces to leave out, letters from "xXyYzZ" (small = minus side)
  box(x, y, z, w, h, d, p, b = 0, skip = '') { const X = w / 2, Y = h / 2, Z = d / 2, P = (a, c, e) => [x + a, y + c, z + e], has = s => !skip.includes(s), x1 = X - b, y1 = Y - b, z1 = Z - b;
    has('Z') && this.quad(P(-x1, -y1, Z), P(x1, -y1, Z), P(x1, y1, Z), P(-x1, y1, Z), p); has('z') && this.quad(P(x1, -y1, -Z), P(-x1, -y1, -Z), P(-x1, y1, -Z), P(x1, y1, -Z), p);
    has('X') && this.quad(P(X, -y1, z1), P(X, -y1, -z1), P(X, y1, -z1), P(X, y1, z1), p); has('x') && this.quad(P(-X, -y1, -z1), P(-X, -y1, z1), P(-X, y1, z1), P(-X, y1, -z1), p);
    has('Y') && this.quad(P(-x1, Y, z1), P(x1, Y, z1), P(x1, Y, -z1), P(-x1, Y, -z1), p); has('y') && this.quad(P(-x1, -Y, -z1), P(x1, -Y, -z1), P(x1, -Y, z1), P(-x1, -Y, z1), p);
    if (!b) return; for (const s of [-1, 1]) for (const t of [-1, 1]) { const q = (a, c, e, g) => s * t > 0 ? this.quad(a, c, e, g, p) : this.quad(g, e, c, a, p);
      q(P(s * X, t * y1, z1), P(s * X, t * y1, -z1), P(s * x1, t * Y, -z1), P(s * x1, t * Y, z1)); q(P(-x1, s * Y, t * z1), P(-x1, s * y1, t * Z), P(x1, s * y1, t * Z), P(x1, s * Y, t * z1)); q(P(s * x1, -y1, t * Z), P(s * X, -y1, t * z1), P(s * X, y1, t * z1), P(s * x1, y1, t * Z));
      for (const u of [-1, 1]) { const A = P(s * X, t * y1, u * z1), B = P(s * x1, t * Y, u * z1), D = P(s * x1, t * y1, u * Z); s * t * u > 0 ? this.quad(A, B, D, D, p) : this.quad(D, B, A, A, p); } } }
  // flat plate from an outline [[x,y]..] (counter clockwise), z from 0 to d, bevelled front (and back)
  slab(o, d, p, b = .03, back = false, side = p) { const n = o.length, ins = o.map((q, i) => { const a = o[(i + n - 1) % n], c = o[(i + 1) % n]; let x1 = q[0] - a[0], y1 = q[1] - a[1], x2 = c[0] - q[0], y2 = c[1] - q[1]; const l1 = Math.hypot(x1, y1), l2 = Math.hypot(x2, y2); x1 /= l1; y1 /= l1; x2 /= l2; y2 /= l2; const mx = -y1 - y2, my = x1 + x2, k = b / Math.max(.25, (mx * -y1 + my * x1)); return [q[0] + mx * k, q[1] + my * k]; });
    const tr = n === 4 ? [[0, 1, 2], [0, 2, 3]] : T.ShapeUtils.triangulateShape(ins.map(q => new T.Vector2(...q)), []), face = (z, s) => { const i0 = this.n; for (const q of ins) this.v(q[0], q[1], z, 0, 0, s, p, q[0], q[1]); for (const [a, c, e] of tr) s > 0 ? this.tri(i0 + a, i0 + c, i0 + e) : this.tri(i0 + e, i0 + c, i0 + a); }; face(d, 1); if (back) face(0, -1);
    const zb = back ? b : 0; for (let i = 0; i < n; i++) { const a = o[i], c = o[(i + 1) % n], A = ins[i], D = ins[(i + 1) % n]; this.quad([a[0], a[1], d - b], [c[0], c[1], d - b], [D[0], D[1], d], [A[0], A[1], d], p); this.quad([a[0], a[1], zb], [c[0], c[1], zb], [c[0], c[1], d - b], [a[0], a[1], d - b], side); if (back) this.quad([A[0], A[1], 0], [D[0], D[1], 0], [c[0], c[1], zb], [a[0], a[1], zb], p); } }
  plate(x, y, w, h, d, p, cut = .15, b = .03, back = false, side) { this.slab(chamfer(x, y, w, h, cut), d, p, b, back, side); }
  // I beam between two points (local), h high, w wide, "up" hint
  beam(a, c, h, w, p, tf = .022, tw = .016, up = [0, 1, 0], caps = true) { const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d), z = d.map(q => q / l); let u = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; const m = Math.hypot(...u); u = u.map(q => q / m); const v = [z[1] * u[2] - z[2] * u[1], z[2] * u[0] - z[0] * u[2], z[0] * u[1] - z[1] * u[0]];
    const X = w / 2, Y = h / 2, t = tw / 2, y = Y - tf, k = [[-X, -Y], [X, -Y], [X, -y], [t, -y], [t, y], [X, y], [X, Y], [-X, Y], [-X, y], [-t, y], [-t, -y], [-X, -y]], P = (q, s) => [0, 1, 2].map(i => a[i] + u[i] * q[0] + v[i] * q[1] + z[i] * s), dk = p.slice(); dk[6] = Math.round(p[6] * .72);
    if (this.low) { const e = [[-X, -Y], [X, -Y], [X, Y], [-X, Y]]; for (let i = 0; i < 4; i++) { const q = e[i], r = e[(i + 1) % 4]; this.quad(P(q, 0), P(q, l), P(r, l), P(r, 0), p); } if (caps) { this.quad(P(e[0], l), P(e[1], l), P(e[2], l), P(e[3], l), p); this.quad(P(e[3], 0), P(e[2], 0), P(e[1], 0), P(e[0], 0), p); } return; }
    for (let i = 0; i < 12; i++) { const q = k[i], r = k[(i + 1) % 12], inn = i === 3 || i === 9 || i === 2 || i === 4 || i === 8 || i === 10; this.quad(P(q, 0), P(q, l), P(r, l), P(r, 0), inn ? dk : p); }
    if (caps) for (const s of [0, l]) { const c1 = (x1, y1, x2, y2) => { const q = [P([x1, y1], s), P([x2, y1], s), P([x2, y2], s), P([x1, y2], s)]; s ? this.quad(...q, p) : this.quad(...q.reverse(), p); }; c1(-X, -Y, X, -y); c1(-X, y, X, Y); c1(-t, -y, t, y); } }
  // square or round bar between two points
  bar(a, c, r, p, seg = 4, r2 = r, uv = 0) { const d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], l = Math.hypot(...d), z = d.map(q => q / l), up = Math.abs(z[1]) > .9 ? [1, 0, 0] : [0, 1, 0]; let u = [up[1] * z[2] - up[2] * z[1], up[2] * z[0] - up[0] * z[2], up[0] * z[1] - up[1] * z[0]]; const m = Math.hypot(...u); u = u.map(q => q / m); const v = [z[1] * u[2] - z[2] * u[1], z[2] * u[0] - z[0] * u[2], z[0] * u[1] - z[1] * u[0]], f = this.f; const i0 = this.n;
    for (let i = 0; i <= seg; i++) { const g = (i + (seg === 4 ? .5 : 0)) / seg * Math.PI * 2, C = Math.cos(g), S = Math.sin(g), N = [0, 1, 2].map(k => u[k] * C + v[k] * S); this.v(a[0] + N[0] * r, a[1] + N[1] * r, a[2] + N[2] * r, ...N, p, i / seg, 0); this.v(c[0] + N[0] * r2, c[1] + N[1] * r2, c[2] + N[2] * r2, ...N, p, i / seg, l); if (i) { const k = i0 + i * 2; this.tri(k - 2, k, k + 1); this.tri(k - 2, k + 1, k - 1); } } }
  // turned body around local Y: profile [[r,y]..] from the bottom up, flat bands, optional n-gon
  lathe(pr, seg, p, ph = 0, flat = false) { for (let j = 0; j + 1 < pr.length; j++) { const [r0, y0, q0] = pr[j], [r1, y1] = pr[j + 1], P = q0 || p, l = Math.hypot(r1 - r0, y1 - y0) || 1, ny = -(r1 - r0) / l, nr = (y1 - y0) / l; let i0 = this.n; for (let i = 0; i <= seg; i++) { const at = (i + ph) / seg * Math.PI * 2, c = Math.sin(at), s = Math.cos(at); if (flat && i) { const m = (i - .5 + ph) / seg * Math.PI * 2, a0 = (i - 1 + ph) / seg * Math.PI * 2; const N = [Math.sin(m) * nr, ny, Math.cos(m) * nr], k = this.n; this.v(Math.sin(a0) * r0, y0, Math.cos(a0) * r0, ...N, P); this.v(c * r0, y0, s * r0, ...N, P); this.v(c * r1, y1, s * r1, ...N, P); this.v(Math.sin(a0) * r1, y1, Math.cos(a0) * r1, ...N, P); this.tri(k, k + 1, k + 2); this.tri(k, k + 2, k + 3); }
        else if (!flat) { this.v(c * r0, y0, s * r0, c * nr, ny, s * nr, P, i / seg, y0); this.v(c * r1, y1, s * r1, c * nr, ny, s * nr, P, i / seg, y1); if (i) { const k = i0 + i * 2; this.tri(k - 2, k, k + 1); this.tri(k - 2, k + 1, k - 1); } } } } }
  // smooth tube through points, uv = (around, metres along)
  tube(pts, r, seg, p) { const n = pts.length, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nm = a => { const l = Math.hypot(...a) || 1; return a.map(q => q / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; let U = null, s = 0; const i0 = this.n, R = typeof r === 'function' ? r : () => r;
    for (let i = 0; i < n; i++) { const z = nm(sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])); if (i) s += Math.hypot(...sub(pts[i], pts[i - 1])); U = U ? nm(cr(cr(z, U), z)) : nm(cr(Math.abs(z[1]) > .9 ? [1, 0, 0] : [0, 1, 0], z)); const V = cr(z, U), q = R(i / (n - 1)); for (let j = 0; j <= seg; j++) { const g = j / seg * Math.PI * 2, N = [0, 1, 2].map(k => U[k] * Math.cos(g) + V[k] * Math.sin(g)); this.v(pts[i][0] + N[0] * q, pts[i][1] + N[1] * q, pts[i][2] + N[2] * q, ...N, p, j / seg, s); if (i && j) { const k = i0 + i * (seg + 1) + j, m = k - seg - 1; this.tri(m - 1, m, k); this.tri(m - 1, k, k - 1); } } } }
  // printed mark in the local xy plane at (x,y) = centre, z above it. clip = [x0,y0,x1,y1]
  mark(name, x, y, z, h, p, { w = 0, rot = 0, clip = null, flip = false } = {}) { const M = MARKS[name]; if (!M) throw Error('mark ' + name); w = w || h * M[4]; const X0 = x - w / 2, Y0 = y - h / 2; let a = 0, b = 0, c = 1, d = 1; if (clip) { a = Math.max(0, (clip[0] - X0) / w); c = Math.min(1, (clip[2] - X0) / w); b = Math.max(0, (clip[1] - Y0) / h); d = Math.min(1, (clip[3] - Y0) / h); if (c - a < .002 || d - b < .002) return false; }
    const cs = Math.cos(rot), sn = Math.sin(rot), i0 = this.n; for (const [s, t] of [[a, b], [c, b], [c, d], [a, d]]) { const px = (s - .5) * w, py = (t - .5) * h; this.v(x + px * cs - py * sn, y + px * sn + py * cs, z, 0, 0, 1, p, M[0] + M[2] * (flip ? 1 - s : s), 1 - (M[1] + M[3] * (1 - t))); } this.tri(i0, i0 + 1, i0 + 2); this.tri(i0, i0 + 2, i0 + 3); return true; }
  geometry(uv = false) { const g = new T.BufferGeometry(), n = this.n; g.setAttribute('position', new T.BufferAttribute(this.pos.slice(0, n * 3), 3)); g.setAttribute('normal', new T.BufferAttribute(this.nor.slice(0, n * 4), 4, true)); g.setAttribute('color', new T.BufferAttribute(this.col.slice(0, n * 4), 4, true)); g.setAttribute('aux', new T.BufferAttribute(this.aux.slice(0, n * 4), 4, true)); if (uv) g.setAttribute('uv', new T.BufferAttribute(this.uv.slice(0, n * 2), 2)); g.setIndex(new T.BufferAttribute(n < 65536 ? Uint16Array.from(this.idx.subarray(0, this.ni)) : this.idx.slice(0, this.ni), 1)); g.computeBoundingSphere(); return g; }
}
export const chamfer = (x, y, w, h, c = .15) => { const X = w / 2, Y = h / 2, [a, b, d, e] = Array.isArray(c) ? c : [c, c, c, c], o = []; // cuts: bottom left, bottom right, top right, top left
  a ? o.push([x - X, y - Y + a], [x - X + a, y - Y]) : o.push([x - X, y - Y]); b ? o.push([x + X - b, y - Y], [x + X, y - Y + b]) : o.push([x + X, y - Y]); d ? o.push([x + X, y + Y - d], [x + X - d, y + Y]) : o.push([x + X, y + Y]); e ? o.push([x - X + e, y + Y], [x - X, y + Y - e]) : o.push([x - X, y + Y]); return o; };

// ---------- shaders ----------
export const NOISE = `
float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
// kind: 'solid' | 'mark' (printed, sharpened mask) | 'grate' (floor grating with depth) | 'mesh' (see-through catwalk) | 'nerve' | 'floor'
export function material(kind, U, low, opt = {}) {
  const m = new T.MeshStandardMaterial({ vertexColors: kind !== 'floor', roughness: 1, metalness: 1, ...opt }); m.defines = { ...m.defines, SAT: '1.3', ['K_' + kind.toUpperCase()]: 1, ...(low ? { LOW: 1 } : {}) };
  if (kind === 'mark') Object.assign(m, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); if (kind === 'mesh') m.side = T.DoubleSide;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aux; varying vec4 vAux; varying vec3 vW; varying vec3 vWN; varying vec2 vU;`).replace('#include <color_vertex>', `#include <color_vertex>
      #ifdef USE_COLOR_ALPHA
        vColor.rgb = pow(vColor.rgb, vec3(2.2));
      #elif defined(USE_COLOR)
        vColor.rgb = pow(vColor.rgb, vec3(2.2));
      #endif`).replace('#include <fog_vertex>', `#include <fog_vertex>
      vec4 wq = vec4(transformed, 1.); vec3 wn = objectNormal;
      #ifdef USE_INSTANCING
        wq = instanceMatrix * wq; wn = mat3(instanceMatrix) * wn;
      #endif
      vW = (modelMatrix * wq).xyz; vWN = mat3(modelMatrix) * wn; vAux = aux; vU = uv;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vAux; varying vec3 vW; varying vec3 vWN; varying vec2 vU; uniform float uT; uniform sampler2D uMark, uGround; float gN = .5, gGlow = 0., gRough = 0.;${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      ${{ mark: `{ vec2 wd = max(fwidth(vU) * float(textureSize(uMark, 0).x), .0001); float px = max(wd.x, wd.y), v = texture2D(uMark, vU).r; float a = clamp((v - .5) / max(.02, min(1., px * .7)) + .5, 0., 1.); a = mix(a, v, smoothstep(1.2, 2.2, px));
          #ifndef LOW
            float wr = n3(vW * 9.) * .6 + n3(vW * 31.) * .4; a *= mix(1., smoothstep(.22, .42, wr), 1. - vAux.w);
          #endif
          diffuseColor.a = a; if (a < .01) discard; }`,
        grate: `{ float wdt = vAux.z, L = length(cameraPosition - vW); vec3 V = normalize(vW - cameraPosition); float per = .06, bar = .013, x = vU.x, fr = mod(x, per); vec3 steel = vec3(.13, .135, .14), c; float cross = step(abs(mod(vU.y + .125, .25) - .125), .009), side = step(wdt - .03, vU.y) + step(vU.y, .03);
          float dep = .055, sh = dot(V.xz, vec2(cos(vAux.w * 6.28318), sin(vAux.w * 6.28318))) / max(.12, -V.y) * dep, hit = fr - bar; float run = sh > 0. ? (per - fr) : hit; float k = clamp(run / max(abs(sh), 1e-4), 0., 1.);
          c = fr < bar || cross + side > .5 ? steel * 1.5 : steel * mix(.75, .06, sqrt(k)); c = mix(c, steel * .55, smoothstep(5., 16., L)); diffuseColor.rgb = c; }`,
        mesh: `{ float L = length(cameraPosition - vW); vec2 q = vec2(mod(vU.x, .06), mod(vU.y, .12)); float w = fwidth(vU.x) + fwidth(vU.y); if (w < .05 && q.x > .014 && q.y > .014) discard; if (w >= .05 && mod(gl_FragCoord.x + gl_FragCoord.y, 2.) < 1.) discard; }`,
        nerve: `{ float f = fract(vU.y / .16), r = smoothstep(.0, .28, f) * smoothstep(1., .72, f), w = fwidth(vU.y / .16); r = mix(r, .62, smoothstep(.25, .7, w)); gN = r; diffuseColor.rgb *= mix(.3, 1.08, r);
          float id = floor(vAux.w * 40.), p = fract(vU.y / 13. - uT * (.16 + .05 * fract(id * .37)) + id * .41); gGlow = (smoothstep(.9, .985, p) * smoothstep(1., .985, p)) * (.35 + r) * vAux.z; }`,
        floor: `{ float R = length(vW.xz); vec4 g = texture2D(uGround, vW.xz / 156. + .5); vec2 q = vW.xz / 3.2; q.x += step(1., mod(floor(q.y), 2.)) * .5; vec2 ce = floor(q), fr = fract(q); if (R < 11.35) { float a = atan(vW.x, vW.z) / 6.28318 * (R < 7.6 ? 16. : 32.); q = vec2(a, R < 7.6 ? 0. : 1.); ce = floor(vec2(a, q.y + 40.)); fr = vec2(fract(a), .5); float ed = abs(R - 7.6); fr.y = ed < .5 ? ed / 3.2 : .5; }
          vec2 e = min(fr, 1. - fr) * (R < 11.35 ? vec2(R * 6.28318 / (R < 7.6 ? 16. : 32.), 3.2) : vec2(3.2)); float d = min(e.x, e.y), w = max(fwidth(vW.x) + fwidth(vW.z), .001); float j = 1. - smoothstep(.007, .007 + w, d); j *= clamp(.02 / w, 0., 1.); float lip = (1. - smoothstep(.02, .05, d)) * clamp(.04 / w, 0., 1.);
          float tone = h3(vec3(ce, 3.)); vec3 c = mix(vec3(.118, .119, .118), vec3(.158, .157, .153), tone); if (R < 11.35) c *= .66;
          #ifndef LOW
            float a1 = n3(vec3(vW.xz * .7, 1.)), a2 = n3(vec3(vW.xz * 5., 2.)), a3 = n3(vec3(vW.xz * 60., 5.)); float fade = 1. - smoothstep(4., 14., length(cameraPosition - vW)); c *= .86 + .2 * a1 + .1 * a2; c *= 1. + (a3 - .5) * .16 * fade; float scr = smoothstep(.79, .84, n3(vec3(vW.x * 3. + vW.z * 1.4, vW.z * .35, 9.))) * a2; c *= 1. + scr * .12; gRough = (a1 - .5) * .22 + (a2 - .5) * .1;
          #endif
          c *= 1. - .75 * j; c *= 1. + .1 * lip; c *= g.r * 1.25; c += c * .5 * exp(-R * R / 260.); diffuseColor.rgb = c; }`,
        solid: '' }[kind]}
      #if defined(K_SOLID) || defined(K_MARK) || defined(K_NERVE) || defined(K_MESH)
        diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(.3, .6, .1))), diffuseColor.rgb, SAT); // AgX and the white sky wash colours out: give it back
      #endif
      #ifdef K_GRATE
        #define AOW 1.
      #else
        #define AOW vAux.w
      #endif
      #ifndef K_FLOOR
      #ifndef K_NERVE
      #ifndef K_MARK
        diffuseColor.rgb *= AOW * mix(.62, 1., smoothstep(-.1, .8, vW.y));
        #ifndef LOW
          { float dist = length(cameraPosition - vW); gN = n3(vW * 1.7) * .6 + n3(vW * vec3(7., 3., 7.)) * .4; diffuseColor.rgb *= .88 + .24 * gN; if (dist < 12.) { float s = n3(vW * vec3(90., 14., 90.)); diffuseColor.rgb *= 1. + (s - .5) * .13 * (1. - dist / 12.); } vec3 N0 = normalize(vWN); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .325, .31), clamp(N0.y, 0., 1.) * .28 * gN); }
        #endif
      #endif
      #endif
      #endif`)
      .replace('#include <roughnessmap_fragment>', kind === 'floor' ? 'float roughnessFactor = clamp(.68 + gRough, .3, 1.);' : kind === 'grate' ? 'float roughnessFactor = .62;' : 'float roughnessFactor = clamp(vAux.x + (gN - .5) * .22, .12, 1.);')
      .replace('#include <metalnessmap_fragment>', kind === 'floor' || kind === 'grate' ? 'float metalnessFactor = 0.;' : 'float metalnessFactor = vAux.y;')
      .replace('#include <emissivemap_fragment>', kind === 'nerve' ? 'totalEmissiveRadiance += vec3(1., .62, .16) * gGlow * 3.6;' : kind === 'floor' || kind === 'grate' ? '' : 'totalEmissiveRadiance += diffuseColor.rgb * vAux.z * 8.;')
      .replace('#include <normal_fragment_maps>', kind === 'nerve' ? `#include <normal_fragment_maps>
      { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float bx = dFdx(gN), by = dFdy(gN); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float dt = dot(dpx, r1); vec3 gr = sign(dt) * (bx * r1 + by * r2); normal = normalize(abs(dt) * normal - .028 * gr); }` : '#include <normal_fragment_maps>');
  }; m.customProgramCacheKey = () => kind + (low ? 'l' : 'h'); return m;
}
// small parts that are only drawn near the camera
export class Near {
  constructor(geo, mat, places, radius, max, shadow = false) { this.p = places; this.R = radius; this.mesh = new T.InstancedMesh(geo, mat, max); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.castShadow = shadow; this.mesh.receiveShadow = true; this.max = max; this.l = new T.Vector3(1e9, 0, 0); this.m = new T.Matrix4(); this.g = new Map(); for (const q of places) { const k = Math.floor(q.x / 8) + ',' + Math.floor(q.z / 8); (this.g.get(k) || this.g.set(k, []).get(k)).push(q); } }
  update(c) { if (this.l.distanceToSquared(c) < 2.2) return; this.l.copy(c); const a = [], R2 = this.R * this.R; for (let i = Math.floor((c.x - this.R) / 8); i <= Math.floor((c.x + this.R) / 8); i++) for (let j = Math.floor((c.z - this.R) / 8); j <= Math.floor((c.z + this.R) / 8); j++) for (const q of this.g.get(i + ',' + j) || []) { const d = (q.x - c.x) ** 2 + (q.z - c.z) ** 2 + (q.y - c.y) ** 2 * .5; if (d < R2) a.push([d, q]); }
    if (a.length > this.max) { a.sort((x, y) => x[0] - y[0]); a.length = this.max; } a.forEach(([, q], i) => this.mesh.setMatrixAt(i, this.m.makeRotationY(q.a).setPosition(q.x, q.y, q.z))); this.mesh.count = a.length; this.mesh.instanceMatrix.needsUpdate = true; }
}
