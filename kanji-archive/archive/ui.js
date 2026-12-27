/* The interface of the archive: title, map, buttons, the kanji card, search, layers, help.
   const data = await loadData(base), ui = createUI({ mount, base, data, actions, touch, hall });
   actions = { goTo(i), openCard(i), closeCard(), exit(), setWeapon('spear'|'laser'|'none'), layer(n), focusGame(), deck() }. deck() = other progress was loaded: read data.list again.
   ui: setPrompt(i|null) showCard(i) hideCard() setLayer(n|null) setPlayer(x, z, heading, camHeading) setHall(hall) setHelp('keys'|'touch'|null) moved() toast(text) setTarget(i|null) setVisible(on) busy card dispose()
   i = index in data.list, n = layer 0 (N5) .. 4 (N1). Keys: E read, / search, L layers, G weapon, H help, M moon, arrows or [ ] = next kanji, Esc = close. */
export { loadData } from './data/kanji.js';
const ICON = { wall: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z', search: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 1 0 0-13M15.5 15.5L21 21', layers: 'M3 6h18M3 11h18M3 16h18M3 21h18', moon: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M4 12c4-5 12-5 16 0c-4 5-12 5-16 0M12 10.5v3', spear: 'M4 20L15 9M14 4l6 6l1-7z', laser: 'M3 10h13v5H9l-2 5H4l1-5H3zM18 12.5h4', none: 'M7 12V6h2.5v5V4H12v7V4.500h2.500V12V6H17v9l-3 6H9l-4-7z', help: 'M9 9a3 3 0 1 1 4.500 2.600C12.300 12.300 12 13 12 14.500M12 18v.5', close: 'M5 5l14 14M19 5L5 19', again: 'M19 12a7 7 0 1 1-2.500-5.400M17 2v5h-5' };
const STATE = [['New', 'Not learned yet.'], ['Learning', 'You are learning it now.'], ['Complete', 'Complete. Its coffin is vacuum sealed.'], ['Fading', 'It was complete, but its review is late. It gets sealed again after the review.']], WEAPON = { spear: 'Spear', laser: 'Laser', none: 'No weapon' };

export function createUI({ mount, base, data, actions: A, hall = null, touch = matchMedia('(pointer:coarse)').matches, weapon = 'spear', still = matchMedia('(prefers-reduced-motion:reduce)').matches }) {
  const doc = mount.ownerDocument, win = doc.defaultView, undo = [], on = (t, n, f, o) => { t.addEventListener(n, f, o); undo.push(() => t.removeEventListener(n, f, o)); };
  const h = (tag, at = {}, ...k) => { const e = doc.createElement(tag); for (const a in at) { const v = at[a]; if (v == null || v === false) continue; if (a === 'on') e.addEventListener('click', v); else if (a in e && typeof v !== 'string') e[a] = v; else e.setAttribute(a, v === true ? '' : v); } e.append(...k.filter(x => x != null && x !== false)); return e; };
  const svg = (d, size = 24) => { const s = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = doc.createElementNS(s.namespaceURI, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); s.append(p); return s; };
  const ja = (t, c) => h('span', { lang: 'ja', class: c }, t), plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's'), S = { prompt: null, card: null, layer: null, target: null, x: 0, z: 0, head: 0, cam: 0, walked: 0, moved: false, visible: true, open: '' };
  const root = h('div', { class: 'ka-ui' + (touch ? ' touch' : ''), 'data-off': true }), css = h('link', { rel: 'stylesheet', href: base + 'ui.css' }), show = () => root.removeAttribute('data-off'); css.onload = css.onerror = show; doc.head.append(css);
  // a click on the interface must not keep the keyboard: the robot gets it back
  const back = () => A.focusGame?.(), act = f => e => { e.stopPropagation(); f(e); if (!S.open && S.card == null && S.visible) back(); };

  // ---- the quiet part
  const nAwake = h('b'), bar = h('i'), title = h('header', { class: 'plate title' }, ja('漢字保管庫', 't'), h('span', { class: 'e' }, 'Kanji archive'), h('span', { class: 'n' }, nAwake, h('span')), h('span', { class: 'bar', 'aria-hidden': 'true' }, bar));
  const map = h('canvas', { width: 10, height: 10, 'aria-hidden': 'true' }), mapName = h('span', { class: 'plate mn' }), mapB = h('button', { class: 'map', 'aria-label': 'Map. Open the list of floors', on: act(() => open('layers')) }, map, mapName);
  const tool = (id, name, key, f) => { const b = h('button', { class: 'tool', 'data-id': id, 'aria-label': name, title: name + ' (' + key + ')', on: act(f) }, svg(ICON[id]), h('span', {}, name), h('kbd', {}, key)); return b; };
  const bWeapon = tool('spear', 'Weapon', 'G', () => nextWeapon()), tools = h('nav', { class: 'tools', 'aria-label': 'Archive' }, tool('wall', 'All kanji', 'B', () => A.wall?.()), tool('search', 'Search', '/', () => open('search')), tool('layers', 'Floors', 'L', () => open('layers')), bWeapon, tool('help', 'Help', 'H', () => api.setHelp(S.help ? null : touch ? 'touch' : 'keys')), tool('moon', 'Moon', 'M', () => leave()));
  const pr = ja('', 'pr'), pm = h('span', { class: 'pm' }), pt = h('span', { class: 'pt' }), po = h('button', { class: 'po', on: act(() => S.prompt != null && api.read(S.prompt)) }, pr, pm, h('span', { class: 'pl' }, h('kbd', {}, 'E'), h('span', { class: 'rd' }, 'Open'), pt));
  const arrow = (d, name, f) => h('button', { class: 'ar', 'aria-label': name, on: act(f) }, svg(d > 0 ? 'M4 15L12 7L20 15' : 'M4 9L12 17L20 9', 22)), shelves = h('span', { class: 'shelves' }, arrow(1, 'Shelf above', () => A.shelf?.(1)), arrow(-1, 'Shelf below', () => A.shelf?.(-1))), prompt = h('div', { class: 'tag2', hidden: true }, po, shelves);
  const lu = h('b'), ld = h('b'), liftU = h('button', { on: act(() => A.lift?.(1)) }, svg('M4 15L12 7L20 15', 22), lu), liftD = h('button', { on: act(() => A.lift?.(-1)) }, svg('M4 9L12 17L20 9', 22), ld), lift = h('div', { class: 'plate lift', hidden: true }, h('span', { class: 'ln' }, 'Lift'), liftU, liftD);
  const sign = h('div', { class: 'sign', hidden: true, 'aria-live': 'polite' }), toast = h('div', { class: 'plate toast', hidden: true, role: 'status' }), help = h('div', { class: 'plate help', hidden: true }), mid = h('div', { class: 'mid' }, toast, lift);
  // ---- the parts that open
  const card = h('section', { class: 'card', hidden: true, tabindex: '-1', 'data-keys': true, 'aria-label': 'Kanji card' }), sheet = h('section', { class: 'sheet', hidden: true, tabindex: '-1', 'data-keys': true }), shade = h('div', { class: 'shade', hidden: true, on: () => shut() }), file = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
  root.append(prompt, help, title, sign, h('div', { class: 'corner' }, mapB), tools, mid, shade, sheet, card, file); mount.append(root);

  const leave = () => { api.setHelp(null); if (S.card != null) { api.hideCard(); A.closeCard?.(); } A.exit?.(); };
  const counts = () => { nAwake.textContent = data.awake; nAwake.nextSibling.textContent = ' of ' + data.num(data.total) + ' complete'; bar.style.width = data.awake / data.total * 100 + '%'; };
  const layerName = n => data.layers[n].id;

  // ---- weapon
  const nextWeapon = () => { const l = Object.keys(WEAPON); weapon = l[(l.indexOf(weapon) + 1) % l.length]; drawWeapon(); A.setWeapon?.(weapon); api.toast(WEAPON[weapon]); };
  const drawWeapon = () => { bWeapon.firstChild.replaceWith(svg(ICON[weapon])); bWeapon.setAttribute('aria-label', 'Weapon: ' + WEAPON[weapon]); };

  // ---- the card
  const chip = r => { const lim = /^（/.test(r), m = r.replace(/[（）]/g, '').match(/^(.*?)\((.*)\)$/); return h('span', { class: 'chip' + (lim ? ' lim' : ''), title: lim ? 'Rarely used' : null }, m ? m[1] : r.replace(/[（）]/g, ''), m && h('small', {}, m[2])); };
  const row = (en, jp, l) => l.length ? h('div', { class: 'read' }, h('dt', {}, en, ja(jp)), h('dd', { lang: 'ja' }, ...l.map(chip))) : null;
  let drawing = 0; const strokes = (box, r) => {
    const me = ++drawing; box.replaceChildren(h('span', { class: 'wait' }, 'Strokes')); data.strokes(r).then(l => {
      if (me !== drawing) return; const NS = 'http://www.w3.org/2000/svg', s = doc.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 109 109'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Stroke order of ' + r.k); const step = Math.min(.5, 7 / l.length);
      for (const c of ['ghost', 'line']) l.forEach((d, i) => { const p = doc.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('pathLength', '1'); p.setAttribute('class', c + (still ? ' still' : '')); if (c === 'line') p.style.cssText = `animation-delay:${(.25 + i * step).toFixed(2)}s;animation-duration:${(step * .9).toFixed(2)}s`; s.append(p); });
      box.replaceChildren(s, h('span', { class: 'sc' }, plural(l.length, 'stroke')), h('button', { class: 'again', 'aria-label': 'Draw the strokes again', on: () => strokes(box, r) }, svg(ICON.again, 20)));
    }).catch(() => { if (me === drawing) box.replaceChildren(h('span', { class: 'wait' }, 'The strokes could not load.')); });
  };
  function fill(r) {
    const seen = r.unlocked ? 'You unlocked it here.' : r.days < 0 ? '' : r.days === 0 ? 'Last seen today. ' : 'Last seen ' + plural(r.days, 'day') + ' ago. ', box = h('div', { class: 'cell st' }), L = data.layers[r.layer], prev = r.i > 0 && data.at(r.i - 1), next = data.at(r.i + 1);
    const words = r.words.length ? h('section', {}, h('h3', {}, 'Words'), h('ul', { class: 'words' }, ...r.words.map(w => h('li', {}, h('span', { class: 'w', lang: 'ja' }, ...[...w.w].map(c => c === r.k ? h('b', {}, c) : c)), h('span', { class: 'r', lang: 'ja' }, w.r), h('span', { class: 'm' }, w.m, !w.common && h('em', {}, ' rare')))))) : null;
    const deck = r.deckWords.length ? h('section', {}, h('h3', {}, 'In your deck'), h('ul', { class: 'words deck' }, ...r.deckWords.slice(0, 6).map(w => h('li', {}, h('span', { class: 'w', lang: 'ja' }, w.w), h('span', { class: 'm' }, w.type === 0 ? 'new' : w.type === 2 ? 'every ' + plural(w.every, 'day') : 'learning'))), r.deckWords.length > 6 && h('li', { class: 'more' }, 'and ' + (r.deckWords.length - 6) + ' more'))) : null;
    const nb = (o, c, t) => h('button', { class: 'nb ' + c, disabled: !o, 'aria-label': o ? t + ' ' + o.k : t, on: () => o && step(o.i - r.i) }, h('span', {}, t), o && ja(o.k));
    card.dataset.state = r.state; card.replaceChildren(
      h('header', {}, h('span', { class: 'no' }, r.num), h('span', { class: 'tag' }, STATE[r.state][0]), h('span', { class: 'ln' }, ja(L.jp)), r.awake && h('button', { class: 'reseal', on: () => A.seal?.(r.i) }, 'Seal again'), h('button', { class: 'x', 'aria-label': 'Close', title: 'Close (Esc)', on: () => close() }, svg(ICON.close))),
      h('div', { class: 'body', tabindex: '0' }, h('div', { class: 'hero' }, h('div', { class: 'cell kj', lang: 'ja' }, r.k), box, h('div', { class: 'mean' }, h('p', {}, r.mean), r.fr && h('p', { class: 'fr', lang: 'fr' }, r.fr))),
        S.wall && h('button', { class: 'visit', on: () => A.travel?.(r.i) }, 'Go to its coffin'), h('p', { class: 'state' }, h('b', {}, STATE[r.state][1]), ' ', seen, r.state && !r.unlocked ? 'Memory ' + r.memory + ' %.' : ''),
        h('dl', {}, row('Kun', '訓', r.kun), row('On', '音', r.on), row('Other', '他', r.other), row('Names', '名', r.names)), words, deck,
        h('p', { class: 'src' }, plural(r.strokeCount, 'stroke') + (r.freq ? ', number ' + data.num(r.freq) + ' in newspapers' : '') + (r.grade === 'secondary' ? ', learned in secondary school' : r.grade ? ', school year ' + r.grade : '') + '. Words from JMdict and KANJIDIC2 (EDRDG), strokes from KanjiVG.')),
      h('footer', {}, nb(prev, 'p', 'Previous'), nb(next, 'n', 'Next')));
    strokes(box, r);
  }
  const step = d => { const i = S.card + d; if (i < 0 || i >= data.total) return; api.showCard(i); A.goTo?.(i); };
  const close = () => { if (S.card == null) return; api.hideCard(); A.closeCard?.(); back(); };

  // ---- search and layers share one place
  function open(what) {
    if (S.open === what) return shut(); if (S.card != null) { api.hideCard(); A.closeCard?.(); } api.setHelp(null); S.open = what; root.dataset.open = what; shade.hidden = sheet.hidden = false; sheet.className = 'sheet ' + what; sheet.setAttribute('aria-label', what === 'search' ? 'Search' : 'Floors'); what === 'search' ? searchPanel() : layerPanel();
  }
  function shut() { if (!S.open) return; S.open = ''; delete root.dataset.open; shade.hidden = sheet.hidden = true; sheet.replaceChildren(); back(); }
  const head = (jp, en) => h('header', {}, h('h2', {}, ja(jp), h('span', {}, en)), h('button', { class: 'x', 'aria-label': 'Close', title: 'Close (Esc)', on: shut }, svg(ICON.close)));
  const go = i => { shut(); api.setTarget(i); A.goTo?.(i); };
  let lastQ = ''; function searchPanel() {
    const list = h('div', { class: 'hits', role: 'listbox', id: 'ka-hits', 'aria-label': 'Kanji found' }), n = h('p', { class: 'found', role: 'status' }), q = h('input', { type: 'text', value: lastQ, placeholder: 'Kanji, reading or meaning', 'aria-label': 'Search all kanji', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'go', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'ka-hits' }); let hits = [], at = 0; q.value = lastQ;
    const mark = k => { if (!hits.length) return; at = Math.max(0, Math.min(hits.length - 1, k)); [...list.children].forEach((e, i) => e.setAttribute('aria-selected', i === at)); q.setAttribute('aria-activedescendant', 'ka-h' + at); list.children[at].scrollIntoView({ block: 'nearest' }); };
    const find = () => {
      lastQ = q.value; hits = data.search(q.value); at = 0; n.textContent = q.value.trim() ? hits.length ? plural(hits.length, 'kanji').replace('kanjis', 'kanji') + (hits.length >= 120 ? ' or more' : '') : 'Nothing found. Try another reading or a shorter word.' : ''; list.scrollTop = 0;
      if (!q.value.trim()) { list.removeAttribute('role'); list.replaceChildren(h('p', { class: 'eg' }, 'Try one of these'), h('div', { class: 'egs' }, ...['魂', 'みず', 'gakkou', 'water', 'étoile'].map(t => h('button', { on: () => { q.value = t; find(); q.focus(); } }, t)))); return; } list.setAttribute('role', 'listbox');
      list.replaceChildren(...hits.map(({ r, why }, i) => h('div', { class: 'hit', role: 'option', id: 'ka-h' + i, 'data-state': String(r.state), 'aria-selected': String(i === 0), on: () => go(r.i) }, h('span', { class: 'k', lang: 'ja' }, r.k), h('span', { class: 'm' }, h('b', {}, r.mean), h('span', { lang: 'ja' }, [...r.kun.slice(0, 2), ...r.on.slice(0, 2)].join('、')), why.startsWith('in ') && h('em', {}, why)), h('span', { class: 's' }, h('b', {}, layerName(r.layer)), STATE[r.state][0]))));
    };
    q.addEventListener('input', find); q.addEventListener('keydown', e => { if (e.isComposing) return; const d = { ArrowDown: 1, ArrowUp: -1, PageDown: 6, PageUp: -6 }[e.key]; if (d) { e.preventDefault(); mark(at + d); } else if (e.key === 'Enter' && hits[at]) { e.preventDefault(); go(hits[at].r.i); } });
    sheet.replaceChildren(head('検索', 'Search'), q, n, list); find(); q.focus({ preventScroll: true }); q.select();
  }
  function layerPanel() {
    const D = data.deck, rows = data.layers.map(l => h('button', { class: 'layer' + (S.layer === l.n ? ' here' : ''), on: () => { shut(); A.layer?.(l.n); } }, h('b', {}, l.id), h('span', { class: 'l2' }, ja(l.jp), S.layer === l.n && h('em', {}, 'You are here'), h('span', { class: 'bar' }, (() => { const i = h('i'); i.style.width = l.awake / l.total * 100 + '%'; return i; })())), h('span', { class: 'c' }, h('b', {}, String(l.awake)), ' of ' + data.num(l.total))));
    sheet.replaceChildren(head('五層', 'Floors'), h('p', { class: 'lead' }, 'Tap a floor and Karatto is there at once. The numbers show how many kanji are complete.'), h('div', { class: 'layers' }, ...rows), h('div', { class: 'deck' }, h('p', {}, h('b', {}, 'Progress: '), ja(D.name), D.date ? ', ' + new Date(D.date + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : ''), h('div', {}, h('button', { on: () => file.click() }, 'Load deck'), h('button', { on: () => { D.own ? data.sample() : data.ownDeck(); fresh(D.own ? 'Sample progress, not yours' : 'Your own progress'); } }, D.own ? 'Sample' : 'My progress')))); (sheet.querySelector('.here') || sheet.querySelector('.layer')).focus({ preventScroll: true });
  }
  const fresh = t => { counts(); dots = null; still2 = ''; if (S.open === 'layers') layerPanel(); if (S.card != null) fill(data.at(S.card)); if (S.prompt != null) api.setPrompt(S.prompt); api.toast(t); A.deck?.(data); };
  const take = f => f.text().then(t => { let j; try { j = JSON.parse(t); } catch { throw new Error('That file is not a deck snapshot (kanji-state.json from the Anki add-on).'); } const kept = data.setDeck(j); fresh(`${data.deck.name}: ${data.awake} kanji complete` + (kept ? '' : '. This browser will forget it after a reload')); }).catch(e => api.toast(e.message));
  file.onchange = () => { const f = file.files[0]; file.value = ''; if (f) take(f); }; on(win, 'dragover', e => { if (S.visible && [...(e.dataTransfer?.types || [])].includes('Files')) e.preventDefault(); }); on(win, 'drop', e => { const f = S.visible && e.dataTransfer?.files?.[0]; if (f) { e.preventDefault(); take(f); } });

  // ---- the round map. It turns with the camera: up is where we look
  let P = null, dots = null, still2 = '', due = 0; const RANGE = 27;                                     // metres from the middle to the edge
  function layerOf() {                                                                                    // the plan with one dot for each kanji that is awake, drawn once
    const m = P.minimap || {}, segs = m.segments || m.lines || [], R = m.radius || 60, px = Math.min(8, 1400 / (R * 2)), c = doc.createElement('canvas'); c.width = c.height = Math.ceil((R * 2 + 4) * px); const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.scale(px, px);
    if (segs.length) { g.strokeStyle = '#5E6264'; g.lineWidth = 1.5; g.beginPath(); for (const s of segs) { const [a, b, d, e] = Array.isArray(s) ? s : [s.x1, s.z1, s.x2, s.z2]; g.moveTo(a, b); g.lineTo(d, e); } g.stroke(); g.lineWidth = .8; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); if (P.plan) { g.fillStyle = '#8D9092'; g.beginPath(); g.arc(0, 0, 4.2, 0, 7); g.fill(); } } else { const k = m.canvas || (m.getContext && m); if (k) { const q = m.scale || k.width / (R * 2); g.drawImage(k, -(m.cx ?? k.width / 2) / q, -(m.cy ?? k.height / 2) / q, k.width / q, k.height / q); } }
    g.fillStyle = '#DBA511'; data.layers.forEach((l, n) => l.list.forEach((r, j) => { const s = P.slots?.[n]?.[j]; if (s && r.awake) { g.beginPath(); g.arc(s.x, s.z, .8, 0, 7); g.fill(); } })); return dots = { c, px };
  }
  function drawMap(now) {
    if (!P || !S.visible || now < due) return; const key = [S.x.toFixed(1), S.z.toFixed(1), S.head.toFixed(2), S.cam.toFixed(2), S.target, S.layer, map.clientWidth].join(); if (key === still2) return; still2 = key; due = now + 40; const d = dots || layerOf(), w = map.clientWidth, dpr = Math.min(2, win.devicePixelRatio || 1); if (w < 60) { still2 = ''; return; } if (map.width !== Math.round(w * dpr)) map.width = map.height = Math.round(w * dpr);
    const g = map.getContext('2d'), k = w / 2 / RANGE, to = (x, z) => { x -= S.x; z -= S.z; const s = Math.sin(S.cam), c = Math.cos(S.cam); return [w / 2 + (-x * c + z * s) * k, w / 2 - (x * s + z * c) * k]; };
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, w); g.save(); g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 1.5, 0, 7); g.clip(); g.fillStyle = '#16171A'; g.fillRect(0, 0, w, w);
    g.save(); g.translate(w / 2, w / 2); g.scale(k, k); g.rotate(S.cam + Math.PI); g.translate(-S.x, -S.z); g.scale(1 / d.px, 1 / d.px); g.drawImage(d.c, -d.c.width / 2, -d.c.height / 2); g.restore();
    const pin = (x, z, f) => { let [a, b] = to(x, z); const r = Math.hypot(a - w / 2, b - w / 2), m = w / 2 - 13; if (r > m) { a = w / 2 + (a - w / 2) * m / r; b = w / 2 + (b - w / 2) * m / r; } f(a, b, r > m); };
    g.font = '800 13px "KA A",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const near = (P.layers || []).map((l, n) => ({ l, n, d: Math.hypot(l.x - S.x, l.z - S.z) - (n === S.layer ? 1e4 : 0) })).sort((a, b) => a.d - b.d), used = [];
    for (const { l, n } of near) pin(l.x, l.z, (a, b) => { if (Math.hypot(a - w / 2, b - w / 2) < 22 || used.some(u => Math.abs(u[0] - a) < 28 && Math.abs(u[1] - b) < 19)) return; used.push([a, b]); g.fillStyle = '#16171A'; g.fillRect(a - 12, b - 8, 24, 16); g.fillStyle = n === S.layer ? '#DBA511' : '#E9EAE7'; g.fillText(data.layers[n].id, a, b + 1); });
    if (S.target != null) { const r = data.at(S.target), s = P.slots?.[r.layer]?.[r.n]; if (s) pin(s.x, s.z, (a, b) => { g.strokeStyle = '#DBA511'; g.lineWidth = 3; g.beginPath(); g.arc(a, b, 6.5, 0, 7); g.stroke(); }); }
    g.translate(w / 2, w / 2); g.rotate(S.cam - S.head); g.fillStyle = '#DBA511'; g.strokeStyle = '#16171A'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 7); g.lineTo(0, 3.5); g.lineTo(-7, 7); g.closePath(); g.stroke(); g.fill(); g.restore();
    g.strokeStyle = '#0B0B0C'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 1.5, 0, 7); g.stroke();
  }

  // ---- help
  const kb = (...k) => h('span', { class: 'keys' }, ...k.map(t => h('kbd', {}, t)));
  const helps = { keys: () => [h('div', {}, mouse(), h('p', {}, h('b', {}, 'Walk'), 'Hold the mouse button,', h('br'), 'Karatto follows the pointer')), h('div', {}, wheelIcon(), h('p', {}, h('b', {}, 'Shelf'), 'Mouse wheel', h('br'), 'On the lift: next floor')), h('div', {}, h('span', { class: 'dot', lang: 'ja' }, '魂'), h('p', {}, h('b', {}, 'Open'), 'Point at a coffin', h('br'), 'and click it'))],
    touch: () => [h('div', {}, thumb('l'), h('p', {}, h('b', {}, 'Run'), 'Hold and pull to a side')), h('div', {}, thumb('r'), h('p', {}, h('b', {}, 'Shelf and lift'), 'Swipe up or down')), h('div', {}, h('span', { class: 'dot', lang: 'ja' }, '魂'), h('p', {}, h('b', {}, 'Open'), 'Tap a coffin'))] };
  const shape = (p, w, ht) => { const s = svg('', 24); s.setAttribute('viewBox', `0 0 ${w} ${ht}`); s.setAttribute('width', w); s.setAttribute('height', ht); s.innerHTML = p; return s; }, mouse = () => shape('<rect x="16" y="2" width="32" height="50" rx="16"/><path d="M32 2v20M4 27l-3 3l3 3M60 27l3 3l-3 3"/>', 64, 56), wheelIcon = () => shape('<rect x="16" y="2" width="32" height="50" rx="16"/><rect class="f" x="29" y="10" width="6" height="12" rx="3"/><path d="M56 14l4-5l4 5M56 40l4 5l4-5M60 9v36"/>', 66, 56), thumb = s => shape(s === 'l' ? '<rect x="2" y="2" width="68" height="44"/><circle class="f" cx="36" cy="24" r="9"/><path d="M20 24H8M12 19l-5 5l5 5M52 24h12M60 19l5 5l-5 5"/>' : '<rect x="2" y="2" width="68" height="44"/><circle class="f" cx="36" cy="24" r="8"/><path d="M36 13V6M32 9l4-4l4 4M36 35v7M32 39l4 4l4-4"/>', 72, 48);

  // ---- keys. Letters of the interface work while the game has the keyboard; typing in the search field never reaches the game
  on(root, 'keydown', e => { if (e.target.tagName === 'INPUT' && e.key !== 'Escape') e.stopPropagation(); });
  on(win, 'keydown', e => {
    if (!S.visible || e.defaultPrevented && !/^Arrow/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey || e.repeat && !/^Arrow/.test(e.key) || e.isComposing) return; const field = e.target.tagName === 'INPUT', k = e.key.length === 1 ? e.key.toLowerCase() : e.key, stop = f => { e.preventDefault(); f(); };
    if (k === 'Escape') { if (S.open) stop(shut); else if (S.card != null) stop(close); else if (S.help) { api.setHelp(null); S.moved = true; } return; } if (field) return; if (k === '/') return stop(() => S.open !== 'search' && open('search')); if (k === 'l') return stop(() => open('layers')); if (S.open) return;
    if (S.card != null) { if (k === 'ArrowRight' || k === ']') return stop(() => step(1)); if (k === 'ArrowLeft' || k === '[') return stop(() => step(-1)); if (k === 'e') return stop(close); if (/^Key[AD]$/.test(e.code)) return close(); }
    else if (k === 'e' && S.prompt != null) return stop(() => api.read(S.prompt)); if (k === 'm') return stop(leave); if (S.wall) return; if (k === 'b') return stop(() => A.wall?.()); if (k === 'h') stop(() => { api.setHelp(S.help ? null : touch ? 'touch' : 'keys'); }); else if (k === 'g') stop(nextWeapon);
  });

  let tSign = 0, tToast = 0; const api = {
    el: root, get busy() { return !!S.open || S.card != null; }, get card() { return S.card; }, get weapon() { return weapon; }, read(i) { A.openCard ? A.openCard(i) : api.showCard(i); },
    setPrompt(i, shelfN = 1, shelf = 0) { S.prompt = i ?? null; const r = i == null ? null : data.at(i), hide = !r || S.wall || S.card != null || !!S.open; if (prompt.hidden !== hide) prompt.hidden = hide; if (!r) return; const key = i + '.' + r.state + '.' + shelfN; if (prompt.dataset.i === key) return; prompt.dataset.i = key; prompt.dataset.state = r.state; pr.textContent = [...r.kun.slice(0, 2), ...r.on.slice(0, 2)].slice(0, 3).join('、').replace(/[（）]/g, ''); pm.textContent = r.mean.split(', ').slice(0, 2).join(', '); pt.textContent = STATE[r.state][0]; shelves.hidden = shelfN < 2; shelves.children[0].disabled = shelf >= shelfN - 1; shelves.children[1].disabled = shelf <= 0; po.setAttribute('aria-label', 'Open ' + r.k + ', ' + r.mean); },
    hitPrompt(x, y) { if (prompt.hidden) return false; const r = prompt.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; },
    placePrompt(x, y) { prompt.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translateX(-50%)`; },
    search() { open('search'); },
    setWall(v) { S.wall = !!v; },
    setLift(o) { const k = o ? (o.up || '') + '/' + (o.down || '') : ''; if (S.lift === k) return; S.lift = k; lift.hidden = !o; if (!o) return; liftU.hidden = !o.up; liftD.hidden = !o.down; lu.textContent = o.up || ''; ld.textContent = o.down || ''; },
    showCard(i) { if (S.card === i) return; if (S.open) { S.open = ''; delete root.dataset.open; shade.hidden = sheet.hidden = true; } const first = S.card == null; S.card = i; if (S.target === i) S.target = null; toast.hidden = true; fill(data.at(i)); card.hidden = false; root.dataset.card = ''; prompt.hidden = true; if (first) { help.hidden = true; card.focus({ preventScroll: true }); } else if (!card.contains(doc.activeElement)) card.focus({ preventScroll: true }); },
    hideCard() { if (S.card == null) return; S.card = null; drawing++; card.hidden = true; card.replaceChildren(); delete root.dataset.card; help.hidden = !S.help; api.setPrompt(S.prompt); still2 = ''; },
    setLayer(n) { n = n ?? null; if (S.layer === n) return; S.layer = n; mapName.textContent = n == null ? '' : ''; if (n != null) mapName.append(h('b', {}, layerName(n)), ' ', ja(data.layers[n].jp)); clearTimeout(tSign); if (n == null) { sign.hidden = true; return; } const l = data.layers[n]; sign.replaceChildren(h('b', {}, l.id), h('span', {}, ja(l.jp), h('span', {}, l.awake + ' of ' + data.num(l.total) + ' complete'))); sign.hidden = false; sign.classList.remove('in'); void sign.offsetWidth; sign.classList.add('in'); tSign = setTimeout(() => { sign.hidden = true; }, 3200); },
    setHall(p) { P = p; dots = null; still2 = ''; }, setTarget(i) { S.target = i ?? null; },
    setPlayer(x, z, head, cam = head) { if (S.seen && !S.moved) { S.walked += Math.min(1, Math.hypot(x - S.x, z - S.z)); if (S.walked > 3) api.moved(); } S.seen = true; S.x = x; S.z = z; S.head = head; S.cam = cam; drawMap(performance.now()); },
    setHelp(m) { S.help = m || null; if (!m) { help.hidden = true; return; } help.dataset.mode = m; help.replaceChildren(...helps[m](), h('button', { class: 'x', 'aria-label': 'Close help', on: act(() => { S.moved = true; api.setHelp(null); }) }, svg(ICON.close, 20))); help.hidden = S.card != null; if (S.moved) return; },
    moved() { if (!S.moved) { S.moved = true; api.setHelp(null); } },
    toast(t) { toast.textContent = t; toast.hidden = !t; clearTimeout(tToast); tToast = setTimeout(() => { toast.hidden = true; }, 2600 + String(t).length * 30); },
    setVisible(v) { S.visible = !!v; root.hidden = !v; if (v) still2 = ''; }, refresh: () => fresh(''), dispose() { undo.forEach(f => f()); clearTimeout(tSign); clearTimeout(tToast); root.remove(); css.remove(); },
  };
  counts(); drawWeapon(); if (hall) api.setHall(hall); api.setHelp(touch ? 'touch' : 'keys'); return api;
}
