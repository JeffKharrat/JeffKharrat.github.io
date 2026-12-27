/* The player: Karatto on its ring, seen from the side. It only goes left and right along the racks; the lift takes it to another ring.
   Angles run about Y from +Z and everything is seen from inside the ring, so "right" (dir 1) is a falling angle.
   See karatto/motion.js (walk), body.js (looks), input.js (controls). In every frame: player.update(dt, t). */
import * as T from '../lib/three.module.js';
import { createMotion, WALK, RUN } from './karatto/motion.js';
import { createBody } from './karatto/body.js';
import { createInput } from './karatto/input.js';
import { createSteps } from './karatto/steps.js';
const { sin, cos, abs, PI, hypot, max, min } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, wrap = a => Math.atan2(sin(a), cos(a)), ease = (r, dt) => 1 - Math.exp(-r * dt), sst = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
export const FAST = 5.6;

export async function createPlayer({ scene, camera, dom, quality = 'high', base, hall, layer = 0, angle = 0 }) {
  base = base || new URL('./', import.meta.url).href; const holder = new T.Group(); holder.name = 'player'; scene.add(holder);      // the holder carries it to the height of its terrace, and on the lift
  const body = await createBody({ scene: holder, base, quality }), input = createInput(dom), steps = createSteps(), position = new T.Vector3(), rings = hall.rings;
  const at = { layer, r: rings[layer].walk, y: rings[layer].y, a: 0, dir: 1 }, ride = { on: false }, go = { on: false }, read = { on: false, target: new T.Vector3() }, local = new T.Vector3(), selfP = new T.Vector3(), look = new T.Vector3();
  const m = createMotion({ joints: body.joints, collide: p => { if (ride.on) return p; const d = hypot(p.x, p.z) || 1, k = at.r / d; p.x *= k; p.z *= k; return p; }, onStep: (s, f, v) => { steps.step(s, v); if (api.onStep) api.onStep(s, v); } }), st = m.st;
  // the camera: distance from the rack, height of what it looks at above the terrace, sideways lead
  const view = { dist: 10.4, min: 5, max: 13, shelf: 0, lead: 1.1, a: 0, r: 0, y: 0, d: 10.4, l: 0, side: 1.1, fov: 52 };
  const want = { weapon: 'spear' }; let cut = 1, markA = 0, markT = 0, enabled = true, lastT = 0, rest = 0;

  function finish(ok) { if (!go.on) return; go.on = false; const f = go.done; go.done = null; if (f) f(ok); }
  const place = a => { at.a = wrap(a); m.place(sin(a) * at.r, cos(a) * at.r, a - at.dir * PI / 2); };
  /* to an angle on this ring, the short way round. dir: which way it looks at the end (0 = as it comes) */
  function walkTo(a, dir = 0) { finish(false); go.on = true; go.a = a; go.dir = dir; go.turn = 0; go.t = 0; body.mark.position.set(sin(a) * at.r, .012, cos(a) * at.r); markA = 1; markT = 0; return new Promise(k => { go.done = k; }); }
  /* the lift: it stands on the platform, looks out, and is carried to another ring */
  async function rideTo(n) { if (ride.on || n === at.layer || !rings[n]) return false; if (abs(at.a) * at.r > .25 && !await walkTo(0)) return false; const A = rings[at.layer], B = rings[n]; finish(false);
    return new Promise(k => { Object.assign(ride, { on: true, t: -.7, T: 1.5 + abs(B.walk - A.walk) / 14, r0: A.walk, r1: B.walk, n, from: at.layer, done: k }); }); }
  const api = { position, input, view, steps, body, motion: m, at, holder, onStep: null, onTap: null, onMove: null, onFloor: null, hold: false, walkTo, rideTo, readPose(on, target) { read.on = !!on; if (target) read.target.copy(target); }, stop() { finish(false); }, setWeapon(w) { if (['spear', 'laser', 'none'].includes(w)) want.weapon = w; }, get weapon() { return want.weapon; },
    get heading() { return wrap(st.yaw); }, get speed() { return st.speed; }, get dir() { return at.dir; }, get layer() { return at.layer; }, get riding() { return ride.on; }, get ride() { return ride; }, get walking() { return go.on; }, get reading() { return read.on; }, get still() { return !go.on && !ride.on && !input.x; },
    get enabled() { return enabled; }, set enabled(v) { enabled = input.enabled = !!v; input.clear(); if (!v) finish(false); },
    teleport(n, a, dir = at.dir) { finish(false); if (ride.on) { ride.on = false; ride.done?.(false); } at.layer = n; at.r = rings[n].walk; at.y = rings[n].y; at.dir = dir || 1; holder.position.set(0, at.y, 0); place(a); view.a = at.a; view.r = rings[n].R; view.y = at.y; view.l = view.shelf = 0; view.side = view.lead * at.dir; park(); step(1e-3); eye(1e-3); m.solve(1e-3, null, 0, null); body.draw(m, 1e-3, lastT); }, update, dispose() { input.dispose(); body.dispose(); scene.remove(holder); } };
  const park = () => { hall.lift.position.set(0, at.y, at.r); };
  input.onTap = (nx, ny, e) => { if (!enabled || ride.on || api.onTap && api.onTap(nx, ny, e)) return; const a = pick(nx, ny); if (a != null) walkTo(a); };
  // where a tap meets the ring it walks on
  const ray = new T.Vector3(), pick = (nx, ny) => { ray.set(nx, ny, .5).unproject(camera).sub(camera.position); const c = camera.position, A = ray.x * ray.x + ray.z * ray.z, B = c.x * ray.x + c.z * ray.z, D = B * B - A * (c.x * c.x + c.z * c.z - at.r * at.r); if (A < 1e-9 || D < 0) return null; const k = (-B + Math.sqrt(D)) / A; return Math.atan2(c.x + ray.x * k, c.z + ray.z * k); };

  const step = (h, dir = 0, sp = 0, face = NaN) => { const a = at.a - dir * sp * h * .5 / at.r; m.step(h, -dir * cos(a), dir * sin(a), sp, isNaN(face) ? NaN : st.yaw + wrap(face - st.yaw)); if (!ride.on) at.a = Math.atan2(st.x, st.z); position.set(st.x, 0, st.z).add(holder.position); };
  function update(dt, t) {
    dt = clamp(dt || 0, 0, .1); lastT = t; input.poll(); if (input.zoom !== 1) { view.dist = clamp(view.dist * input.zoom, view.min, view.max); input.zoom = 1; }
    let dir = 0, sp = 0, face = NaN; const mv = api.hold ? 0 : input.x;
    if (ride.on) { ride.t += dt; const u = clamp(ride.t / ride.T, 0, 1), e = u * u * u * (u * (6 * u - 15) + 10), r = ride.r0 + (ride.r1 - ride.r0) * e, up = .5 * sst((ride.t + .5) / .5) * (1 - sst((ride.t - ride.T) / .5)), y = max(hall.liftY(r), 0) + up; face = 0; holder.position.set(0, y, r - ride.r0); hall.lift.position.set(0, y - .0, r); ride.e = e; ride.y = y - up;
      if (ride.t > ride.T + .5) { const dz = ride.r1 - ride.r0; st.z += dz; for (const f of m.feet) { f.z += dz; f.z0 += dz; } at.layer = ride.n; at.r = ride.r1; at.y = rings[at.layer].y; at.a = 0; holder.position.set(0, at.y, 0); ride.on = false; park(); api.onFloor?.(at.layer); const f = ride.done; ride.done = null; f?.(true); } }
    else if (mv) { if (go.on) finish(false); dir = Math.sign(mv); at.dir = dir; sp = input.device === 'keys' ? input.shift ? FAST : RUN : abs(mv) > .7 ? input.shift ? FAST : RUN : .6 + abs(mv) / .7 * (WALK - .6); api.onMove?.(); }
    else if (go.on) { go.t += dt; const d = wrap(go.a - at.a) * at.r; if (go.turn || abs(d) < .06 && st.speed < .3) { go.turn = 1; if (go.dir) at.dir = go.dir; face = at.a - at.dir * PI / 2; if (!go.dir || abs(wrap(face - st.yaw)) < .3 || go.t > 60) finish(true); } else { dir = d < 0 ? 1 : -1; if (abs(d) > .1) at.dir = dir; sp = min(abs(d) > 9 ? FAST : RUN, abs(d) * 2.6 + .08); } }
    else if (read.on) face = Math.atan2(read.target.x - st.x, read.target.z - st.z); else face = at.a - at.dir * (PI / 2 + .42 * sst((rest - .5) / .6));      // at rest it turns a little to us
    rest = sp ? 0 : rest + dt; for (let n = max(1, Math.ceil(dt * 60 - .01)), h = dt / n; n > 0; n--) step(h, dir, sp, sp ? NaN : face);
    eye(dt);
    // it looks where it goes; at a coffin when it reads
    const la = at.a - at.dir * .5; look.set(sin(la) * at.r * 1.05, 1.6, cos(la) * at.r * 1.05); if (ride.on) look.set(0, 2.2, st.z + 20);
    if (body.shown !== want.weapon) { cut -= dt * 4; if (cut <= 0 || body.shown === 'none') { cut = 0; m.setWeapon(want.weapon); body.show(want.weapon); } } else if (cut < 1) cut = min(1, cut + dt * 2.8); body.setCut(cut);
    m.solve(dt, look, read.on && !mv && !ride.on, local.copy(read.target).sub(holder.position)); body.draw(m, dt, t, read.on ? 1 : undefined);
    markT += dt; markA = go.on && !go.turn ? 1 : max(0, markA - dt * 4); const k = body.mark; k.visible = markA > 0 && !ride.on; if (k.visible) { k.material.uniforms.t.value = markT; k.material.uniforms.a.value = markA; }
  }
  /* the camera stands inside the ring, looks straight out and turns with it round the hall */
  function eye(dt) {
    const L = rings[at.layer], tall = clamp((1.15 - camera.aspect) / .6, 0, 1); let R = L.R, y = L.y, low = at.layer ? rings[at.layer - 1].R + 1.5 : 7.2;
    if (ride.on) { const A = rings[ride.from], B = rings[ride.n], e = ride.e; R = A.R + (B.R - A.R) * e; y = ride.y; low = 7.2; view.r = R; view.y += (y - view.y) * ease(8, dt); } else { view.r += (R - view.r) * ease(9, dt); view.y += (y - view.y) * ease(9, dt); }
    view.a += wrap(at.a - view.a) * ease(11, dt); view.d += (view.dist - view.d) * ease(9, dt); view.l += (view.shelf - view.l) * ease(5, dt); view.side += ((ride.on || abs(at.a) * at.r < 1.2 && !st.speed ? 0 : view.lead * at.dir * (1 - .4 * tall)) - view.side) * ease(2.6, dt);
    // higher shelves: further back and a wider picture, so that it stays in sight
    const a = view.a - view.side / at.r, up = view.l, r = max(low, view.r - view.d - .8 * tall - up * .75), D = view.r - r, k = view.r, base = view.fov + 17 * tall, half = Math.tan(base * PI / 360) * D, need = (up + 6.9 + 2.2 * tall) / 2, f = need > half ? Math.atan(need / D) * 360 / PI : base, g = clamp(up / 3, 0, 1), mid = .12 * D + .55 + .5 * tall, ty = mid + (up / 2 + 2 + .7 * tall - mid) * g, h = .27 * D + (up * .5 + 1.6 - .27 * D) * g; view.scale = clamp(Math.tan(f * PI / 360) * D / 3.65, 1, 1.75);
    camera.position.set(sin(a) * r, view.y + h, cos(a) * r); local.set(sin(a) * k, view.y + ty, cos(a) * k); camera.up.set(0, 1, 0); camera.lookAt(local); camera.updateMatrixWorld(); selfP.copy(position).setY(position.y + 1.2).project(camera); input.self = selfP.x;
    if (abs(f - camera.fov) > .01) { camera.fov = f; camera.updateProjectionMatrix(); } camera.updateMatrixWorld(); body.fade.value = 1;
  }
  api.teleport(layer, angle, 1); return api;
}
