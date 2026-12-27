/* Kanji Archive → Discord. Runs on GitHub (see .github/workflows/kanji-archive-discord.yml), never in a browser.
   MODE=push   after the Anki add-on (or a drill save) pushes: posts only when that push changed a capsule's state.
   MODE=daily  every 12 hours: the study post and a status report with the counts, what changed in 12 h, and a still frame from CAM 01.
   The webhook address comes from the repository secret DISCORD_WEBHOOK_URL and is never written to the repo.
   Without it (or with DRY=1) the post is printed instead of sent. */
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const REPO = path.resolve(__dirname, '../..'), KA = path.join(REPO, 'kanji-archive');
const S = require(path.join(KA, 'anki-states.js'));
const C = Object.assign({ studyPost: true, studyNext: 2, studyAnimated: true, syncPosts: true, syncMinChanges: 1, syncCounts: true, showRestored: true, showAwake: true, showNewStasis: true, showTarnished: true,
  showBackToLearning: true, dailyReport: true, dailyCounts: true, dailyWings: true, dailyFrosting: true, dailyTarnishedList: true, dailyCardsReviewed: true,
  dailyCamera: true, maxKanjiListed: 12, botName: 'Unit 01 · Kanji Archive' }, (() => { try { return require('./discord-settings.js'); } catch (e) { console.warn('discord-settings.js could not be read, so the defaults are used:', e.message); return {}; } })());
const SITE = 'https://jeffkharrat.github.io/kanji-archive/?guest';
const WINGS = ['N5', 'N4', 'N3', 'N2', 'N1'];
const NAME = ['Dormant', 'Stasis', 'Awake', 'Tarnished'];
const MODE = process.env.MODE || 'daily', HOOK = process.env.DISCORD_WEBHOOK_URL || '', DRY = !!process.env.DRY || !HOOK;
const EVERY = 12 * 3600000;   // the reports run every 12 hours (the cron line in the workflow), so they compare with 12 hours ago
const DB = JSON.parse(fs.readFileSync(path.join(KA, 'kanji.json'), 'utf8'));   // [kanji, wing, on, kun, meaning en, meaning fr, ...]

const git = (...a) => { try { return execFileSync('git', a, { cwd: REPO, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 << 20 }); } catch (e) { return null; } };
const at = (rev, file) => { if (!rev || /^0+$/.test(rev)) return null; const t = git('show', `${rev}:kanji-archive/${file}`); try { return t ? JSON.parse(t) : null; } catch (e) { return null; } };
const now = (file) => { try { return JSON.parse(fs.readFileSync(path.join(KA, file), 'utf8')); } catch (e) { return null; } };

const K = require(path.join(KA, 'study-pick.js'));
const pods = (snap, save, when) => K.pods(DB, snap, save, when);
const count = P => [0, 1, 2, 3].map(s => P.filter(p => p.s === s).length);
const reviewed = (snap, since) => S.valid(snap) ? snap.cards.filter(c => c[4] * 1000 >= since).length : 0;

function changes(A, B) {   // A before, B after (same order)
  const ch = { woke: [], restored: [], tarnished: [], started: [], slipped: [] };
  B.forEach((b, i) => { const a = A[i]; if (a.s === b.s) return;
    if (b.s === 2) (a.s === 3 ? ch.restored : ch.woke).push(b);
    else if (b.s === 3) ch.tarnished.push(b);
    else if (b.s === 1 && a.s === 0) ch.started.push(b);
    else if (b.s < a.s) ch.slipped.push(b); });
  return ch;
}
const list = (ps, n = Math.max(1, C.maxKanjiListed | 0 || 12)) => ps.length ? ps.slice(0, n).map(p => p.k).join(' ') + (ps.length > n ? ` +${ps.length - n}` : '') : '';
const jst = t => new Date(t).toLocaleString('en-GB', { timeZone: 'Asia/Tokyo', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }) + ' JST';

// the study part of the daily post: the day's weak kanji, its readings and meaning behind spoilers, and a few more "next up"
const DICT = K.dictionary(DB);
const sp = t => t ? `||${String(t).replace(/\|/g, '¦')}||` : '—';
const wordLine = w => { const d = DICT.get(w.e) || DICT.get(w.e.replace(/する$/, '')); return `**${w.e}** ${d ? sp(`${d[0]} · ${d[1]}`) : ''}${w.lapses ? ` · forgotten ${w.lapses}×` : ''}`; };
function study(snap, save, T) {
  const { picks, weak } = K.pick(DB, snap, save, T, 1 + Math.min(5, Math.max(0, C.studyNext | 0)));
  if (!picks.length) return [];
  const read = r => `On ${sp(r[2])} · Kun ${sp(r[3])}`;
  const p = picks[0], r = p.row;
  const main = {
    title: `今日の漢字 · ${p.k}`,
    url: SITE,
    description: [
      `**${WINGS[r[1]]}** · ${r[6] ? r[6] + ' strokes · ' : ''}${weak} weak kanji in the deck, this one is #${p.rank}`,
      '', `Meaning ${sp(r[4])}`, read(r), '',
      '**Your words**', ...p.words.slice(0, 4).map(wordLine),
      ...(() => { const mine = new Set(p.words.map(w => w.e)), ex = (r[9] || []).filter(e => !mine.has(e[0])).slice(0, 2);
        return ex.length ? ['', '**More words**', ...ex.map(e => `**${e[0]}** ${sp(`${e[1]} · ${e[2]}`)}`)] : []; })(),
    ].join('\n'),
    color: p.state === 3 ? 0xFF2E6E : 0xD4FF2A,
    image: { url: 'attachment://study.png' } };
  const next = picks.slice(1).map((q, i) => ({
    title: `Next up ${i + 1} · ${q.k}`,
    description: [`${WINGS[q.row[1]]} · weak #${q.rank} · forgotten ${q.lapses}×`, `Meaning ${sp(q.row[4])}`, read(q.row), ...q.words.slice(0, 2).map(wordLine)].join('\n'),
    color: 0x2E2D2A }));
  return [main, ...next];
}

function build() {
  const snap = now('kanji-state.json'), save = now('errata-save.json'), T = Date.now();
  let prevSnap, prevSave, prevT, since;
  if (MODE === 'push') {
    const before = process.env.BEFORE;
    prevSnap = at(before, 'kanji-state.json'); prevSave = at(before, 'errata-save.json');
    // both sides read at the same moment, so only what the review session (or the drill) changed shows; capsules that
    // tarnish just because days passed are left to the daily report
    since = (prevSnap && Date.parse(prevSnap.exported)) || T; prevT = T;
  } else {
    const rev = (git('rev-list', '-1', '--before=12 hours ago', 'HEAD') || '').trim();
    prevSnap = at(rev, 'kanji-state.json'); prevSave = at(rev, 'errata-save.json');
    prevT = T - EVERY; since = prevT;
  }
  const B = pods(snap, save, T), A = prevSnap || prevSave ? pods(prevSnap || snap, prevSave || save, prevT) : B;
  const n = count(B), was = count(A), ch = changes(A, B);
  if (!C.showRestored) ch.restored = []; if (!C.showAwake) ch.woke = []; if (!C.showNewStasis) ch.started = [];
  if (!C.showTarnished) ch.tarnished = []; if (!C.showBackToLearning) ch.slipped = [];
  const moved = ch.woke.length + ch.restored.length + ch.tarnished.length + ch.started.length + ch.slipped.length;
  if (MODE === 'push' && (!moved || moved < (C.syncMinChanges | 0))) return null;   // a sync that changed no capsule (or too few): nothing to say

  const lines = [];
  if (ch.restored.length) lines.push(`🧊→✅ **Restored ${ch.restored.length}** · ${list(ch.restored)}`);
  if (ch.woke.length) lines.push(`✨ **Awake ${ch.woke.length}** · ${list(ch.woke)}`);
  if (ch.started.length) lines.push(`🟦 **New in stasis ${ch.started.length}** · ${list(ch.started)}`);
  if (ch.tarnished.length) lines.push(`🟧 **Tarnished ${ch.tarnished.length}** · ${list(ch.tarnished)}`);
  if (ch.slipped.length) lines.push(`↘️ **Back to learning ${ch.slipped.length}** · ${list(ch.slipped)}`);
  const delta = i => { const d = n[i] - was[i]; return d ? ` (${d > 0 ? '+' : ''}${d})` : ''; };
  const fields = (MODE === 'daily' ? C.dailyCounts : C.syncCounts) === false ? [] : [
    { name: 'Awake', value: `**${n[2]}**${delta(2)}`, inline: true },
    { name: 'Stasis', value: `**${n[1]}**${delta(1)}`, inline: true },
    { name: 'Tarnished', value: `**${n[3]}**${delta(3)}`, inline: true } ];
  if (MODE === 'daily') {
    const wing = WINGS.map((w, wi) => { const P = B.filter(p => p.wi === wi); return `${w} ${Math.round(P.filter(p => p.s === 2).length / P.length * 100)}%`; }).join(' · ');
    if (C.dailyWings) fields.push({ name: 'Wings awake', value: wing, inline: false });
    // awake capsules whose cards are getting overdue: they frost over at 7 days
    const risk = B.filter(p => p.s === 2 && !p.own && p.over >= 3).sort((a, b) => b.over - a.over);
    if (C.dailyFrosting && risk.length) fields.push({ name: `Frosting over (${risk.length})`, value: risk.slice(0, 10).map(p => `${p.k} ${7 - p.over} d`).join(' · ') + (risk.length > 10 ? ' …' : ''), inline: false });
    const old = B.filter(p => p.s === 3).sort((a, b) => b.d - a.d);
    if (C.dailyTarnishedList && old.length) fields.push({ name: `Tarnished capsules (${old.length})`, value: list(old, 15), inline: false });
    if (C.dailyCardsReviewed) fields.push({ name: 'Cards reviewed in 12 h', value: String(reviewed(snap, since)), inline: true });
  }
  const hot = ch.tarnished.length > ch.restored.length + ch.woke.length;
  const studyOn = MODE === 'daily' && C.studyPost !== false, S0 = studyOn ? study(snap, save, T) : [];
  const embed = {
    title: MODE === 'daily' ? (S0.length ? 'CRYO DECK 01 · ARCHIVE STATUS' : 'CRYO DECK 01 · DAILY STATUS') : 'CRYO DECK 01 · CAPSULE UPDATE',
    url: SITE,
    description: (lines.length ? lines.join('\n') : 'No capsule changed state since the last report.') + `\n\n${DB.length.toLocaleString('en')} capsules · ${n[0]} still dormant`,
    color: hot ? 0xFF2E6E : 0xD4FF2A,
    fields,
    footer: { text: `フルティガ Frutiger Industries · 漢字保管庫 · Anki sync ${snap && snap.exported ? jst(Date.parse(snap.exported)) : 'none yet'}` },
    timestamp: new Date(T).toISOString() };
  if (S0.length) embed.fields = fields.filter(f => !['Awake', 'Stasis', 'Tarnished', 'Wings awake'].includes(f.name));   // those are drawn in the study picture
  // the study post is the picture alone: no text, no embeds (everything is drawn in it)
  if (S0.length) return { username: String(C.botName || 'Unit 01 · Kanji Archive').slice(0, 80), study: true, T };
  return { username: String(C.botName || 'Unit 01 · Kanji Archive').slice(0, 80), embeds: [...S0, embed], study: false, T };
}

// awake capsules at the end of each of the last few days, for the little graph in the study picture
function history(days = 6, T = Date.now()) {
  const out = [];
  for (let d = days; d >= 1; d--) {
    const rev = (git('rev-list', '-1', `--before=${new Date(T - d * S.DAY).toISOString()}`, 'HEAD') || '').trim();
    const sn = at(rev, 'kanji-state.json'); if (!sn) continue;
    out.push(K.count(pods(sn, at(rev, 'errata-save.json'), T - d * S.DAY))[2]);
  }
  return out;
}

// the animated study picture: study-card.html#anim shows everything from the first frame and loops idle effects only
// (scan line, glow, a short glitch, the ring sweep), 4 s long. Each frame is set by hand (every animation paused at that moment),
// so the GIF loops without a jump however slow the runner is. ffmpeg is installed by the workflow.
async function animate(p, base, want) {
  const os = require('os'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'study-')), FPS = 12, N = 48;
  await p.goto('about:blank');
  await p.goto(base + 'study-card.html#' + new URLSearchParams({ t: String(want.T), h: history(6, want.T).join(','), anim: '1' }), { waitUntil: 'load' });
  await p.waitForFunction(() => document.documentElement.classList.contains('ready'), null, { timeout: 30000 });
  await p.evaluate(() => document.getAnimations().forEach(a => a.pause()));
  for (let i = 0; i < N; i++) {
    await p.evaluate(t => document.getAnimations().forEach(a => { a.currentTime = t; }), i * 1000 / FPS);
    await p.locator('#card').screenshot({ path: path.join(dir, `f${String(i).padStart(3, '0')}.png`) });
  }
  const gif = path.join(dir, 'study.gif');   // 960 px wide, 128 colours, loops forever
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%03d.png'), '-vf',
    'scale=960:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
    '-loop', '0', gif], { stdio: 'inherit' });
  const buf = fs.readFileSync(gif); fs.rmSync(dir, { recursive: true, force: true });
  if (buf.length > 8 << 20) throw new Error('the GIF is over 8 MB');
  return buf;
}

// the pictures, taken in headless Chromium from this checkout: the study file (kanji-archive/study-card.html)
// and a still frame from the security camera (the archive's ?cctv view)
async function shots(want) {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { return {}; }
  const http = require('http'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(REPO, u.endsWith('/') ? u + 'index.html' : u);
    if (!f.startsWith(REPO) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}/kanji-archive/`, out = {};
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try {
    if (want.study) try {
      const p = await b.newPage({ viewport: { width: 1200, height: 800 } });
      await p.goto(base + 'study-card.html#' + new URLSearchParams({ t: String(want.T), h: history(6, want.T).join(',') }), { waitUntil: 'load' });
      await p.waitForFunction(() => document.documentElement.classList.contains('ready'), null, { timeout: 30000 });
      out.study = await p.locator('#card').screenshot({ type: 'png' });
      if (want.anim) try { out.gif = await animate(p, base, want); } catch (e) { console.warn('no animated study picture, the still one is used:', e.message); }
      await p.close();
    } catch (e) { console.warn('no study picture:', e.message); }
    if (want.cam) try {
      const p = await b.newPage({ viewport: { width: 960, height: 540 } });
      await p.goto(base + 'corridor.html?cctv', { waitUntil: 'load' });   // the camera frame comes from the old corridor, kept at corridor.html
      await p.waitForFunction(() => document.documentElement.classList.contains('live'), null, { timeout: 60000 });
      await p.waitForTimeout(9000);   // let Unit 01 walk into its patrol
      out.cam = await p.screenshot({ type: 'png' });
    } catch (e) { console.warn('no camera frame:', e.message); }
  } finally { await b.close(); srv.close(); }
  return out;
}

(async () => {
  if (MODE === 'push' && !C.syncPosts) { console.log('Sync posts are off in discord-settings.js: nothing posted.'); return; }
  if (MODE !== 'push' && !C.dailyReport && process.env.MANUAL !== '1') { console.log('The daily report is off in discord-settings.js: nothing posted.'); return; }
  const msg = build();
  if (!msg) { console.log('No capsule changed state: nothing posted.'); return; }
  const { study: isStudy, T } = msg; delete msg.study; delete msg.T;
  const pics = MODE === 'daily' && process.env.FRAME !== '0' ? await shots({ study: isStudy, anim: isStudy && !!C.studyAnimated, cam: !isStudy && !!C.dailyCamera, T }) : {};
  const files = [];
  if (isStudy) {
    if (pics.gif) files.push(['study.gif', pics.gif]); else if (pics.study) files.push(['study.png', pics.study]);
    else { console.error('The study picture could not be made: nothing posted.'); process.exit(1); }
  } else if (pics.cam) { files.push(['cam01.png', pics.cam]); msg.embeds[msg.embeds.length - 1].image = { url: 'attachment://cam01.png' }; }
  if (DRY) { console.log(JSON.stringify(msg, null, 1)); for (const [n, b] of files) fs.writeFileSync(path.join(REPO, n), b), console.log('picture:', n); if (!HOOK) console.log('(DISCORD_WEBHOOK_URL is not set, so nothing was sent)'); return; }
  const form = new FormData();
  form.append('payload_json', JSON.stringify(msg));
  files.forEach(([n, b], i) => form.append(`files[${i}]`, new Blob([b], { type: n.endsWith('.gif') ? 'image/gif' : 'image/png' }), n));
  const r = await fetch(HOOK + (HOOK.includes('?') ? '&' : '?') + 'wait=true', { method: 'POST', body: form });
  if (!r.ok) { console.error('Discord answered', r.status, (await r.text()).slice(0, 300)); process.exit(1); }
  console.log('Posted to Discord.');
})();
