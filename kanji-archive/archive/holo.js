/* The kanji as light: flat green tiles in front of the coffins near Karatto. They always face the camera, come and go in square cells,
   and the nearest one is the biggest. const h = createHolo({ scene, coffins, quality }); h.want(id, x, y, z, size, glyph) for each tile of this frame, then h.update(camera, dt, t). */
import * as T from '../lib/three.module.js';
export function createHolo({ scene, coffins, max = 28 }) {
  const { cells, per } = coffins.glyphGrid, g = new T.InstancedBufferGeometry(), P = new Float32Array(max * 4), Q = new Float32Array(max * 4); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const aP = new T.InstancedBufferAttribute(P, 4), aQ = new T.InstancedBufferAttribute(Q, 4); aP.setUsage(T.DynamicDrawUsage); aQ.setUsage(T.DynamicDrawUsage); g.setAttribute('aP', aP); g.setAttribute('aQ', aQ); g.instanceCount = 0;
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { uG: { value: coffins.glyphs }, uT: { value: 0 }, uC: { value: new T.Color('#A8F000') } },
    vertexShader: `attribute vec4 aP, aQ; varying vec2 u; flat varying vec4 q; varying float px; void main(){ u = uv0(); q = aQ; vec3 r = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(0., 1., 0.); vec4 w = viewMatrix * vec4(aP.xyz + (r * position.x + up * position.y) * aP.w, 1.); gl_Position = projectionMatrix * w; }`.replace('uv0()', 'position.xy + .5'),
    fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray uG; uniform float uT; uniform vec3 uC; varying vec2 u; flat varying vec4 q; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
      float lod; float sd(vec2 p){ if (any(lessThan(p, vec2(.01))) || any(greaterThan(p, vec2(.99)))) return -.5; float l = floor(q.x / ${per}. + .0001), k = q.x - l * ${per}., r = floor(k / ${cells}. + .0001), c = k - r * ${cells}.; return textureLod(uG, vec3((c + p.x) / ${cells}., (r + 1. - p.y) / ${cells}., l), lod).r - .503; }
      void main(){ vec3 ucol = mix(uC, vec3(1., .56, .02), q.w); vec2 c = abs(u - .5); if (c.x + c.y > .93) discard; vec2 ce = floor(u * 9.); float n = h(ce + q.x); if (n > q.y) discard; float edge = step(q.y - .16, n) * step(q.y, .985);
        float w = max(fwidth(u.x), .002); lod = clamp(log2(w * 96.), 0., 3.); float s = sd((u - .5) / .90 + .5), a = clamp(.5 + s * (14. / 96.) * .9 / w, 0., 1.), glow = smoothstep(-.5, .0, s) * .16; float bd = max(max(c.x, c.y), (c.x + c.y) - .43), line = smoothstep(.5 - 2.6 * w, .5 - 1.6 * w, bd) * q.z;
        float scan = .90 + .10 * step(.35, fract(u.y * 34. - uT * .9)); float k = clamp(max(a, line * .9), 0., 1.); vec3 col = mix(vec3(.006, .012, .004) + ucol * glow * .5, ucol * (1. + .10 * q.z) * scan, k); col = mix(col, ucol, edge * .85); gl_FragColor = vec4(col, max(k, mix(.74, .84, q.z)));
        #include <colorspace_fragment>
      }` });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 6; o.raycast = () => {}; scene.add(o);
  const L = new Map(); let mark = 0;      // id -> tile
  const api = { mesh: o, list: L,
    want(id, x, y, z, size, glyph, main = 0, tint = 0) { let e = L.get(id); if (!e) { if (L.size >= max) return; L.set(id, e = { x, y, z, s: size, k: 0, g: glyph, m: main }); } e.tx = x; e.ty = y; e.tz = z; e.ts = size; e.tm = main; e.g = glyph; e.c = tint; e.mark = mark; },
    update(camera, dt, t) { m.uniforms.uT.value = t; const f = 1 - Math.exp(-13 * dt); let n = 0; const A = []; for (const [id, e] of L) { const on = e.mark === mark; e.k += on ? dt * 5 : -dt * 7; if (e.k > 1) e.k = 1; if (e.k <= 0 && !on) { L.delete(id); continue; } if (on) { e.x += (e.tx - e.x) * f; e.y += (e.ty - e.y) * f; e.z += (e.tz - e.z) * f; e.s += (e.ts - e.s) * f; e.m += (e.tm - e.m) * f; } A.push(e); }
      const c = camera.position; for (const e of A) e.d = (e.x - c.x) ** 2 + (e.y - c.y) ** 2 + (e.z - c.z) ** 2 - e.m * 30; A.sort((a, b) => b.d - a.d); for (const e of A) { P.set([e.x, e.y, e.z, e.s], n * 4); Q.set([e.g, Math.max(.001, e.k), e.m, e.c || 0], n * 4); n++; } g.instanceCount = n; o.visible = n > 0; aP.needsUpdate = aQ.needsUpdate = true; mark++; },
    dispose() { scene.remove(o); g.dispose(); m.dispose(); } };
  return api;
}
