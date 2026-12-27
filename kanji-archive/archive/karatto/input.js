/* Everything that can steer the robot on its ring: left and right (arrows, A and D, on a French keyboard Q and D), up and down for the
   shelves and the lift, one finger or the mouse held and pulled to a side, gamepad. No pointer lock. Works in an iframe: takes the focus itself. */
const KEYS = { ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2, ArrowUp: 4, KeyW: 4, ArrowDown: 8, KeyS: 8, ShiftLeft: 16, ShiftRight: 16 }, BYKEY = { a: 'KeyA', q: 'KeyA', d: 'KeyD', w: 'KeyW', z: 'KeyW', s: 'KeyS', arrowup: 'ArrowUp', arrowdown: 'ArrowDown', arrowleft: 'ArrowLeft', arrowright: 'ArrowRight', shift: 'ShiftLeft' };
const typing = t => t && t.nodeType === 1 && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)), clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export function createInput(dom) {
  const doc = dom.ownerDocument, win = doc.defaultView, down = new Set(), undo = [], on = (t, n, f, o) => { t.addEventListener(n, f, o); undo.push(() => t.removeEventListener(n, f, o)); };
  // x: -1 left .. 1 right. onStep(+1 up | -1 down). zoom: factor since the last frame
  const I = { x: 0, shift: false, zoom: 1, enabled: true, device: 'keys', onTap: null, onStep: null, clear, aim: null, self: 0 }, P = new Map(), R = 64; let pad = false, pinch = 0, padUp = 0, hold = null, follow = null, wheel = 0, wheelT = 0;
  function clear() { down.clear(); P.clear(); drop(); follow = null; I.aim = null; I.zoom = 1; pinch = 0; I.x = 0; I.shift = false; }
  const focus = () => { try { win.focus(); dom.focus({ preventScroll: true }); } catch (e) { } };
  if (!dom.hasAttribute('tabindex')) dom.tabIndex = 0; dom.style.outline = 'none'; dom.style.touchAction = 'none'; dom.style.userSelect = dom.style.webkitUserSelect = 'none'; dom.style.webkitTapHighlightColor = 'transparent';

  /* ---- keys ---- */
  const code = e => KEYS[e.code] ? e.code : e.code ? '' : BYKEY[(e.key || '').toLowerCase()] || '';
  on(win, 'keydown', e => { if (typing(e.target) || typing(doc.activeElement)) return; if (e.ctrlKey || e.metaKey || e.altKey) { down.clear(); return; } const c = code(e), btn = e.target && e.target.closest && e.target.closest('button,a,[role=button],[role=listbox],[data-keys]'), own = btn && btn.hasAttribute('data-keys');
    if (/^Arrow/.test(e.code || c) && !own || e.code === 'Space' && !btn) e.preventDefault(); if (!c || !I.enabled || own) return; I.device = 'keys'; const k = KEYS[c]; if (k === 4 || k === 8) { if (!e.repeat) I.onStep?.(k === 4 ? 1 : -1); return; } down.add(c); }, true);
  on(win, 'keyup', e => { const c = code(e); if (c) down.delete(c); if (e.key === 'Meta') down.clear(); }, true);
  on(win, 'blur', clear); on(doc, 'visibilitychange', () => { if (doc.hidden) clear(); });
  // in a strange iframe the browser gives the keys only after the first click or tap in the page; asking earlier only makes an error message
  const early = () => { let may = win.parent === win; try { may = may || (win.navigator.userActivation && win.navigator.userActivation.hasBeenActive) || (doc.featurePolicy && doc.featurePolicy.allowsFeature('focus-without-user-activation')); } catch (e) { } if (may) focus(); }; on(win, 'load', early); on(win, 'pageshow', early); early();

  /* ---- mouse and touch: hold and pull to a side = walk that way, further = run. A short pull up or down = the next shelf ---- */
  const el = doc.createElement('div'); el.setAttribute('aria-hidden', 'true'); el.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;pointer-events:none;z-index:20;opacity:0;transition:opacity .12s';
  el.innerHTML = `<svg width="200" height="64" viewBox="-100 -32 200 64" style="position:absolute;left:-100px;top:-32px;overflow:visible"><path d="M-84-24H84l14 14v20l-14 14H-84l-14-14v-20z" fill="#0B0B0C" fill-opacity=".5" stroke="#E9EAE7" stroke-opacity=".75" stroke-width="1.5"/><path d="M-88 0l9-7v14zM88 0l-9-7v14z" fill="#E9EAE7"/><path data-k d="M-12-20H12l8 8v24l-8 8H-12l-8-8v-24z" fill="#DBA511"/></svg>`; doc.body.appendChild(el); const knob = el.querySelector('[data-k]');
  function drop() { hold = null; el.style.opacity = '0'; }
  on(dom, 'pointerdown', e => { focus(); if (!I.enabled) return; if (e.pointerType === 'touch') I.device = 'touch'; else if (e.pointerType === 'mouse' && e.button > 0) return; try { dom.setPointerCapture(e.pointerId); } catch (q) { }
    P.set(e.pointerId, { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: e.timeStamp, far: false, mouse: e.pointerType === 'mouse', t0: performance.now() }); pinch = 0; if (P.size > 1) { drop(); for (const p of P.values()) p.far = true; } if (e.cancelable) e.preventDefault(); });
  on(dom, 'pointermove', e => { const p = P.get(e.pointerId); if (!p || !I.enabled) return; if (e.pointerType === 'mouse' && !e.buttons) { P.delete(p.id); drop(); if (follow === p.id) { follow = null; I.aim = null; } return; } p.x = e.clientX; p.y = e.clientY;
    if (P.size === 2) { const [a, b] = [...P.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch > 0) I.zoom *= clamp(pinch / Math.max(20, d), .5, 2); pinch = d; return; }
    if (e.pointerType === 'mouse') { const b = dom.getBoundingClientRect(); if (!follow && Math.hypot(p.x - p.x0, p.y - p.y0) > 6) { follow = p.id; p.far = true; I.device = 'mouse'; } if (follow === p.id) I.aim = (p.x - b.left) / b.width * 2 - 1; return; }
    const dx = p.x - p.x0, dy = p.y - p.y0; if (!hold) { if (Math.abs(dy) > 34 && Math.abs(dy) > Math.abs(dx) * 1.3) { p.far = true; p.x0 = p.x; p.y0 = p.y; I.onStep?.(dy < 0 ? 1 : -1); return; } if (Math.abs(dx) > (e.pointerType === 'touch' ? 12 : 7) && Math.abs(dx) > Math.abs(dy)) { p.far = true; hold = { id: p.id, x0: p.x0, k: 0 }; el.style.transform = `translate(${clamp(p.x0, 104, win.innerWidth - 104)}px,${p.y0}px)`; el.style.opacity = '1'; } }
    if (hold && hold.id === p.id) { let s = p.x - hold.x0; if (Math.abs(s) > R * 1.4) hold.x0 = p.x - Math.sign(s) * R * 1.4; s = clamp((p.x - hold.x0) / R, -1, 1); hold.k = Math.abs(s) < .12 ? 0 : s; knob.setAttribute('transform', `translate(${(s * 62).toFixed(1)} 0)`); } });
  const up = (e, tap) => { const p = P.get(e.pointerId); if (!p) return; P.delete(p.id); pinch = 0; if (hold && hold.id === p.id) drop(); if (follow === p.id) { follow = null; I.aim = null; } if (tap && I.enabled && !p.far && e.timeStamp - p.at < 600 && I.onTap) { const b = dom.getBoundingClientRect(); I.onTap((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2, e); } };
  on(dom, 'pointerup', e => up(e, true)); on(dom, 'pointercancel', e => up(e, false)); on(dom, 'lostpointercapture', e => up(e, false)); on(dom, 'contextmenu', e => e.preventDefault());
  on(dom, 'wheel', e => { if (!I.enabled) return; e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 30 : e.deltaMode === 2 ? 300 : 1);
    if (e.ctrlKey || e.shiftKey) { I.zoom *= Math.exp(clamp(d, -160, 160) * .0011); return; }   // the wheel: the shelf above or below, on the lift the next floor. With Ctrl or Shift: closer or further
    if (e.timeStamp - wheelT > 260) wheel = 0; wheelT = e.timeStamp; wheel += d; if (Math.abs(wheel) > 40) { I.onStep?.(wheel < 0 ? 1 : -1); wheel = -Math.sign(wheel) * 400; } }, { passive: false });

  /* ---- gamepad ---- */
  on(win, 'gamepadconnected', () => { pad = true; }); on(win, 'gamepaddisconnected', () => { pad = false; });
  I.poll = () => { let x = 0, sh = false; if (I.enabled) for (const c of down) { const k = KEYS[c]; if (k === 1) x -= 1; else if (k === 2) x += 1; else if (k === 16) sh = true; } x = clamp(x, -1, 1); if (hold) x = hold.k;
    if (!follow && I.enabled && P.size === 1) for (const p of P.values()) if (p.mouse && performance.now() - p.t0 > 200) { follow = p.id; p.far = true; const b = dom.getBoundingClientRect(); I.aim = (p.x - b.left) / b.width * 2 - 1; }
    if (follow != null && I.aim != null) { const dx = I.aim - I.self; x = Math.abs(dx) < .035 ? 0 : clamp(dx * 4.5, -1, 1); if (Math.abs(dx) > .42) sh = true; }
    if (pad && I.enabled) { let g = null; try { for (const q of win.navigator.getGamepads()) if (q && q.connected) { g = q; break; } } catch (e) { pad = false; } if (g) { const b = i => g.buttons[i]?.pressed, a = g.axes[0] || 0, v = b(12) || (g.axes[1] || 0) < -.6 ? 1 : b(13) || (g.axes[1] || 0) > .6 ? -1 : 0; if (Math.abs(a) > .18) { x = a; I.device = 'pad'; } if (b(14)) x = -1; if (b(15)) x = 1; if (v !== padUp) { padUp = v; if (v) I.onStep?.(v); } if (b(6) || b(7)) sh = true; } }
    I.x = x; I.shift = sh; };
  I.dispose = () => { for (const f of undo) f(); el.remove(); }; I.focus = focus; return I;
}
