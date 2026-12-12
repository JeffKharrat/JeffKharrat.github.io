/* Kanji Archive → Discord: what the posts say and when they go out.
   Edit this file on GitHub (the pencil icon), change a value, then "Commit changes". It takes effect on the next post.
   true = on, false = off. Keep the commas and quote marks as they are.
   The times of the reports (10:00 and 22:00 Tokyo) are not here: it is the "cron" line in .github/workflows/kanji-archive-discord.yml. */
module.exports = {

  // ── After each Anki sync ──────────────────────────────────────────────────────────────
  syncPosts: true,          // post after a sync (or a drill save) that changed at least one capsule
  syncMinChanges: 1,        // only post when at least this many capsules changed (try 5 or 10 for fewer posts)
  syncCounts: true,         // show the Awake / Stasis / Tarnished totals under the changes

  // which kinds of change count, for the sync posts and in the daily report
  showRestored: true,       // a tarnished capsule awake again
  showAwake: true,          // a capsule awake for the first time
  showNewStasis: true,      // a kanji you started learning
  showTarnished: true,      // an awake capsule that frosted over (overdue or a lapse)
  showBackToLearning: true, // a capsule that went back a step

  // ── The daily kanji study post (part of the daily report) ──────────────────────────────
  studyPost: true,          // lead the daily report with a weak kanji: big picture, readings and words behind spoilers
  studyAnimated: false,     // true: the study picture boots up as an animated GIF (kanji glitches in, graphs fill); about 30 s more on GitHub
  studyNext: 2,             // how many more weak kanji come under it as "Next up" (0 to 5)

  // ── The daily report ──────────────────────────────────────────────────────────────────
  dailyReport: true,        // the report every 12 hours
  dailyCounts: true,        // Awake / Stasis / Tarnished totals (drawn as graphs in the study picture when studyPost is on)
  dailyWings: true,         // how much of N5, N4, N3, N2 and N1 is awake (also in the study picture)
  dailyFrosting: true,      // awake capsules that will tarnish soon if you don't review them
  dailyTarnishedList: true, // every capsule that is tarnished right now
  dailyCardsReviewed: true, // how many Anki cards you reviewed in the last 12 hours
  dailyCamera: true,        // a still frame from CAM 01 (small, in the archive status part, when studyPost is on)

  // ── Looks ─────────────────────────────────────────────────────────────────────────────
  maxKanjiListed: 12,       // how many kanji a line lists before "+ the rest"
  botName: 'Unit 01 · Kanji Archive',   // the name the posts appear under in Discord
};
