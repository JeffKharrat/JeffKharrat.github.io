/* Life in the hall: dust that hangs in the light, shafts of light from the roof, and maintenance drones that patrol each ring,
   stop at a rack, scan a coffin and fly on. All of it is only for the eye: nothing here changes the archive.
   const life = createLife({ scene, rings, quality }); every frame life.update(dt, t, camera, layer, at) */
import * as T from '../lib/three.module.js';
const { sin, cos, PI, max, min, abs, floor } = Math, TAU = PI * 2;

export function createLife({ scene, rings, quality = 'high' }) {
  const low = quality === 'low', root = new T.Group(); root.name = 'life'; scene.add(root);
  const ramp = (stops, w = 4, h = 128) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, col]) => q.addColorStop(o, col)); g.fillStyle = q; g.fillRect(0, 0, w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };

  /* ---- dust: a box of slow motes that travels with the camera */
  const ND = low ? 260 : 620, BOX = [16, 9, 12], dp = new Float32Array(ND * 3), dv = new Float32Array(ND * 3);
  for (let i = 0; i < ND; i++) for (let k = 0; k < 3; k++) { dp[i * 3 + k] = (Math.random() - .5) * BOX[k]; dv[i * 3 + k] = (Math.random() - .5) * (k === 1 ? .05 : .09); }
  const dg = new T.BufferGeometry(); dg.setAttribute('position', new T.BufferAttribute(dp, 3)); const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), q = g.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.4, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); return new T.CanvasTexture(c); })();
  const dm = new T.PointsMaterial({ size: .07, map: dot, color: '#fff3df', transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true }), dust = new T.Points(dg, dm); dust.frustumCulled = false; root.add(dust); const mid = new T.Vector3();

  /* ---- shafts of light from the roof, in front of the racks. They turn to the camera about the vertical */
  const shaftTex = ramp([[0, 'rgba(255,246,228,0)'], [.08, 'rgba(255,246,228,.9)'], [.55, 'rgba(255,240,214,.35)'], [1, 'rgba(255,240,214,0)']]), shaftM = new T.MeshBasicMaterial({ map: shaftTex, transparent: true, opacity: .085, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: true }), shaftG = new T.PlaneGeometry(1, 1).translate(0, .5, 0);
  const shafts = rings.map((L, l) => { const g = new T.Group(), n = max(6, floor(TAU * L.R / (l ? 13 : 9))), H = 30 - L.y; for (let i = 0; i < n; i++) { const a = (i + .5) / n * TAU + l * .31, m = new T.Mesh(shaftG, shaftM), r = L.R - .9; m.position.set(sin(a) * r, L.y, cos(a) * r); m.scale.set(2.2 + (i * 7 % 5) * .35, H, 1); m.userData.a = a; g.add(m); } root.add(g); return g; });

  /* ---- drones */
  const mat = { body: new T.MeshStandardMaterial({ color: '#2c2f31', roughness: .55, metalness: .35 }), must: new T.MeshStandardMaterial({ color: '#d9a300', roughness: .6 }), bone: new T.MeshStandardMaterial({ color: '#e9eae7', roughness: .7 }), rotor: new T.MeshStandardMaterial({ color: '#141517', roughness: .4, transparent: true, opacity: .55 }), eye: new T.MeshBasicMaterial({ color: '#ffc45a' }), scan: new T.MeshBasicMaterial({ color: '#a8f000', transparent: true, opacity: .16, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: true }) };
  const box = new T.BoxGeometry(1, 1, 1), disc = new T.CylinderGeometry(1, 1, 1, 18), cone = new T.ConeGeometry(1, 1, 24, 1, true).translate(0, -.5, 0), ball = new T.SphereGeometry(1, 12, 8);
  const mk = (g, m, x, y, z, sx, sy, sz) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o; };
  function drone(l, i, n) {
    const g = new T.Group(), body = new T.Group(); g.add(body);
    body.add(mk(box, mat.body, 0, 0, 0, .78, .2, .5), mk(box, mat.must, 0, .12, 0, .5, .05, .36), mk(box, mat.bone, .3, -.02, 0, .2, .14, .52), mk(box, mat.body, 0, -.16, 0, .16, .16, .16));
    const eye = mk(ball, mat.eye, .41, -.02, 0, .05, .05, .05), rotors = []; body.add(eye);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { body.add(mk(box, mat.body, sx * .34, .04, sz * .3, .34, .04, .04)); const r = mk(disc, mat.rotor, sx * .48, .1, sz * .36, .2, .012, .2); body.add(r); rotors.push(r); }
    let load = null; if ((i + l) % 2 === 0) { const cable = mk(box, mat.body, 0, -.5, 0, .015, .7, .015), crate = mk(box, (i % 3) ? mat.must : mat.bone, 0, -.95, 0, .34, .26, .28); body.add(cable, crate); load = crate; }
    const beam = mk(cone, mat.scan, 0, -.2, 0, .55, 3.2, .55); beam.visible = false; body.add(beam);
    root.add(g);
    return { g, body, eye, rotors, beam, load, off: [-17, -10, -3.5, 3, 9.5, 16.5][i], dir: i % 2 ? 1 : -1, ph: i * 1.7 + 2.1, h: 3.5 + (i * 5 % 4) * .55, a: null, l: -1 };
  }
  /* a few drones work round the place where Karatto is: each keeps a beat of its own, scans a rack now and then, and drifts on with Karatto */
  const drones = []; for (let i = 0; i < (low ? 4 : 6); i++) drones.push(drone(0, i, 6));

  const fwd = new T.Vector3();
  function update(dt, t, camera, layer = 0, at = null) {
    // dust drifts and wraps round the point the camera looks at
    camera.getWorldDirection(fwd); mid.copy(camera.position).addScaledVector(fwd, 6); dust.position.copy(mid);
    for (let i = 0; i < ND; i++) for (let k = 0; k < 3; k++) { const j = i * 3 + k, hb = BOX[k] / 2; let v = dp[j] + (dv[j] + (k === 1 ? .012 * sin(t * .3 + i) : .02 * sin(t * .21 + i * 1.3))) * dt; if (v > hb) v -= BOX[k]; else if (v < -hb) v += BOX[k]; dp[j] = v; }
    dg.attributes.position.needsUpdate = true;
    // shafts: only the floor Karatto is on and its neighbours, turned to the camera
    shafts.forEach((g, l) => { g.visible = abs(l - layer) <= 1; if (!g.visible) return; for (const m of g.children) { m.rotation.y = Math.atan2(camera.position.x - m.position.x, camera.position.z - m.position.z); } shaftM.opacity = [.07, .1, .15, .2, .26][layer] ?? .1; });
    // drones: each patrols a stretch near Karatto, slows down at a rack, scans, goes on
    const L = rings[layer], here = at ?? 0;
    for (const d of drones) {
      const u = t + d.ph, pause = (1 - sin(u * .23)) / 2, slow = pause * pause * pause, want = here + (d.off + d.dir * 5.5 * cos(u * .23)) / L.R;
      if (d.l !== layer || d.a == null) { d.a = want; d.l = layer; } const da = Math.atan2(sin(want - d.a), cos(want - d.a)); d.a += da * (1 - Math.exp(-dt * (abs(da) * L.R > 30 ? 3 : .8)));
      const y = L.y + d.h + .35 * sin(u * .9) + .9 * slow, r = L.R - 1.6, v = da * L.R;
      d.g.position.set(sin(d.a) * r, y, cos(d.a) * r); d.g.rotation.y = d.a + (v >= 0 ? PI / 2 : -PI / 2); d.body.rotation.z = max(-.18, min(.18, -.03 * abs(v))); d.body.rotation.x = .04 * sin(u * .7);
      for (const q of d.rotors) q.rotation.y += dt * 38; d.eye.scale.setScalar(sin(u * 5.3) > .6 ? .07 : .045); d.beam.visible = slow > .62; if (d.beam.visible) { const k = .45 + .1 * sin(u * 3); d.beam.scale.set(k, 3.2, k); d.beam.rotation.z = .12 * sin(u * 1.4); }
      if (d.load) d.load.rotation.y = .3 * sin(u * .6);
    }
  }
  return { root, update, drones, dispose() { scene.remove(root); dg.dispose(); dm.dispose(); dot.dispose(); shaftTex.dispose(); shaftM.dispose(); shaftG.dispose(); for (const m of Object.values(mat)) m.dispose(); for (const g of [box, disc, cone, ball]) g.dispose(); } };
}
