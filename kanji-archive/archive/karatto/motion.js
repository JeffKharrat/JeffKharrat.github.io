/* Karatto's walk, free on a plane. step() moves it (metres, seconds) and plants its feet in the world; pose() turns that into one matrix
   per joint through the rig (cm, seen from the robot). No drawing here, so work/player/kclip.mjs can test it without a page.
   The gait is the one of the corridor robot: a clock that follows the speed, feet that stay where they are planted and swing to the
   place where they will be needed, a body that sways, twists and leans with it. */
import { createRig, HAND } from './rig.js';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, u) => a + (b - a) * u, sst = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, PI2 = Math.PI * 2, wrap = a => { a = (a + Math.PI) % PI2; return a < 0 ? a + Math.PI : a - Math.PI; }, DEG = 180 / Math.PI;
export const WALK = 1.6, RUN = 4.2, RADIUS = .38;

/* what the upper body does. p, d, up: the weapon; at: where the right hand holds it; eR, eL: elbows; Lp, Ld, Lq: the free left hand */
const flat = o => Float64Array.from([...o.waist, ...o.chest, ...o.p, ...o.d, ...o.up, o.at, ...o.eR, ...o.eL, ...o.Lp, ...o.Ld, ...o.Lq]);
const W = 0, C = 3, HP = 6, HD = 9, HU = 12, AT = 15, ER = 16, EL = 19, LP = 22, LD = 25, LQ = 28, NN = 31;
const FREE = { idle: { Lp: [35, 92, 2], Ld: [.1, -1, .12], Lq: [-1, 0, -.1] }, walk: { Lp: [33, 93, 2], Ld: [.05, -1, .1], Lq: [-1, 0, 0] }, run: { Lp: [31, 112, 13], Ld: [-.15, .1, 1], Lq: [-1, 0, 0] }, read: { Lp: [22, 130, 47], Ld: [-.2, .16, 1], Lq: [0, 1, -.14] } };
const POSE = { spear: {
  idle: { waist: [0, -2, 2], chest: [-2, -3, 1], p: [-47, 110.6, 13], d: [.02, 1, -.02], up: [1, 0, .3], at: 24, eR: [-.75, -.6, -.4], eL: [.5, -.6, -.6] },
  walk: { waist: [2, 0, 0], chest: [1, 0, 0], p: [-38, 98, 9], d: [.02, .34, .94], up: [0, 1, 0], at: -4, eR: [-.6, -.3, -.9], eL: [.5, -.3, -.9] },
  run: { waist: [6, 0, 0], chest: [5, 0, 0], p: [-38, 102, 8], d: [.03, .1, .99], up: [0, 1, 0], at: -6, eR: [-.6, -.1, -1], eL: [.6, -.1, -1] },
  read: { waist: [3, 2, 1], chest: [5, 4, 1], p: [-46, 110.6, 10], d: [-.06, 1, -.03], up: [1, 0, .3], at: 22, eR: [-.75, -.6, -.4], eL: [.6, -.8, -.2] } }, laser: {
  idle: { waist: [0, 2, -2], chest: [-1, 0, -1], p: [-13.1, 121.5, 26], d: [.71, -.48, .52], up: [.2, 1, .2], at: 0, eR: [-1.67, -.84, .49], eL: [1.16, -1.53, -.18] },
  walk: { waist: [3, 0, 0], chest: [2, 0, 0], p: [-14, 119, 27], d: [.62, -.42, .66], up: [.2, 1, .2], at: 0, eR: [-1.6, -.8, .3], eL: [1.1, -1.4, -.1] },
  run: { waist: [7, -6, 0], chest: [6, -10, 0], p: [-19, 116, 29], d: [.3, .1, .95], up: [0, 1, 0], at: 0, eR: [-.8, -.2, -.7], eL: [.8, -.9, 0] },
  read: { waist: [4, 2, -1], chest: [4, 2, -1], p: [-24, 112, 22], d: [.3, -.62, .72], up: [.2, 1, .2], at: 0, eR: [-1.4, -.6, -.4], eL: [.6, -.8, -.2] } }, none: {
  idle: { waist: [0, -2, 2], chest: [-2, -3, 1], p: [-47, 110.6, 13], d: [.02, 1, -.02], up: [1, 0, .3], at: 24, eR: [-.5, -.6, -.6], eL: [.5, -.6, -.6] },
  walk: { waist: [2, 0, 0], chest: [1, 0, 0], p: [-38, 98, 9], d: [.02, .34, .94], up: [0, 1, 0], at: -4, eR: [-.5, -.3, -.9], eL: [.5, -.3, -.9] },
  run: { waist: [6, 0, 0], chest: [5, 0, 0], p: [-38, 102, 8], d: [.03, .1, .99], up: [0, 1, 0], at: -6, eR: [-.6, -.1, -1], eL: [.6, -.1, -1] },
  read: { waist: [3, 2, 1], chest: [5, 4, 1], p: [-46, 110.6, 10], d: [-.06, 1, -.03], up: [1, 0, .3], at: 22, eR: [-.5, -.6, -.5], eL: [.6, -.8, -.2] } } };
for (const w in POSE) for (const k in POSE[w]) POSE[w][k] = flat({ ...POSE[w][k], ...FREE[k] });
const damp = (v, to, r, dt) => to + (v - to) * Math.exp(-r * dt);

export function createMotion({ joints, collide = null, onStep = null }) {
  const rig = createRig(joints.filter(j => j !== 'spear' && j !== 'laser'));
  const st = { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, yawV: 0, speed: 0, weapon: 'spear', blocked: false };
  const foot = (g, i) => ({ g, i, s: g > 0 ? 'L' : 'R', x: 0, z: 0, yaw: 0, sw: false, s0: 0, x0: 0, z0: 0, yaw0: 0, timed: false, lift: 0, heel: 0, off: 0, pose: { x: 0, y: 0, z: 0, yaw: 0, heel: 0, toe: 1 } }), feet = [foot(1, 0), foot(-1, 1)];
  let phase = 0, gait = false, runK = 0, moveK = 0, walkK = 0, readK = 0, accX = 0, bank = 0, lookY = 0, lookP = 0, breathT = 0, snapK = 0, skidK = 0, vg = 0, readPitch = 0, laserK = 0;
  const cp = { x: 0, z: 0 }, B = new Float64Array(NN), hm = [0, 0];
  const pose = { weapon: 'spear', root: [0, 0, 0], rot: [0, 0, 0], waist: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], hold: { p: [0, 0, 0], dir: [0, 1, 0], up: [1, 0, 0] }, elbowL: [0, 0, 0], elbowR: [0, 0, 0], footL: feet[0].pose, footR: feet[1].pose, handL: { on: 0, at: 0, p: [0, 0, 0], dir: [0, 0, 0], palm: [0, 0, 0], curl: HAND.rest.slice() }, handR: { on: 1, at: 0, p: [0, 0, 0], dir: [0, 0, 0], palm: [0, 0, 0], curl: HAND.grip.slice() } };
  const home = f => { const c = Math.cos(st.yaw), s = Math.sin(st.yaw), hx = f.g * .14, hz = -.03 - .05 * runK; hm[0] = hx * c + hz * s; hm[1] = -hx * s + hz * c; };
  const lift = (f, timed) => { f.sw = true; f.timed = timed; f.s0 = 0; f.x0 = f.x; f.z0 = f.z; f.yaw0 = f.yaw; };
  function place(x, z, yaw) { st.x = x; st.z = z; st.yaw = yaw; st.vx = st.vz = st.yawV = st.speed = 0; gait = false; runK = moveK = walkK = accX = bank = skidK = 0; for (const f of feet) { home(f); f.x = x + hm[0]; f.z = z + hm[1]; f.yaw = yaw; f.sw = false; f.lift = f.heel = f.off = 0; } }

  /* one step of the walk, dt up to 1/50 s. (dx, dz): unit direction, sp: speed wanted, face: yaw to turn to, or NaN */
  function step(dt, dx, dz, sp, face) {
    if (!(dt > 0)) return;      // two frames can carry the same time: dividing by it would break the pose for good
    const go = sp > .01, to = isNaN(face) ? go ? Math.atan2(dx, dz) : NaN : face, diff = isNaN(to) ? 0 : wrap(to - st.yaw), ad = Math.abs(diff);
    // turning: quick on the spot, calmer in a run
    const most = go ? 7 : 5.6, yw = clamp(diff * (go ? 9 : 6.5), -most, most); st.yawV = damp(st.yawV, yw, go ? 15 : 12, dt); if (!go && ad < .004 && Math.abs(st.yawV) < .02) st.yawV = 0; st.yaw += st.yawV * dt;      // st.yaw is not wrapped: feet and body then always turn the same way
    // speed: it goes where it looks, so a turn to the other side is a stop, a turn and a new start
    let tx = 0, tz = 0; if (go) { const a = isNaN(face) ? st.yaw + clamp(diff, -.6, .6) : Math.atan2(dx, dz), k = isNaN(face) ? 1 - sst((ad - .8) / 1.4) : 1; tx = Math.sin(a) * sp * k; tz = Math.cos(a) * sp * k; }
    const ax = tx - st.vx, az = tz - st.vz, al = Math.hypot(ax, az), slow = tx * st.vx + tz * st.vz < st.vx * st.vx + st.vz * st.vz - .05, lim = (slow ? 11 : 6.5 + 1.2 * st.speed) * dt, q = al > lim ? lim / al : 1, ox = st.vx, oz = st.vz; st.vx += ax * q; st.vz += az * q;
    let mx = st.vx * dt, mz = st.vz * dt; st.blocked = false;
    if (mx || mz) { cp.x = st.x + mx; cp.z = st.z + mz; if (collide) { const wx = cp.x, wz = cp.z, r = collide(cp, RADIUS) || cp, px = r.x ?? cp.x, pz = r.z ?? cp.z; if (Math.abs(px - wx) + Math.abs(pz - wz) > 1e-6) { st.blocked = true; const vx = (px - st.x) / dt, vz = (pz - st.z) / dt, l = Math.hypot(vx, vz), k = Math.min(1, Math.hypot(st.vx, st.vz) / (l || 1)); st.vx = vx * k; st.vz = vz * k; } cp.x = px; cp.z = pz; } st.x = cp.x; st.z = cp.z; }
    const speed = st.speed = Math.hypot(st.vx, st.vz), sY = Math.sin(st.yaw), cY = Math.cos(st.yaw), aF = ((st.vx - ox) * sY + (st.vz - oz) * cY) / dt;
    accX = damp(accX, clamp(aF, -12, 12), 7, dt); runK = damp(runK, sst((speed - 2) / 1.7), 7, dt); moveK = damp(moveK, sst(speed / .8), 6, dt); bank = damp(bank, clamp(st.yawV * speed * .035, -.22, .22), 6, dt); skidK = damp(skidK, clamp((-accX - 5) / 7, 0, 1) * sst((speed - 1.2) / 1.5), 12, dt);
    // the clock: steps for the way it goes and for turning on the spot
    vg = Math.max(speed, Math.min(1.5, Math.abs(st.yawV) * .24)); const on = gait ? vg > .14 : vg > .24; if (on && !gait) { const back = (feet[0].x - feet[1].x) * st.vx + (feet[0].z - feet[1].z) * st.vz; phase = feet[0].sw ? feet[0].s0 * .4 : feet[1].sw ? .5 + feet[1].s0 * .4 : (Math.abs(st.yawV) > 1.2 ? st.yawV > 0 : back <= 0) ? 0 : .5; } gait = on;
    walkK = damp(walkK, gait ? clamp(vg / 1.2, 0, 1) : 0, 9, dt); const turnK = gait ? clamp(1 - speed / 1.2, 0, 1) : 0, cad = mix(clamp(.72 + .3 * vg, .8, 1.25), 1.34 + .09 * speed, runK) + turnK * .55, swF = mix(.4, .64, runK) + turnK * .06, stance = (1 - swF) / cad; if (gait) phase = (phase + cad * dt) % 1;
    st.phase = phase; st.swF = swF; 
    for (const f of feet) { home(f); const u = (phase + (f.i ? .5 : 0)) % 1, o = feet[1 - f.i], far = Math.hypot(f.x - st.x - hm[0], f.z - st.z - hm[1]), tw = Math.abs(f.yaw - st.yaw), rem = ((swF - u + 1) % 1) / cad, slowK = 1 - clamp(speed / 1.2, 0, 1);
      if (!f.sw && tw > 1.2) f.yaw = st.yaw + clamp(f.yaw - st.yaw, -1.2, 1.2);                            // it turns on its ball
      if (gait) { if (u < swF) { if (!f.sw && !f.done && u < swF * .6) lift(f, false); f.done = true; } else f.done = false; if (!f.sw && u > .72 && far > .5) { lift(f, false); f.done = true; } } else f.done = false;
      if (!f.sw && (far > .74 || !o.sw && (gait ? far > .56 || tw > 1.05 : far > .07 || tw > .22))) lift(f, true);      // it would have to stretch: a step in between. Standing: put the feet side by side
      if (f.sw) { if (!f.timed && (!gait || rem > (.3 + swF) / cad)) f.timed = true; let T = (1 - f.s0) * (gait ? .22 : .3); if (!f.timed) T = Math.max(rem, (1 - f.s0) * .13); f.s0 = T <= dt ? 1 : f.s0 + (1 - f.s0) * dt / T; T = Math.max(0, T - dt);
        const s = f.s0, left = T + (gait ? stance * .5 : 0), e = sst(s), lx = st.x + hm[0] + st.vx * left, lz = st.z + hm[1] + st.vz * left, ly = st.yaw + clamp(st.yawV * Math.min(left, .18), -.7, .7);
        f.x = mix(f.x0, lx, e); f.z = mix(f.z0, lz, e); f.yaw = f.yaw0 + (ly - f.yaw0) * e; f.lift = Math.sin(Math.PI * Math.pow(s, .75)) * mix(.06 + .03 * Math.min(speed, 2), .17, runK);
        f.heel = mix(f.off, -13 * (1 - runK) * (1 - slowK), sst(s * 1.35)) + slowK * 8 * Math.sin(Math.PI * s) + runK * 44 * Math.sin(Math.PI * clamp(s * 1.25, 0, 1));
        if (s >= 1) { f.sw = f.timed = false; f.lift = 0; if (onStep) onStep(f.s, f, speed); } } }
    // seen from the robot
    for (const f of feet) { const x = (f.x - st.x) * 100, z = (f.z - st.z) * 100; f.lx = x * cY - z * sY; f.lz = x * sY + z * cY; if (!f.sw) { f.lift = 0; const back = clamp((-f.lz - mix(18, 8, runK)) * mix(1.15, 1.3, runK), 0, 46) * clamp(speed / .6, 0, 1); f.heel = f.heel > back + .5 ? Math.max(back, f.heel - dt * 260) : f.heel < 0 ? Math.min(back, f.heel + dt * 110) : back; f.off = f.heel; } }
  }

  /* the picture of this moment. look: world point (or null), read: 0/1, target: world point of the coffin; dt of the frame */
  function solve(dt, look, read, target) {
    breathT += dt; const t = breathT, shown = st.weapon, speed = st.speed, sY = Math.sin(st.yaw), cY = Math.cos(st.yaw); readK = damp(readK, read && speed < .4 ? 1 : 0, 5, dt); laserK = damp(laserK, shown === 'laser' ? 1 : 0, 14, dt);
    if (snapK > 0) { snapK = Math.max(0, snapK - dt * 3.2); rig.L.fromSnap = rig.R.fromSnap = sst(snapK); }
    const F = pose, ph = st.phase || 0, pm = (st.swF || .4) / 2, w1 = Math.cos((ph - pm) * PI2), w2 = Math.cos((ph - pm) * PI2 * 2), fw = Math.cos((ph - pm * 2) * PI2), arm = -Math.cos((ph - pm * 2 - .03) * PI2), idle = 1 - moveK, breath = Math.sin(t * 1.6), walk = walkK * (1 - runK), run = walkK * runK;
    for (const f of feet) { const p = f.pose; p.x = f.lx; p.z = f.lz; if (f.sw) p.x += f.g * Math.max(0, 11 - f.g * p.x) * Math.sin(Math.PI * clamp(f.s0, 0, 1)); const hx = f.g * 11.6, far = Math.hypot(p.x - hx, p.z); if (far > 56) { const q = (56 + 16 * Math.tanh((far - 56) / 16)) / far; p.x = hx + (p.x - hx) * q; p.z *= q; } p.yaw = clamp((f.yaw - st.yaw) * DEG, -72, 72) + f.g * 6; p.heel = f.heel; p.y = f.lift * 100; p.toe = 1; if (p.heel < 0) { p.y -= p.heel * .29; p.toe = 0; } }
    // hips: over the standing foot, high in the middle of a step, in a run low there; never so high that a leg is stretched too far
    let ry = -2.4 + walk * (1.5 * w2 - 2) - run * (3.6 * w2 + 6.5) - skidK * 9 - Math.min(3, Math.abs(st.yawV) * .5) * (1 - moveK), rx = -walk * 2.4 * w1 - run * 1.2 * w1 + idle * (-1.4 + Math.sin(t * .31) * 1.2), rz = -skidK * 7 + clamp(accX, -6, 6) * .5;
    for (const f of feet) { const g = f.pose, dx = g.x - rx - f.g * 11.6, dz = g.z - rz; ry = Math.min(ry, 12.7 + g.y + Math.max(0, g.heel) * .19 + Math.sqrt(Math.max(200, 7259 - dx * dx - dz * dz)) - 98); }
    // body
    const S = POSE[shown], kr = runK, r2 = readK; for (let i = 0; i < NN; i++) { let v = mix(S.idle[i], S.walk[i], moveK); v = mix(v, S.run[i], kr); B[i] = mix(v, S.read[i], r2); }
    const lean = walk * 2.5 + run * 11 + clamp(accX * 1.1, -8, 7), tw = walk * 5 + run * 8, tp = -tw * fw, swing = (walk * 15 + run * 22) * arm;
    F.weapon = shown === 'none' ? 'spear' : shown; F.root[0] = rx; F.root[1] = ry; F.root[2] = rz; F.rot[0] = lean * .4 + skidK * -4; F.rot[1] = tp; F.rot[2] = -bank * 34 - walk * 1.8 * w1 - run * 1.5 * w1;
    F.waist[0] = B[W] + lean * .25; F.waist[1] = B[W + 1] - tp * .8; F.waist[2] = B[W + 2] + walk * 1.4 * w1; F.chest[0] = B[C] + lean * .3 + breath * .7; F.chest[1] = B[C + 1] - tp * .95; F.chest[2] = B[C + 2];
    // head: looks where the camera looks, or at the coffin
    let ly = 0, lp = 0; const lk = read && target ? target : look; if (lk) { const x = (lk.x - st.x) * 100, z = (lk.z - st.z) * 100, X = x * cY - z * sY, Zz = x * sY + z * cY; ly = Math.atan2(X, Zz) * DEG; lp = clamp(-Math.atan2(lk.y * 100 - 168, Math.hypot(X, Zz)) * DEG, -38, 26); if (Math.abs(ly) > 115) ly *= clamp((150 - Math.abs(ly)) / 35, 0, 1); ly = clamp(ly, -60, 60); }
    lookY = damp(lookY, ly, 6, dt); lookP = damp(lookP, lp, 6, dt); F.head[0] = lookP * .85 - lean * .6 - (B[W] + B[C]) * .5; F.head[1] = lookY * .9 - (B[W + 1] + B[C + 1]) * .8 - tp * .2; F.head[2] = bank * 16;
    // weapon and hands
    const h = F.hold; h.p[0] = B[HP] + rx; h.p[1] = B[HP + 1] + ry + 2.4; h.p[2] = B[HP + 2] + rz + lean * .5 - swing * .32 * (1 - laserK * .8); for (let i = 0; i < 3; i++) { h.dir[i] = B[HD + i]; h.up[i] = B[HU + i]; F.elbowR[i] = B[ER + i]; F.elbowL[i] = B[EL + i]; }
    if (shown === 'spear') { const dy = h.dir[1] / Math.hypot(h.dir[0], h.dir[1], h.dir[2]); h.p[1] = Math.max(h.p[1], 111 * dy + .6, 2 - 164 * dy); }      // its ends stay over the floor
    readPitch = damp(readPitch, read && target ? clamp(Math.atan2(target.y * 100 - 135, Math.max(60, Math.hypot(target.x - st.x, target.z - st.z) * 100)), -.35, .55) : 0, 5, dt); const up = Math.tan(readPitch) * readK;
    const free = (H, g, s) => { H.p[0] = g * (B[LP] + skidK * 6 + Math.abs(bank) * 14) + rx - g * Math.max(0, s) * .22; H.p[1] = B[LP + 1] + ry + 2.4 + Math.abs(s) * .16 + breath * .3 * idle; H.p[2] = B[LP + 2] + s + lean * .5; H.dir[0] = g * B[LD]; H.dir[1] = B[LD + 1]; H.dir[2] = B[LD + 2] + s * .012 * (1 - runK); H.palm[0] = g * B[LQ]; H.palm[1] = B[LQ + 1]; H.palm[2] = B[LQ + 2]; };
    const HL = F.handL, HR = F.handR; free(HL, 1, swing * (1 - readK)); HL.p[1] += up * 44; HL.p[2] -= Math.abs(up) * 8; HL.dir[1] += up; HL.on = shown === 'laser' ? 1 - readK : 0;
    HR.on = shown === 'none' ? 0 : 1; HR.at = B[AT]; HL.at = 0; if (shown === 'none') { free(HR, -1, -swing * (1 - readK)); HR.p[0] = mix(HR.p[0], -35 + rx, readK); HR.p[1] = mix(HR.p[1], 92 + ry + 2.4, readK); HR.p[2] = mix(HR.p[2], 2, readK); HR.dir[0] *= 1 - readK; HR.dir[1] = mix(HR.dir[1], -1, readK); HR.dir[2] = mix(HR.dir[2], .12, readK); HR.palm[0] = mix(HR.palm[0], 1, readK); HR.palm[1] *= 1 - readK; }
    const cl = readK > .5 ? HAND.claw : shown === 'laser' ? HAND.gunL : runK > .5 ? HAND.fist : HAND.rest, cr = shown === 'laser' ? HAND.gunR : shown === 'spear' ? HAND.grip : runK > .5 ? HAND.fist : HAND.rest, k = 1 - Math.exp(-11 * dt); for (let i = 0; i < 9; i++) { HL.curl[i] += (cl[i] - HL.curl[i]) * k; HR.curl[i] += (cr[i] - HR.curl[i]) * k; }
    return rig.solve(F);
  }
  // another weapon: the hands go over from where they are
  function setWeapon(w) { if (w === st.weapon || !POSE[w]) return; rig.snap(); snapK = 1; st.weapon = w; }
  place(0, 0, 0);
  return { st, feet, step, solve, place, setWeapon, rig, get J() { return rig.J; }, get runK() { return runK; }, get readK() { return readK; }, get status() { return st.speed > 2.4 ? 'run' : st.speed > .2 ? 'walk' : gait ? 'turn' : 'stand'; } };
}
