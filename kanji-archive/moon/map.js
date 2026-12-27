// The hollow moon map, always as the bare grey model. createMap() draws it into the page (see ../index.html for the elements) and gives back
// { ready, dive(ms), rise(ms), skip(), pause(), resume(), failed }. The kanji archive lies behind the pupil: dive flies into it, rise comes back out.
import * as K from './kit.js'; import * as Mo from './moon.js'; import { SEC, GROUP, PUPIL, dview } from './data.js'; import * as Fe from './catch.js'; import { ROOMS } from './reg.js'; import { SHUT, blink, idle } from './life.js';
import './rd1.js'; import './rd2.js'; import './re.js'; import './rs1.js'; import './rs2.js';
const $ = i => document.getElementById(i), PI = Math.PI, V = K.V, cl = (a, l, h) => Math.max(l, Math.min(h, a)), mix = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, sm = (a, b, t) => { t = cl((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const RM = Object.fromEntries(ROOMS.map((r, i) => [r.id, Object.assign(r, { i })])), IDS = Object.keys(SEC), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const name = s => s[0] + s.slice(1).toLowerCase(), secOf = id => IDS.find(k => SEC[k].r.includes(id)), code = k => ({ archive: '漢', eye: '瞳', ring: '環', reactor: '炉', works: '柱', exhaust: '噴', loop: '列', patrol: '巡' })[k] || k.replace('b', '').toUpperCase(), jp = k => 'aet'.includes(SEC[k].g) ? 'j' : '';
const hs = s => '#' + (SEC[s] ? 'sector-' : 'room-') + s.toLowerCase();
const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; e.append(...k); return e; };

export function createMap({ base, onVeil }) {
  // ---- where we look. Moon: at, roll, az, el, hh = metres from top to bottom, off = where the rock is cut. Room: az, el, z = zoom
  const HOME = { at: [0, 0, -1230], roll: 0, az: 28, el: 16, hh: 26500, off: 0 };
  let C = { ...HOME, az: -20, off: 15000, hh: 29000 }, fly = null, mode = 'moon', sel = null, room = null, X, MS, MD, open = false, motion = !still, clock = 0, dirty = true, moving = 0, nogl = false, q = 1.25, eyeT = 0, feed = null, shot = 0, trip = null, asleep = false;
  const cv = $('c'), W = () => cv.clientWidth, H = () => cv.clientHeight, wide = () => innerWidth > 819, view = () => ({ w: W(), h: H(), sx: 0, sy: !wide() && mode === 'moon' && !sel ? -.01 : 0 });
  const goTo = (t, ms = 1500) => { const n = { ...C, ...t }; let d = (n.az - C.az) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; n.az = C.az + d; let r = (n.roll - C.roll) % (2 * PI); if (r > PI) r -= 2 * PI; if (r < -PI) r += 2 * PI; n.roll = C.roll + r; fly = { a: { ...C }, b: n, t: 0, ms: still ? 1 : ms }; wake(); };
  const target = k => {
    const s = SEC[k];
    if (s.g === 's') { const [x, y] = Mo.dk(s.k), g = MD.ground[s.k] + (s.k === 4 ? 200 : s.k ? 90 : 130); return { at: [x * g, y * g, 0], roll: s.k * PI / 4, az: s.v[0], el: s.v[1], hh: s.v[2], off: 16000 }; }
    if (s.g === 'd') return { ...dview(s.q, X?.a || 0), roll: 0, off: 0 };
    if (s.g === 't') return { at: X?.[k]?.pos || s.at, roll: X?.[k]?.th || 0, az: s.v[0], el: s.v[1], hh: s.v[2] * (wide() || k === 'patrol' ? 1 : .75), off: 16000 };
    return { at: s.at, roll: 0, az: s.v[0], el: s.v[1], hh: s.v[2], off: s.off || 0 };
  };
  const wpos = (k, i) => { const s = SEC[k]; if (s.g !== 's') return s.p[i]; const p = s.lp[i], [x, y] = Mo.dk(s.k), g = MD.ground[s.k] + p[1]; return [x * g + y * p[0], y * g - x * p[0], p[2]]; };
  const mark = k => {
    const s = SEC[k]; if (s.g === 's') { const [x, y] = Mo.dk(s.k), g = MD.ground[s.k] + (s.k === 4 ? 640 : 500); return [x * g, y * g, 0]; }
    if (s.g === 't') { const f = X[k], m = 1 + 260 / Math.hypot(f.pos[0], f.pos[1]); return [f.pos[0] * m, f.pos[1] * m, f.pos[2]]; }
    return s.g === 'd' ? s.at : { archive: [0, 0, -420], eye: [-1000, 1200, 640], ring: [-1980, -820, 820], reactor: [0, 800, -3900], works: [2556, 1058, -5814], exhaust: [0, 0, -9800] }[k];
  };
  // ---- drawing
  const dirUp = () => { const z = V(0, 0, 1), d = K.dirOf(C.az, C.el).applyAxisAngle(z, -C.roll); return [d, V(0, 1, 0).applyAxisAngle(z, -C.roll)]; };
  // parts that lie outside the picture are not drawn at all
  let CL = null; const cullOut = () => {
    if (!CL) {
      CL = []; const B = new K.T.Box3, put = (o, g = o) => { B.makeEmpty(); o.traverse(m => { if (!m.isMesh) return; m.updateWorldMatrix(true, false); if (m.isInstancedMesh) m.computeBoundingBox(); else m.geometry.boundingBox ?? m.geometry.computeBoundingBox(); const b = (m.boundingBox || m.geometry.boundingBox).clone().applyMatrix4(m.matrixWorld); B.union(b); }); const c = B.getCenter(new K.T.Vector3), r = B.getSize(new K.T.Vector3).length() / 2; CL.push([g, g.parent.worldToLocal(c), r]); };
      const no = new Set(['loop', 'patrol', 'works', 'exhaust']); for (const k in X.sec) if (!no.has(k) && k !== 'b5') put(X.sec[k]); put(X.torus);
    }
    const [d, u] = dirUp(), r = u.clone().cross(d).normalize(), w = d.clone().cross(r), v = view(), hy = C.hh / 2 * 1.15, hx = hy * Math.max(1, v.w / v.h), p = new K.T.Vector3, a = new K.T.Vector3(...C.at);
    for (const [g, c, R] of CL) { g.parent.updateWorldMatrix(true, false); p.copy(c).applyMatrix4(g.parent.matrixWorld).sub(a); g.visible = !!trip || Math.abs(p.dot(r)) < hx + R && Math.abs(p.dot(w)) < hy + R; }
    const far = C.hh > 16000; X.road.visible = !far && !trip; for (const o of X.patrol.cars) o.g.visible = o.g.position.distanceTo(a) < C.hh * Math.max(1, v.w / v.h) * 1.2 + 20;
  };
  const pxr = () => { const dpr = devicePixelRatio || 1; return moving > 0 || trip || motion && mode === 'moon' ? q : Math.max(q, Math.min(Math.max(dpr * 1.25, 1.6), 2.5)); };
  const height = () => { const v = view(); return C.hh * Math.max(1, v.h / v.w) * (!wide() && !sel ? 1.3 : 1); };        // metres from top to bottom that are really on the screen
  function paint() {
    if (nogl || asleep) return; const v = view(), r = pxr(), w = Math.round(W() * r), h = Math.round(H() * r); if (!w || !h) return;
    if (mode === 'moon') {
      if (!X) return; const [d, u] = dirUp(); Mo.CUT.n.value.copy(d); Mo.CUT.off.value = C.off; X.hold = !!sel && SEC[sel].g === 'd'; X.update(clock, d); follow(); eyeNow(); X.loop.near.visible = wide() || C.hh <= 14000; cullOut(); X.patrol.near.visible = X.patrol.rides.visible = C.hh < 4000; if (!wide() && C.hh > 14000) for (let i = 1; i < 9; i++) X.sec['b' + i].visible = false;
      { const solo = sel === 'archive' && !trip; X.supG.visible = !solo; if (solo) X.sec.collar.visible = X.spin.visible = false; else X.spin.visible = true; }   // the hall sits inside the ring, so its page leaves the ring out
      X.catch(feed, clock, C.hh); if (trip) return paintTrip(w, h, r);
      const hh = height(), near = sel === 'patrol' && hh < 1500 ? Math.max(60, hh * 1.6) : Math.min(3e4, Math.max(1100, hh * 1.6));
      K.draw(MS, { at: V(...C.at), dir: seenDir ? seenDir[0] : d, up: seenDir ? seenDir[1] : u, hh, near, far: 3e4, w, h, px: r, sx: v.sx, sy: v.sy });
    } else { const R = room, s = side(R); if (R.S[s]) { K.cull(R.S[s], R.az); K.draw(R.S[s], { at: R.B.c, dir: K.dirOf(R.az, R.el), hh: R.hh / R.z, near: R.B.rad * 1.1, far: R.B.rad * 1.1, w, h, px: r, sx: v.sx, sy: v.sy }); } }
    labels();
  }
  // ---- the way into the pupil. u goes from 0 (the map) to 1 (inside the pupil): the moon turns its eye to us, its rock closes, and a camera with a real perspective flies through the opening
  const paintTrip = (w, h, r) => {
    const u = trip.u, [d, up] = dirUp(), k = sm(.18, 1, u), sx = trip.sx * (1 - sm(0, .5, u)), sy = trip.sy * (1 - sm(0, .5, u));
    K.draw(MS, { at: V(...C.at), dir: d, up, hh: C.hh, near: 14000, far: 20000, w, h, px: r, sx, sy, fov: 1.5 + 56 * k * k }); onVeil?.(sm(.86, 1, u), u);
  };
  const setTrip = u => {
    trip.u = u; const a = trip.from, b = { at: PUPIL, az: 0, el: 0, roll: 0 }, t = sm(0, .5, u); C.az = mix(a.az, b.az, t); C.el = mix(a.el, b.el, t); C.roll = mix(a.roll, 0, t); C.at = a.at.map((x, i) => mix(x, b.at[i], t)); C.off = mix(a.off, 15000, sm(0, .42, u));
    const e = u ** 1.45; C.hh = trip.hh * (46 / trip.hh) ** e;
  };
  const endTrip = () => { const t = trip; trip = null; document.body.classList.remove('dive'); $('skip').hidden = true; removeEventListener('pointerdown', skip, true); removeEventListener('keydown', skip, true); t.done(); };
  const skip = e => { if (!trip || performance.now() - trip.t0 < 150) return; if (e?.type === 'keydown' && (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab' || e.repeat)) return; e?.preventDefault(); e?.stopPropagation(); trip.skip = true; wake(); };
  const travel = (ms, back) => new Promise(done => {
    if (fly) fly = null; endFeed(); if (still || nogl || !X) ms = 0;
    const c0 = { ...C, at: [...C.at] }, r0 = cv.getBoundingClientRect(), hh = height(); document.body.classList.add('dive');
    const w = innerWidth, h = innerHeight; trip = { from: c0, hh: hh * h / r0.height, sx: (r0.left + r0.width / 2) / w - .5 + (view().sx), sy: .5 - (r0.top + r0.height / 2) / h + view().sy, t0: performance.now(), ms, back, u: back ? 1 : 0, done };
    if (!ms) { trip.u = 1; onVeil?.(back ? 0 : 1, back ? 0 : 1); if (back) C = c0; return endTrip(); }
    $('skip').hidden = false; addEventListener('pointerdown', skip, true); addEventListener('keydown', skip, true); setTrip(trip.u); wake();
  });
  const runTrip = now => {
    let t = cl((now - trip.t0) / trip.ms, 0, 1); if (trip.skip) t = 1; const u = trip.back ? 1 - t : t; setTrip(u);
    if (t >= 1) { const b = trip.back, c = trip.from; paint(); onVeil?.(b ? 0 : 1, u); if (b) C = c; endTrip(); if (b) { setLabels(); wake(); } }
  };
  // the view travels with the train while its page is open
  let th0 = null, rr0 = 0, on0 = null, seenDir = null; const follow = () => {
    const f = sel === 'patrol' ? X.patrol : X.loop, r = Math.hypot(f.pos[0], f.pos[1]);
    if ((sel === 'loop' || sel === 'patrol') && !trip && on0 === sel && th0 !== null && f.th !== th0) { const a = f.th - th0, c = Math.cos(a), s = Math.sin(a), k = r / rr0, go = o => { const [x, y, z] = o.at; o.at = [(x * c + y * s) * k, (y * c - x * s) * k, z]; o.roll += Math.atan2(s, c); }; go(C); if (fly && !fly.room) { go(fly.a); go(fly.b); } const [d, u] = dirUp(); Mo.CUT.n.value.copy(d); seenDir = [d, u]; } else seenDir = null;
    on0 = sel; th0 = f.th; rr0 = r; if (sel === 'loop' && !trip && C.hh < 2500 && dirUp()[0].z > .15) { Mo.CUT.n.value.set(0, 0, 1); Mo.CUT.off.value = 1419; }   // the rock in front of the line is cut away, so it is seen in the tunnels too
  };
  // ---- the eye looks around and blinks. It holds still and stays open while we fly into it
  const eye = { gx: 0, gy: 0, pupil: 1, e: 1 }; let drawn = false, eyeLast = 0;
  const eyeNow = () => { if (drawn && !motion && !trip) return; const dt = cl(eyeT - eyeLast, 0, .05), want = trip ? { gx: 0, gy: 0, pupil: 1.1, e: 1 } : motion ? { ...idle(eyeT), e: blink(eyeT) } : { gx: 0, gy: 0, pupil: 1, e: 1 }, c = motion || trip ? 1 - Math.exp(-dt * (trip ? 9 : 30)) : 1; eyeLast = eyeT; for (const k in eye) eye[k] += (want[k] - eye[k]) * (drawn ? c : 1); X.eye.draw({ pose: SHUT, m: 0, t: eyeT, dt: motion || trip ? dt : undefined, old: trip ? .2 : .7, fx: {}, ...eye }); drawn = true; };
  // ---- marks on the drawing
  let L = []; const setLabels = () => {
    const b = $('l'); b.textContent = ''; L = []; if (feed !== null || nogl || !X) return;
    const add = (p, c, t, cls, fn, j) => { const e = document.createElement('button'); e.className = cls; const i = document.createElement('i'), s = document.createElement('span'); i.textContent = c; if (j) i.style.fontFamily = 'J,J4'; s.textContent = t; s.className = 't'; e.append(i, s); e.setAttribute('aria-label', t); if (fn) e.onclick = fn; b.append(e); L.push({ e, p, cls, w: 0, k: c }); };
    if (mode === 'room') { room.r.notes.forEach((n, i) => add(n.slice(0, 3), i + 1, '', 'n')); L.forEach(l => l.e.tabIndex = -1); }
    else if (sel && SEC[sel].r.length) SEC[sel].r.forEach((r, i) => add(wpos(sel, i), i + 1, name(RM[r].en), 'r', () => location.hash = hs(r)));
    else if (!sel) IDS.forEach(k => { add(mark(k), code(k), SEC[k].en, SEC[k].g === 'd' ? 's d' : SEC[k].g === 'a' ? 's arc' : 's', () => location.hash = hs(k), jp(k)); L.at(-1).id = k; });
    if (mode !== 'room') L.forEach(l => l.turn = l.id ? SEC[l.id].g === 'd' : sel ? SEC[sel].g === 'd' : false); L.forEach(l => { l.w = l.e.offsetWidth; l.m = l.cls === 's d' ? (wide() ? 25 : 14) : 32; });
  };
  const turned = ([x, y, z]) => { const a = X.a, c = Math.cos(a), s = Math.sin(a); return [x * c + y * s, y * c - x * s, z]; };
  function labels() {
    const used = [], v = view(), z = mode === 'moon' ? dirUp()[0].z : 0, okSeen = mode === 'room' && moving <= 0;
    L.forEach(l => {
      let on = true; if (l.id === 'loop' || l.id === 'patrol') l.p = mark(l.id); const p = l.turn ? turned(l.p) : l.p, a = K.at(...p), x = a[0] * W(), y = a[1] * H(); if (x < 10 || y < (mode === 'room' ? 60 : 40) || x > v.w - 10 || y > v.h - (wide() ? 20 : 62) && mode === 'moon' && l.id === undefined) on = false;
      if (l.id) { const g = SEC[l.id].g; if (g === 'a') { if (z < -.35) on = false; } else if (g !== 's' && C.off > 7000 && z < .8) on = false; if ((l.id === 'eye' || l.id === 'ring') && z < -.1) on = false; if (g === 'd') { const D = dirUp()[0]; if (D.x * p[0] / 3120 + D.y * p[1] / 3120 < (z < 0 ? -.35 : .12) || z > .93 || C.off > 7000) on = false; } if (g === 'e' && l.id !== 'eye' && l.id !== 'ring' && z > .86) on = false; if ('st'.includes(g) && C.off > 7000 && (l.p[0] * dirUp()[0].x + l.p[1] * dirUp()[0].y) < -1500) on = false; if (l.id === 'exhaust' && C.off > 7000 && z < -.3) on = true; }
      if (okSeen) l.e.style.opacity = !on || K.seen(...p, .06) ? 1 : .45; if (l.id && !wide() && C.hh > 13000 && (SEC[l.id].g === 'd' || l.id === 'eye' || l.id === 'ring' || (l.id === 'reactor' && z > .6))) on = false;
      if (on) for (const u of used) if (Math.abs(u[0] - x) < l.m && Math.abs(u[1] - y) < l.m) { on = false; break; }
      if (on) used.push([x, y, l]);
      if (moving <= 0 || mode !== 'room') l.on = on; l.e.style.display = on ? '' : 'none'; l.e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    });
    // names second: a name is shown only where it covers no mark and no other name, so the marks placed later never sit on top of a name
    const names = [], arc = used.find(u => u[2].cls === 's arc');
    if (arc) { const [x, y, l] = arc, a = x + 18, b = x - 16 + l.w; for (let j = used.length - 1; j >= 0; j--) { const [ux, uy, u] = used[j]; if (u !== l && Math.abs(uy - y) < 32 && ux + 18 > a && ux - 18 < b) { u.e.style.display = 'none'; if (moving <= 0 || mode !== 'room') u.on = false; used.splice(j, 1); } } used.sort((p, q) => (q[2] === l) - (p[2] === l)); }   // the archive keeps its name: a mark on top of it gives way
    for (const [x, y, l] of used) {
      const t = l.e.querySelector('.t'); if (!t) continue; let show = l.w > 44 && !((!wide() && l.id) || (l.cls === 's d' && C.hh > 13000));
      const a = x + 18, b = x - 16 + l.w;
      if (show) for (const [ux, uy, u] of used) if (u !== l && Math.abs(uy - y) < 32 && ux + 18 > a && ux - 18 < b) { show = false; break; }
      if (show) for (const [na, nb, ny] of names) if (Math.abs(ny - y) < 28 && a < nb && na < b) { show = false; break; }
      if (show) names.push([a, b, y]); t.style.visibility = show || l.w <= 44 ? '' : 'hidden';
    }
  }
  // ---- the harbour catches an asteroid: #catch
  const FEED = () => { const g = MD.ground[4], o = { roll: PI, off: 16000 }; return [{ ...o, at: [0, -g - (wide() ? 760 : 620), 0], az: 24, el: 10, hh: wide() ? 3500 : 2700 }, { ...o, at: [0, -g - 190, 0], az: 40, el: 14, hh: 1400 }, { at: [0, -3600, -1230], az: 28, el: 8, hh: 32500, roll: 0, off: 0 }, { ...o, at: [430, -g - 110, 0], az: -14, el: 13, hh: 1150 }]; };
  const startFeed = () => { feed = 0; shot = 0; setLabels(); goTo(FEED()[0], 1500); }, endFeed = () => { if (feed === null) return; feed = null; shot = 0; $('line').textContent = ''; wake(); };
  const runFeed = dt => { feed += dt / 1000; if (shot < 3 && feed > Fe.CUTS[shot + 1]) { shot++; goTo(FEED()[shot], shot < 2 ? 1500 : 2000); } const l = Fe.LINES.findLast(q => feed >= q[0])[1]; if ($('line').textContent !== l) $('line').textContent = l; if (feed >= Fe.LONG) { endFeed(); setLabels(); goTo(target('b5')); } };
  // ---- rooms
  const DEF = [[35, 30], [215, 34]], camOf = (r, i) => { const c = [...((r.cam || DEF)[i] || DEF[i])]; if (i && !r.fix && r.i % 2) c[0] = 360 - c[0]; return c; };
  const side = R => { if (!R.two) return 0; const d = a => Math.abs(((R.az - a) % 360 + 540) % 360 - 180), s = d(camOf(R.r, 1)[0]) < d(camOf(R.r, 0)[0]) ? 1 : 0; if (!R.S[s] && !R.wait) { R.wait = 1; K.make(R.r.build, s).then(S => { R.S[s] = S; R.wait = 0; wake(); }); } return R.S[s] ? s : 1 - s; };
  const pic = (id, cls) => { const m = el('img', cls); m.src = `${base}c/${id}.webp`; m.alt = ''; m.width = 640; m.height = 376; m.loading = 'lazy'; return m; };
  async function enter(id) {
    const r = RM[id], c = camOf(r, 0), R = { r, az: c[0] - 28, el: c[1], z: 1, S: [], two: r.build.length > 0 }; $('load').textContent = 'Drawing ' + name(r.en).toLowerCase(); $('load').hidden = false;
    let S; try { S = await K.make(r.build, 0); } catch (e) { console.error(e); if (want === id) { $('load').textContent = 'This room could not be drawn. Open it again to retry.'; want = null; } return; }
    if (want !== id) { K.free(S); return; } R.S[0] = S; R.B = K.bounds(S); const v = view(); R.hh = K.fit(R.B, c[0], c[1], v.w / v.h, wide() ? .09 : .05); leave(); room = R; mode = 'room'; sel = secOf(id); $('load').hidden = true; $('bar').hidden = true; panel(); setLabels();
    const y0 = R.B.box.min.y, y1 = R.B.box.max.y; turn(c[0], c[1], 1100, t => { K.RISE.value = t < 1 ? mix(y0 - .01, y1 + .1 * (y1 - y0), Math.min(1, t * 1.5)) : 1e9; });
  }
  const leave = () => { K.RISE.value = 1e9; if (room) { room.S.forEach(s => s && K.free(s)); room = null; } };
  const turn = (az, e, ms = 900, f) => { const R = room; let d = (az - R.az) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; fly = { room: 1, a: { az: R.az, el: R.el, z: R.z }, b: { az: R.az + d, el: e, z: 1 }, t: 0, ms: still ? 1 : ms, f }; wake(); };
  // ---- routing: #sector-a, #room-a1
  let want = null; function route() {
    if (asleep || trip) return; const h = location.hash.slice(1); if (h === 'archive') return; const m = h.match(/^(sector|room)-([a-z0-9]+)$/), id = m && (m[1] === 'room' ? Object.keys(RM).find(k => k.toLowerCase() === m[2]) : IDS.find(k => k.toLowerCase() === m[2])), eats = h === 'catch'; endFeed();
    if (m && m[1] === 'room' && id) { want = id; if (nogl) { sel = secOf(id); return panel(id); } return enter(id); }
    want = null; fly = null; const was = mode; leave(); mode = 'moon'; $('load').hidden = true; $('bar').hidden = nogl; if (sel && SEC[sel].g === 'd' && X) K.tint(X.sec[sel].skin, null); sel = eats ? 'b5' : id || null; panel(); if (nogl) return; setLabels();
    if (sel) { if (SEC[sel].g === 'd') K.tint(X.sec[sel].skin, 'y'); if (eats) startFeed(); else goTo(target(sel), was === 'room' ? 1 : 1500); } else goTo({ ...HOME, off: open ? 0 : 15000 });
  }
  // ---- panel
  function panel(flat) {
    const p = $('p'); p.textContent = ''; p.scrollTop = 0; const go = h => () => { location.hash = h; };
    if (mode === 'room' || flat) {
      const r = flat ? RM[flat] : room.r, s = SEC[sel], b = el('button', 'back', '← ' + s.en); b.onclick = go(hs(sel)); p.append(b, el('h2', '', r.ja, el('span', '', name(r.en))), el('p', 'y', r.size));
      if (flat) { const d = el('div', 'card', pic(r.id)); p.append(d); } else { const v = el('div', 'nav');[['Side A', 0], ['Side B', 1]].forEach(([t, i]) => { const e = el('button', 'b', t); e.onclick = () => turn(...camOf(r, i).slice(0, 2)); v.append(e); }); p.append(v); }
      const o = el('ol'); r.notes.forEach((x, i) => o.append(el('li', '', el('u', '', i + 1), el('div', '', el('b', '', x[3]), el('span', '', x[4]))))); p.append(o);
      const a = ROOMS[(r.i + ROOMS.length - 1) % ROOMS.length].id, z = ROOMS[(r.i + 1) % ROOMS.length].id, w = el('div', 'nav');[['← Previous room', a], ['Next room →', z]].forEach(([t, i]) => { const e = el('button', 'b', t); e.onclick = go(hs(i)); w.append(e); }); p.append(w); $('top').hidden = true; return;
    }
    $('top').hidden = !!sel;
    if (sel) {
      const s = SEC[sel], b = el('button', 'back', '← Whole moon'); b.onclick = go('#moon'); p.append(b, el('h2', '', s.ja, el('span', '', s.en)), el('p', '', s.tx));
      if (sel === 'b5' && !nogl) { const f = el('button', 'b big', 'Catch an asteroid'); f.onclick = () => { if (location.hash === '#catch') startFeed(); else location.hash = '#catch'; }; p.append(f); }
      const c = el('div'); c.id = 'cards'; s.r.forEach((id, i) => { const r = RM[id], e = el('button', 'card', pic(id), el('div', '', el('span', 'k', i + 1), el('b', '', r.ja, el('span', '', name(r.en))))); e.onclick = () => { if (location.hash === hs(id)) route(); else location.hash = hs(id); }; c.append(e); }); if (s.r.length) p.append(c);
      if (s.say) {
        const o = el('ol'); s.say.forEach(([a, b], i) => o.append(el('li', '', el('u', '', i + 1), el('div', '', el('b', '', a), b))));
        if (s.g === 't') { const v = el('div', 'nav'); (s.vw ? s.vw.map(([n, az, e, hh]) => [n, { az, el: e, hh }]) : [['Side', { az: 0, el: 0 }], ['Front', { az: 58, el: 9 }], ['Back', { az: -52, el: 10 }]]).forEach(([t, o]) => { const e = el('button', 'b', t); e.onclick = () => goTo({ ...target(sel), ...o }, 900); v.append(e); }); p.append(v); }
        p.append(o); if (s.g === 't') { p.append(el('h3', '', s.vw ? '八門' : '八駅', el('span', '', s.vw ? 'Eight gates' : 'Eight stops'))); IDS.filter(k => SEC[k].g === 's').forEach(k => { const e = el('button', 'row', el('i', '', code(k)), el('b', '', SEC[k].en, el('span', '', SEC[k].ja)), el('em', '')); e.onclick = go(hs(k)); p.append(e); }); }
      }
      const i = IDS.indexOf(sel), w = el('div', 'nav');[['← ', '', i + IDS.length - 1], ['', ' →', i + 1]].forEach(([a, b, n]) => { const k = IDS[n % IDS.length], e = el('button', 'b', a + SEC[k].en + b); e.onclick = go(hs(k)); w.append(e); }); p.append(w); return;
    }
    GROUP.forEach(([g, ja, en]) => { p.append(el('h3', '', ja, el('span', '', en))); IDS.filter(k => SEC[k].g === g).forEach(k => { const s = SEC[k], e = el('button', 'row', el('i', jp(k), code(k)), el('b', '', s.en, el('span', '', s.ja)), el('em', '', s.r.length ? s.r.length + (s.r.length > 1 ? ' rooms' : ' room') : { patrol: '3 craft', loop: '8 stops', archive: '2,136' }[k] || '')); e.onclick = go(hs(k)); p.append(e); }); });
  }
  // ---- loop: draws only when something changes
  let raf = 0, last = 0, slow = 0, cnt = 0; const wake = () => { dirty = true; if (!raf && !asleep) { last = 0; raf = requestAnimationFrame(step); } };
  function step(now) {
    raf = 0; if (asleep) return; const dt = last ? Math.min(100, now - last) : 16, run = last > 0; last = now;
    if (trip) { eyeT += dt / 1000; if (motion) clock += dt / 1000; runTrip(performance.now()); if (trip) paint(); if (trip || dirty) raf = requestAnimationFrame(step); else last = 0; return; }
    if (fly) { fly.t = Math.min(1, fly.t + dt / fly.ms); const t = ease(fly.t), a = fly.a, b = fly.b; if (fly.room && room) { room.az = mix(a.az, b.az, t); room.el = mix(a.el, b.el, t); room.z = mix(a.z, b.z, t); } else if (!fly.room) { C.hh = a.hh * (b.hh / a.hh) ** t; const u = Math.abs(b.hh - a.hh) < 1 ? t : (C.hh - a.hh) / (b.hh - a.hh), m = b.hh < a.hh * .6 || b.hh > a.hh * 1.6 ? u : t; C.at = a.at.map((x, i) => mix(x, b.at[i], m)); C.roll = mix(a.roll, b.roll, t); C.az = mix(a.az, b.az, t); C.el = mix(a.el, b.el, t); C.off = mix(a.off, b.off, t); } fly.f?.(fly.t); if (fly.t >= 1) fly = null; moving = 160; }
    const vis = mode === 'moon' && !document.hidden, mo = vis && (motion || feed !== null); if (vis && motion) clock += dt / 1000; if (mo) eyeT += dt / 1000; if (vis && feed !== null) runFeed(dt);
    // a slow computer gets fewer pixels, and in the end no motion
    if (run && (moving > 0 || mo)) { cnt++; if (dt > 45) slow++; if (cnt >= 24) { if (slow > 16) { if (q > 1) q = Math.max(.75, q - .25); else if (mo && !fly && feed === null) { motion = false; $('play').setAttribute('aria-pressed', false); } } else if (slow < 1 && q < Math.min(1.75, (devicePixelRatio || 1) * 1.1)) q += .125; cnt = slow = 0; } }
    if (moving > 0) moving -= dt; if (dirty || moving > -dt * 2 || mo) { dirty = false; paint(); }
    if (fly || moving > 0 || mo || dirty) raf = raf || requestAnimationFrame(step); else { last = 0; moving = 0; paint(); }
  }
  // ---- hands
  const P = new Map; let drag = 0, pinch = 0, mid = null; const nudge = () => { moving = 200; wake(); };
  const zoom = f => { if (mode === 'room') room.z = cl(room.z * f, .6, 8); else C.hh = cl(C.hh / f, sel === 'patrol' ? 3 : 220, 42000); nudge(); };
  const pan = (dx, dy) => { if (mode === 'room' || !X) return; const v = view(), m = C.hh * Math.max(1, v.h / v.w) / v.h, [d, u] = dirUp(), r = u.clone().cross(d).normalize(), w = d.clone().cross(r); C.at = C.at.map((x, i) => x - r.getComponent(i) * dx * m + w.getComponent(i) * dy * m); nudge(); };
  cv.addEventListener('pointerdown', e => { if (trip) return; try { cv.setPointerCapture(e.pointerId); } catch { } P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) drag = 0; fly && !fly.f && (fly = null); });
  cv.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId); if (!p || trip) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; P.set(e.pointerId, [e.clientX, e.clientY]); drag += Math.abs(dx) + Math.abs(dy);
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; if (pinch) zoom(d / pinch); if (mid) pan(m[0] - mid[0], m[1] - mid[1]); pinch = d; mid = m; return; }
    if (drag < 5) return; if (e.buttons === 2 || e.shiftKey) return pan(dx, dy); const o = mode === 'room' ? room : C; if (!o) return; o.az -= dx * .35; o.el = cl(o.el + dy * .3, mode === 'room' ? 4 : -85, 85); nudge();
  });
  const up = e => { const one = P.size === 1 && P.has(e.pointerId); P.delete(e.pointerId); pinch = 0; mid = null; if (e.type === 'pointerup' && one && drag < 7 && mode === 'moon' && X && !trip) tap(e.clientX, e.clientY); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('wheel', e => { e.preventDefault(); if (!trip && (X || room)) zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0014))); }, { passive: false });
  const ray = new K.T.Raycaster; function tap(x, y) {
    ray.setFromCamera(new K.T.Vector2(x / W() * 2 - 1, 1 - y / H() * 2), K.camera()); let hit = null, best = 1e9;
    IDS.filter(k => SEC[k].g === 's').forEach(k => { const a = K.at(...mark(k)), d = Math.hypot(a[0] * W() - x, a[1] * H() - y); if (d < 34 && C.hh > 4000 && !(C.off > 7000 && a[2] < -3000)) { hit = k; best = 0; } });
    if (!hit) for (const k of ['archive', ...'ABCDEFGH', 'eye', 'reactor', 'exhaust', 'works', 'ring', 'loop']) { const o = k === 'ring' ? X.torus : X.sec[k]; for (const h of ray.intersectObject(o, true)) { if (h.object.geometry.attributes.oth) continue; if (h.distance < best) { best = h.distance; hit = k; } break; } }
    if (hit && hit !== sel) location.hash = hs(hit);
  }
  $('home').onclick = () => { if (location.hash === '#moon' || !location.hash) goTo({ ...HOME, off: open ? 0 : 15000 }); else location.hash = '#moon'; };
  $('rock').onclick = () => { open = !open; $('rock').textContent = open ? 'Close rock' : 'Open rock'; goTo({ off: open ? 0 : 15000 }, 1400); }; $('play').onclick = () => { motion = !motion; slow = cnt = 0; $('play').setAttribute('aria-pressed', motion); wake(); }; $('play').setAttribute('aria-pressed', motion);
  // the places panel on the right folds away, and the moon takes the whole width. The choice is kept in this browser
  { const fold = document.createElement('button'); fold.id = 'fold'; fold.className = 'b'; const set = on => { document.body.classList.toggle('fold', on); fold.setAttribute('aria-expanded', !on); fold.setAttribute('aria-label', on ? 'Show the places panel' : 'Hide the places panel'); fold.title = on ? 'Show places (P)' : 'Hide places (P)'; fold.innerHTML = `<svg width="14" height="22" viewBox="0 0 14 22" aria-hidden="true"><path d="${on ? 'M11 2L3 11l8 9' : 'M3 2l8 9-8 9'}" fill="none" stroke="currentColor" stroke-width="3"/></svg>`; try { localStorage.setItem('moon.fold', on ? '1' : ''); } catch {} dispatchEvent(new Event('resize')); };
    fold.onclick = () => set(!document.body.classList.contains('fold')); document.body.append(fold); let kept = false; try { kept = localStorage.getItem('moon.fold') === '1'; } catch {} set(kept);
    addEventListener('keydown', e => { if ((e.key === 'p' || e.key === 'P') && !e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA/.test(e.target.tagName) && !asleep && !document.body.classList.contains('dive')) fold.click(); }); }
  addEventListener('resize', () => { if (asleep) return; setLabels(); if (room && !nogl) { const c = camOf(room.r, 0), v = view(); room.hh = K.fit(room.B, c[0], c[1], v.w / v.h, .06); } wake(); }); document.addEventListener('visibilitychange', wake);
  addEventListener('keydown', e => {
    if (asleep || trip || e.defaultPrevented) return; const o = mode === 'room' ? room : C; if (e.key === 'Escape') { if (mode === 'room') location.hash = hs(sel); else if (sel) location.hash = '#moon'; return; }
    if (e.target.closest?.('#p,#veil') || nogl) return; const k = { ArrowLeft: [8, 0], ArrowRight: [-8, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key]; if (k && o) { o.az += k[0]; o.el = cl(o.el + k[1], mode === 'room' ? 4 : -85, 85); nudge(); e.preventDefault(); } if (e.key === '+' || e.key === '=') zoom(1.2); if (e.key === '-') zoom(1 / 1.2);
  });
  cv.addEventListener('webglcontextrestored', () => wake());
  panel();
  const ready = (async () => {
    try { await Promise.all(['900 20px A', '800 20px M', '900 20px J'].map(f => document.fonts.load(f, 'A永').catch(() => 0))); await K.init(cv, { base }); MD = await (await fetch(base + 'a/moon.json')).json(); for (const n of ['drive', 'ride']) await K.need(n); MS = K.build(() => { X = Mo.build(MD); X.catch = Fe.harbour(X); }, 0, true); MS.updateMatrixWorld(true); }
    catch (e) { console.error(e); X = null; nogl = true; }
    $('load').hidden = true; if (nogl) { $('bar').hidden = true; $('hint').textContent = 'This browser cannot draw the 3D map. The list of places still works.'; }
    addEventListener('hashchange', route); if (!nogl) wake(); route();
  })();
  return {
    ready, get failed() { return nogl; }, skip,
    async dive(ms = 3500) { if (trip) return; if (mode === 'room') { leave(); mode = 'moon'; C = { ...HOME, at: [...HOME.at] }; } want = null; if (sel && SEC[sel].g === 'd' && X) K.tint(X.sec[sel].skin, null); if (Math.abs(C.roll) > PI) C.roll %= 2 * PI; C.az = ((C.az + 180) % 360 + 360) % 360 - 180; await travel(ms, false); },
    async rise(ms = 2600) { if (trip) return; sel = null; mode = 'moon'; leave(); C = { ...HOME, at: [...HOME.at], off: open ? 0 : 15000 }; panel(); $('bar').hidden = nogl; setLabels(); await travel(ms, true); },
    pause() { asleep = true; if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; endFeed(); K.rest(); },
    resume() { asleep = false; wake(); },
    route, dbg: { get X() { return X; }, get C() { return C; }, view: o => { Object.assign(C, o); fly = null; moving = 200; wake(); }, trip: u => { setTrip(u); paint(); }, set motion(v) { motion = v; }, set q(v) { q = v; }, get state() { return { mode, sel, asleep, raf: !!raf, nogl, C, q, motion, trip: trip?.u, labels: L.filter(l => l.on).map(l => l.k) }; }, room: (az, e, z = 1) => { Object.assign(room, { az, el: e, z }); fly = null; K.RISE.value = 1e9; paint(); }, paint, ROOMS, K, camOf },
  };
}
