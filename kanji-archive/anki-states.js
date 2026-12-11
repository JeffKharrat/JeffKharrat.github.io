/* Kanji Archive: capsule states from an Anki snapshot (kanji-state.json written by the Kanji Archive add-on).
   One copy of the rules, used by the archive page (window.KanjiArchiveStates) and by the Discord report that runs
   on GitHub (require). States are computed against a given time, so a snapshot stays accurate as days pass.
   s: 0 dormant (never met) · 1 stasis (learning) · 2 awake (mastered) · 3 tarnished (mastered, left untended) */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KanjiArchiveStates = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const DAY = 864e5;
const AWAKE2 = 10, AWAKE1 = 21, OVERDUE = 7;      // awake: 2+ words at 10+ d, or 1 word at 21+ d; tarnished: 7+ d overdue or lapsed
const isKanji = c => /[㐀-䶿一-鿿豈-﫿]/.test(c);
// FSRS forgetting curve (power law, decay -0.5). With S = interval, recall is 90% on the due date.
const recall = (t, S) => Math.pow(1 + 19 / 81 * Math.max(0, t) / Math.max(S, .5), -.5);
function compute(snap, now = Date.now()) {
  const by = {};
  for (const c of snap.cards) {
    const [expr, type, ivl, lapses, last, maxIvl] = c;   // type: 0 new, 1 learning, 2 review, 3 relearning; last: unix s of last review or 0
    const seen = new Set();
    for (const ch of expr) if (isKanji(ch) && !seen.has(ch)) { seen.add(ch); (by[ch] || (by[ch] = [])).push(c); }
  }
  const out = {};
  for (const k in by) {
    let studied = 0, newest = -1, rsum = 0, nowN = 0, nowLong = 0, wasN = 0, wasLong = 0, stale = 0;
    const words = [];
    for (const [expr, type, ivl, lapses, last, maxIvl] of by[k]) {
      const since = last ? Math.floor((now - last * 1000) / DAY) : -1;
      const over = type === 2 && last ? since - ivl : 0;
      words.push([expr, ivl, type, over, lapses]);
      if (type === 0 || !last) continue;
      studied++; if (newest < 0 || since < newest) newest = since;
      rsum += recall(since, type === 2 ? ivl : 1);
      if (maxIvl >= AWAKE2) { wasN++; if (maxIvl >= AWAKE1) wasLong++; }
      if (type === 2 && ivl >= AWAKE2) {
        if (over >= OVERDUE) stale++;
        else { nowN++; if (ivl >= AWAKE1) nowLong++; }
      }
    }
    const was = wasN >= 2 || wasLong >= 1, awake = nowN >= 2 || nowLong >= 1;
    let s = studied ? 1 : 0;
    if (was && (!awake || stale)) s = 3; else if (awake) s = 2;
    const integ = studied ? Math.round(rsum / studied * 100) : 0;
    words.sort((a, b) => b[1] - a[1]);
    out[k] = { s, d: newest, i: integ, t: s === 3 ? 1 : s === 2 ? Math.max(0, Math.min(1, (newest - 12) / 50)) : 0, w: words.slice(0, 12) };
  }
  return out;
}
function valid(snap) {
  return !!snap && typeof snap === 'object' && /^kanji-archive-anki\/1$/.test(snap.format || '') && Array.isArray(snap.cards);
}
return { compute, valid, recall, DAY, AWAKE2, AWAKE1, OVERDUE };
});
