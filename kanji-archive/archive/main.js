/* The archive: puts the hall, the coffins, Karatto, the light kanji and the interface together.
   const archive = await start({ mount, base, onProgress(share, text), onExit() }); then resume(), focus(), pause(). */
import { stage } from './stage.js';
import { createHall } from './hall.js';
import { createCoffins } from './coffins.js';
import { createHolo } from './holo.js';
import { createLife } from './life.js';
import { createPlayer } from './player.js';
import { createWipe } from './wipe.js';
import { createBoard } from './board.js';
import { createUI, loadData } from './ui.js';
const { sin, cos, abs, PI, hypot, max, min } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (r, dt) => 1 - Math.exp(-r * dt), rest = () => new Promise(k => setTimeout(k)), wrap = a => Math.atan2(sin(a), cos(a)), sst = (a, b, u) => { u = clamp((u - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
const KEY = 'ka.sealed.v1', store = { get() { try { return localStorage.getItem(KEY); } catch { return null; } }, set(v) { try { localStorage.setItem(KEY, v); } catch { } } };

export async function start({ mount, base, onProgress = () => {}, onExit = () => {} }) {
  const touch = matchMedia('(pointer:coarse)').matches, quality = touch || min(innerWidth, innerHeight) < 500 ? 'low' : 'high', high = quality === 'high';
  const canvas = document.createElement('canvas'); canvas.tabIndex = 0; canvas.setAttribute('aria-label', 'The archive, seen from the side. Left and right arrow keys move Karatto along the coffins, up and down change the shelf.'); canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;outline:none;touch-action:none'; mount.replaceChildren(canvas);
  const S = stage({ canvas, quality, shadow: high }), { T, scene, camera, renderer } = S; scene.fog.near = 8.5; scene.fog.far = 58;
  onProgress(.05, 'Reading the kanji'); const data = await loadData(base); onProgress(.15, 'Building the hall'); await rest();
  const hall = await createHall({ scene, renderer, quality, base, counts: data.layers.map(l => l.total) }), C = hall.C, rings = hall.rings; onProgress(.45, 'Hanging the coffins'); await rest();
  const coffins = await createCoffins({ scene, renderer, quality, base }), N = data.list.length, slots = data.list.map(r => hall.slots[r.layer][r.n]), first = data.layers.map((l, n) => data.list.findIndex(r => r.layer === n));
  const life = createLife({ scene, rings, quality }), holo = createHolo({ scene, coffins }), glyph = data.list.map(r => coffins.glyphOf(r.k));

  /* ---- complete kanji are vacuum sealed. Those that became complete since the last visit wait as white coffins until Karatto comes by ---- */
  const waiting = new Set(), sealing = []; let sealed = new Set(), nextSeal = 1.2; { const was = store.get(), done = data.list.filter(r => r.awake); if (was == null) { sealed = new Set(done.map(r => r.k)); done.filter(r => r.layer === 0).slice(0, 3).forEach(r => { sealed.delete(r.k); waiting.add(r.i); }); } else { const w = new Set(was); for (const r of done) w.has(r.k) ? sealed.add(r.k) : waiting.add(r.i); } }
  const remember = () => store.set([...sealed].join('')), kind = r => r.awake && !waiting.has(r.i) ? 'bag' : 'kan'; remember();
  coffins.set(data.list.map((r, i) => ({ ...slots[i], type: kind(r), kanji: r.k, tone: (i * .618034) % 1 * .6 })).concat([...'魂永空'].map(k => ({ x: 0, y: -60, z: 0, ry: 0, type: 'bag', kanji: k, tone: .3 }))));      // the last three hang on the passing crane
  function deckChanged() { for (const r of data.list) { if (!r.awake) { waiting.delete(r.i); sealed.delete(r.k); } else if (!sealed.has(r.k)) waiting.add(r.i); if (!sealing.some(s => s.i === r.i)) coffins.setState(r.i, kind(r)); } remember(); }
  /* A sealing is a moment: Karatto stops and looks, the camera comes closer, the hall goes dim, the light kanji flies into the bag and is stamped on it.
     show = { list, n, i, side, t }. Any new move ends the camera part, the sealing itself always goes on */
  let show = null, shake = 0, cine = 0; const T1 = 3.7, T2 = 2.7, STAMP = .84, spot = new T.Vector3(), camA = new T.Vector3(), camB = new T.Vector3(), lampAt = new T.Vector3();
  const seal = (i, T0, wait = 0) => { waiting.delete(i); sealing.push({ i, k: -wait / T0, T: T0 }); };
  function sealUpdate(dt) {
    for (let j = sealing.length - 1; j >= 0; j--) { const s = sealing[j], was = s.k; s.k += dt / s.T; if (s.k < 0) continue; coffins.seal(s.i, min(1, s.k)); if (was < STAMP && s.k >= STAMP) { if (show?.i === s.i || card === s.i) shake = 1; coffins.push(s.i, .05); ui.toast(`${data.list[s.i].k} is sealed`); } if (s.k >= 1) { sealing.splice(j, 1); sealed.add(data.list[s.i].k); remember(); } }
    if (show) { show.t += dt; if (!player.input.x) show.free = true; if (show.free && player.input.x && show.t > .4) return endShow(false); if (!sealing.some(s => s.i === show.i)) { if (++show.n < show.list.length) aimShow(); else endShow(true); } return; }
    if ((nextSeal -= dt) > 0 || !waiting.size || player.riding || card >= 0 || player.walking || board.isOpen || sealing.length) return; nextSeal = .1; const near = i => { const s = slots[i]; return s.layer === player.at.layer && s.tier <= tier + 1 ? wrap(player.at.a - s.a) * rings[s.layer].walk * player.at.dir : 99; };
    let b = -1; for (const i of waiting) { const d = near(i); if (d > -.4 && d < 2.9 && (b < 0 || d < near(b))) b = i; } if (b >= 0) [b, ...[...waiting].filter(i => i !== b && near(i) > near(b) - .1 && near(i) < near(b) + 4.2).sort((p, q) => near(p) - near(q)).slice(0, 2)].forEach((i, j) => seal(i, T2, j * .35)); }   // walking past: the coffin seals itself, the camera stays with Karatto. The full scene plays from the Seal button
  function startShow(list) { trip++; return new Promise(done => { show = { list, n: 0, i: -1, t: 0, free: !player.input.x, done }; player.hold = true; ui.el.dataset.show = ''; aimShow(); }); }
  function aimShow() { const i = show.i = show.list[show.n], s = slots[i], L = rings[s.layer], side = show.side ??= player.at.dir; show.t0 = show.t; seal(i, show.n ? T2 : T1, show.n ? .15 : .55); chest.set(s.x + sin(s.ry) * .3, s.y + 1.3, s.z + cos(s.ry) * .3); player.walkTo(s.a + side * 1.8 / L.walk, side); player.readPose(true, chest); coffins.highlight(i); }
  function endShow(ok) { const s = show; if (!s) return; show = null; delete ui.el.dataset.show; player.hold = false; player.readPose(false); player.stop(); sel = -2; nextSeal = .6; for (const i of s.list.slice(s.n + 1)) if (waiting.has(i)) seal(i, 2.2); s.done(ok); }
  /* from the wall: straight from one waiting coffin to the next, at most five are shown, the others are sealed on the way */
  async function round() { const all = [...waiting], few = all.slice(0, 5); if (!few.length) return; closeWall(); let ok = true; while (few.length && ok) { const i = few.shift(), g = [i]; while (few.length && slots[few[0]].layer === slots[i].layer && abs(wrap(slots[few[0]].a - slots[i].a)) * rings[slots[i].layer].R < 4.2 && g.length < 3) g.push(few.shift()); await jump(slots[i].layer, slots[i].a + 2.4 / rings[slots[i].layer].walk, 1); tier = slots[i].tier; ok = await startShow(g); }
    if (!ok) return; for (const i of all.slice(5)) if (waiting.delete(i)) { coffins.setState(i, 'bag'); sealed.add(data.list[i].k); } remember(); await wait(500); openWall(); }

  onProgress(.75, 'Waking Karatto'); await rest();
  const player = await createPlayer({ scene, camera, dom: canvas, quality, base, hall, layer: 0, angle: -3.6 / rings[0].walk });

  /* ---- the crane: brings a coffin from an upper shelf down to the floor ---- */
  const craneM = [new T.MeshStandardMaterial({ color: '#2c2f31', roughness: .6, metalness: .3 }), new T.MeshStandardMaterial({ color: '#d9a300', roughness: .66 })], box = new T.BoxGeometry(1, 1, 1);
  const mkCrane = () => { const g = new T.Group(), arm = new T.Mesh(box, craneM[1]), head = new T.Mesh(box, craneM[0]), c = [0, 1].map(() => new T.Mesh(box, craneM[0])); head.scale.set(.42, .2, .3); g.add(arm, head, ...c); g.visible = false; scene.add(g); return { g, arm, head, c, i: -1, k: 0, up: false }; }, cranes = [mkCrane(), mkCrane()], REACH = 1.02;
  const hang = (i, k) => { const s = slots[i], f = REACH * sst(0, .3, k), fall = (s.tier * C.TIER) * sst(.26, 1, k); return [s.x + sin(s.ry) * f, s.y - fall, s.z + cos(s.ry) * f, f, fall]; };
  function craneUpdate(dt) { for (const c of cranes) { if (c.i < 0) continue; const s = slots[c.i], T0 = .8 + s.tier * .35; c.k = clamp(c.k + (c.up ? -1 : 1) * dt / T0, 0, 1); const [x, y, z, f, fall] = hang(c.i, c.k); coffins.move(c.i, x, y, z); c.g.visible = c.k > 0; c.g.position.set(s.x, s.railY, s.z); c.g.rotation.y = s.ry; c.arm.scale.set(.16, .14, f + .2); c.arm.position.set(0, .09, f / 2); c.head.position.set(0, .06, f); c.c.forEach((q, j) => { q.scale.set(.014, max(.01, fall), .014); q.position.set((j - .5) * .12, -fall / 2, f); }); if (c.up && c.k <= 0) { c.i = -1; c.g.visible = false; } } }
  const bring = i => { for (const c of cranes) if (c.i >= 0) c.up = true; if (i < 0 || !slots[i].tier) return; let c = cranes.find(c => c.i === i) || cranes.find(c => c.i < 0); if (!c) { c = cranes[0].k < cranes[1].k ? cranes[0] : cranes[1]; const s = slots[c.i]; coffins.move(c.i, s.x, s.y, s.z); c.k = 0; } if (c.i !== i) { c.i = i; c.k = 0; } c.up = false; }, down = i => !slots[i].tier || cranes.some(c => c.i === i && c.k > .97);

  /* ---- going somewhere: only the last steps are walked. Everything further away is one change of picture, by squares ---- */
  const wipe = createWipe(mount), wait = ms => new Promise(k => setTimeout(k, ms)); let trip = 0;
  const jump = async (layer, a, dir) => { const me = ++trip; await wipe(() => { if (me === trip) { player.teleport(layer, a, dir || 1); layerSoon = true; } }); return me === trip; };
  async function travel(layer, a, dir) { return layer !== player.at.layer || player.riding || abs(wrap(a - player.at.a)) * rings[layer].walk > 7 ? jump(layer, a, dir) : player.walkTo(a, dir); }
  const toLayer = n => jump(n, -3.6 / rings[n].walk, 1); let layerSoon = true;
  const standAt = i => slots[i].a + 1.0 / rings[slots[i].layer].walk;

  /* ---- reading a coffin ---- */
  let card = -1, readK = 0, opened = -1, openK = 0, arrived = false, there = null, tier = 0; const chest = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3(), Q = new T.Quaternion(), M = new T.Matrix4(), UP = new T.Vector3(0, 1, 0);
  function visit(i, show) {
    if (card !== i) { card = i; arrived = false; player.readPose(false); bring(-1); const s = slots[i], me = there = {}, near = s.layer === player.at.layer && !player.riding && abs(wrap(standAt(i) - player.at.a)) * rings[s.layer].walk < .3 && player.at.dir === 1; player.enabled = true; tier = s.tier; if (s.layer === player.at.layer && abs(wrap(s.a - player.at.a)) * rings[s.layer].R < 12) bring(i);
      (near ? Promise.resolve(true) : travel(s.layer, standAt(i), 1)).then(good => { if (me !== there || card !== i) return; if (!good) { leaveCard(); ui.hideCard(); return; } arrived = true; bring(i); const f = s.tier ? REACH : 0; chest.set(s.x + sin(s.ry) * f, rings[s.layer].y + C.SY + 1.45, s.z + cos(s.ry) * f); player.readPose(true, chest); ui.showCard(i); }); }
    if (show) ui.showCard(i); }
  function leaveCard() { card = -1; there = null; arrived = false; bring(-1); player.readPose(false); player.stop(); }
  /* ---- the wall with all kanji ---- */
  function openWall(i) { if (board.isOpen) return; if (show) endShow(false); shut(); trip++; player.enabled = false; ui.setWall(true); board.open(sel >= 0 ? sel : -1); if (i >= 0) pickWall(i); }
  function closeWall() { if (!board.isOpen) return; ui.hideCard(); board.close(); ui.setWall(false); player.enabled = true; player.input.focus(); }
  const pickWall = i => { board.select(i); ui.showCard(i); }, visitFrom = i => { closeWall(); visit(i, false); };
  const shut = () => { if (card >= 0) { leaveCard(); ui.hideCard(); } };
  const actions = { goTo(i) { board.isOpen ? pickWall(i) : visit(i, false); }, openCard(i) { visit(i, true); }, closeCard() { board.isOpen ? board.select(null) : leaveCard(); }, wall() { openWall(); }, travel(i) { visitFrom(i); }, exit() { onExit(); }, setWeapon(w) { player.setWeapon(w); }, layer(n) { shut(); toLayer(n); }, shelf(d) { step(d); }, lift(d) { ride(d); }, focusGame() { player.input.focus(); }, deck() { deckChanged(); board.refresh(); },
    async seal(i) { if (!data.list[i].awake || show || sealing.some(q => q.i === i)) return; const q = slots[i], r = rings[q.layer].walk, a = q.a + 2.4 / r; if (board.isOpen) closeWall(); else shut(); if (q.layer !== player.at.layer || abs(wrap(q.a - player.at.a)) * r > 4) { if (!await jump(q.layer, a, 1)) return; } tier = q.tier; waiting.delete(i); coffins.setState(i, 'kan'); startShow([i]); } };
  const ui = createUI({ mount, base, data, actions, hall, touch }); player.setWeapon(ui.weapon || 'spear');
  const board = createBoard({ root: ui.el, before: ui.el.querySelector('.shade'), data, touch, waiting, on: { pick: pickWall, go: visitFrom, hall: closeWall, seal: round, search() { ui.search(); }, moon() { onExit(); } } }); player.onMove = () => { trip++; shut(); ui.moved(); };
  const ray = new T.Raycaster(), ndc = new T.Vector2(); player.onTap = (x, y, e) => { if (show) { endShow(false); return true; } trip++; if (card < 0 && sel >= 0 && e && ui.hitPrompt(e.clientX, e.clientY)) { visit(sel, false); return true; } shut(); ray.setFromCamera(ndc.set(x, y), camera); const i = coffins.raycast(ray); if (i < 0 || i >= N || slots[i].layer !== player.at.layer) return false; visit(i, false); return true; };

  /* ---- the coffin just ahead of it, its shelf, the lift ---- */
  let sel = -1, column = null, gate = false, layerNow = -1; const ride = d => { const n = player.at.layer + d; if (gate && !player.riding && rings[n]) { trip++; player.rideTo(n); } };
  const step = d => { if (show) endShow(false); if (player.riding || card >= 0) return; if (gate) return ride(d); if (column) tier = clamp(min(tier, column.list.length - 1) + d, 0, column.list.length - 1); }; player.input.onStep = step;
  /* ---- the mouse: a coffin under the pointer lights up and shows its tag, a click opens it */
  let hover = -1, hovAt = null, hovT = 0; const hv = new T.Vector2();
  canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const b = canvas.getBoundingClientRect(); hovAt = e.buttons ? null : [(e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2]; });
  canvas.addEventListener('pointerleave', () => { hovAt = null; }); canvas.addEventListener('pointerdown', () => { hovAt = null; });
  function hoverUpdate(dt) { hovT -= dt; if (hovT > 0) return; hovT = .05; let i = -1; if (hovAt && !show && card < 0 && !board.isOpen && !player.riding) { ray.setFromCamera(hv.set(hovAt[0], hovAt[1]), camera); const j = coffins.raycast(ray); if (j >= 0 && j < N && slots[j].layer === player.at.layer) i = j; } if (i !== hover) { hover = i; canvas.style.cursor = i >= 0 ? 'pointer' : ''; } }
  function look() {
    const l = player.at.layer, L = rings[l], a = player.at.a - player.at.dir * 1.5 / L.R; let b = null, bd = .98; if (!player.riding) for (const c of hall.cols[l]) { const d = abs(wrap(c.a - a)) * L.R; if (d < bd) { bd = d; b = c; } }
    if (b || abs(player.at.a) * L.walk < 2.6) column = b; gate = !player.riding && abs(player.at.a) * L.walk < 2; if (gate) column = null; const i = hover >= 0 ? hover : column && b ? first[l] + column.list[min(tier, column.list.length - 1)] : -1;
    if (i !== sel && !show) { sel = i; coffins.highlight(i); } const free = card < 0 && !player.riding && !show && !board.isOpen; ui.setPrompt(free && i >= 0 ? i : null, hover >= 0 ? hall.cols[l].find(c => c.c === slots[hover].col)?.list.length || 1 : column ? column.list.length : 1, i >= 0 ? slots[i].tier : 0); ui.setLift(free && gate ? { up: rings[l + 1]?.name, down: rings[l - 1]?.name } : null); if (!player.riding && l !== layerNow) { layerNow = l; tier = card >= 0 ? tier : 0; ui.setLayer(l); }
    if (show) { const e = sealing.find(q => q.i === show.i), q = slots[show.i], u = e ? sst(.66, STAMP, e.k) : 1, tall = W < H, o = tall ? 0 : -show.side * .98 * (1 - u); if (e && e.k < STAMP + .01) holo.want('seal', q.x + sin(q.ry) * (.35 + .1 * u) + cos(q.ry) * -o, q.y + (tall ? 3.25 - 2.07 * u : 2.1 - .92 * u), q.z + cos(q.ry) * (.35 + .1 * u) - sin(q.ry) * -o, .86 - .24 * u, glyph[show.i], 1, u); }
    player.view.shelf = card >= 0 || show || !column ? 0 : min(tier, column.list.length - 1) * C.TIER;
    // the light kanji: the one ahead is the biggest, the next ones get smaller
    if (free && i >= 0) { const q = hall.cols[l], c0 = q.indexOf(column), T0 = slots[i].tier, z = min(1.5, .4 + .6 * (player.view.scale || 1)) * (W < H ? .88 : 1), put = (j, size, out, main) => { const s = slots[j]; holo.want(j, s.x + sin(s.ry) * out, s.y + 1.255, s.z + cos(s.ry) * out, size * z, glyph[j], main); }; put(i, 1.3, .8, 1); column.list.forEach((k, t) => { if (t !== T0 && abs(t - T0) < 2) put(first[l] + k, .62, .42, 0); }); for (let d = -3; d <= 3; d++) { const c = d && q[(c0 + d + q.length) % q.length]; if (c && abs(wrap(c.a - column.a)) * L.R < 6 && c.list[T0] !== undefined && !sealing.some(s => s.i === first[l] + c.list[T0])) put(first[l] + c.list[T0], [0, .66, .56, .46][abs(d)], .42, 0); } } }
  const chestAt = new T.Vector3(), tagAt = new T.Vector3(); function tag() { if (sel < 0 || card >= 0) return; const e = holo.list.get(sel); if (!e) return; tagAt.set(e.x, e.y - e.s * .5 - .06, e.z).project(camera); ui.placePrompt((tagAt.x * .5 + .5) * W + player.at.dir * (W > 760 ? 34 : 14), (.5 - tagAt.y * .5) * H); }

  /* ---- the hall is at work: coffins swing in its wake, and now and then a crane carries three past behind the racks ---- */
  let wake = null; function wakeUpdate() { const v = player.speed; if (v < 1.2 || player.riding) return; const l = player.at.layer; let b = null, bd = .75; for (const c of hall.cols[l]) { const d = abs(wrap(c.a - player.at.a)) * rings[l].R; if (d < bd) { bd = d; b = c; } } if (!b || b === wake) return; wake = b; b.list.forEach((k, t) => { if (t < 3) coffins.push(first[l] + k, -player.at.dir * v * [.034, .014, .006][t] * (.8 + .4 * ((k * .618) % 1))); }); }
  const pass = { on: false, wait: 5, x: 0, l: 0, d: 1, a: 0 }, BACK = 2.1, LIFTED = .8, SPAN = 15, GAP = 2.3, railM = rings.map(L => { const m = new T.Mesh(new T.TorusGeometry(L.R + BACK, .045, 5, 220).rotateX(PI / 2), craneM[0]); m.position.y = L.y + LIFTED + C.HOOK + .13; m.visible = false; scene.add(m); return m; }), trolleys = [0, 1, 2].map(() => { const g = new T.Group(), b = new T.Mesh(box, craneM[1]), c = new T.Mesh(box, craneM[0]); b.scale.set(.62, .2, .3); c.scale.set(.05, .16, .05); c.position.y = -.12; g.add(b, c); g.visible = false; scene.add(g); return g; });
  function passUpdate(dt) { const l = player.at.layer, L = rings[l], r = L.R + BACK; railM.forEach((m, n) => { m.visible = n === l && !player.riding; });
    if (!pass.on) { if ((pass.wait -= dt) > 0 || show || card >= 0 || player.riding) return; pass.d = Math.random() < .5 ? 1 : -1; if (abs(wrap(player.at.a)) * r < SPAN + 8) { pass.wait = 2; return; } Object.assign(pass, { on: true, x: -SPAN, l, a: player.at.a }); }
    pass.x += dt * 1.9; const a0 = pass.a - pass.d * pass.x / r, y = L.y + LIFTED, off = pass.x > SPAN * 2 || pass.l !== l || player.riding || abs(wrap(a0)) * r < 7; if (off) { pass.on = false; pass.wait = 8 + Math.random() * 12; }
    trolleys.forEach((g, k) => { g.visible = !off; if (off) return coffins.move(N + k, 0, -60, 0); const a = a0 + pass.d * k * GAP / r; coffins.move(N + k, sin(a) * r, y, cos(a) * r, a + PI); g.position.set(sin(a) * r, y + C.HOOK + .12, cos(a) * r); g.rotation.y = a; }); }

  /* ---- the picture ---- */
  let on = false, raf = 0, last = 0, t = 0, W = 0, H = 0, avg = 16, seen = 0; const top = min(devicePixelRatio || 1, high ? 1.75 : 1.5); let dpr = min(top, high ? 1.5 : 1.15);
  function fit() { const w = mount.clientWidth || innerWidth, h = mount.clientHeight || innerHeight; if (w === W && h === H) return; W = w; H = h; S.size(W, H, dpr); }
  function frame(dt) {
    t += dt; fit(); player.update(dt, t); hall.update(dt, t, camera); life.update(dt, t, camera, player.riding && player.ride.e > .5 ? player.ride.n : player.at.layer, player.at.a); craneUpdate(dt); sealUpdate(dt); hoverUpdate(dt); look(); wakeUpdate(); passUpdate(dt);
    // reading: the camera goes in front of the coffin, and the picture moves out from under the card
    const want = card >= 0 && arrived && down(card) ? 1 : 0; readK += (want - readK) * ease(want ? 4.5 : 7, dt); if (readK < .002 && !want) readK = 0;
    if (opened !== card && openK > 0) { openK = max(0, openK - dt * 2.4); coffins.open(opened, openK); } if (openK <= 0) opened = card; if (opened >= 0 && opened === card && want && kind(data.list[card]) === 'kan' && !sealing.some(s => s.i === card) && openK < 1) { openK = min(1, openK + dt * .9); coffins.open(opened, openK * openK * (3 - 2 * openK)); }
    if (readK > 0) { const e = readK * readK * (3 - 2 * readK), tall = W < H, d = tall ? 3.4 : 3.4; if (card >= 0 && arrived) { const s = slots[card], fx = sin(s.ry), fz = cos(s.ry); A.set(chest.x + fx * d - fz * .1, chest.y + .06, chest.z + fz * d + fx * .1); B.set(chest.x + fz * -.34, chest.y - .16, chest.z + fx * .34); } Q.setFromRotationMatrix(M.lookAt(A, B, UP)); camera.position.lerp(A, e); camera.quaternion.slerp(Q, e); }
    // a sealing: closer, both in sight, a slow push in, a short knock when the stamp falls
    cine += ((show ? 1 : 0) - cine) * ease(show ? 3.2 : 4.5, dt); if (cine < .002 && !show) cine = 0; if (show) { const s = slots[show.i], fx = sin(s.ry), fz = cos(s.ry), o = show.side, tall = W < H, d = (tall ? 7.5 : 5.5) - .22 * min(3, show.t - show.t0), p = ease(5, dt), first = cine < .06; camA.set(s.x + fx * d + -fz * o * .95, s.y + 1.75, s.z + fz * d + fx * o * .95); camB.set(s.x + -fz * o * .5, s.y + 1.42, s.z + fx * o * .5); first ? (spot.copy(camA), chestAt.copy(camB)) : (spot.lerp(camA, p), chestAt.lerp(camB, p)); }
    if (cine > 0) { const e = cine * cine * (3 - 2 * cine); Q.setFromRotationMatrix(M.lookAt(spot, chestAt, UP)); camera.position.lerp(spot, e); camera.quaternion.slerp(Q, e); }
    if (shake > .01) { shake *= Math.exp(-8 * dt); camera.position.y += sin(t * 71) * .028 * shake; camera.position.x += sin(t * 57) * .016 * shake; }
    const sx = readK * (W > 760 ? .17 : 0) * W, sy = readK * (W > 760 ? 0 : .25) * H; if (sx || sy) camera.setViewOffset(W, H, sx, sy, W, H); else if (camera.view?.enabled) camera.clearViewOffset(); camera.updateMatrixWorld();
    holo.update(camera, dt, t); tag(); coffins.update(camera, dt, t); S.aim(player.position); { const l = player.riding && player.ride.e > .5 ? player.ride.n : player.at.layer, a = player.at.a, r = rings[player.at.layer].walk - 1.2; if (show) { const s = slots[show.i]; lampAt.set(s.x + sin(s.ry) * 2.2, s.y + 3.1, s.z + cos(s.ry) * 2.2); } else lampAt.set(sin(a - player.at.dir * .8 / r) * r, player.position.y + 3.1, cos(a - player.at.dir * .8 / r) * r); S.mood(l, show ? 1 : 0, lampAt, dt, layerSoon); layerSoon = false; } ui.setPlayer(player.position.x, player.position.z, player.heading, player.view.a); }
  const draw = () => renderer.render(scene, camera);
  let idle = 0; function loop(now) {
    if (!on) return; raf = requestAnimationFrame(loop); const ms = min(250, now - last); if (ms < 1) return; last = now; frame(min(.1, ms / 1000)); if (board.isOpen) { if (++idle % 4 === 0) draw(); seen = 0; return; } draw();
    // finer or coarser picture, so that it stays fluid
    if (seen++ > 20) { avg += (ms - avg) * .06; if (seen > 60) { const slow = avg > (high ? 21 : 30), fast = avg < (high ? 17.6 : 18) && dpr < top; if (slow && dpr > .55 || fast && seen > 400) { dpr = clamp(dpr * (slow ? .84 : 1.1), .55, top); S.size(W, H, dpr); seen = 0; } } } }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); on = false; ui.toast('The graphics card stopped the picture. Reload the page.'); });
  frame(.016); onProgress(.92, 'Switching on the light'); await rest(); if (renderer.compileAsync) await Promise.race([renderer.compileAsync(scene, camera), wait(15000)]); draw(); onProgress(1, '');
  openWall(); const api = { pause() { on = false; cancelAnimationFrame(raf); player.enabled = false; ui.setVisible(false); trip++; }, resume() { if (on) return; ui.setVisible(true); player.enabled = !board.isOpen; on = true; last = performance.now(); seen = 0; avg = 16; raf = requestAnimationFrame(loop); }, focus() { player.input.focus(); }, board, dbg: { board, openWall, closeWall, round, startShow, pass, jump, get show() { return show; }, S, T, hall, coffins, holo, player, ui, data, slots, frame, draw, visit, travel, toLayer, actions, step, waiting, sealing, hold() { on = false; cancelAnimationFrame(raf); }, get card() { return card; }, get sel() { return sel; }, get tier() { return tier; }, get gate() { return gate; }, get dpr() { return dpr; }, get arrived() { return arrived; }, get avg() { return avg; } } };
  return api;
}
