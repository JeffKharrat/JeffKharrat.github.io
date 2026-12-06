/* Kanji Archive · the raiders on the observation deck: Frutiger "Aero Division" troopers, an inside job.
   Bodies: four rigged robots (bots/*.gltf.json, keyed clips Idle, Walk, Run, Shoot, HitRecieve_1/2, Death), recoloured gloss white
   and aqua with a glowing visor. Clips run through an AnimationMixer; on top sits a procedural layer: the root turns to face
   the unit, the chest and head aim at it, hits jolt the torso on a spring.
   Rule of engagement: they never fire first. A squad walks the deck toward the far seal, weapons low; the moment it is fired
   upon (a hit, or a round close by) the whole squad turns and fights. A squad that reaches the far end is a breach.
   KoyoRaiders.create({ scene, lane, hall, reduce, base }) -> { load(), update(dt, t, io), hit(p0, p1), reset(), stats } */
(function () {
'use strict';
const TYPES = {
  leela:  { file: 'leela.gltf.json',  h: 1.5,  hw: .34, hp: 2, walk: 1.9, run: 4.0, fire: [.9, 1.5],  dmg: 5,  acc: .5,  gun: 'eye',  role: 'SCOUT' },
  stan:   { file: 'stan.gltf.json',   h: 2.05, hw: .3,  hp: 4, walk: 1.3, run: 3.2, fire: [1.3, 2.1], dmg: 8,  acc: .6,  gun: 'hand', role: 'TROOPER' },
  mike:   { file: 'mike.gltf.json',   h: 1.85, hw: .38, hp: 5, walk: 1.2, run: 2.8, fire: [1.4, 2.3], dmg: 9,  acc: .6,  gun: 'hand', role: 'BREACHER' },
  george: { file: 'george.gltf.json', h: 2.45, hw: .46, hp: 9, walk: .85, run: 1.8, fire: [2.0, 2.8], dmg: 14, acc: .7,  gun: 'hand', role: 'HEAVY' },
  // the second pack: a floating gun drone, a small two-legged strider, a heavy hauler; they fire from a top-mounted gun bone
  drone:   { file: 'drone.gltf.json',   s: 1.2,  h: .7,  hw: .42, hp: 2, walk: 2.2, run: 4.5, fire: [.8, 1.4],  dmg: 4,  acc: .45, gun: 'bone', fly: 1.7, role: 'DRONE' },
  strider: { file: 'strider.gltf.json', s: 1.9,  h: 1.4, hw: .5,  hp: 3, walk: 1.6, run: 3.6, fire: [1.0, 1.7], dmg: 6,  acc: .55, gun: 'bone', role: 'STRIDER' },
  hauler:  { file: 'hauler.gltf.json',  s: 1.35, h: 1.6, hw: .62, hp: 7, walk: .9,  run: 1.9, fire: [1.6, 2.4], dmg: 11, acc: .65, gun: 'bone', role: 'HAULER' } };
// Aero Division livery: gloss white shells, aqua trim, pale greys, a glowing visor
const LIVERY = { Main: [0xEEF3F6, 90], Accent: [0x19CFDC, 70], LightGrey: [0xC6D0D8, 50], Grey: [0x7D8B98, 40], Black: [0x1B2229, 30] };
// the second pack names its materials differently: orange shell -> aqua, grey shell and edges -> gloss white, red eye -> glow
const LIVERY2 = { Main: [0x19CFDC, 80], Main2: [0xEEF3F6, 90], Edge: [0xF4F8FA, 90], Dark: [0x1B2229, 30], Grey: [0x9AA7B3, 50], LightGrey: [0xC6D0D8, 60], Orange: [0x19CFDC, 70], LightGreen: [0x8FFFF6, 10], 'Material.003': [0x1B2229, 30], 'Material.001': [0xEEF3F6, 80], 'Material.002': [0xEEF3F6, 80], 'Material.004': [0x19CFDC, 70] };
const EYE = n => n === 'Eye' || n === 'Material';     // 'Material' is the drone's red eye
const WAVES = [['stan'], ['drone', 'leela'], ['strider', 'stan'], ['mike', 'drone', 'drone'], ['george', 'strider'], ['hauler', 'leela', 'drone'], ['george', 'stan', 'strider'],
  ['hauler', 'mike', 'drone', 'drone'], ['george', 'hauler', 'leela', 'strider']];

function create(o) {
  const T = THREE, scene = o.scene, EZ = o.lane, HALL = o.hall, reduce = !!o.reduce, base = o.base || '';
  const bufs = {}, pool = [], live = [], bolts = [];
  const st = { wave: o.wave || 0, downs: 0, breach: 0, alert: false };
  let ready = false, nextWave = 2.5, t0 = 0;
  const v1 = new T.Vector3(), v2 = new T.Vector3(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), RIGHT = new T.Vector3(1, 0, 0);
  const loader = () => new T.GLTFLoader();

  // the bodies ship as glTF JSON with one embedded base64 buffer (served as .json); repack in memory as a .glb so nothing fetches a data: URI
  function toGLB(j) {
    const u = j.buffers[0].uri, bin = Uint8Array.from(atob(u.slice(u.indexOf(',') + 1)), c => c.charCodeAt(0)); delete j.buffers[0].uri; j.buffers[0].byteLength = bin.length;
    let js = new TextEncoder().encode(JSON.stringify(j)); const jp = (4 - js.length % 4) % 4, bp = (4 - bin.length % 4) % 4;
    const total = 12 + 8 + js.length + jp + 8 + bin.length + bp, out = new ArrayBuffer(total), dv = new DataView(out), u8 = new Uint8Array(out);
    dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
    dv.setUint32(12, js.length + jp, true); dv.setUint32(16, 0x4E4F534A, true); u8.set(js, 20); u8.fill(0x20, 20 + js.length, 20 + js.length + jp);
    const o2 = 20 + js.length + jp; dv.setUint32(o2, bin.length + bp, true); dv.setUint32(o2 + 4, 0x004E4942, true); u8.set(bin, o2 + 8);
    return out;
  }
  async function load() {
    if (!T.GLTFLoader) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = base + 'vendor/GLTFLoader.js'; s.onload = ok; s.onerror = () => no(new Error('GLTFLoader.js missing')); document.head.appendChild(s); });
    await Promise.all(Object.entries(TYPES).map(([k, ty]) => fetch(base + 'bots/' + ty.file).then(r => { if (!r.ok) throw new Error(ty.file + ' ' + r.status); return r.json(); }).then(j => { bufs[k] = toGLB(j); })));
    ready = true;
  }
  // one body per spawn, parsed from the cached file; dead bodies go back to the pool and are reused
  function body(kind) {
    const i = pool.findIndex(e => e.kind === kind); if (i >= 0) return Promise.resolve(pool.splice(i, 1)[0]);
    return new Promise((ok, no) => loader().parse(bufs[kind].slice(0), '', g => {
      const ty = TYPES[kind], root = new T.Group(), m = g.scene; root.add(m);
      if (ty.s) m.scale.setScalar(ty.s); else { const box = new T.Box3().setFromObject(m), s = ty.h / (box.max.y - box.min.y); m.scale.setScalar(s); m.position.y = -box.min.y * s; }
      const LV = ty.gun === 'bone' ? LIVERY2 : LIVERY;
      const mats = [];
      m.traverse(x => { if (!x.isMesh) return; x.castShadow = true; x.frustumCulled = false;
        x.material = [].concat(x.material).map(mm => { const L = LV[mm.name];
          const n = EYE(mm.name) ? new T.MeshBasicMaterial({ color: 0x8FFFF6 }) : new T.MeshPhongMaterial({ color: L ? L[0] : mm.color, shininess: L ? L[1] : 30, specular: 0x8a9aa6, emissive: 0x000000 });
          n.name = mm.name; mats.push(n); return n; });
        if (x.material.length === 1) x.material = x.material[0]; });
      const mixer = new T.AnimationMixer(m), A = {};
      g.animations.forEach(c => { A[c.name] = mixer.clipAction(c); });
      const pick = (...n) => n.map(k => A[k]).find(Boolean);
      const acts = { idle: pick('Idle'), walk: pick('Walk_Holding', 'Walk'), run: pick('Run_Holding', 'Run'), shoot: pick('Shoot'), hit: [pick('HitRecieve_1'), pick('HitRecieve_2', 'HitRecieve_1')].filter(Boolean), death: pick('Death', 'Dead') };
      [acts.shoot, acts.death, ...acts.hit].filter(Boolean).forEach(a => { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; });
      const bone = n => m.getObjectByName(n);
      const e = { kind, ty, root, m, mixer, acts, mats, cur: null,
        chest: ty.gun === 'bone' ? bone('Head') : bone('Chest'), torso: bone('Torso') || bone('Body'), head: ty.gun === 'bone' ? null : bone('Head'), palm: bone('PalmIR') || bone('LowerArmR'), fore: bone('LowerArmR'), gunB: bone('Gun') };
      // a compact aqua-white blaster in the right hand (the scout fires from its eye)
      if (ty.gun === 'hand') { const gm = new T.Group(), p = (w, h, d, c, z, y = 0) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshPhongMaterial({ color: c, shininess: 80 })); b.position.set(0, y, z); b.castShadow = true; gm.add(b); };
        p(.08, .1, .34, 0xEEF3F6, .05); p(.05, .05, .16, 0x1B2229, .27); p(.085, .02, .2, 0x19CFDC, .04, .06); p(.04, .1, .06, 0x1B2229, -.06, -.08); e.gun = gm; root.add(gm); }
      ok(e); }, no));
  }
  function play(e, a, fade = .2) { if (!a || e.cur === a) return; a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.play(); if (e.cur) e.cur.crossFadeTo(a, fade, false); e.cur = a; }

  async function spawn(kind, x, dir, slot) {
    pending++; let e; try { e = await body(kind); } finally { pending--; } scene.add(e.root); e.root.visible = true;
    Object.assign(e, { x, dir, slot, hp: e.ty.hp, fy: e.ty.fly || 0, vy: 0, state: 'walk', vx: 0, yaw: dir * Math.PI / 2, hitT: 0, flash: 0, jolt: 0, joltV: 0, cool: 1 + Math.random(), deadT: 0, fade: 1 });
    e.goal = dir > 0 ? HALL - 1.2 : -HALL + 1.2;            // the far end: the seal they are making for
    e.mats.forEach(m => { m.transparent = false; m.opacity = 1; });
    e.cur = null; e.mixer.stopAllAction(); play(e, e.acts.walk, 0);
    e.root.position.set(x, 0, EZ); live.push(e);
  }
  function startWave(rx) {
    const list = WAVES[Math.min(st.wave, WAVES.length - 1)]; st.wave++; st.alert = false;
    // they come in from whichever end is farther from the unit, out of view, and head past it for the other end
    const dir = rx > 0 ? 1 : -1, x0 = Math.max(-HALL + 1.2, Math.min(HALL - 1.2, rx - dir * 11));
    list.forEach((k, i) => spawn(k, x0 - dir * i * 1.6, dir, i));
  }
  function alertAll() { if (st.alert) return; st.alert = true; live.forEach(e => { if (e.state === 'walk') e.state = 'fight'; e.cool = .5 + Math.random() * .8; }); }

  // world-space rotation added on top of the clip: local' = pw^-1 * q * pw * local
  function addRot(b, q) { if (!b) return; b.parent.getWorldQuaternion(q2); b.quaternion.premultiply(q1.copy(q2).invert().multiply(q).multiply(q2).normalize()); }
  const qA = new T.Quaternion(), tgt = new T.Vector3(); let pending = 0;

  function fire(e, target) {
    const from = new T.Vector3();
    if (e.ty.gun === 'eye') e.head.getWorldPosition(from); else if (e.ty.gun === 'bone') { (e.gunB || e.chest).getWorldPosition(from); from.y += .08; } else e.gun.localToWorld(from.set(0, 0, .38));
    const miss = Math.random() > e.ty.acc, aim = target.clone().add(new T.Vector3((Math.random() - .5) * (miss ? 2.2 : .3), (Math.random() - .5) * (miss ? 1.6 : .4), 0));
    const v = aim.sub(from).normalize().multiplyScalar(e.ty.gun === 'eye' ? 26 : 20);
    let b = bolts.find(b => b.life <= 0);
    if (!b) { b = { m: new T.Mesh(new T.BoxGeometry(.05, .05, .7), new T.MeshBasicMaterial({ color: 0x7FFFF4 })), p: new T.Vector3(), v: new T.Vector3(), life: 0 }; scene.add(b.m); bolts.push(b); }
    b.p.copy(from); b.v.copy(v); b.life = 1.4; b.dmg = e.ty.dmg; b.m.visible = true; e.flash = Math.max(e.flash, .05);
    if (o.onFire) o.onFire(from);
  }

  // io: { rx, ry, rz } the unit; onHurt(dmg, p) when a bolt lands on it; returns nothing
  function update(dt, t, io) {
    if (!ready) return;
    t0 = t;
    if (!live.length && !pending) { nextWave -= dt; if (nextWave <= 0) { nextWave = 4; startWave(io.rx); } }
    const target = tgt.set(io.rx, 1.25, io.rz);
    for (let i = live.length - 1; i >= 0; i--) { const e = live[i], ty = e.ty;
      e.hitT -= dt; e.flash -= dt;
      // jolt spring for hits
      e.joltV += (-e.jolt * 160 - e.joltV * 14) * dt; e.jolt += e.joltV * dt;
      let face = e.yaw, sp = 0;
      if (e.state === 'walk') {
        sp = ty.walk * e.dir; face = e.dir * Math.PI / 2; play(e, e.acts.walk);
        if ((e.goal - e.x) * e.dir < 0) { st.breach++; e.state = 'gone'; e.deadT = .8; }
      } else if (e.state === 'fight') {
        const dx = io.rx - e.x, ad = Math.abs(dx), want = 4.5 + e.slot * 1.4;
        if (e.hitT > 0) sp = 0;
        else if (ad > want + 3) { sp = Math.sign(dx) * ty.run; play(e, e.acts.run); }
        else if (ad < want - 2) { sp = -Math.sign(dx) * ty.walk * .8; play(e, e.acts.walk); }
        else if (e.cur !== e.acts.shoot || !e.cur.isRunning()) play(e, e.acts.idle, .25);
        face = sp ? Math.sign(sp) * Math.PI / 2 : Math.atan2(dx, (io.rz - EZ) + 3);     // standing: three-quarters toward the unit
        e.cool -= dt;
        if (e.cool <= 0 && !sp && e.hitT <= 0 && ad < 14) { e.cool = ty.fire[0] + Math.random() * (ty.fire[1] - ty.fire[0]); play(e, e.acts.shoot, .1); e.fireAt = .16; }
        if (e.fireAt != null) { e.fireAt -= dt; if (e.fireAt <= 0) { e.fireAt = null; fire(e, target); } }
      } else if (e.state === 'dead' || e.state === 'gone') {
        e.deadT -= dt; if (e.deadT < .8) { e.fade = Math.max(0, e.deadT / .8); e.mats.forEach(m => { m.transparent = true; m.opacity = e.fade; }); }
        if (e.deadT <= 0) { scene.remove(e.root); live.splice(i, 1); pool.push(e); continue; }
      }
      e.vx += (sp - e.vx) * Math.min(1, dt * 8); e.x += e.vx * dt; e.x = Math.max(-HALL + .8, Math.min(HALL - .8, e.x));
      e.yaw += Math.atan2(Math.sin(face - e.yaw), Math.cos(face - e.yaw)) * Math.min(1, dt * 9);
      let y = 0;
      if (ty.fly) { if (e.state === 'dead') { e.vy -= 9.8 * dt; e.fy = Math.max(0, e.fy + e.vy * dt); if (e.fy === 0) e.vy = 0; } else e.fy = ty.fly + Math.sin(t * 2.1 + e.slot) * .12 + (e.state === 'fight' ? .3 : 0) * Math.sin(t * .9 + e.slot * 2); y = e.fy; }
      e.root.position.set(e.x, y, EZ); e.root.rotation.y = e.yaw;
      if (ty.fly && e.state !== 'dead') e.root.rotation.z = -e.vx * .06;
      // keyed clip first, then the procedural layer
      e.mixer.timeScale = e.cur === e.acts.walk || e.cur === e.acts.run ? Math.max(.6, Math.abs(e.vx) / (e.cur === e.acts.run ? ty.run : ty.walk)) : 1;
      e.mixer.update(dt);
      if (e.state === 'fight' && e.chest) {     // chest and head aim at the unit
        e.root.updateMatrixWorld(true); e.chest.getWorldPosition(v1);
        const d = v1.clone().sub(target).negate(), yaw = Math.atan2(d.x, d.z) - e.yaw, pit = -Math.atan2(d.y, Math.hypot(d.x, d.z));
        const k = sp ? .3 : 1;
        addRot(e.chest, qA.setFromAxisAngle(UP, Math.max(-.6, Math.min(.6, Math.atan2(Math.sin(yaw), Math.cos(yaw)))) * .6 * k));
        if (e.head) addRot(e.head, qA.setFromAxisAngle(UP, Math.max(-.5, Math.min(.5, Math.atan2(Math.sin(yaw), Math.cos(yaw)))) * .4 * k));
        if (e.head) { const ax = v1.set(Math.cos(e.yaw), 0, -Math.sin(e.yaw)); addRot(e.head, qA.setFromAxisAngle(ax, pit * .5)); }
      }
      if (e.torso && Math.abs(e.jolt) > .001) { const ax = v1.set(Math.cos(e.yaw), 0, -Math.sin(e.yaw)); addRot(e.torso, qA.setFromAxisAngle(ax, -e.jolt)); }
      // flash white when hit, aqua flicker on the muzzle side when firing
      const fl = e.hitT > .08 ? .7 : 0; e.mats.forEach(m => { if (m.emissive) m.emissive.setScalar(fl); });
      // the blaster rides the right hand: palm position, pointing along the forearm
      if (e.gun && e.palm) { e.root.updateMatrixWorld(true); e.palm.getWorldPosition(v1); const fp = new T.Vector3(); e.fore.getWorldPosition(fp); const dir = v1.clone().sub(fp).normalize();
        e.gun.position.copy(e.root.worldToLocal(v1.clone())); const wq = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), dir);
        e.gun.quaternion.copy(e.root.getWorldQuaternion(q2).invert().multiply(wq)); e.gun.visible = e.state !== 'gone'; }
    }
    // bolts: fly, land on the unit or on the room
    for (const b of bolts) { if (b.life <= 0) continue; b.life -= dt; const pz = b.p.z; b.p.addScaledVector(b.v, dt);
      let end = false;
      if (pz < io.rz && b.p.z >= io.rz) { const k = (io.rz - pz) / (b.p.z - pz), x = b.p.x - b.v.x * dt * (1 - k), y = b.p.y - b.v.y * dt * (1 - k);
        if (Math.abs(x - io.rx) < .3 && y > .15 && y < 1.95) { end = true; io.onHurt && io.onHurt(b.dmg, new T.Vector3(x, y, io.rz)); } }
      if (!end && (b.p.y < .02 || b.p.y > 4.6 || b.p.z > io.rz + 3 || b.p.z < .03)) { end = true; io.onMiss && io.onMiss(b.p.clone()); }
      if (end || b.life <= 0) { b.life = 0; b.m.visible = false; continue; }
      b.m.position.copy(b.p); b.m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), v1.copy(b.v).normalize()); }
  }
  // a round from the unit, swept from p0 to p1: crosses the raiders' plane -> who it hits; a near miss still counts as being fired upon
  function hit(p0, p1) {
    if ((p0.z - EZ) * (p1.z - EZ) > 0) return null;
    const k = (p0.z - EZ) / (p0.z - p1.z || 1), x = p0.x + (p1.x - p0.x) * k, y = p0.y + (p1.y - p0.y) * k;
    let best = null;
    for (const e of live) { if (e.state === 'dead' || e.state === 'gone') continue;
      const d = Math.abs(x - e.x);
      if (d < 1.6 && y < e.ty.h + .6) alertAll();
      const y0 = e.root.position.y, lo = e.ty.fly ? y0 + .15 : .05;
      if (d < e.ty.hw && y > lo && y < y0 + e.ty.h * .95 && (!best || d < best.d)) best = { e, d }; }
    if (!best) return null;
    const e = best.e, p = new T.Vector3(x, y, EZ);
    e.hp--; e.hitT = .14; e.joltV += 7; alertAll();
    if (e.hp <= 0) { e.state = 'dead'; e.deadT = 2.6; e.vx = 0; play(e, e.acts.death, .1); st.downs++; return { p, kill: true, e }; }
    if (e.acts.hit.length && Math.random() < .5) play(e, e.acts.hit[Math.random() * e.acts.hit.length | 0], .08);
    return { p, kill: false, e };
  }
  function reset() { live.slice().forEach(e => { scene.remove(e.root); pool.push(e); }); live.length = 0; bolts.forEach(b => { b.life = 0; b.m.visible = false; }); st.wave = 0; st.alert = false; nextWave = 3; }
  return { load, update, hit, reset, get stats() { return st; }, get live() { return live; }, get ready() { return ready; } };
}
window.KoyoRaiders = { create, TYPES };
})();
