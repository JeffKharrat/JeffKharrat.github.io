/* Karatto's joints and inverse kinematics for the player: the maths of karatto-rig.js (Jeff's pose lab), without making objects in a frame.
   A pose says where things should be (hips, feet, weapon, hands); solve() finds one matrix per joint, which takes a point of the T-pose
   model to where it is now. All lengths are cm, it looks along +z, its left is +x. work/player/rigtest.mjs compares it with the original. */
import * as T from '../../lib/three.module.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180, X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);
export const P = {
  root: V(0, 105, 1.5), waist: V(0, 115.5, 1.8), chest: V(0, 136, 0), head: V(0, 165, -1), clavL: V(5, 150, -3), armL: V(18.863, 148.06, -2.82), foreL: V(48.565, 149.55, -2.776), handL: V(75.917, 149.287, -3.89),
  index1L: V(85.25, 149.25, -1.15), index2L: V(89.3, 147.95, -.55), index3L: V(91.2, 146.3, -.57), wide1L: V(85.15, 148.3, -5.6), wide2L: V(89.6, 147.3, -6.2), wide3L: V(91.5, 145.8, -6), thumb1L: V(77, 147.79, -1.47), thumb2L: V(79.2, 145.6, 2.9), thumb3L: V(81.3, 144.4, 4.5),
  thighL: V(11.589, 97.995, 3.054), shinL: V(14.793, 59.576, 5.554), capL: V(14.793, 59.576, 5.554), footL: V(17.439, 12.693, -4.13), toeL: V(19.6, 3.2, 7.6), springL: V(13.4, 74.6, -1.7), shockBL: V(15.6, 49.8, -2.5), shockAL: V(14.4, 64.7, -2)
};
for (const k of Object.keys(P)) if (k.endsWith('L')) P[k.slice(0, -1) + 'R'] = V(-P[k].x, P[k].y, P[k].z);
P.spear = P.laser = V();
// fingers: nine angles, index, wide finger, thumb
export const HAND = { gunR: [10, 24, 50, 56, 44, 40, 50, 44, 34], gunL: [34, 34, 40, 46, 34, 30, 40, 34, 24], grip: [40, 42, 82, 43, 34, 60, 58, 46, 44], open: [4, 4, 4, 2, 4, 4, -12, -8, -4], rest: [16, 20, 22, 22, 24, 26, 10, 8, 6], fist: [68, 78, 72, 70, 76, 64, 62, 50, 40], claw: [-6, 38, 44, -4, 38, 44, 4, 26, 26] };

/* scratch objects, used again every frame */
const vs = [], qs = [], ms = []; let iv = 0, iq = 0, im = 0;
const v = (x, y, z) => { if (iv === vs.length) vs.push(V()); return vs[iv++].set(x, y, z); }, q4 = () => { if (iq === qs.length) qs.push(new T.Quaternion()); return qs[iq++]; }, m4 = () => { if (im === ms.length) ms.push(new T.Matrix4()); return ms[im++]; };
const E = new T.Euler(0, 0, 0, 'YXZ'), cv = a => v(a.x, a.y, a.z);
const eul = (a, b, c) => q4().setFromEuler(E.set(a * D, b * D, c * D, 'YXZ')), spin = (ax, deg) => q4().setFromAxisAngle(ax, deg * D);
const basis = (a, b, o = m4()) => { const x = cv(a).normalize(), z = v(0, 0, 0).crossVectors(x, b).normalize(), y = v(0, 0, 0).crossVectors(z, x); return o.makeBasis(x, y, z); };
const turn = (to, from) => q4().setFromRotationMatrix(to.multiply(from.transpose()));
// a turn by q round the point p, which goes to the point `to`
const around = (p, q, to, o = m4()) => { o.makeRotationFromQuaternion(q); const e = o.elements; e[12] = to.x - (e[0] * p.x + e[4] * p.y + e[8] * p.z); e[13] = to.y - (e[1] * p.x + e[5] * p.y + e[9] * p.z); e[14] = to.z - (e[2] * p.x + e[6] * p.y + e[10] * p.z); return o; };
const M = () => new T.Matrix4(), GRIP = M().set(-.906308, .422618, 0, -84, -.422618, -.906308, 0, 143.65, 0, 0, 1, -3.6, 0, 0, 0, 1), FLIP = M().makeScale(-1, 1, 1), RX = M().makeRotationX(Math.PI);
const HOLD = { R: GRIP.clone().invert(), L: FLIP.clone().multiply(GRIP).multiply(FLIP).invert() };
const LASER = { R: M().set(0, -1, 0, 144.3, 0, 0, 1, 1.09276, -1, 0, 0, -89.95889, 0, 0, 0, 1), L: M().set(-.88295, 0, .46947, 73.75542, 0, -1, 0, 144.75, .46947, 0, .88295, -11.95966, 0, 0, 0, 1) };
const TH = V(.9494, .2879, -.1255).normalize();

export function createRig(names) {
  const J = {}; for (const n of [...names, 'spear', 'laser']) J[n] = J[n] || M();
  const B = V(), EE = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion(); let over = 0;
  const side = s => { const g = s === 'L' ? 1 : -1, n = k => k + s, b = (a, l, c) => ({ a: P[n(a)], b: P[n(l)], c: P[n(c)], L1: P[n(a)].distanceTo(P[n(l)]), L2: P[n(l)].distanceTo(P[n(c)]) }), S = { s, g, leg: b('thigh', 'shin', 'foot'), arm: b('arm', 'fore', 'hand'), h0: V(0, -g, 0), d0: P[n('shockB')].clone().sub(P[n('spring')]), axis: P[n('hand')].clone().sub(P[n('fore')]).normalize().multiplyScalar(g), palm: V(g * 81.3, 148.5, -4), J: {}, P: {}, F: [], hand: M(), snap: M(), fromSnap: 0, foot0: P[n('toe')].clone().sub(P[n('foot')]).setY(P[n('toe')].y) };
    for (const k of ['clav', 'arm', 'fore', 'hand', 'thigh', 'shin', 'cap', 'foot', 'toe', 'spring', 'shockA', 'shockB']) { S.J[k] = J[n(k)]; S.P[k] = P[n(k)]; }
    ['index', 'wide', 'thumb'].forEach((f, i) => { for (const k of [1, 2, 3]) S.F.push({ J: J[f + k + s], up: k > 1 ? J[f + (k - 1) + s] : J[n('hand')], P: P[f + k + s], ax: i < 2 ? V(0, 0, -g) : k === 1 ? V(TH.x, TH.y * -g, TH.z * -g) : V(0, 0, g) }); }); return S; };
  const L = side('L'), R = side('R'), SIDES = [R, L], pose4 = {};
  const child = (o, up, p, q) => o.multiplyMatrices(up, around(p, q, p));
  function limb(b, h0, A, C, pole) {                                // two bones, one hinge
    const { L1, L2 } = b, d = cv(C).sub(A), full = d.length(), len = Math.min(L1 + L2 - .05, Math.max(Math.abs(L1 - L2) + 1, full)); d.normalize(); const c = (L1 * L1 + len * len - L2 * L2) / (2 * L1 * len), p = cv(pole).addScaledVector(d, -pole.dot(d)).normalize();
    B.copy(A).addScaledVector(d, L1 * c).addScaledVector(p, L1 * Math.sqrt(Math.max(0, 1 - c * c))); EE.copy(A).addScaledVector(d, len); const h = v(0, 0, 0).crossVectors(p, d).normalize();
    q1.copy(turn(basis(cv(B).sub(A), h), basis(cv(b.b).sub(b.a), h0))); q2.copy(turn(basis(cv(EE).sub(B), h), basis(cv(b.c).sub(b.b), h0))); over = full - len;
  }
  function hold(S, kind, shaft, at, sh, pole) {                     // closes the hand round the shaft, turned so that the wrist stays as straight as it can
    const H = m4(); if (kind === 'laser') return H.multiplyMatrices(shaft, LASER[S.s]); let a = 0; const axis = v(0, 0, 1).transformDirection(shaft), el = cv(sh).addScaledVector(pole, 25), tm = m4(), x = v(0, 0, 0), e = v(0, 0, 0), w = v(0, 0, 0);
    for (let i = 0; i < 7; i++) { H.copy(shaft).multiply(tm.makeTranslation(0, 0, at)).multiply(tm.makeRotationZ(a)).multiply(HOLD[S.s]); if (i === 6) break; w.copy(S.P.hand).applyMatrix4(H); limb(S.arm, S.h0, sh, w, pole); el.copy(B); x.set(-S.g, 0, 0).transformDirection(H); e.copy(el).sub(w); x.addScaledVector(axis, -x.dot(axis)).normalize(); e.addScaledVector(axis, -e.dot(axis)).normalize(); const dt = x.dot(e); a += Math.atan2(x.cross(e).dot(axis), dt) * .8; }
    return H;
  }
  const slm = (a, b, k, p) => { const qa = q4().setFromRotationMatrix(a), qb = q4().setFromRotationMatrix(b); return around(p, qa.slerp(qb, k), cv(p).applyMatrix4(a).lerp(cv(p).applyMatrix4(b), k)); };      // between two places of a hand, p = the wrist
  const v3 = a => v(a[0], a[1], a[2]);
  /* o: { weapon, root, rot, waist, chest, head: [x, y, z], hold: { p, dir, up }, handL / handR: { on (0..1 on the weapon), at, p, dir, palm, curl[9] }, elbowL / R, footL / R: { x, y, z, yaw, heel, toe } } */
  function solve(o) {
    iv = iq = im = 0; const rq = eul(o.rot[0], o.rot[1], o.rot[2]);
    around(P.root, rq, v3(o.root).add(P.root), J.root); child(J.waist, J.root, P.waist, eul(o.waist[0], o.waist[1], o.waist[2])); child(J.chest, J.waist, P.chest, eul(o.chest[0], o.chest[1], o.chest[2])); child(J.head, J.chest, P.head, eul(o.head[0], o.head[1], o.head[2]));
    const sz = v3(o.hold.dir).normalize(), sx = v3(o.hold.up).cross(sz).normalize(), shaft = J.spear.makeBasis(sx, v(0, 0, 0).crossVectors(sz, sx), sz).setPosition(o.hold.p[0], o.hold.p[1], o.hold.p[2]); J.laser.copy(shaft); const cq = q4().setFromRotationMatrix(J.chest);
    for (const S of SIDES) {
      const f = S === L ? o.footL : o.footR, j = S.J, p = S.P, fq = eul(0, f.yaw, 0), toe = v(f.x, f.y, f.z).add(cv(S.foot0).applyQuaternion(fq)), F = around(p.toe, q4().copy(fq).multiply(spin(X, f.heel)), toe);
      const ankle = cv(p.foot).applyMatrix4(F), hip = cv(p.thigh).applyMatrix4(J.root); limb(S.leg, X, hip, ankle, v(0, 0, 1).applyQuaternion(fq).normalize()); S.legOver = over;
      around(p.thigh, q1, hip, j.thigh); around(p.shin, q2, B, j.shin); around(p.cap, q4().copy(q1).slerp(q2, .55), B, j.cap); around(p.foot, q4().setFromRotationMatrix(F), EE, j.foot); child(j.toe, j.foot, p.toe, spin(X, -f.heel * f.toe));
      const lowP = cv(p.shockB).applyMatrix4(j.shin), top = cv(p.spring).applyMatrix4(j.thigh), d1 = cv(lowP).sub(top), sq = turn(basis(d1, v(1, 0, 0).applyQuaternion(q1)), basis(S.d0, X)), k = Math.max(.2, d1.length() / S.d0.length()) - 1, u = cv(S.d0).normalize();
      const st = m4().set(1 + k * u.x * u.x, k * u.x * u.y, k * u.x * u.z, 0, k * u.x * u.y, 1 + k * u.y * u.y, k * u.y * u.z, 0, k * u.x * u.z, k * u.y * u.z, 1 + k * u.z * u.z, 0, 0, 0, 0, 1);
      const tm = m4(); j.spring.makeRotationFromQuaternion(sq).setPosition(top).multiply(st).multiply(tm.makeTranslation(-p.spring.x, -p.spring.y, -p.spring.z)); around(p.shockB, sq, lowP, j.shockB); j.shockA.copy(j.thigh);
      // arm
      const h = S === L ? o.handL : o.handR, eb = S === L ? o.elbowL : o.elbowR; j.clav.copy(J.chest); const sh = cv(p.arm).applyMatrix4(j.clav), pole = v3(eb).normalize().applyQuaternion(cq); let H;
      if (h.on < 1) { const q = turn(basis(v3(h.dir), v3(h.palm)), basis(v(S.g, 0, 0), v(0, -1, 0))); H = around(S.palm, q, v3(h.p)); }
      if (h.on > 0) { const G = hold(S, o.weapon, shaft, h.at, sh, pole); H = H ? slm(H, G, h.on, p.hand) : G; }
      if (S.fromSnap > 0) H = slm(H, m4().multiplyMatrices(J.chest, S.snap), S.fromSnap, p.hand);      // on the way from the hand's place before a change of weapon
      S.hand.copy(H); limb(S.arm, S.h0, sh, cv(p.hand).applyMatrix4(H), pole); S.armOver = over; around(p.arm, q1, sh, j.arm);
      const hq = q4().setFromRotationMatrix(H), rel = q4().copy(q2).invert().multiply(hq); let ang = 2 * Math.atan2(rel.x, rel.w); if (ang > Math.PI) ang -= 2 * Math.PI; if (ang < -Math.PI) ang += 2 * Math.PI; S.roll = ang / D;
      around(p.fore, q4().copy(q2).multiply(q4().setFromAxisAngle(S.axis, ang * .85)), B, j.fore); around(p.hand, hq, EE, j.hand); S.F.forEach(finger, h.curl);
    }
    return J;
  }
  function finger(f, i) { f.J.multiplyMatrices(f.up, around(f.P, spin(f.ax, this[i]), f.P)); }
  // remember where the hands are, so that solve() can start from there when the weapon changes
  const inv = M(); function snap() { inv.copy(J.chest).invert(); for (const S of SIDES) { S.snap.multiplyMatrices(inv, S.hand); S.fromSnap = 1; } }
  return { J, solve, snap, L, R };
}
