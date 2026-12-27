// the shared light: same in the test pages and in the real scene
import * as T from '../lib/three.module.js';
// one mood per floor: N5 is clean and bright, every floor up is darker, colder and closer, N1 is the deep archive
const MOODS = [
  { fog: '#b9b6ab', near: 8.5, far: 58, sun: '#fff1dc', s: 2.4, sky: '#fff7ea', h: 1.1, e: .75, lamp: 0 },
  { fog: '#9da09b', near: 8, far: 52, sun: '#fbf0e2', s: 2.0, sky: '#f6f5ee', h: .92, e: .64, lamp: 5 },
  { fog: '#737c81', near: 7, far: 46, sun: '#eaf0f2', s: 1.5, sky: '#dfe8ee', h: .70, e: .50, lamp: 11 },
  { fog: '#414d56', near: 6, far: 40, sun: '#d5e4ef', s: 1.0, sky: '#c4d6e4', h: .50, e: .38, lamp: 18 },
  { fog: '#171f26', near: 5, far: 34, sun: '#bfd6ea', s: .62, sky: '#a9c3d8', h: .36, e: .28, lamp: 26 }];
export function stage({ canvas, quality = 'high', shadow = true }) {
  const r = new T.WebGLRenderer({ canvas, antialias: quality === 'high', powerPreference: 'high-performance' }); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.AgXToneMapping; r.toneMappingExposure = 1.25; r.shadowMap.enabled = shadow; r.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), haze = new T.Color('#b9b6ab'); scene.background = haze; scene.fog = new T.Fog(haze, 18, 95);
  const rm = new T.Scene(), pn = (x, y, z, w, h, c, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); rm.add(m); };
  rm.background = new T.Color(.16, .16, .165); pn(-5, 4.5, 5, 2.4, 3.6, '#fff6ea', 8); pn(6, 1.4, 2, .7, 7, '#eaf1ff', 8); pn(-6, .6, -1.5, .5, 7, '#ffe6bd', 6); pn(1, 7, .5, 7, 1.6, '#ffffff', 5); pn(2.6, 0, 7, .35, 5, '#ffffff', 5); pn(5, 3, -5, 2, 5, '#dfe8ff', 4);
  const pg = new T.PMREMGenerator(r); scene.environment = pg.fromScene(rm, .02).texture; scene.environmentIntensity = .75; pg.dispose();
  const hemi = new T.HemisphereLight('#fff7ea', '#5a5850', 1.1), sun = new T.DirectionalLight('#fff1dc', 2.4); sun.castShadow = shadow; sun.shadow.mapSize.setScalar(quality === 'high' ? 2048 : 1024); Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 60 }); sun.shadow.bias = -.0004; sun.shadow.normalBias = .025; scene.add(hemi, sun, sun.target);
  const camera = new T.PerspectiveCamera(50, 1, .08, 260);
  // the light follows a point (the player)
  const aim = p => { const s = 28 / sun.shadow.mapSize.x; sun.target.position.set(Math.round(p.x / s) * s, p.y || 0, Math.round(p.z / s) * s); sun.position.copy(sun.target.position).add(new T.Vector3(-9, 26, 12)); };
  aim({ x: 0, z: 0 });
  const lamp = new T.PointLight('#fff0d8', 0, 15, 1.5); scene.add(lamp); const K = MOODS.map(m => ({ ...m, fog: new T.Color(m.fog), sun: new T.Color(m.sun), sky: new T.Color(m.sky) })), now = { ...K[0], fog: K[0].fog.clone(), sun: K[0].sun.clone(), sky: K[0].sky.clone(), dim: 0 };
  /* every frame: floor n, dim 0..1 = the lights go down for a sealing, at = where the lamp hangs. cut = at once */
  const mood = (n, dim, at, dt, cut) => { const to = K[n], f = cut ? 1 : 1 - Math.exp(-2.2 * dt), g = cut ? 1 : 1 - Math.exp(-4.5 * dt); for (const k of ['near', 'far', 's', 'h', 'e', 'lamp']) now[k] += (to[k] - now[k]) * f; for (const k of ['fog', 'sun', 'sky']) now[k].lerp(to[k], f); now.dim += (dim - now.dim) * g; const d = 1 - .84 * now.dim;
    scene.fog.color.copy(now.fog).multiplyScalar(1 - .72 * now.dim); scene.background.copy(scene.fog.color); scene.fog.near = now.near; scene.fog.far = now.far - 14 * now.dim; sun.color.copy(now.sun); sun.intensity = now.s * d; hemi.color.copy(now.sky); hemi.intensity = now.h * d; scene.environmentIntensity = now.e * (1 - .62 * now.dim); lamp.intensity = now.lamp + (5 - now.lamp * .5) * now.dim; cut ? lamp.position.copy(at) : lamp.position.lerp(at, 1 - Math.exp(-7 * dt)); };
  const size = (w, h, dpr = 1) => { r.setPixelRatio(dpr); r.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  return { renderer: r, scene, camera, sun, hemi, lamp, mood, aim, size, T };
}
