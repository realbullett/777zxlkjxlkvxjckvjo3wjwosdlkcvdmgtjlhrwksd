import { ClientIp as getClientIp, Hit } from "../lib/limit.js";
import { CheckView, CookieToken, SignView, UnsignToken, HashIp } from "../lib/session.js";
import { GetTurso, HasTurso, PublicProfileCols } from "../lib/turso.js";
function ParseJson(V, Fallback) {
  if (V === null || V === undefined) return Fallback;
  if (typeof V !== "string") return V;
  const S = V.trim();
  if (!S) return Fallback;
  try { return JSON.parse(S); } catch { return Fallback; }
}

let VotesEnsured = false;
let UserColsEnsured = false;
async function EnsureUserColumns(Db) {
  if (UserColsEnsured) return;
  UserColsEnsured = true;
  try { await Db.execute("ALTER TABLE users ADD COLUMN panel_glass TEXT NOT NULL DEFAULT ''"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN badge_size INTEGER NOT NULL DEFAULT 100"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN song_color TEXT NOT NULL DEFAULT ''"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN song_start INTEGER NOT NULL DEFAULT 0"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN song_end INTEGER NOT NULL DEFAULT 0"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN sparkle_intensity INTEGER NOT NULL DEFAULT 14"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN show_views INTEGER NOT NULL DEFAULT 1"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN show_votes INTEGER NOT NULL DEFAULT 1"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN embed_buttons TEXT"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN click_sound TEXT NOT NULL DEFAULT ''"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN profile_layout TEXT NOT NULL DEFAULT 'classic'"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN panel_glow_mode TEXT NOT NULL DEFAULT 'none'"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN panel_glow_color TEXT NOT NULL DEFAULT ''"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN panel_glow_color_2 TEXT NOT NULL DEFAULT ''"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN panel_glow_spread INTEGER NOT NULL DEFAULT 50"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN panel_pulse_enabled INTEGER NOT NULL DEFAULT 0"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN panel_pulse_color TEXT NOT NULL DEFAULT ''"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN panel_pulse_speed INTEGER NOT NULL DEFAULT 50"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN panel_pulse_type TEXT NOT NULL DEFAULT 'pulse'"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN country TEXT NOT NULL DEFAULT ''"); } catch {}
  try { await Db.execute("ALTER TABLE users ADD COLUMN hide_discord_decoration INTEGER NOT NULL DEFAULT 0"); } catch {}
  // Runs once: the ALTER only succeeds the first time. Turns off the lightning an old setup step forced on glow users.
  try {
    await Db.execute("ALTER TABLE users ADD COLUMN pulse_unforced INTEGER NOT NULL DEFAULT 0");
    await Db.execute("UPDATE users SET panel_pulse_enabled = 0, panel_pulse_type = 'pulse', panel_pulse_color = '' WHERE panel_pulse_enabled = 1 AND panel_pulse_type = 'lightning' AND panel_pulse_color = '#38bdf8' AND panel_pulse_speed = 50 AND panel_glow_mode != 'none'");
  } catch {}
}
async function EnsureVotes(Db) {
  if (VotesEnsured) return;
  VotesEnsured = true;
  try {
    await Db.execute(`CREATE TABLE IF NOT EXISTS profile_votes (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      voter_key TEXT NOT NULL,
      vote INTEGER NOT NULL CHECK (vote IN (1, -1)),
      ip_hash TEXT,
      created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      UNIQUE (user_id, voter_key)
    )`);
    await Db.execute(`CREATE INDEX IF NOT EXISTS idx_profile_votes_user ON profile_votes (user_id)`);
    try { await Db.execute(`ALTER TABLE profile_votes ADD COLUMN ip_hash TEXT`); } catch {}
    try { await Db.execute(`CREATE UNIQUE INDEX IF NOT EXISTS idx_profile_votes_user_ip ON profile_votes (user_id, ip_hash)`); } catch {}
  } catch {}
}

async function VoteCounts(Db, Uid) {
  const Rs = await Db.execute({
    sql: "SELECT SUM(CASE WHEN vote = 1 THEN 1 ELSE 0 END) AS likes, SUM(CASE WHEN vote = -1 THEN 1 ELSE 0 END) AS dislikes FROM profile_votes WHERE user_id = ?",
    args: [Uid]
  });
  return { likes: Number(Rs.rows?.[0]?.likes || 0), dislikes: Number(Rs.rows?.[0]?.dislikes || 0) };
}

// Anti-cheat: likes and dislikes are never shown above the view count.
// Nothing is deleted: a low view count must not destroy real votes.
async function EnforceVoteCap(Db, Uid) {
  const ViewRs = await Db.execute({ sql: "SELECT COUNT(*) AS c FROM page_views WHERE user_id = ?", args: [Uid] });
  const views = Number(ViewRs.rows?.[0]?.c || 0);
  const C = await VoteCounts(Db, Uid);
  return { views, likes: Math.min(C.likes, views), dislikes: Math.min(C.dislikes, views) };
}

function CleanVoter(V) {
  const S = String(V || "").trim().slice(0, 64);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(S)) return null;
  return S;
}

function IsoAgo(Ms) {
  return new Date(Date.now() - Ms).toISOString();
}

const VoteHits = new Map();
function VoteRateOk(Ip) {
  const Now = Date.now();
  const Arr = (VoteHits.get(Ip) || []).filter((T) => Now - T < 60000);
  if (Arr.length >= 30) return false;
  Arr.push(Now);
  VoteHits.set(Ip, Arr);
  return true;
}

export default async function handler(req, res) {
  if (!HasTurso()) { res.status(500).json({ error: "No DB configured" }); return; }
  try {
    const Db = GetTurso();
    await EnsureVotes(Db);
    await EnsureUserColumns(Db);
    if (req.method === "POST") {
      const Body = req.body || {};
      const Name = String(Body.username || "").trim().toLowerCase();
      const Voter = CleanVoter(Body.voter);
      const Vote = Number(Body.vote);
      if (!Name || !Voter || ![1, -1].includes(Vote)) { res.status(400).json({ error: "Bad vote" }); return; }
      const Ip = getClientIp(req);
      if (!VoteRateOk(Ip)) { res.status(429).json({ error: "Slow down" }); return; }
      const IpHash = HashIp(Ip);
      const Since10 = IsoAgo(10 * 1000);
      const Since20 = IsoAgo(20 * 1000);
      const Since60 = IsoAgo(60 * 1000);
      const IpBurst = await Db.execute({ sql: "SELECT COUNT(*) AS c FROM profile_votes WHERE ip_hash = ? AND created_at >= ?", args: [IpHash, Since20] });
      if (Number(IpBurst.rows?.[0]?.c || 0) >= 8) { res.status(429).json({ error: "Slow down" }); return; }
      const UidRs = await Db.batch([
        { sql: "SELECT id, username, suspended, hidden FROM users WHERE username = ? OR alias = ? LIMIT 2", args: [Name, Name] },
        { sql: "SELECT user_id, voter_key, vote FROM profile_votes WHERE (ip_hash = ? OR voter_key = ?) AND user_id IN (SELECT id FROM users WHERE username = ? OR alias = ?) LIMIT 100", args: [IpHash, Voter, Name, Name] }
      ]);
      const Rows = UidRs[0].rows || [];
      const Match = Rows.find((R) => String(R.username || "").toLowerCase() === Name) || Rows[0];
      if (!Match) { res.status(404).json({ error: "Not found" }); return; }
      if (Number(Match.suspended || 0) === 1 || Number(Match.hidden || 0) === 1) { res.status(404).json({ error: "Not found" }); return; }
      const Uid = Match.id;
      const [T10, T20, T60] = await Db.batch([
        { sql: "SELECT COUNT(*) AS c FROM profile_votes WHERE user_id = ? AND created_at >= ?", args: [Uid, Since10] },
        { sql: "SELECT COUNT(*) AS c FROM profile_votes WHERE user_id = ? AND created_at >= ?", args: [Uid, Since20] },
        { sql: "SELECT COUNT(*) AS c FROM profile_votes WHERE user_id = ? AND created_at >= ?", args: [Uid, Since60] }
      ]);
      if (Number(T10.rows?.[0]?.c || 0) > 30) {
        res.status(429).json({ error: "Slow down" });
        return;
      }
      if (Number(T20.rows?.[0]?.c || 0) >= 10 || Number(T60.rows?.[0]?.c || 0) >= 50) {
        res.status(429).json({ error: "Slow down" });
        return;
      }
      const Had = (UidRs[1].rows || []).find((R) => Number(R.user_id) === Number(Uid))?.vote;
      const Own = UnsignToken(CookieToken(req)) === Number(Uid);
      const Token = Own ? "" : await CheckView(Db, Body.vt, Uid, req);
      if (Token !== "ok") {
        const C = await VoteCounts(Db, Uid);
        res.status(200).json({ likes: C.likes, dislikes: C.dislikes, mine: Number(Had || 0), counted: false, ...(Own ? { own: true } : { token: Token }) });
        return;
      }
      let Mine = 0;
      const Cap = await EnforceVoteCap(Db, Uid);
      if (Number(Had) === Vote) {
        await Db.execute({ sql: "DELETE FROM profile_votes WHERE user_id = ? AND (voter_key = ? OR ip_hash = ?)", args: [Uid, Voter, IpHash] });
        const C = await VoteCounts(Db, Uid);
        res.status(200).json({ likes: C.likes, dislikes: C.dislikes, mine: Mine, counted: true });
      } else if ((Vote === 1 ? Cap.likes : Cap.dislikes) >= Cap.views) {
        res.status(200).json({ likes: Cap.likes, dislikes: Cap.dislikes, mine: Number(Had || 0), counted: false, capped: true });
      } else {
        // Same browser on a new network (or the reverse) clashes on either unique key: replace the old row.
        await Db.batch([
          { sql: "DELETE FROM profile_votes WHERE user_id = ? AND (voter_key = ? OR ip_hash = ?)", args: [Uid, Voter, IpHash] },
          { sql: "INSERT INTO profile_votes (user_id, voter_key, vote, ip_hash) VALUES (?, ?, ?, ?)", args: [Uid, Voter, Vote, IpHash] },
        ], "write");
        Mine = Vote;
        const C = await VoteCounts(Db, Uid);
        res.status(200).json({ likes: C.likes, dislikes: C.dislikes, mine: Mine, counted: true });
      }
      return;
    }
  const Name = String(req.query.username || req.query.u || "").trim().toLowerCase();
  if (!Name) { res.status(400).json({ error: "Missing username" }); return; }
    // The human check cannot guard this data without locking out preview bots and the
    // dashboard, so it is rate limited instead. A limiter fault must not hide every page.
    if ((await Hit(Db, `prof:${HashIp(getClientIp(req))}`, 1).catch(() => 0)) > 300) {
      res.setHeader("Cache-Control", "private, no-store");
      res.status(429).json({ error: "Slow down" });
      return;
    }
    const Prof = await Db.execute({
      sql: `SELECT ${PublicProfileCols} FROM users WHERE username = ? OR alias = ? LIMIT 2`,
      args: [Name, Name]
    });
    const Rows = Prof.rows || [];
    const Match = Rows.find((R) => String(R.username || "").toLowerCase() === Name) || Rows[0];
    if (!Match) { res.status(404).json({ error: "Not found" }); return; }
    const Uid = Match.id;
    const FlagRs = await Db.execute({ sql: "SELECT suspended, hidden FROM users WHERE id = ?", args: [Uid] });
    if (Number(FlagRs.rows?.[0]?.suspended || 0) === 1 || Number(FlagRs.rows?.[0]?.hidden || 0) === 1) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    Match.widgets = ParseJson(Match.widgets, Match.widgets ?? []);
    Match.desc_lines = ParseJson(Match.desc_lines, Match.desc_lines ?? null);
    // the uid people see counts members in joining order, so deleted accounts leave no gaps
    const NoRs = await Db.execute({ sql: "SELECT COUNT(*) AS n FROM users WHERE id <= ?", args: [Uid] });
    Match.member_no = Number(NoRs.rows?.[0]?.n || 0);
    for (const K of ["show_username", "show_joindate", "show_views", "show_votes", "video_audio", "monochrome_icons", "monochrome_badges", "banner_enabled", "panel_mouse_follow", "audio_autoplay", "audio_loop", "audio_shuffle", "panel_hidden", "discord_rpc_enabled", "views_blacklisted", "hide_discord_decoration"]) {
      if (Match[K] !== undefined && Match[K] !== null && typeof Match[K] === "number") Match[K] = !!Match[K];
    }
    const [CountRs, BadgeRs, LinkRs, AssetRs, HostedRs, VoteRs, RankRs, MostLikedRs] = await Promise.all([
      Db.execute({ sql: "SELECT COUNT(*) AS c FROM page_views WHERE user_id = ?", args: [Uid] }),
      Db.execute({ sql: "SELECT badge FROM badges WHERE user_id = ?", args: [Uid] }),
      Db.execute({ sql: "SELECT platform, url FROM links WHERE user_id = ?", args: [Uid] }),
      Db.execute({ sql: "SELECT type, url FROM assets WHERE user_id = ?", args: [Uid] }),
      Db.execute({ sql: "SELECT id, filename, size FROM hosted_files WHERE user_id = ? AND kind = 'asset'", args: [Uid] }).catch(() => ({ rows: [] })),
      Db.execute({
        sql: "SELECT SUM(CASE WHEN vote = 1 THEN 1 ELSE 0 END) AS likes, SUM(CASE WHEN vote = -1 THEN 1 ELSE 0 END) AS dislikes FROM profile_votes WHERE user_id = ?",
        args: [Uid]
      }),
      Db.execute({
        sql: `SELECT user_id FROM page_views WHERE user_id IN (SELECT id FROM users WHERE views_blacklisted = 0 AND suspended = 0 AND hidden = 0) GROUP BY user_id ORDER BY COUNT(*) DESC LIMIT 3`,
        args: []
      }).catch(() => ({ rows: [] })),
      Db.execute({
        sql: `SELECT pv.user_id FROM profile_votes pv JOIN users u ON u.id = pv.user_id WHERE u.views_blacklisted = 0 AND u.suspended = 0 AND u.hidden = 0 AND pv.vote = 1 GROUP BY pv.user_id ORDER BY COUNT(*) DESC LIMIT 1`,
        args: []
      }).catch(() => ({ rows: [] })),
    ]);
    const Voter = CleanVoter(req.query.voter);
    let Mine = 0;
    if (Voter) {
      const IpHash = HashIp(getClientIp(req));
      const MineRs = await Db.execute({ sql: "SELECT vote FROM profile_votes WHERE user_id = ? AND (ip_hash = ? OR voter_key = ?) LIMIT 1", args: [Uid, IpHash, Voter] });
      Mine = Number(MineRs.rows?.[0]?.vote || 0);
      res.setHeader("Cache-Control", "private, no-store");
    } else {
      res.setHeader("Cache-Control", "public, max-age=30, s-maxage=60, stale-while-revalidate=300");
    }
    let Prefs = {};
    try {
      const PrefRs = await Db.execute({ sql: "SELECT badge, hidden, by_name FROM badge_prefs WHERE user_id = ?", args: [Uid] });
      Prefs = Object.fromEntries((PrefRs.rows || []).map((R) => [R.badge, { hidden: Number(R.hidden || 0) === 1, byName: Number(R.by_name || 0) === 1 }]));
    } catch { /* table may not exist yet on cold start */ }
    const viewCount = Number(CountRs.rows?.[0]?.c || 0);
const rankRows = RankRs.rows || [];
const rankIdx = rankRows.findIndex((R) => Number(R.user_id) === Number(Uid));
const rankBadge = rankIdx >= 0 ? (["gold", "silver", "bronze"][rankIdx] || null) : null;
// persist rank badge state for this user
try {
  if (rankBadge) {
    await Db.execute({ sql: "INSERT OR IGNORE INTO badges (user_id, badge) VALUES (?, ?)", args: [Uid, rankBadge] });
  } else {
    await Db.execute({ sql: "DELETE FROM badges WHERE user_id = ? AND badge IN ('gold','silver','bronze')", args: [Uid] });
  }
} catch {}
const mostLikedRows = MostLikedRs.rows || [];
const mostLikedBadge = mostLikedRows.length && Number(mostLikedRows[0].user_id) === Number(Uid) ? "mostliked" : null;
try {
  if (mostLikedBadge) {
    await Db.execute({ sql: "INSERT OR IGNORE INTO badges (user_id, badge) VALUES (?, ?)", args: [Uid, mostLikedBadge] });
  } else {
    await Db.execute({ sql: "DELETE FROM badges WHERE user_id = ? AND badge = 'mostliked'", args: [Uid] });
  }
} catch {}
const baseBadges = (BadgeRs.rows || []).map((R) => R.badge);
let badgesOut = baseBadges;
if (rankBadge && !badgesOut.includes(rankBadge)) badgesOut = [...badgesOut, rankBadge];
if (mostLikedBadge && !badgesOut.includes(mostLikedBadge)) badgesOut = [...badgesOut, mostLikedBadge];
// also strip stale rank/mostliked badges if user no longer qualifies
let badgesFinal = badgesOut;
if (!rankBadge) badgesFinal = badgesFinal.filter((b) => !["gold", "silver", "bronze"].includes(b));
if (!mostLikedBadge) badgesFinal = badgesFinal.filter((b) => b !== "mostliked");
    let likeCount = Number(VoteRs.rows?.[0]?.likes || 0);
    let dislikeCount = Number(VoteRs.rows?.[0]?.dislikes || 0);
    if (likeCount > viewCount || dislikeCount > viewCount) {
      const healed = await EnforceVoteCap(Db, Uid);
      likeCount = healed.likes;
      dislikeCount = healed.dislikes;
    }
    res.status(200).json({
      source: "turso",
      user: Match,
      views: viewCount,
      badges: badgesFinal,
      badgePrefs: Prefs,
      links: Object.fromEntries((LinkRs.rows || []).map((R) => [R.platform, R.url])),
      assets: (() => {
        const byType = {};
        for (const R of HostedRs.rows || []) {
          const suffix = String(R.id || "").replace(new RegExp(`^u${Uid}-`), "");
          if (suffix) byType[suffix] = R;
        }
        return (AssetRs.rows || []).map((A) => {
          const H = byType[A.type];
          return H ? { ...A, filename: H.filename, size: H.size } : A;
        });
      })(),
      likes: likeCount,
      dislikes: dislikeCount,
      mine: Mine,
      // only on the uncached branch: a shared cache must not hand one token to everybody
      ...(Voter ? { vt: SignView(Uid, req) } : {})
    });
  } catch (Err) {
    console.error("profile turso fail:", Err);
    res.status(500).json({ error: "Failed" });
  }
}
