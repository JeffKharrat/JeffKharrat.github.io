/* Kanji Archive: the daily study pick, shared by study-card.html (the picture) and .github/kanji-archive/report.js (the Discord post).
   It reads only what the Anki add-on already exports (kanji-state.json: word, card type, interval, lapses, last review, best interval)
   and the archive's kanji list (kanji.json: readings, meanings, example words). Nothing here writes anywhere.

   Weak kanji first: for each kanji, every card of a word that uses it adds
     2 per lapse (times forgotten) · 3 if the card is relearning now · 1.5 if it is still in learning
     + how overdue it is (in intervals, at most 3) + how far its interval fell from its best one (0 to 1)
   and the sum is divided by √(number of words), so one badly forgotten word counts more than many fine ones.
   Tarnished capsules get +2. Each 12-hour report's pick is drawn from the 15 weakest, weighted by weakness, with the
   half-day as the seed, and skips what the two reports before would have shown, so the same kanji doesn't come back within a day. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(require('./anki-states.js'));
  else root.KanjiStudy = make(root.KanjiArchiveStates);
})(typeof self !== 'undefined' ? self : this, function (S) {
  'use strict';
  const DAY = 86400000, JST = 9 * 3600000;

  // every jōyō capsule's state, the way the archive shows it: Anki first, then kanji unlocked in the purge drill count as known
  function pods(db, snap, save, when) {
    const live = S.valid(snap) ? S.compute(snap, when) : {}, ul = (save && save.unlocked) || {};
    return db.map(r => { const L = live[r[0]], s0 = L ? L.s : 0, own = !!ul[r[0]] && s0 === 0;
      const over = L ? Math.max(0, ...L.w.filter(w => w[2] === 2).map(w => w[3])) : 0;
      return { k: r[0], wi: r[1], en: (r[4] || '').split(',')[0].trim(), s: own ? 2 : s0, own, d: L ? L.d : -1, over }; });
  }
  const count = P => [0, 1, 2, 3].map(s => P.filter(p => p.s === s).length);

  // word → [reading, meaning] from the example words of every kanji in kanji.json
  function dictionary(db) {
    const m = new Map();
    for (const r of db) for (const e of r[9] || []) if (!m.has(e[0])) m.set(e[0], [e[1], e[2]]);
    return m;
  }

  function rank(db, snap, save, when) {
    if (!S.valid(snap)) return [];
    const row = new Map(db.map(r => [r[0], r])), by = new Map(), now = when / 1000;
    for (const c of snap.cards) {
      const [e, type, iv, lapses, last, best] = c;
      if (type === 0) continue;   // new cards say nothing about memory yet
      const over = last && iv > 0 ? Math.max(0, (now - last) / 86400 - iv) / iv : 0;
      const w = 2 * lapses + (type === 3 ? 3 : 0) + (type === 1 ? 1.5 : 0) + Math.min(over, 3) + (best > 0 ? Math.max(0, 1 - iv / best) : 0);
      for (const ch of new Set(Array.from(String(e)))) if (row.has(ch)) {
        if (!by.has(ch)) by.set(ch, []);
        by.get(ch).push({ e: String(e), type, iv, lapses, best, w, over });
      }
    }
    const st = new Map(pods(db, snap, save, when).map(p => [p.k, p.s]));
    return [...by].map(([k, ws]) => {
      const score = ws.reduce((a, x) => a + x.w, 0) / Math.sqrt(ws.length) + (st.get(k) === 3 ? 2 : 0);
      return { k, row: row.get(k), state: st.get(k) || 0, score, lapses: ws.reduce((a, x) => a + x.lapses, 0),
        words: ws.sort((a, b) => b.lapses - a.lapses || b.w - a.w) };
    }).filter(x => x.score > 0.5).sort((a, b) => b.score - a.score);
  }

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function draw(pool, n, seed, skip) {
    const r = rng(seed * 2654435761), left = pool.filter(x => !skip.has(x.k)), out = [];
    while (out.length < n && left.length) {
      const tot = left.reduce((a, x) => a + x.score ** 1.5, 0); let t = r() * tot, i = 0;
      while (i < left.length - 1 && (t -= left[i].score ** 1.5) > 0) i++;
      out.push(left.splice(i, 1)[0]);
    }
    return out;
  }
  const dayOf = when => Math.floor((when + JST) / DAY);
  const HALF = DAY / 2, slotOf = when => Math.floor((when + JST) / HALF);   // 00:00–11:59 and 12:00–23:59 Tokyo time

  // this half-day's kanji: the main one first, then `n - 1` more for "next up"
  function pick(db, snap, save, when, n = 3, poolSize = 15) {
    const R = rank(db, snap, save, when), pool = R.slice(0, Math.max(poolSize, n)), d = slotOf(when);
    // replay the last few reports in order, each skipping the main kanji of the two before it, so we know what they showed
    const shown = [], skipOf = () => { const sk = new Set(shown.slice(-2)); return pool.length - sk.size < n ? new Set() : sk; };
    for (let s = d - 8; s < d; s++) { const p = draw(pool, 1, s, skipOf())[0]; shown.push(p ? p.k : null); }
    const out = draw(pool, n, d, skipOf());
    return { picks: out.map(x => Object.assign({ rank: R.indexOf(x) + 1 }, x)), weak: R.length };
  }

  return { pods, count, dictionary, rank, pick, dayOf, slotOf, DAY };
});
