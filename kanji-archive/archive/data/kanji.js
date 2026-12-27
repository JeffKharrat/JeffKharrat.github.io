// The 2,136 kanji, what Jeff knows of them, and how to find one. No page in here.
//   kanji.json          one row per kanji: readings, meanings, words (KANJIDIC2 / JMdict)
//   kanji-state.json    the snapshot of the Anki deck that the add-on writes ("kanji-archive-anki/1")
//   unlocked.json       kanji that were unlocked in the archive itself ("kanji-archive-save/1"); they count as awake
//   strokes/sNN.json    stroke order (KanjiVG), sixteen files by row number
export const LAYERS = [['N5', '第五層'], ['N4', '第四層'], ['N3', '第三層'], ['N2', '第二層'], ['N1', '第一層']];
export const DORMANT = 0, LEARNING = 1, AWAKE = 2, FADING = 3;
const DAY = 864e5, AWAKE2 = 10, AWAKE1 = 21, OVERDUE = 7, KEY = 'ka.anki.v1';    // awake: 2 words at 10 days or more, or 1 word at 21; fading: 7 days late, or lapsed
const isKanji = c => /[㐀-䶿一-鿿豈-﫿]/.test(c), json = async u => { const r = await fetch(u); if (!r.ok) throw new Error('Could not load ' + u.split('/').pop() + ' (' + r.status + ')'); return r.json(); };
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, set(v) { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); return true; } catch { return false; } } };
export const isDeck = s => !!s && typeof s === 'object' && /^kanji-archive-anki\/1$/.test(s.format || '') && Array.isArray(s.cards);
// FSRS forgetting curve: with S = interval, recall is 90 % on the due date
const recall = (t, S) => Math.pow(1 + 19 / 81 * Math.max(0, t) / Math.max(S, .5), -.5);

// the state of every kanji in a deck, at the moment `now`. A card = [word, type (0 new, 1 learning, 2 review, 3 relearning), interval, lapses, last review in s, longest interval]
export function states(deck, now) {
  const by = {}, out = {}; for (const c of deck.cards) for (const ch of new Set(c[0])) if (isKanji(ch)) (by[ch] ||= []).push(c);
  for (const k in by) {
    let studied = 0, newest = -1, sum = 0, nowN = 0, nowLong = 0, wasN = 0, wasLong = 0, stale = 0; const words = [];
    for (const [expr, type, ivl, lapses, last, maxIvl] of by[k]) {
      const since = last ? Math.floor((now - last * 1000) / DAY) : -1, over = type === 2 && last ? since - ivl : 0; words.push({ w: expr, every: type === 2 ? ivl : 0, type, over, lapses });
      if (type === 0 || !last) continue; studied++; if (newest < 0 || since < newest) newest = since; sum += recall(since, type === 2 ? ivl : 1);
      if (maxIvl >= AWAKE2) { wasN++; if (maxIvl >= AWAKE1) wasLong++; } if (type === 2 && ivl >= AWAKE2) { if (over >= OVERDUE) stale++; else { nowN++; if (ivl >= AWAKE1) nowLong++; } }
    }
    const was = wasN >= 2 || wasLong >= 1, awake = nowN >= 2 || nowLong >= 1; words.sort((a, b) => b.every - a.every);
    out[k] = { state: was && (!awake || stale) ? FADING : awake ? AWAKE : studied ? LEARNING : DORMANT, days: newest, memory: studied ? Math.round(sum / studied * 100) : 0, words };
  }
  return out;
}

// ---- search: kanji, kana, romaji, English or French
const fold = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe'), toHira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
const RK = {}; { const row = (cs, kana, v = 'aiueo') => cs.split(',').forEach(c => [...v].forEach((x, i) => { const s = kana.split(' ')[i]; if (s !== '_') RK[c + x] ??= s; }));
  row('', 'あ い う え お'); row('k', 'か き く け こ'); row('s', 'さ し す せ そ'); row('t', 'た ち つ て と'); row('n', 'な に ぬ ね の'); row('h', 'は ひ ふ へ ほ'); row('m', 'ま み む め も'); row('y', 'や _ ゆ _ よ'); row('r', 'ら り る れ ろ'); row('w', 'わ _ _ _ を'); row('g', 'が ぎ ぐ げ ご'); row('z', 'ざ じ ず ぜ ぞ'); row('d', 'だ ぢ づ で ど'); row('b', 'ば び ぶ べ ぼ'); row('p', 'ぱ ぴ ぷ ぺ ぽ'); row('x', 'ぁ ぃ ぅ ぇ ぉ');
  for (const [c, k] of Object.entries({ ky: 'き', sh: 'し', sy: 'し', ch: 'ち', ty: 'ち', ny: 'に', hy: 'ひ', my: 'み', ry: 'り', gy: 'ぎ', j: 'じ', jy: 'じ', zy: 'じ', by: 'び', py: 'ぴ', dy: 'ぢ' })) row(c, `${k}ゃ _ ${k}ゅ _ ${k}ょ`);
  Object.assign(RK, { shi: 'し', chi: 'ち', tsu: 'つ', fu: 'ふ', ji: 'じ', xtu: 'っ', xtsu: 'っ', ltu: 'っ', xya: 'ゃ', xyu: 'ゅ', xyo: 'ょ', "n'": 'ん', '-': 'ー' }); }
export function romaji(s) {
  let o = '', i = 0; while (i < s.length) {
    if (s[i] === 'n' && (s[i + 1] === undefined || !"aiueoyn'".includes(s[i + 1]))) { o += 'ん'; i++; continue; } if (s[i] === 'n' && s[i + 1] === 'n') { o += 'ん'; i += 2; continue; }
    if (s[i] === s[i + 1] && /[bcdfghjkmpqrstvwxyz]/.test(s[i]) || s[i] === 't' && s[i + 1] === 'c') { o += 'っ'; i++; continue; }
    let hit = 0; for (let l = 4; l >= 1; l--) { const k = s.length - i >= l && RK[s.substr(i, l)]; if (k) { o += k; i += l; hit = 1; break; } } if (!hit) return null;
  } return o;
}

export async function loadData(base) {
  // on the portfolio site the files are the ones the Anki add-on and the drill keep next to the page (window.KA_DATA), the state fetched fresh on each visit
  const site = globalThis.KA_DATA ? new URL(globalThis.KA_DATA, location.href).href : null, at = f => site ? site + (f === 'unlocked.json' ? 'errata-save.json' : f) + (f === 'kanji-state.json' || f === 'unlocked.json' ? '?t=' + Math.floor(Date.now() / 6e4) : '') : base + 'data/' + f, [rows, own, save] = await Promise.all([json(at('kanji.json')), json(at('kanji-state.json')).catch(e => { console.warn(e.message); return null; }), json(at('unlocked.json')).catch(() => null)]);
  const parts = s => (s || '').split('、').filter(Boolean), num = new Intl.NumberFormat('en');
  // the order of the archive: layer N5 first, and in each layer the most used kanji first
  const all = rows.map((r, src) => ({ i: 0, k: r[0], layer: r[1], src, freq: r[8] || 0, on: parts(r[2]), kun: parts(r[3]), other: parts(r[13]), names: parts(r[14]), mean: r[4] || '', fr: r[5] || '', strokeCount: r[6], grade: r[7], words: (r[9] || []).map(e => ({ w: e[0], r: e[1], m: e[2], common: !!e[3] })), state: 0, days: -1, memory: 0, deckWords: [], unlocked: false }));
  const layers = LAYERS.map(([id, jp], n) => ({ n, id, jp, list: all.filter(r => r.layer === n).sort((a, b) => (a.freq || 9999) - (b.freq || 9999) || a.src - b.src), awake: 0, total: 0 }));
  const list = layers.flatMap(l => { l.total = l.list.length; l.list.forEach((r, j) => { r.n = j; r.num = l.id + '-' + String(j + 1).padStart(4, '0'); }); return l.list; }); list.forEach((r, i) => { r.i = i; }); const by = new Map(list.map(r => [r.k, r]));
  const D = { list, layers, total: list.length, awake: 0, deck: null, num: n => num.format(n), get: k => by.get(k), at: i => list[i] };
  // a deck is read as it was on the day it was written, so the same file always gives the same numbers
  function apply(deck, name, unlocked) {
    const st = deck ? states(deck, Date.parse(deck.exported) || Date.now()) : {}; D.deck = { name, date: (deck?.exported || '').slice(0, 10), cards: deck?.cards.length || 0, own: !!unlocked };
    for (const r of list) { const s = st[r.k]; r.state = s?.state ?? 0; r.days = s?.days ?? -1; r.memory = s?.memory ?? 0; r.deckWords = s?.words || []; r.unlocked = !r.state && !!unlocked && k0(unlocked, r.k); if (r.unlocked) { r.state = AWAKE; r.memory = 100; } r.awake = r.state === AWAKE; r.type = r.awake ? 'bag' : 'kan'; }
    D.awake = 0; for (const l of layers) { l.awake = l.list.filter(r => r.awake).length; D.awake += l.awake; }
  }
  const k0 = (u, k) => Object.prototype.hasOwnProperty.call(u, k), mine = () => apply(own, own?.deck || 'No deck', save?.unlocked || {});
  D.setDeck = deck => { if (!isDeck(deck)) throw new Error('That file is not a deck snapshot (kanji-state.json from the Anki add-on).'); apply(deck, deck.deck || 'Deck', save?.unlocked || {}); return store.set(deck); };      // true = this browser will remember it
  D.ownDeck = () => { store.set(null); mine(); };
  // made up progress, only to see the archive with more light in it
  D.sample = () => { let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647; apply(null, 'Sample, not real progress'); for (const r of list) { const u = rnd(); r.state = u < [.9, .72, .45, .25, .1][r.layer] ? AWAKE : u < .88 ? LEARNING : DORMANT; r.awake = r.state === AWAKE; r.type = r.awake ? 'bag' : 'kan'; r.memory = r.state ? 60 + Math.floor(rnd() * 40) : 0; r.days = r.state ? Math.floor(rnd() * 20) : -1; } D.awake = 0; for (const l of layers) { l.awake = l.list.filter(r => r.awake).length; D.awake += l.awake; } };
  const kept = store.get(); if (isDeck(kept) && Date.parse(kept.exported) > (Date.parse(own?.exported) || 0)) apply(kept, kept.deck, save?.unlocked || {}); else mine();

  let index = null; const reading = r => { const o = [], add = (l, kind) => l.forEach(x => { x = x.replace(/[（）]/g, ''); const h = toHira(x.replace(/[-.]/g, '')), m = h.match(/^(.*?)\((.*)\)$/); o.push({ kind, show: x, full: m ? m[1] + m[2] : h, stem: m ? m[1] : h }); }); add(r.on, 'on'); add(r.kun, 'kun'); add(r.other, 'other'); return o; };
  D.search = raw => {
    const q = raw.trim(); if (!q) return []; index ||= list.map(r => ({ r, rd: reading(r), gl: [r.mean, r.fr].flatMap(s => s.split(/[,;]/).map(g => g.trim()).filter(Boolean).map(g => ({ show: g, f: fold(g) }))) }));
    if (/[㐀-鿿豈-﫿]/.test(q)) { const seen = new Set, out = []; for (const c of q) if (by.has(c) && !seen.has(c)) { seen.add(c); out.push({ r: by.get(c), why: 'kanji', s: 1000 }); } if ([...q].length > 1) for (const r of list) if (!seen.has(r.k) && r.words.some(e => e.w.includes(q))) { seen.add(r.k); out.push({ r, why: 'in ' + q, s: 10 }); } return out; }
    const f = fold(q), kana = /^[぀-ヿー]+$/.test(q) ? toHira(q) : /^[a-z'\- ]+$/.test(f) ? romaji(f.replace(/\s+/g, '')) : null, re = new RegExp('(^|[^a-z0-9])' + f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), out = [];
    for (const e of index) { let best = 0, why = ''; if (kana) for (const x of e.rd) { const s = (x.full === kana ? 100 : x.stem === kana ? 92 : x.full.startsWith(kana) ? 46 : 0) - (x.kind === 'other' ? 30 : 0); if (s > best) { best = s; why = x.kind + ' ' + x.show; } } if (kana && best < 44) { const w = e.r.words.find(w => toHira(w.r) === kana); if (w) { best = 44; why = 'in ' + w.w; } } if (f.length > 1 || !kana) for (const g of e.gl) { const s = g.f === f ? 120 : g.f.startsWith(f) ? 72 : re.test(g.f) ? 40 : 0; if (s > best) { best = s; why = g.show; } } if (best) out.push({ r: e.r, why, s: best }); }
    return out.sort((a, b) => b.s - a.s || (a.r.freq || 9999) - (b.r.freq || 9999)).slice(0, 120);
  };
  const files = {}; D.strokes = r => { const n = r.src % 16; return (files[n] ||= json(at(`strokes/s${String(n).padStart(2, '0')}.json`)).catch(e => { delete files[n]; throw e; })).then(f => f[r.k] || []); };
  return D;
}
