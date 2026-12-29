import { RESERVED_NAMES } from "../lib/names.js";
import { Hit, ClientIp } from "../lib/limit.js";
import { ReadSession, RevokeUser } from "../lib/session.js";
import crypto from "crypto";
import { GetTurso } from "../lib/turso.js";
import { NotifyAdminLog } from "../lib/notify.js";

function IsNeonHex(Hex) {
  const R = parseInt(Hex.slice(1, 3), 16);
  const G = parseInt(Hex.slice(3, 5), 16);
  const B = parseInt(Hex.slice(5, 7), 16);
  const Max = Math.max(R, G, B);
  const Min = Math.min(R, G, B);
  if (Min >= 232) return true;
  if (Max < 184) return false;
  return (Max - Min) / Max >= 0.45;
}

const USER_FIELDS = new Set([
  "username", "alias", "display_name", "description", "accent_color", "text_color", "background_color",
  "icon_color", "bg_effect_color", "primary_color", "secondary_color", "show_username",
  "display_effect", "sparkle_intensity", "font", "video_audio", "bg_effect", "song_platform", "song_id", "song_color", "song_start", "song_end", "panel_glass",
  "entry_text", "entry_font", "entry_color", "entry_effect", "desc_effect",
  "desc_effect_speed", "desc_lines", "monochrome_icons", "monochrome_badges",
  "banner_enabled", "seo_title", "seo_description", "seo_image", "seo_favicon",
  "panel_mouse_follow", "audio_volume", "audio_autoplay", "audio_loop", "audio_shuffle",
  "cursor_effect", "avatar_shape", "avatar_size", "badge_size", "avatar_offset_x", "avatar_offset_y",
  "name_offset_x", "name_offset_y", "badge_offset_x", "badge_offset_y",
  "desc_offset_x", "desc_offset_y", "song_offset_x", "song_offset_y",
  "discord_rpc_offset_x", "discord_rpc_offset_y",
  "panel_opacity", "panel_hidden", "discord_rpc_enabled", "panel_pulse_enabled", "panel_pulse_type",
  "widgets", "onboarding_done", "use_case", "show_joindate", "show_views", "show_votes", "custom_font_scope",
  "embed_buttons", "click_sound", "profile_layout", "country", "panel_glow_mode", "panel_glow_color", "panel_glow_color_2", "panel_glow_spread",
  "panel_pulse_color", "panel_pulse_speed", "badge_color", "hide_discord_decoration",
]);

const TEXT_LIMITS = { display_name: 50, description: 2000, seo_title: 150, entry_text: 150, country: 64, use_case: 100 };

const PREMIUM_VALUES = {
  cursor_effect: new Set(["ribbon", "orbit", "halo", "web", "glyphs", "ripple"]),
  display_effect: new Set(["glitch", "neon", "gradient-flow", "shine-sweep"]),
  bg_effect: new Set(["particles", "galaxy", "matrix", "spotlight", "bubbles", "hearts", "leaves", "lightning"]),
};

const INT_FIELDS = new Set([
  "avatar_size", "badge_size", "avatar_offset_x", "avatar_offset_y",
  "name_offset_x", "name_offset_y", "badge_offset_x", "badge_offset_y",
  "desc_offset_x", "desc_offset_y", "song_offset_x", "song_offset_y",
  "discord_rpc_offset_x", "discord_rpc_offset_y",
  "panel_opacity", "desc_effect_speed", "audio_volume", "sparkle_intensity",
]);

const TEMPLATE_FIELDS = new Set([
  "description", "accent_color", "text_color", "background_color", "icon_color",
  "bg_effect_color", "primary_color", "secondary_color", "display_effect", "font",
  "bg_effect", "entry_text", "entry_font", "entry_color", "entry_effect",
  "monochrome_icons", "monochrome_badges", "show_username", "panel_mouse_follow",
  "audio_volume", "audio_autoplay", "audio_loop", "audio_shuffle", "cursor_effect",
  "avatar_shape", "avatar_size", "avatar_offset_x", "avatar_offset_y",
  "name_offset_x", "name_offset_y", "badge_offset_x", "badge_offset_y",
  "panel_opacity", "panel_hidden", "panel_glow_mode", "panel_glow_color", "panel_glow_color_2", "panel_glow_spread",
  "panel_pulse_enabled", "panel_pulse_type", "panel_pulse_color", "panel_pulse_speed",
  "sparkle_intensity", "desc_effect", "desc_effect_speed", "banner_enabled",
  "song_color", "profile_layout",
  "tags",
]);

const ASSET_TYPES = new Set(["background", "audio", "audio_1", "audio_2", "profile_avatar", "custom_cursor", "video_background", "background_mobile", "video_background_mobile", "banner", "custom_font", "click_sound", "project_banner", "project_video", "seo_image", "seo_favicon"]);
const BADGES = new Set(["og", "premium", "verified", "booster", "staff", "bug", "corrupt", "owner", "halloween", "gold", "silver", "bronze", "mostliked"]);
const HALLOWEEN_END_MS = Date.parse("2026-11-02T00:00:00Z");
const OG_MAX = 100;
const OgClaimSlotOpen = async (id) => {
  if (!(id > 0)) return false;
  const row = await Db().execute({ sql: "SELECT EXISTS(SELECT 1 FROM users WHERE id = ? AND id <= 100) AS ok", args: [id] });
  const first = row?.rows?.[0];
  return Number(first?.ok ?? first?.[0]) === 1;
};
const USER_TABLES = ["badges", "badge_prefs", "links", "link_clicks", "page_views", "profile_votes", "templates", "songs", "assets", "hosted_files", "upload_chunks", "template_installs", "template_favorites"];

// Everything that points at a user, run before the users row goes (presence is found through it).
async function PurgeRows(Uid) {
  const Run = (Sql) => Db().execute({ sql: Sql, args: [Uid] }).catch(() => {});
  await Run("DELETE FROM discord_presence WHERE discord_id = (SELECT discord_id FROM users WHERE id = ?)");
  await Run("DELETE FROM template_installs WHERE template_user_id = ?");
  await Run("DELETE FROM template_favorites WHERE template_user_id = ?");
  for (const Table of USER_TABLES) await Run(`DELETE FROM ${Table} WHERE user_id = ?`);
}

const HOST_MAX_BYTES = 10 * 1024 * 1024;
const UPLOAD_CHUNK_CHARS = 2000000;
// bigger uploads for two accounts, by id (names can change): 1 is /dyn, 2 is /obc
const BIG_UPLOADERS = new Map([[1, 50 * 1024 * 1024], [2, 100 * 1024 * 1024]]);
const AssetCap = (t, premium, uid) => {
  if (BIG_UPLOADERS.has(Number(uid))) return BIG_UPLOADERS.get(Number(uid));
  if (t === "click_sound" || t === "project_banner") return 5 * 1024 * 1024;
  if (t === "seo_image" || t === "seo_favicon") return 4 * 1024 * 1024;
  if (t === "project_video") return 10 * 1024 * 1024;
  if (String(t || "").startsWith("video_background") || String(t || "").startsWith("audio")) return premium ? 10 * 1024 * 1024 : 5 * 1024 * 1024;
  return 10 * 1024 * 1024;
};
const CapLabel = (t, premium, uid) => `${Math.round(AssetCap(t, premium, uid) / (1024 * 1024))}MB`;
const CapHint = (t, premium, uid) => (String(t || "").startsWith("video_background") || t === "project_video"
  ? `Video too large (max ${CapLabel(t, premium, uid)}). Please compress your video to reduce the file size and try again.`
  : t === "click_sound"
    ? `Click sound too large (max ${CapLabel(t, premium, uid)}). Please use a shorter clip and try again.`
    : (String(t || "").startsWith("audio")
      ? `Audio too large (max ${CapLabel(t, premium, uid)}). Please compress your music file to reduce the file size and try again.`
      : `File too large (max ${CapLabel(t, premium, uid)}). Please compress your file to reduce the file size and try again.`));
const HOST_MAX_ITEMS = 10;
const HOST_MEDIA_TYPES = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  bmp: "image/bmp",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  mkv: "video/x-matroska",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  ogg: "audio/ogg",
  m4a: "audio/mp4",
  aac: "audio/aac",
  flac: "audio/flac",
  ttf: "font/ttf",
  otf: "font/otf",
  woff: "font/woff",
  woff2: "font/woff2",
};
const HOST_FILE_TYPES = {
  txt: "text/plain", md: "text/markdown", json: "application/json", csv: "text/csv",
  pdf: "application/pdf", zip: "application/zip", rar: "application/vnd.rar",
  gz: "application/gzip", tar: "application/x-tar", mp3: "audio/mpeg", wav: "audio/wav",
  ogg: "audio/ogg", flac: "audio/flac",
  doc: "application/msword", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  html: "text/html", htm: "text/html", css: "text/css", js: "text/javascript", py: "text/x-python", sh: "application/x-sh",
  svg: "image/svg+xml", psd: "image/vnd.adobe.photoshop", ai: "application/postscript", eps: "application/postscript",
  ttf: "font/ttf", otf: "font/otf", woff: "font/woff", woff2: "font/woff2",
  apk: "application/vnd.android.package-archive", iso: "application/x-iso9660-image", dmg: "application/x-apple-diskimage",
  exe: "application/octet-stream", bin: "application/octet-stream", dat: "application/octet-stream",
};

const HOST_CHARS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

function hostShortcode() {
  let out = "";
  for (let i = 0; i < 6; i++) out += HOST_CHARS[crypto.randomInt(HOST_CHARS.length)];
  return out;
}

const CLEAR_COOKIE = "sl_session=; HttpOnly; SameSite=Lax; Max-Age=0; Path=/";

// The signed-in user's id, or null after answering 401/403.
async function Authed(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const Session = await ReadSession(req, Db());
  if (!Session) { res.status(401).json({ error: "Unauthorized" }); return null; }
  if (Session.Suspended) {
    res.setHeader("Set-Cookie", CLEAR_COOKIE);
    res.status(403).json({ error: "This account has been suspended", suspended: true, reason: Session.Reason });
    return null;
  }
  return Session.Uid;
}

function Db() {
  return GetTurso();
}

async function One(Sql, Args) {
  const R = await Db().execute({ sql: Sql, args: Args || [] });
  return (R.rows && R.rows[0]) || null;
}

async function All(Sql, Args) {
  const R = await Db().execute({ sql: Sql, args: Args || [] });
  return R.rows || [];
}

function ParseJson(V, Fallback) {
  if (V === null || V === undefined) return Fallback;
  if (typeof V !== "string") return V;
  const S = V.trim();
  if (!S) return Fallback;
  try {
    return JSON.parse(S);
  } catch {
    return Fallback;
  }
}

const BOOL_COLS = new Set([
  "show_username", "video_audio", "monochrome_icons", "monochrome_badges",
  "banner_enabled", "panel_mouse_follow", "audio_autoplay", "audio_loop",
  "audio_shuffle", "panel_hidden", "discord_rpc_enabled", "panel_pulse_enabled", "views_blacklisted",
  "onboarding_done", "show_joindate", "show_views", "show_votes", "hide_discord_decoration",
]);

function NormalizeUser(Row) {
  if (!Row) return Row;
  const Out = { ...Row };
  Out.widgets = ParseJson(Row.widgets, Row.widgets ?? []);
  Out.desc_lines = ParseJson(Row.desc_lines, Row.desc_lines ?? null);
  Out.reset_notices = ParseJson(Row.reset_notices, []);
  Out.embed_buttons = ParseJson(Row.embed_buttons, []);
  if (!Array.isArray(Out.embed_buttons)) Out.embed_buttons = [];
  delete Out.password_hash;
  delete Out.signup_ip;
  for (const K of BOOL_COLS) {
    if (Out[K] !== undefined && Out[K] !== null && typeof Out[K] === "number") Out[K] = !!Out[K];
  }
  return Out;
}

function SerializeVal(V) {
  if (V !== null && typeof V === "object") return JSON.stringify(V);
  if (typeof V === "boolean") return V ? 1 : 0;
  return V;
}

function BlobToBuffer(V) {
  if (!V) return null;
  if (Buffer.isBuffer(V)) return V;
  if (V instanceof Uint8Array) return Buffer.from(V);
  if (V instanceof ArrayBuffer) return Buffer.from(new Uint8Array(V));
  if (typeof V === "string") {
    try {
      const B = Buffer.from(V, "base64");
      return B.length ? B : null;
    } catch {
      return null;
    }
  }
  return null;
}

let SchemaReady = false;

async function EnsureSchema() {
  if (SchemaReady) return;
  const D = Db();
  await D.execute("CREATE TABLE IF NOT EXISTS file_parts (file_id TEXT NOT NULL, idx INTEGER NOT NULL, data BLOB NOT NULL, PRIMARY KEY (file_id, idx))").catch((e) => console.error("parts table:", e));
  await D.execute("CREATE TRIGGER IF NOT EXISTS drop_file_parts AFTER DELETE ON hosted_files BEGIN DELETE FROM file_parts WHERE file_id = old.id; END").catch((e) => console.error("parts trigger:", e));
  await Promise.allSettled([
    D.execute("ALTER TABLE templates ADD COLUMN song_color TEXT"),
    D.execute("ALTER TABLE templates ADD COLUMN profile_layout TEXT"),
    D.execute("ALTER TABLE users ADD COLUMN panel_glass TEXT NOT NULL DEFAULT ''"),
    D.execute("ALTER TABLE users ADD COLUMN badge_size INTEGER NOT NULL DEFAULT 100"),
    D.execute("ALTER TABLE users ADD COLUMN song_color TEXT NOT NULL DEFAULT ''"),
    D.execute("ALTER TABLE users ADD COLUMN song_start INTEGER NOT NULL DEFAULT 0"),
    D.execute("ALTER TABLE users ADD COLUMN song_end INTEGER NOT NULL DEFAULT 0"),
    D.execute("CREATE TABLE IF NOT EXISTS template_installs (user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, template_user_id INTEGER NOT NULL, created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), UNIQUE (user_id, template_user_id))"),
    D.execute("CREATE TABLE IF NOT EXISTS template_favorites (user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, template_user_id INTEGER NOT NULL, created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), UNIQUE (user_id, template_user_id))"),
    D.execute("CREATE TABLE IF NOT EXISTS upload_chunks (upload_id TEXT NOT NULL, user_id INTEGER NOT NULL, idx INTEGER NOT NULL, data BLOB, created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), PRIMARY KEY (upload_id, idx))"),
    D.execute("ALTER TABLE users ADD COLUMN onboarding_done INTEGER NOT NULL DEFAULT 0"),
    D.execute("ALTER TABLE users ADD COLUMN use_case TEXT"),
    D.execute("ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0"),
    D.execute("ALTER TABLE users ADD COLUMN suspended INTEGER NOT NULL DEFAULT 0"),
    D.execute("ALTER TABLE users ADD COLUMN suspended_reason TEXT"),
    D.execute("ALTER TABLE users ADD COLUMN reset_notices TEXT"),
    D.execute("ALTER TABLE users ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0"),
    D.execute("ALTER TABLE users ADD COLUMN signup_ip TEXT"),
    D.execute("ALTER TABLE users ADD COLUMN show_joindate INTEGER NOT NULL DEFAULT 1"),
    D.execute("ALTER TABLE users ADD COLUMN show_views INTEGER NOT NULL DEFAULT 1"),
    D.execute("ALTER TABLE users ADD COLUMN show_votes INTEGER NOT NULL DEFAULT 1"),
    D.execute("ALTER TABLE users ADD COLUMN sparkle_intensity INTEGER NOT NULL DEFAULT 14"),
    D.execute("ALTER TABLE users ADD COLUMN custom_font_scope TEXT DEFAULT 'all'"),
    D.execute("ALTER TABLE users ADD COLUMN embed_buttons TEXT"),
    D.execute("ALTER TABLE users ADD COLUMN click_sound TEXT NOT NULL DEFAULT ''"),
    D.execute("ALTER TABLE users ADD COLUMN profile_layout TEXT NOT NULL DEFAULT 'classic'"),
    D.execute("ALTER TABLE users ADD COLUMN panel_glow_mode TEXT NOT NULL DEFAULT 'none'"),
    D.execute("ALTER TABLE users ADD COLUMN panel_glow_color TEXT NOT NULL DEFAULT ''"),
    D.execute("ALTER TABLE users ADD COLUMN panel_glow_color_2 TEXT NOT NULL DEFAULT ''"),
    D.execute("ALTER TABLE users ADD COLUMN panel_glow_spread INTEGER NOT NULL DEFAULT 50").catch(() => {}),
    D.execute("ALTER TABLE users ADD COLUMN panel_pulse_enabled INTEGER NOT NULL DEFAULT 0"),
    D.execute("ALTER TABLE users ADD COLUMN panel_pulse_type TEXT NOT NULL DEFAULT 'pulse'"),
    D.execute("ALTER TABLE users ADD COLUMN panel_pulse_color TEXT NOT NULL DEFAULT ''"),
    D.execute("ALTER TABLE users ADD COLUMN panel_pulse_speed INTEGER NOT NULL DEFAULT 50"),
    D.execute("ALTER TABLE users ADD COLUMN badge_color TEXT NOT NULL DEFAULT ''"),
    D.execute("ALTER TABLE users ADD COLUMN hide_discord_decoration INTEGER NOT NULL DEFAULT 0").catch(() => {}),
    D.execute("ALTER TABLE users ADD COLUMN country TEXT NOT NULL DEFAULT ''"),
    D.execute("CREATE TABLE IF NOT EXISTS admin_log (id INTEGER PRIMARY KEY AUTOINCREMENT, admin_id INTEGER NOT NULL, action TEXT NOT NULL, target_uid INTEGER, detail TEXT, created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))"),
    D.execute("CREATE INDEX IF NOT EXISTS idx_admin_log_time ON admin_log (created_at DESC)"),
    D.execute("CREATE TABLE IF NOT EXISTS badge_prefs (user_id INTEGER REFERENCES users(id) ON DELETE CASCADE, badge TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, by_name INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (user_id, badge))"),
    D.execute("ALTER TABLE users ADD COLUMN updated_at TEXT").catch(() => {}),
  ]);
  SchemaReady = true;
}

async function isPremiumUser(uid) {
  const R = await One("SELECT 1 AS ok FROM badges WHERE user_id = ? AND badge = 'premium' LIMIT 1", [uid]);
  return !!R;
}

async function hostPrepare(req, res) {
  const uid = await Authed(req, res);
  if (!uid) return;
  const Prem = await One("SELECT badge FROM badges WHERE user_id = ? AND badge = 'premium'", [uid]);
  if (!Prem) { res.status(403).json({ error: "Media/file hosting is a premium feature." }); return; }

  const kind = req.body.kind === "file" ? "file" : "media";
  const name = String(req.body.filename || "").trim().toLowerCase();
  const ext = name.includes(".") ? name.split(".").pop() : "";
  if (!ext) { res.status(400).json({ error: "Missing file extension" }); return; }

  let contentType;
  if (kind === "media") {
    contentType = HOST_MEDIA_TYPES[ext];
    if (!contentType) { res.status(400).json({ error: "Unsupported media type. Images, videos and audio only." }); return; }
  } else {
    contentType = HOST_FILE_TYPES[ext] || String(req.body.contentType || "") || "application/octet-stream";
  }

  const HostMax = BIG_UPLOADERS.get(Number(uid)) || HOST_MAX_BYTES;
  const TooBig = `File too large (max ${HostMax / (1024 * 1024)}MB). Please compress your file to reduce the file size and try again.`;
  let Buf = Buffer.alloc(0);
  let Size = 0;
  const uploadId = String(req.body.uploadId || "");
  if (uploadId) {
    Size = await ChunkedSize(res, uid, uploadId, HostMax, TooBig);
    if (Size === null) return;
  } else {
  let Raw = req.body.contentBase64 || req.body.content || null;
  if (typeof Raw === "string" && Raw.startsWith("data:")) {
    const Marker = Raw.indexOf("base64,");
    if (Marker !== -1) Raw = Raw.slice(Marker + 7);
  }
  if (!Raw || typeof Raw !== "string" || !Raw.length) {
    res.status(400).json({ error: "Missing file content. Send { filename, contentBase64, contentType, kind }." });
    return;
  }
  if (Raw.length > Math.ceil((HostMax * 4) / 3) + 1024) {
    res.status(413).json({ error: TooBig });
    return;
  }
  try {
    Buf = Buffer.from(Raw, "base64");
  } catch {
    res.status(400).json({ error: "Invalid base64 content" });
    return;
  }
  if (!Buf || !Buf.length) { res.status(400).json({ error: "Invalid file content" }); return; }
  if (Buf.length > HostMax) { res.status(413).json({ error: TooBig }); return; }
  Size = Buf.length;
  }

  const C = await One("SELECT COUNT(*) AS c FROM hosted_files WHERE user_id = ? AND kind = ?", [uid, kind]);
  if (Number(C?.c || 0) >= HOST_MAX_ITEMS) {
    res.status(403).json({ error: `You can only host up to ${HOST_MAX_ITEMS} ${kind === "media" ? "media items" : "files"}. Delete some to make room.` });
    return;
  }

  let id = null;
  for (let i = 0; i < 5; i++) {
    const candidate = hostShortcode();
    const existing = await One("SELECT id FROM hosted_files WHERE id = ?", [candidate]);
    if (!existing) { id = candidate; break; }
  }
  if (!id) { res.status(500).json({ error: "Could not allocate a unique id" }); return; }

  const path = `${kind}/${uid}/${id}.${ext}`;
  try {
    await SaveFile({
      sql: "INSERT INTO hosted_files (id, user_id, kind, filename, content_type, size, path, content) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      args: [id, uid, kind, name, contentType, Size, path, Buf],
    }, id, uid, uploadId);
  } catch (e) {
    console.error("host prepare insert error:", e);
    res.status(500).json({ error: "Could not store upload" });
    return;
  }

  const appUrl = process.env.APP_URL || "https://sire.lol";
  const slug = kind === "media" ? "i" : "f";
  res.status(200).json({ id, url: `${appUrl}/${slug}/${id}`, size: Size, contentType });
}

async function IsAdmin(uid) {
  if (uid === 1) return true;
  try {
    const R = await Db().execute({ sql: "SELECT is_admin FROM users WHERE id = ?", args: [uid] });
    return Number(R.rows?.[0]?.is_admin || 0) === 1;
  } catch { return false; }
}

async function LogAdmin(adminId, action, targetUid, detail) {
  try {
    await Db().execute({
      sql: "INSERT INTO admin_log (admin_id, action, target_uid, detail) VALUES (?, ?, ?, ?)",
      args: [adminId, action, targetUid || null, detail ? String(detail).slice(0, 500) : null]
    });
  } catch {}
  try {
    await NotifyAdminLog({ AdminId: adminId, Action: action, TargetUid: targetUid || null, Detail: detail });
  } catch {}
}

async function assetChunk(req, res) {
  const uid = await Authed(req, res);
  if (!uid) return;
  const uploadId = String(req.body.uploadId || "");
  const index = Number(req.body.index);
  const total = Number(req.body.total);
  const chunk = String(req.body.chunk || "");
  const chunkType = String(req.body.assetType || "");
  if (!/^[A-Za-z0-9-]{8,64}$/.test(uploadId) || !Number.isInteger(index) || index < 0 || !Number.isInteger(total) || total < 1 || total > 80 || index >= total) {
    res.status(400).json({ error: "Invalid chunk" });
    return;
  }
  if (!ASSET_TYPES.has(chunkType)) { res.status(400).json({ error: "Invalid asset slot" }); return; }
  {
    const premium = await isPremiumUser(uid);
    if (chunkType === "project_video" && !premium) { res.status(403).json({ error: "Project videos are a premium feature." }); return; }
    const maxChunks = Math.ceil((AssetCap(chunkType, premium, uid) * 4) / 3 / UPLOAD_CHUNK_CHARS) + 1;
    if (total > maxChunks) { res.status(413).json({ error: CapHint(chunkType, premium, uid) }); return; }
  }
  if (!chunk.length || chunk.length > UPLOAD_CHUNK_CHARS + 1024) { res.status(400).json({ error: "Invalid chunk size" }); return; }
  // swept first: after the limit check, a full account could never clear its own leftovers
  await Db().execute({ sql: "DELETE FROM upload_chunks WHERE user_id = ? AND created_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-2 hours')", args: [uid] }).catch(() => {});
  // shortcut: 160 parked chunks per account covers two 100MB uploads at once, raise it if uploads get bigger
  const Parked = await One("SELECT COUNT(*) AS c FROM upload_chunks WHERE user_id = ? AND upload_id != ?", [uid, uploadId]);
  if (Number(Parked?.c || 0) >= 160) { res.status(429).json({ error: "Too many unfinished uploads. Try again later." }); return; }
  try {
    await Db().execute({
      sql: "INSERT INTO upload_chunks (upload_id, user_id, idx, data) VALUES (?, ?, ?, ?) ON CONFLICT(upload_id, idx) DO UPDATE SET data = excluded.data WHERE upload_chunks.user_id = excluded.user_id",
      args: [uploadId, uid, index, Buffer.from(chunk, "base64")],
    });
  } catch (e) {
    console.error("asset chunk error:", e);
    res.status(500).json({ error: "Could not store chunk" });
    return;
  }
  res.status(200).json({ ok: true, index });
}

// Checks a chunked upload and gives its size. Answers the request itself and returns null when it can't.
// The pieces are never joined: 100MB is too much for one row or for the server's memory.
async function ChunkedSize(res, uid, uploadId, max, tooBig) {
  if (!/^[A-Za-z0-9-]{8,64}$/.test(uploadId)) { res.status(400).json({ error: "Invalid upload" }); return null; }
  const R = await One("SELECT COUNT(*) AS c, MIN(idx) AS a, MAX(idx) AS b, COALESCE(SUM(LENGTH(data)), 0) AS size FROM upload_chunks WHERE upload_id = ? AND user_id = ?", [uploadId, uid]);
  if (!Number(R?.c) || Number(R.a) !== 0 || Number(R.b) !== Number(R.c) - 1) { res.status(400).json({ error: "Upload expired. Please try again." }); return null; }
  if (!Number(R.size)) { res.status(400).json({ error: "Invalid file content" }); return null; }
  if (Number(R.size) > max) {
    await Db().execute({ sql: "DELETE FROM upload_chunks WHERE upload_id = ? AND user_id = ?", args: [uploadId, uid] }).catch(() => {});
    res.status(413).json({ error: tooBig });
    return null;
  }
  return Number(R.size);
}

// saves the file row, and moves a chunked upload's pieces under it, all or nothing
async function SaveFile(insert, id, uid, uploadId) {
  const Steps = [insert, { sql: "DELETE FROM file_parts WHERE file_id = ?", args: [id] }];
  if (uploadId) {
    Steps.push({ sql: "INSERT INTO file_parts (file_id, idx, data) SELECT ?, idx, data FROM upload_chunks WHERE upload_id = ? AND user_id = ?", args: [id, uploadId, uid] });
    Steps.push({ sql: "DELETE FROM upload_chunks WHERE upload_id = ? AND user_id = ?", args: [uploadId, uid] });
  }
  await Db().batch(Steps, "write");
}

async function assetUpload(req, res) {
  const uid = await Authed(req, res);
  if (!uid) return;

  const assetType = String(req.body.assetType || req.body.type || "");
  if (!ASSET_TYPES.has(assetType)) { res.status(400).json({ error: "Invalid asset slot" }); return; }

  const name = String(req.body.filename || "").trim().toLowerCase();
  const ext = name.includes(".") ? name.split(".").pop() : "";
  const contentType = Object.hasOwn(HOST_MEDIA_TYPES, ext) ? HOST_MEDIA_TYPES[ext] : null;
  if (!contentType) { res.status(400).json({ error: "Unsupported file type. Images, videos, audio and fonts only." }); return; }
  const isBanner = assetType === "project_banner";
  if (isBanner && !contentType.startsWith("image/")) { res.status(400).json({ error: "Project banners have to be an image." }); return; }
  const isVideo = assetType === "project_video";
  if (isVideo && !/^video\/(mp4|webm)$/.test(contentType)) { res.status(400).json({ error: "Use an MP4 or WebM video." }); return; }
  if (assetType.startsWith("seo_") && !/^image\/(png|jpeg|gif|webp)$/.test(contentType)) { res.status(400).json({ error: "Use a PNG, JPG, GIF or WebP image." }); return; }
  const premium = await isPremiumUser(uid);
  if (isVideo && !premium) { res.status(403).json({ error: "Project videos are a premium feature." }); return; }
  const Cap = AssetCap(assetType, premium, uid);

  let Buf = Buffer.alloc(0);
  let Size = 0;
  const uploadId = String(req.body.uploadId || "");
  if (uploadId) {
    Size = await ChunkedSize(res, uid, uploadId, Cap, CapHint(assetType, premium, uid));
    if (Size === null) return;
  } else {
    let Raw = req.body.contentBase64 || req.body.content || null;
    if (typeof Raw === "string" && Raw.startsWith("data:")) {
      const Marker = Raw.indexOf("base64,");
      if (Marker !== -1) Raw = Raw.slice(Marker + 7);
    }
    if (!Raw || typeof Raw !== "string" || !Raw.length) {
      res.status(400).json({ error: "Missing file content." });
      return;
    }
    if (Raw.length > Math.ceil((Cap * 4) / 3) + 1024) {
      res.status(413).json({ error: CapHint(assetType, premium, uid) });
      return;
    }
    try {
      Buf = Buffer.from(Raw, "base64");
    } catch {
      res.status(400).json({ error: "Invalid base64 content" });
      return;
    }
    if (!Buf || !Buf.length) { res.status(400).json({ error: "Invalid file content" }); return; }
    if (Buf.length > Cap) { res.status(413).json({ error: CapHint(assetType, premium, uid) }); return; }
    Size = Buf.length;
  }

  // Project banners and videos get a fresh id per upload: one per project, and never stale in the immutable cache.
  const slot = isBanner || isVideo ? `${assetType}-${hostShortcode()}` : assetType;
  const id = `u${uid}-${slot}`;
  const path = `asset/${uid}/${slot}.${ext}`;
  try {
    await SaveFile({
      sql: "INSERT INTO hosted_files (id, user_id, kind, filename, content_type, size, path, content) VALUES (?, ?, 'asset', ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET filename = excluded.filename, content_type = excluded.content_type, size = excluded.size, path = excluded.path, content = excluded.content",
      args: [id, uid, name, contentType, Size, path, Buf],
    }, id, uid, uploadId);
  } catch (e) {
    console.error("asset upload insert error:", e);
    res.status(500).json({ error: "Could not store upload" });
    return;
  }

  if (isBanner || isVideo) {
    // Drop project files that neither the saved page nor the open editor still points to.
    const keep = JSON.stringify([].concat(req.body.keep || []).slice(0, 4));
    await Db().execute({
      sql: "DELETE FROM hosted_files WHERE user_id = ? AND id LIKE ? AND id != ? AND instr(? || COALESCE((SELECT widgets FROM users WHERE id = ?), ''), id) = 0",
      args: [uid, `u${uid}-${assetType}-%`, id, keep, uid],
    }).catch((e) => console.error("banner prune error:", e));
    // keep is client input, so also cap the count: 4 saved + 4 in the editor + this one.
    await Db().execute({
      sql: "DELETE FROM hosted_files WHERE user_id = ? AND id LIKE ? AND id NOT IN (SELECT id FROM hosted_files WHERE user_id = ? AND id LIKE ? ORDER BY rowid DESC LIMIT 9)",
      args: [uid, `u${uid}-${assetType}-%`, uid, `u${uid}-${assetType}-%`],
    }).catch((e) => console.error("banner cap error:", e));
  }

  const appUrl = process.env.APP_URL || "https://sire.lol";
  res.status(200).json({ id, url: `${appUrl}/i/${id}`, size: Size, contentType });
}

async function hostList(req, res) {
  const uid = await Authed(req, res);
  if (!uid) return;
  try {
    const Rows = await All(
      "SELECT id, kind, filename, content_type, size, views, created_at FROM hosted_files WHERE user_id = ? AND kind IN ('media', 'file') ORDER BY created_at DESC",
      [uid]
    );
    const appUrl = process.env.APP_URL || "https://sire.lol";
    res.status(200).json({ items: Rows.map((r) => ({ ...r, url: `${appUrl}/${r.kind === "media" ? "i" : "f"}/${r.id}` })) });
  } catch (e) {
    console.error("host list error:", e);
    res.status(500).json({ error: "Failed to load" });
  }
}

async function hostDelete(req, res) {
  const uid = await Authed(req, res);
  if (!uid) return;
  const id = String(req.query.id || "");
  if (!id) { res.status(400).json({ error: "Missing id" }); return; }
  const row = await One("SELECT id FROM hosted_files WHERE id = ? AND user_id = ?", [id, uid]);
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  await Db().execute({ sql: "DELETE FROM hosted_files WHERE id = ? AND user_id = ?", args: [id, uid] });
  res.status(200).json({ ok: true });
}

const INLINE_TYPES = /^(image\/(png|jpeg|gif|webp|avif|bmp)|video\/[\w.+-]+|audio\/[\w.+-]+|font\/[\w-]+|text\/plain|application\/pdf)$/i;

function SetFileSafety(res, row) {
  const Type = String(row.content_type || "application/octet-stream");
  res.setHeader("X-Content-Type-Options", "nosniff");
  // The sandbox breaks the built-in PDF viewer, which does not run page scripts on this origin.
  if (Type !== "application/pdf") res.setHeader("Content-Security-Policy", "sandbox");
  const Inline = INLINE_TYPES.test(Type);
  // a neutral type plus nosniff: an uploaded .js cannot be used as a script on this origin
  if (!Inline) res.setHeader("Content-Type", "application/octet-stream");
  if (Inline && row.kind !== "file") return;
  const Name = String(row.filename || "file").replace(/[^\w.\- ]/g, "_");
  res.setHeader("Content-Disposition", `${Inline ? "inline" : "attachment"}; filename="${Name}"`);
}

// Sends part of a file when asked: iPhones will not play a video without this.
function SendBytes(req, res, buffer) {
  res.setHeader("Accept-Ranges", "bytes");
  const M = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers?.range || ""));
  if (!M || (!M[1] && !M[2])) { res.setHeader("Content-Length", buffer.byteLength); res.send(buffer); return; }
  const Size = buffer.byteLength;
  const Start = M[1] ? Number(M[1]) : Math.max(0, Size - Number(M[2]));
  const End = M[1] && M[2] ? Math.min(Number(M[2]), Size - 1) : Size - 1;
  if (Start > End || Start >= Size) { res.status(416).setHeader("Content-Range", `bytes */${Size}`); res.end(); return; }
  res.status(206).setHeader("Content-Range", `bytes ${Start}-${End}/${Size}`).setHeader("Content-Length", End - Start + 1);
  res.send(buffer.subarray(Start, End + 1));
}

// one answer to a player stays this small; it asks again for what comes next
const PART_WINDOW = 4 * 1024 * 1024;

// serves a file kept in pieces, reading only the pieces the answer needs
async function SendParts(req, res, row) {
  const Parts = (await Db().execute({ sql: "SELECT idx, LENGTH(data) AS n FROM file_parts WHERE file_id = ? ORDER BY idx", args: [row.id] })).rows || [];
  const Size = Parts.reduce((t, p) => t + Number(p.n), 0);
  // the caller has already asked for a year of caching, which a miss must not get
  if (!Size) { res.setHeader("Cache-Control", "no-store"); res.status(404).json({ error: "Not found" }); return; }
  res.setHeader("Accept-Ranges", "bytes");
  let Start = 0, End = Size - 1;
  const M = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers?.range || ""));
  if (M && (M[1] || M[2])) {
    Start = M[1] ? Number(M[1]) : Math.max(0, Size - Number(M[2]));
    End = M[1] && M[2] ? Math.min(Number(M[2]), Size - 1) : Size - 1;
    if (Start > End || Start >= Size) { res.status(416).setHeader("Content-Range", `bytes */${Size}`); res.end(); return; }
    if (/^(video|audio)\//.test(String(row.content_type))) End = Math.min(End, Start + PART_WINDOW - 1);
    res.status(206).setHeader("Content-Range", `bytes ${Start}-${End}/${Size}`);
  }
  res.setHeader("Content-Length", End - Start + 1);
  try {
    let At = 0;
    for (const p of Parts) {
      const N = Number(p.n);
      if (At + N > Start && At <= End) {
        const Piece = BlobToBuffer((await One("SELECT data FROM file_parts WHERE file_id = ? AND idx = ?", [row.id, p.idx]))?.data);
        const Bytes = Piece.subarray(Math.max(0, Start - At), Math.min(N, End - At + 1));
        await new Promise((done) => res.write(Bytes, done));
      }
      At += N;
    }
    res.end();
  } catch (e) {
    console.error("send parts error:", e);
    res.destroy();
  }
}

// a suspended or hidden page takes its uploads with it
async function OwnerBlocked(row) {
  return !!(row.user_id && await One("SELECT 1 FROM users WHERE id = ? AND (COALESCE(suspended, 0) = 1 OR COALESCE(hidden, 0) = 1)", [row.user_id]));
}

async function hostServe(req, res) {
  const code = String(req.params?.code || req.query?.code || "").trim().split("?")[0].split("/")[0];
  const viaPath = String(req.path || "").startsWith("/f/");
  const kind = req.query.k === "file" || viaPath ? "file" : "media";
  if (!code) { res.status(404).json({ error: "Not found" }); return; }

  let row = await One("SELECT * FROM hosted_files WHERE id = ? AND kind = ?", [code, kind]);
  if (!row) row = await One("SELECT * FROM hosted_files WHERE id = ?", [code]);
  if (!row || await OwnerBlocked(row)) { res.status(404).json({ error: "Not found" }); return; }

  const buffer = BlobToBuffer(row.content);

  res.status(200)
    .setHeader("Content-Type", row.content_type || "application/octet-stream")
    .setHeader("Cache-Control", "public, max-age=31536000, immutable")
    .setHeader("Access-Control-Allow-Origin", "*");
  SetFileSafety(res, row);
  if (buffer?.length) SendBytes(req, res, buffer);
  else await SendParts(req, res, row);

  // a player asks for one file in many pieces: count the first piece only
  if (req.headers?.range && !/^bytes=0-/.test(req.headers.range)) return;
  try {
    await Db().execute({ sql: "UPDATE hosted_files SET views = ? WHERE id = ?", args: [Number(row.views || 0) + 1, code] });
  } catch {}
}

async function assetServe(req, res) {
  const Raw = String(req.query.p || req.params?.path || "").trim().replace(/^\/+/, "").split("?")[0].split("#")[0];
  if (!Raw || Raw.includes("..") || Raw.length > 300) {
    res.status(400).json({ error: "Invalid path" });
    return;
  }
  const Segs = Raw.split("/").filter(Boolean);
  const Base = Segs.length ? Segs[Segs.length - 1] : "";
  const Candidates = [Raw, Base];
  if (Base.includes(".")) Candidates.push(Base.split(".")[0]);
  let row = null;
  for (const C of Candidates) {
    if (!C) continue;
    row = await One("SELECT * FROM hosted_files WHERE id = ?", [C]);
    if (row) break;
    row = await One("SELECT * FROM hosted_files WHERE path = ?", [C]);
    if (row) break;
  }
  if (!row || await OwnerBlocked(row)) { res.status(404).json({ error: "Not found" }); return; }
  const buffer = BlobToBuffer(row.content);
  res.status(200)
    .setHeader("Content-Type", row.content_type || "application/octet-stream")
    .setHeader("Cache-Control", "public, max-age=31536000, immutable")
    .setHeader("Access-Control-Allow-Origin", "*");
  SetFileSafety(res, row);
  if (buffer?.length) SendBytes(req, res, buffer);
  else await SendParts(req, res, row);
  try {
    await Db().execute({ sql: "UPDATE hosted_files SET views = ? WHERE id = ?", args: [Number(row.views || 0) + 1, row.id] });
  } catch {}
}

const OG_FONT_URL = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,800&display=swap";

// El is built inside ogImage via dynamic import so cold starts skip react/@vercel/og.

async function ogLoadFont() {
  try {
    const css = await (await fetch(OG_FONT_URL)).text();
    const match = css.match(/https:\/\/[^)]+\.woff2/);
    if (!match) return null;
    const buf = await (await fetch(match[0])).arrayBuffer();
    return Buffer.from(buf);
  } catch {
    return null;
  }
}

async function ogAvatarDataUrl(url) {
  try {
    const Own = new URL(process.env.APP_URL || "https://sire.lol").hostname;
    if (![Own, "sire.lol", "www.sire.lol", "cdn.discordapp.com", "lh3.googleusercontent.com"].includes(new URL(url).hostname)) return null;
    const Ctrl = new AbortController();
    const Timer = setTimeout(() => Ctrl.abort(), 8000);
    let res;
    try {
      res = await fetch(url, { signal: Ctrl.signal, redirect: "error" });
    } finally {
      clearTimeout(Timer);
    }
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const type = (res.headers.get("content-type") || "image/png").split(";")[0];
    // raster only: an uploaded SVG or anything else never reaches the image renderer
    if (!/^image\/(png|jpe?g|gif)$/i.test(type)) return null;
    return `data:${type};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  }
}

async function ogImage(req, res) {
  const [{ default: React }, { ImageResponse }] = await Promise.all([import("react"), import("@vercel/og")]);
  const El = (type, props, ...children) => React.createElement(type, props || null, ...children);
  const username = String(req.query.username || "").trim().toLowerCase();
  if (!username) {
    res.status(400).json({ error: "missing username" });
    return;
  }

  let user = await One("SELECT id, username, display_name, avatar_url, background_color FROM users WHERE username = ? LIMIT 1", [username]);
  if (!user) user = await One("SELECT id, username, display_name, avatar_url, background_color FROM users WHERE alias = ? LIMIT 1", [username]);
  if (user) {
    const flags = await One("SELECT suspended, hidden FROM users WHERE id = ?", [user.id]);
    if (Number(flags?.suspended || 0) === 1 || Number(flags?.hidden || 0) === 1) user = null;
  }
  if (!user) {
    res.status(404).json({ error: "not found" });
    return;
  }

  const baseUrl = (process.env.APP_URL || "https://sire.lol").replace(/\/+$/, "");
  const toAbs = (u) => {
    const s = String(u || "");
    if (!s) return null;
    if (/^https?:\/\//i.test(s)) return s;
    if (s.startsWith("/")) return baseUrl + s;
    return null;
  };
  let bgUrl = null;
  try {
    const bgRow = await One("SELECT url FROM assets WHERE user_id = ? AND type = 'background' LIMIT 1", [user.id]);
    bgUrl = toAbs(bgRow?.url);
  } catch {}

  const displayName = user.display_name || user.username;
  const handle = user.username;
  const baseBg = typeof user.background_color === "string" && user.background_color.trim() ? user.background_color.trim().slice(0, 32) : "#080808";
  const [font, avatar, bg] = await Promise.all([
    ogLoadFont(),
    user.avatar_url ? ogAvatarDataUrl(toAbs(user.avatar_url)) : null,
    bgUrl ? ogAvatarDataUrl(bgUrl) : null,
  ]);
  const initials = (displayName || "?").trim().charAt(0).toUpperCase();
  const textStyle = { fontFamily: "Bricolage Grotesque", fontWeight: 800, color: "#ffffff" };

  const tree = El(
    "div",
    {
      style: {
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        overflow: "hidden",
        backgroundColor: baseBg,
      },
    },
    bg
      ? El("img", {
          src: bg,
          style: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%", objectFit: "cover" },
        })
      : null,
    bg
      ? El("div", {
          style: { position: "absolute", top: 0, left: 0, width: "100%", height: "100%", backgroundColor: "rgba(0,0,0,0.55)" },
        })
      : null,
    El(
      "div",
      {
        style: {
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
        },
      },
      avatar
        ? El("img", {
            src: avatar,
            width: 200,
            height: 200,
            style: { borderRadius: 9999, objectFit: "cover", border: "2px solid rgba(255,255,255,0.1)" },
          })
        : El(
            "div",
            {
              style: {
                width: 200,
                height: 200,
                borderRadius: 9999,
                backgroundColor: "rgba(255,255,255,0.08)",
                border: "2px solid rgba(255,255,255,0.1)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              },
            },
            El("span", { style: { ...textStyle, fontSize: 80 } }, initials)
          ),
      El("div", { style: { ...textStyle, marginTop: 36, fontSize: 60, textAlign: "center" } }, displayName),
      El("div", { style: { ...textStyle, fontWeight: 400, marginTop: 14, fontSize: 28, color: "rgba(255,255,255,0.4)", textAlign: "center" } }, `sire.lol/${handle}`)
    )
  );

  const imageResponse = new ImageResponse(tree, {
    width: 1200,
    height: 630,
    fonts: font
      ? [
          { name: "Bricolage Grotesque", data: font, style: "normal", weight: 400 },
          { name: "Bricolage Grotesque", data: font, style: "normal", weight: 800 },
        ]
      : undefined,
  });

  const buf = Buffer.from(await imageResponse.arrayBuffer());
  res.status(200);
  res.setHeader("Content-Type", "image/png");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=86400, stale-while-revalidate=2592000");
  res.send(buf);
}

// http and https only, so a saved project can never carry a javascript: or data: address.
function ProjectLink(raw) {
  try {
    let s = String(raw || "").trim();
    // a bare domain like example.com/page gets https:// (src/lib/widgets.ts does the same)
    if (/^[^\s/:@?#]+\.[^\s/:@?#]+(:\d+)?([/?#]|$)/.test(s)) s = `https://${s}`;
    const u = new URL(s);
    return (u.protocol === "http:" || u.protocol === "https:") && u.href.length <= 500 ? u.href : "";
  } catch {
    return "";
  }
}

export default async function handler(req, res) {
  if (!Db()) {
    res.status(500).json({ error: "Turso not configured" });
    return;
  }
  try {
    await EnsureSchema();
  } catch {}

  if (req.method === "GET") {
    const action = req.query.action;
    if (action === "rev") {
      const TUid = Number(req.query.uid);
      if (!TUid) { res.status(400).json({ error: "missing uid" }); return; }
      const Rs = await Db().execute({ sql: "SELECT updated_at FROM users WHERE id = ?", args: [TUid] });
      res.setHeader("Cache-Control", "no-store");
      res.status(200).json({ rev: String(Rs.rows?.[0]?.updated_at || "") });
      return;
    }
    if (action === "og") return ogImage(req, res);
    if (action === "hostList") return hostList(req, res);
    if (action === "serveMedia" || action === "serveFile" || req.params?.code) return hostServe(req, res);
    if (action === "asset") return assetServe(req, res);
    // These call outside services for anyone, so each address gets a budget.
    if (["track", "lastfm", "roblox", "fortnite"].includes(action) && (await Hit(Db(), `look:${ClientIp(req)}`, 1)) > 120) {
      res.status(429).json({ error: "Slow down" });
      return;
    }
    if (action === "track") return trackInfo(req, res);
    if (action === "lastfm") return lastfmInfo(req, res);
    if (action === "roblox") return robloxInfo(req, res);
    if (action === "fortnite") return fortniteInfo(req, res);
    const uid = await Authed(req, res);
    if (!uid) return;
    const Row = await One("SELECT * FROM users WHERE id = ?", [uid]);
    res.status(200).json({ user: NormalizeUser(Row) });
    return;
  }

  if (req.method === "DELETE") {
    return hostDelete(req, res);
  }

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  if (req.query.action === "hostPrepare") {
    return hostPrepare(req, res);
  }

  if (req.query.action === "assetUpload") {
    return assetUpload(req, res);
  }

  if (req.query.action === "assetChunk") {
    return assetChunk(req, res);
  }

  const { action } = req.body || {};
  const uid = await Authed(req, res);
  if (!uid) return;
  const TouchRev = () => Db().execute({ sql: "UPDATE users SET updated_at = ? WHERE id = ?", args: [new Date().toISOString(), uid] }).catch(() => {});
  TouchRev();

  switch (action) {
    case "update": {
      const data = sanitizeObject(req.body.data, USER_FIELDS);
      if (!data || Object.keys(data).length === 0) {
        res.status(400).json({ error: "No valid fields" });
        return;
      }
      for (const k of INT_FIELDS) {
        if (data[k] !== undefined && data[k] !== null && !Number.isNaN(Number(data[k]))) {
          data[k] = Math.round(Number(data[k]));
        }
      }
      // a null or a non-number would only fail later, as a 500 from a NOT NULL column
      for (const k of ["show_joindate", "show_views", "show_votes", "sparkle_intensity", "country", "click_sound", "profile_layout", "panel_glow_mode"]) {
        if (data[k] === null) delete data[k];
      }
      for (const k of INT_FIELDS) {
        if (data[k] !== undefined && data[k] !== null && Number.isNaN(Number(data[k]))) delete data[k];
      }
      if (data.audio_volume != null) data.audio_volume = Math.max(0, Math.min(100, data.audio_volume));
      if (data.sparkle_intensity !== undefined && data.sparkle_intensity !== null) {
        data.sparkle_intensity = Math.max(1, Math.min(60, data.sparkle_intensity));
      }
      if (data.custom_font_scope !== undefined) {
        data.custom_font_scope = String(data.custom_font_scope) === "name" ? "name" : "all";
      }
      if (data.font !== undefined) {
        data.font = String(data.font).slice(0, 64);
      }
      if (data.panel_glass !== undefined) {
        data.panel_glass = String(data.panel_glass || "");
        if (data.panel_glass && !/^\d{1,3},\d{1,3},\d{1,3}(,\d{1,3})?$/.test(data.panel_glass)) { res.status(400).json({ error: "Invalid glass setting" }); return; }
      }
      // seconds into the card song; 0 means from the beginning / to the end
      for (const key of ["song_start", "song_end"]) {
        if (data[key] !== undefined) data[key] = Math.min(36000, Math.max(0, Math.floor(Number(data[key]) || 0)));
      }
      if (data.song_color !== undefined) {
        data.song_color = String(data.song_color || "").trim().toLowerCase();
        if (data.song_color && !/^#[0-9a-f]{6}$/.test(data.song_color)) { res.status(400).json({ error: "player colour has to be a hex colour" }); return; }
      }
      if (data.badge_color !== undefined) {
        const Hex = String(data.badge_color || "").trim().toLowerCase();
        if (!Hex) data.badge_color = "";
        else if (!/^#[0-9a-f]{6}$/.test(Hex) || !IsNeonHex(Hex)) {
          res.status(400).json({ error: "badge color has to be a bright neon hex" });
          return;
        } else data.badge_color = Hex;
      }
      if (data.embed_buttons !== undefined) {
        let eb = data.embed_buttons;
        if (typeof eb === "string") {
          try { eb = JSON.parse(eb); } catch { eb = []; }
        }
        if (!Array.isArray(eb)) eb = [];
        data.embed_buttons = eb
          .filter((b) => b && typeof b === "object" && !Array.isArray(b))
          .map((b) => {
            let url = String(b.url || "").trim();
            if (url && !/^https?:\/\//i.test(url)) url = `https://${url}`;
            let label = String(b.label || "").trim().slice(0, 80);
            if (!label && url) {
              try { label = new URL(url).hostname.replace(/^www\./, ""); } catch { label = url.slice(0, 80); }
            }
            return { label, url: url.slice(0, 2000) };
          })
          .filter((b) => b.url && /^https?:\/\//i.test(b.url))
          .slice(0, 4);
      }
      if (data.widgets !== undefined) {
        const canFullWidgets = await isPremiumUser(uid);
        const maxPages = canFullWidgets ? 4 : 2;
        let w = data.widgets;
        if (typeof w === "string") {
          try {
            w = JSON.parse(w);
          } catch {
            res.status(400).json({ error: "Invalid widgets" });
            return;
          }
        }
        if (!w || typeof w !== "object" || Array.isArray(w)) {
          res.status(400).json({ error: "Invalid widgets" });
          return;
        }
        // A save that leaves a part out keeps what is stored, so cards and pages can't wipe each other.
        let stored = {};
        try { stored = JSON.parse((await One("SELECT widgets FROM users WHERE id = ?", [uid]))?.widgets) || {}; } catch {}
        if (Array.isArray(stored)) stored = {};
        const { projects: keptProjects, ...kept } = stored;
        w = { ...kept, ...Object.fromEntries(Object.entries(w).filter(([, v]) => v !== null)) };
        // same patterns as src/lib/widgets.ts
        const CARD_VALUES = {
          server: /^[A-Za-z0-9-]{1,32}$/, rpc: /^$/, roblox: /^[A-Za-z0-9_]{1,32}$/, github: /^[A-Za-z0-9-]{1,39}$/,
          twitch: /^[A-Za-z0-9_]{1,25}$/, lastfm: /^[A-Za-z0-9_-]{1,64}$/, clock: /^[A-Za-z0-9_+/-]{1,64}$/,
        };
        for (const k of ["youtube", "instagram", "tiktok", "x", "snapchat", "telegram", "reddit", "steam", "kick", "spotify", "chess", "lichess", "minecraft", "playstation", "osu", "soundcloud", "bluesky", "threads", "pinterest", "letterboxd", "patreon", "kofi"]) {
          CARD_VALUES[k] = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,39}$/;
        }
        for (const k of ["fortnite", "valorant", "xbox"]) CARD_VALUES[k] = /^[\p{L}\p{N}_][^/\\?<>]{0,31}$/u;
        const cards = w.cards ?? [];
        if (!Array.isArray(cards) || cards.length > 12 || !cards.every((x) => x && typeof x.value === "string" && typeof x.kind === "string" && Object.hasOwn(CARD_VALUES, x.kind) && CARD_VALUES[x.kind].test(x.value))) {
          res.status(400).json({ error: "One of your cards isn't valid. Remove it, then save." });
          return;
        }
        const pages = Math.max(1, Math.min(maxPages, Math.round(Number(w.pages) || 1)));
        const a = w.about && typeof w.about === "object" && !Array.isArray(w.about) ? w.about : {};
        const clock = a.clock && typeof a.clock === "object" && !Array.isArray(a.clock) ? a.clock : null;
        const s = w.song && typeof w.song === "object" && !Array.isArray(w.song) ? w.song : {};
        const p = w.projects && typeof w.projects === "object" && !Array.isArray(w.projects) ? w.projects : {};
        const tags = Array.isArray(a.tags)
          ? a.tags.map((t) => String(t || "").trim().slice(0, 32)).filter(Boolean).slice(0, 6)
          : [];
        const dsrv = a.discordServer && typeof a.discordServer === "object" && !Array.isArray(a.discordServer) ? a.discordServer : null;
        const dlm = a.lastfm && typeof a.lastfm === "object" && !Array.isArray(a.lastfm) ? a.lastfm : null;
        const cleanInvite = (() => {
          const s = String(dsrv?.inviteCode || "").trim();
          if (!s) return "";
          const m = s.match(/(?:discord\.gg\/|discord\.com\/invite\/)([a-zA-Z0-9-]+)/);
          return (m ? m[1] : s).slice(0, 32);
        })();
        const cleanLastfm = String(dlm?.username || "").trim().slice(0, 64);
        const drbx = a.roblox && typeof a.roblox === "object" && !Array.isArray(a.roblox) ? a.roblox : null;
        const cleanRoblox = String(drbx?.username || "").trim().replace(/^@/, "").slice(0, 32);
        const SIDE_KEYS = new Set(["rpc", "lastfm", "clock", "server", "roblox"]);
        const cleanSide = Array.isArray(a.side)
          ? [...new Set(a.side.map((k) => String(k || "").trim()))].filter((k) => SIDE_KEYS.has(k)).slice(0, 3)
          : [];
        const links = Array.isArray(p.projects) ? p.projects.map((x) => x?.url) : [p.url];
        if (links.some((l) => String(l || "").trim() && !ProjectLink(l))) {
          res.status(400).json({ error: "A project link isn't a web address. Fix it or clear it, then save." });
          return;
        }
        // a video already saved stays when premium has lapsed; only a new one is refused
        const savedVideos = new Set((keptProjects?.projects || []).map((x) => x?.video).filter(Boolean));
        const projectList = Array.isArray(p.projects)
          ? p.projects
              .filter((x) => x && typeof x === "object" && !Array.isArray(x))
              .slice(0, 4)
              .map((x) => ({
                banner: String(x.banner || "").slice(0, 500),
                video: canFullWidgets || savedVideos.has(x.video) ? String(x.video || "").slice(0, 500) : "",
                name: String(x.name || "").slice(0, 80),
                description: String(x.description || "").slice(0, 200),
                url: ProjectLink(x.url),
                full: x.full === true,
              }))
          : [{
              banner: String(p.banner || "").slice(0, 500),
              name: String(p.name || "").slice(0, 80),
              description: String(p.description || "").slice(0, 200),
              url: ProjectLink(p.url),
            }];
        // The dashboard sends projects: null while they are hidden (under 4 pages); keep what is stored.
        const storedProjects = w.projects ? null : keptProjects || null;
        data.widgets = {
          cards: cards.map(({ kind, value, size }) => (size === "half" || size === "full" ? { kind, value, size } : { kind, value })),
          cardsBelow: !!w.cardsBelow,
          // 0 means the layout's own size
          panel: { w: w.panel?.w ? Math.min(1200, Math.max(320, Math.round(Number(w.panel.w)) || 0)) : 0, h: Math.min(1200, Math.max(0, Math.round(Number(w.panel?.h)) || 0)) },
          tiles: (Array.isArray(w.tiles) ? w.tiles : []).slice(0, 30).filter((t) => t && typeof t?.id === "string" && /^[^<>\\]{1,90}$/.test(t.id)).map((t) => {
            const box = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.round((Number(v) || 0) * 10) / 10));
            return { id: String(t.id), wide: !!t.wide, ...(t.w ? { x: box(t.x, 0, 100), y: box(t.y, 0, 4000), w: box(t.w, 10, 100), h: box(t.h, 20, 2000) } : {}) };
          }),
          skip: ["about", "song", "projects"].filter((k) => Array.isArray(w.skip) && w.skip.includes(k)),
          pages,
          about: {
            title: String(a.title || "About me").slice(0, 80),
            description: String(a.description || "").slice(0, 600),
            clock: clock ? {
              id: typeof clock.id === "string" && clock.id ? String(clock.id).slice(0, 32) : `w${Date.now()}${Math.random().toString(36).slice(2, 6)}`,
              type: "clock",
              label: String(clock.label || "").slice(0, 64),
              timeZone: String(clock.timeZone || "UTC").slice(0, 64),
              mouseFollow: !!clock.mouseFollow,
            } : null,
            tags,
            discordServer: cleanInvite ? { inviteCode: cleanInvite } : null,
            lastfm: cleanLastfm ? { username: cleanLastfm } : null,
            roblox: cleanRoblox ? { username: cleanRoblox } : null,
            side: cleanSide,
          },
          song: { url: String(s.url || "").slice(0, 500) },
          projects: storedProjects || { projects: projectList },
        };
      }
      if (data.desc_lines !== undefined && data.desc_lines !== null && typeof data.desc_lines !== "string" && typeof data.desc_lines !== "number") {
        if (Array.isArray(data.desc_lines)) {
          data.desc_lines = data.desc_lines.map((l) => String(l || "")).slice(0, 20);
        } else {
          data.desc_lines = null;
        }
      }
      // Only a change is checked, so a value saved earlier can be sent again.
      const current = (await One("SELECT * FROM users WHERE id = ?", [uid])) || {};
      const premiumField = Object.keys(data).find((k) => PREMIUM_VALUES[k] && PREMIUM_VALUES[k].has(String(data[k])) && String(data[k]) !== String(current[k]));
      // turning glass off is always allowed
      const newGlass = !!data.panel_glass && data.panel_glass !== String(current.panel_glass || "");
      if ((premiumField || newGlass) && !(await isPremiumUser(uid))) {
        res.status(403).json({ error: "This is a premium feature." });
        return;
      }
      for (const [k, v] of Object.entries(data)) {
        if (k === "widgets" || v === null) continue;
        const isJson = k === "desc_lines" || k === "embed_buttons";
        if (typeof v === "object" && !isJson) { res.status(400).json({ error: `Invalid ${k}` }); return; }
        const max = TEXT_LIMITS[k] || (isJson ? 4000 : 500);
        const text = typeof v === "object" ? JSON.stringify(v) : String(v);
        if (text.length > max && text !== String(current[k])) {
          res.status(400).json({ error: `${k.replace(/_/g, " ")} is too long (max ${max} characters)` });
          return;
        }
      }
      for (const k of ["username", "alias"]) {
        const v = String(data[k] ?? "").trim().toLowerCase();
        if (RESERVED_NAMES.has(v) && v !== String(current[k] || "").toLowerCase()) { res.status(409).json({ error: "That name is reserved" }); return; }
      }
      if (data.username !== undefined) {
        data.username = String(data.username).trim().toLowerCase();
        if (!/^[a-zA-Z0-9_]{1,20}$/.test(data.username)) {
          res.status(400).json({ error: "Username can only contain letters, numbers, and underscores (max 20)" });
          return;
        }
        const clashU = await One("SELECT id FROM users WHERE username = ? AND id != ? LIMIT 1", [data.username, uid]);
        const clashA = await One("SELECT id FROM users WHERE alias = ? AND id != ? LIMIT 1", [data.username, uid]);
        if (clashU || clashA) { res.status(409).json({ error: "Username taken" }); return; }
      }
      if (data.alias !== undefined && data.alias !== null) {
        data.alias = String(data.alias).trim().toLowerCase();
        if (data.alias === "") {
          data.alias = null;
        } else {
          if (!/^[a-zA-Z0-9_]{1,20}$/.test(data.alias)) {
            res.status(400).json({ error: "Alias can only contain letters, numbers, and underscores (max 20)" });
            return;
          }
          const clashU = await One("SELECT id FROM users WHERE username = ? AND id != ? LIMIT 1", [data.alias, uid]);
          const clashA = await One("SELECT id FROM users WHERE alias = ? AND id != ? LIMIT 1", [data.alias, uid]);
          if (clashU || clashA) { res.status(409).json({ error: "Alias taken" }); return; }
        }
      }
      const Keys = Object.keys(data);
      const Sets = Keys.map((K) => `${K} = ?`).join(", ");
      const Vals = Keys.map((K) => SerializeVal(data[K]));
      try {
        await Db().execute({ sql: `UPDATE users SET ${Sets} WHERE id = ?`, args: [...Vals, uid] });
      } catch (e) {
        console.error("me update error:", e);
        res.status(500).json({ error: "Failed to save" });
        return;
      }
      const fresh = await One("SELECT * FROM users WHERE id = ?", [uid]);
      res.status(200).json({ ok: true, user: NormalizeUser(fresh) });
      return;
    }

    case "asset_upsert": {
      const type = String(req.body.type || "");
      const url = String(req.body.url || "");
      if (!ASSET_TYPES.has(type) || !url.startsWith("http") || url.length > 500) {
        res.status(400).json({ error: "Invalid asset" });
        return;
      }
      try {
        await Db().execute({
          sql: "INSERT INTO assets (user_id, type, url) VALUES (?, ?, ?) ON CONFLICT(user_id, type) DO UPDATE SET url = excluded.url",
          args: [uid, type, url],
        });
      } catch (e) {
        console.error("me asset_upsert error:", e);
        res.status(500).json({ error: "Failed to save asset" });
        return;
      }
      res.status(200).json({ ok: true });
      return;
    }

    case "asset_delete": {
      const type = String(req.body.type || "");
      if (!ASSET_TYPES.has(type)) {
        res.status(400).json({ error: "Invalid asset" });
        return;
      }
      await Db().execute({ sql: "DELETE FROM assets WHERE user_id = ? AND type = ?", args: [uid, type] });
      await Db().execute({ sql: "DELETE FROM hosted_files WHERE id = ?", args: [`u${uid}-${type}`] });
      res.status(200).json({ ok: true });
      return;
    }

    case "link_upsert": {
      const platform = String(req.body.platform || "");
      let url = String(req.body.url || "").trim();
      if (!platform || platform.length > 40 || !url) {
        res.status(400).json({ error: "Invalid link" });
        return;
      }
      if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
      if (url.length > 2000) {
        res.status(400).json({ error: "URL too long" });
        return;
      }
      try {
        await Db().execute({
          sql: "INSERT INTO links (user_id, platform, url) VALUES (?, ?, ?) ON CONFLICT(user_id, platform) DO UPDATE SET url = excluded.url",
          args: [uid, platform, url],
        });
      } catch (e) {
        console.error("me link_upsert error:", e);
        res.status(500).json({ error: "Failed to save link" });
        return;
      }
      res.status(200).json({ ok: true });
      return;
    }

    case "link_delete": {
      await Db().execute({ sql: "DELETE FROM links WHERE user_id = ? AND platform = ?", args: [uid, String(req.body.platform || "")] });
      res.status(200).json({ ok: true });
      return;
    }

    case "badge_set":
    case "badge_remove": {
      const badge = String(req.body.badge || "");
      if (!BADGES.has(badge)) {
        res.status(400).json({ error: "Invalid badge" });
        return;
      }
      // admin-granted badges cannot be claimed back, so their owner cannot drop them by accident (or a script) either
      if (action === "badge_remove" && badge !== "halloween" && !(badge === "og" && await OgClaimSlotOpen(uid))) {
        res.status(403).json({ error: "Hide this badge instead. Only an admin can remove it." });
        return;
      }
      if (action === "badge_set") {
        if (badge === "halloween") {
          if (Date.now() >= HALLOWEEN_END_MS) {
            res.status(403).json({ error: "the halloween event has ended" });
            return;
          }
        } else if (badge === "og") {
          if (!(await OgClaimSlotOpen(uid))) {
            res.status(403).json({ error: "the OG badge is limited to the first 100 users" });
            return;
          }
        } else {
          res.status(403).json({ error: "This badge can only be granted by an admin" });
          return;
        }
      }
      if (action === "badge_set") {
        await Db().execute({ sql: "INSERT OR IGNORE INTO badges (user_id, badge) VALUES (?, ?)", args: [uid, badge] });
      } else {
        await Db().execute({ sql: "DELETE FROM badges WHERE user_id = ? AND badge = ?", args: [uid, badge] });
      }
      res.status(200).json({ ok: true });
      return;
    }

    case "badge_pref": {
      const badge = String(req.body.badge || "");
      if (!BADGES.has(badge)) {
        res.status(400).json({ error: "Invalid badge" });
        return;
      }
      const hidden = req.body.hidden === true ? 1 : 0;
      const byName = badge === "verified" && req.body.byName === true ? 1 : 0;
      await Db().execute({ sql: "INSERT INTO badge_prefs (user_id, badge, hidden, by_name) VALUES (?, ?, ?, ?) ON CONFLICT (user_id, badge) DO UPDATE SET hidden = excluded.hidden, by_name = excluded.by_name", args: [uid, badge, hidden, byName] });
      res.status(200).json({ ok: true });
      return;
    }

    case "discord_unlink": {
      const me = await One("SELECT discord_id, provider, provider_id FROM users WHERE id = ?", [uid]);
      if (!me || (!me.discord_id && me.provider !== "discord")) {
        res.status(400).json({ error: "No Discord account linked" });
        return;
      }
      const did = me.discord_id || (me.provider === "discord" ? me.provider_id : null);
      await Db().execute({ sql: "UPDATE users SET discord_id = NULL, discord_rpc_enabled = 0 WHERE id = ?", args: [uid] });
      if (did) {
        try { await Db().execute({ sql: "DELETE FROM discord_presence WHERE discord_id = ?", args: [String(did)] }); } catch {}
      }
      res.status(200).json({ ok: true });
      return;
    }

    case "template_toggle": {
      if (req.body.on !== true) {
        await Db().execute({ sql: "DELETE FROM templates WHERE user_id = ?", args: [uid] });
        res.status(200).json({ ok: true });
        return;
      }
      const user = await One("SELECT * FROM users WHERE id = ?", [uid]);
      if (!user) { res.status(404).json({ error: "User not found" }); return; }
      const t = {};
      for (const f of TEMPLATE_FIELDS) {
        if (f === "tags") continue;
        if (user[f] !== undefined && user[f] !== null) t[f] = user[f];
      }
      if (Array.isArray(req.body.tags)) {
        t.tags = JSON.stringify(req.body.tags.slice(0, 10).map((x) => String(x).toLowerCase().trim()).filter(Boolean));
      } else {
        t.tags = JSON.stringify([]);
      }
      const Cols = Object.keys(t);
      try {
        if (!Cols.length) {
          await Db().execute({ sql: "INSERT OR IGNORE INTO templates (user_id) VALUES (?)", args: [uid] });
        } else {
          const Names = ["user_id", ...Cols].join(", ");
          const Place = ["?", ...Cols.map(() => "?")].join(", ");
          const Sets = Cols.map((C) => `${C} = excluded.${C}`).join(", ");
          const Vals = Cols.map((C) => SerializeVal(t[C]));
          await Db().execute({ sql: `INSERT INTO templates (${Names}) VALUES (${Place}) ON CONFLICT(user_id) DO UPDATE SET ${Sets}`, args: [uid, ...Vals] });
        }
      } catch (e) {
        console.error("me template_toggle error:", e);
        res.status(500).json({ error: "Failed to save template" });
        return;
      }
      res.status(200).json({ ok: true, tags: JSON.parse(t.tags) });
      return;
    }

    case "template_install": {
      const targetUserId = Number(req.body.targetUserId);
      if (!targetUserId || targetUserId === uid) { res.status(400).json({ error: "Invalid target" }); return; }
      const exists = await One("SELECT t.user_id FROM templates t JOIN users u ON u.id = t.user_id WHERE t.user_id = ? AND COALESCE(u.suspended, 0) = 0 AND COALESCE(u.hidden, 0) = 0 LIMIT 1", [targetUserId]);
      if (!exists) { res.status(404).json({ error: "Template not found" }); return; }
      await Db().execute({ sql: "INSERT OR IGNORE INTO template_installs (user_id, template_user_id) VALUES (?, ?)", args: [uid, targetUserId] });
      // a template is a look: the maker's avatar, search preview and project files stay theirs
      const Assets = (await All("SELECT type, url FROM assets WHERE user_id = ?", [targetUserId])).filter((a) => !/^(profile_avatar|seo_|project_)/.test(a.type));
      // a phone background left from before would hide the template's background on phones
      if (Assets.some((a) => /^(video_)?background$/.test(a.type))) await Db().execute({ sql: "DELETE FROM assets WHERE user_id = ? AND type IN ('background_mobile', 'video_background_mobile')", args: [uid] });
      for (const A of Assets) {
        await Db().execute({ sql: "INSERT INTO assets (user_id, type, url) VALUES (?, ?, ?) ON CONFLICT(user_id, type) DO UPDATE SET url = excluded.url", args: [uid, A.type, A.url] });
      }
      res.status(200).json({ ok: true, assets: Assets.length });
      return;
    }

    case "template_favorite": {
      const targetUserId = Number(req.body.targetUserId);
      if (!targetUserId || targetUserId === uid) { res.status(400).json({ error: "Invalid target" }); return; }
      const exists = await One("SELECT t.user_id FROM templates t JOIN users u ON u.id = t.user_id WHERE t.user_id = ? AND COALESCE(u.suspended, 0) = 0 AND COALESCE(u.hidden, 0) = 0 LIMIT 1", [targetUserId]);
      if (!exists) { res.status(404).json({ error: "Template not found" }); return; }
      await Db().execute({ sql: "INSERT OR IGNORE INTO template_favorites (user_id, template_user_id) VALUES (?, ?)", args: [uid, targetUserId] });
      res.status(200).json({ ok: true });
      return;
    }

    case "template_unfavorite": {
      const targetUserId = Number(req.body.targetUserId);
      if (!targetUserId) { res.status(400).json({ error: "Invalid target" }); return; }
      await Db().execute({ sql: "DELETE FROM template_favorites WHERE user_id = ? AND template_user_id = ?", args: [uid, targetUserId] });
      res.status(200).json({ ok: true });
      return;
    }

    case "template_favorites": {
      const rows = await All("SELECT template_user_id FROM template_favorites WHERE user_id = ?", [uid]);
      res.status(200).json({ favorites: rows.map((r) => r.template_user_id) });
      return;
    }

    case "delete_account": {
      try {
        await PurgeRows(uid);
        await Db().execute({ sql: "DELETE FROM users WHERE id = ?", args: [uid] });
        await RevokeUser(Db(), uid);
      } catch (e) {
        console.error("me delete_account error:", e);
        res.status(500).json({ error: "Failed to delete account" });
        return;
      }
      res.setHeader("Set-Cookie", CLEAR_COOKIE);
      res.status(200).json({ ok: true });
      return;
    }

    case "admin_delete_user": {
      if (!(await IsAdmin(uid))) { res.status(403).json({ error: "Forbidden" }); return; }
      const targetUid = Number(req.body.targetUid);
      if (!targetUid) { res.status(400).json({ error: "Missing targetUid" }); return; }
      if (targetUid === 1) { res.status(403).json({ error: "That account cannot be deleted" }); return; }
      await PurgeRows(targetUid);
      try {
        await Db().execute({ sql: "DELETE FROM users WHERE id = ?", args: [targetUid] });
        await RevokeUser(Db(), targetUid);
      } catch (e) {
        console.error("me admin_delete_user error:", e);
        res.status(500).json({ error: "Failed to delete user" });
        return;
      }
      await LogAdmin(uid, "delete_user", targetUid, null);
      res.status(200).json({ ok: true });
      return;
    }

    case "admin_badge_set":
    case "admin_badge_remove": {
      if (!(await IsAdmin(uid))) { res.status(403).json({ error: "Forbidden" }); return; }
      const targetUid = Number(req.body.targetUid);
      const badge = String(req.body.badge || "");
      if (!targetUid || !BADGES.has(badge)) {
        res.status(400).json({ error: "Invalid input" });
        return;
      }
      if (action === "admin_badge_set") {
        await Db().execute({ sql: "INSERT OR IGNORE INTO badges (user_id, badge) VALUES (?, ?)", args: [targetUid, badge] });
      } else {
        await Db().execute({ sql: "DELETE FROM badges WHERE user_id = ? AND badge = ?", args: [targetUid, badge] });
      }
      await LogAdmin(uid, action === "admin_badge_set" ? "badge_set" : "badge_remove", targetUid, badge);
      Db().execute({ sql: "UPDATE users SET updated_at = ? WHERE id = ?", args: [new Date().toISOString(), targetUid] }).catch(() => {});
      res.status(200).json({ ok: true });
      return;
    }

    case "admin_set_admin": {
      if (!(await IsAdmin(uid))) { res.status(403).json({ error: "Forbidden" }); return; }
      const targetUid = Number(req.body.targetUid);
      const admin = req.body.admin === true || req.body.admin === 1 || req.body.admin === "1";
      if (!targetUid) { res.status(400).json({ error: "Missing targetUid" }); return; }
      if (targetUid === 1) { res.status(403).json({ error: "That account is always admin" }); return; }
      try {
        await Db().execute({ sql: "UPDATE users SET is_admin = ? WHERE id = ?", args: [admin ? 1 : 0, targetUid] });
        await LogAdmin(uid, admin ? "grant_admin" : "revoke_admin", targetUid, null);
      } catch (e) {
        console.error("me admin_set_admin error:", e);
        res.status(500).json({ error: "Failed to update admin" });
        return;
      }
      res.status(200).json({ ok: true, admin });
      return;
    }

    case "admin_suspend":
    case "admin_hide": {
      if (!(await IsAdmin(uid))) { res.status(403).json({ error: "Forbidden" }); return; }
      const targetUid = Number(req.body.targetUid);
      const col = action === "admin_suspend" ? "suspended" : "hidden";
      const val = req.body.value === true || req.body.value === 1 || req.body.value === "1" ? 1 : 0;
      if (!targetUid) { res.status(400).json({ error: "Missing targetUid" }); return; }
      if (targetUid === 1) { res.status(403).json({ error: "That account cannot be touched" }); return; }
      const reason = String(req.body.reason || "").trim().slice(0, 200) || null;
      if (action === "admin_suspend") {
        await Db().execute({ sql: "UPDATE users SET suspended = ?, suspended_reason = ? WHERE id = ?", args: [val, val ? reason : null, targetUid] });
        if (val) await RevokeUser(Db(), targetUid);
        await LogAdmin(uid, val ? "suspended" : "unsuspended", targetUid, val ? reason : null);
        res.status(200).json({ ok: true, suspended: !!val, reason: val ? reason : null });
      } else {
        await Db().execute({ sql: `UPDATE users SET ${col} = ? WHERE id = ?`, args: [val, targetUid] });
        await LogAdmin(uid, val ? col : `un${col}`, targetUid, null);
        res.status(200).json({ ok: true, [col]: !!val });
      }
      return;
    }

    case "admin_reset_views":
    case "admin_reset_likes":
    case "admin_reset_dislikes": {
      if (!(await IsAdmin(uid))) { res.status(403).json({ error: "Forbidden" }); return; }
      const targetUid = Number(req.body.targetUid);
      if (!targetUid) { res.status(400).json({ error: "Missing targetUid" }); return; }
      if (targetUid === 1) { res.status(403).json({ error: "That account cannot be touched" }); return; }
      const kind = action === "admin_reset_views" ? "views" : action === "admin_reset_likes" ? "likes" : "dislikes";
      const reason = String(req.body.reason || "").trim().slice(0, 200);
      if (!reason) { res.status(400).json({ error: "Add a reason — it will be shown to the user" }); return; }
      const sql = kind === "views"
        ? "DELETE FROM page_views WHERE user_id = ?"
        : "DELETE FROM profile_votes WHERE user_id = ? AND vote = ?";
      const args = kind === "views" ? [targetUid] : [targetUid, kind === "likes" ? 1 : -1];
      const before = await One(
        kind === "views" ? "SELECT COUNT(*) AS c FROM page_views WHERE user_id = ?" : "SELECT COUNT(*) AS c FROM profile_votes WHERE user_id = ? AND vote = ?",
        args
      );
      const wiped = Number(before?.c || 0);
      await Db().execute({ sql, args });
      const cur = await One("SELECT reset_notices FROM users WHERE id = ?", [targetUid]);
      let arr = ParseJson(cur?.reset_notices, []);
      if (!Array.isArray(arr)) arr = [];
      arr.push({ kind, reason, at: new Date().toISOString() });
      arr = arr.slice(-5);
      await Db().execute({ sql: "UPDATE users SET reset_notices = ? WHERE id = ?", args: [JSON.stringify(arr), targetUid] });
      await LogAdmin(uid, `reset_${kind}`, targetUid, `${wiped} ${kind} wiped — reason: ${reason}`);
      res.status(200).json({ ok: true, wiped });
      return;
    }

    case "dismiss_notices": {
      await Db().execute({ sql: "UPDATE users SET reset_notices = NULL WHERE id = ?", args: [uid] });
      res.status(200).json({ ok: true });
      return;
    }

    case "admin_rename": {
      if (!(await IsAdmin(uid))) { res.status(403).json({ error: "Forbidden" }); return; }
      const targetUid = Number(req.body.targetUid);
      const username = String(req.body.username || "").trim().toLowerCase();
      if (!targetUid) { res.status(400).json({ error: "Missing targetUid" }); return; }
      if (targetUid === 1) { res.status(403).json({ error: "That account cannot be renamed" }); return; }
      if (!/^[a-z0-9_]{1,20}$/.test(username)) { res.status(400).json({ error: "Invalid username (a-z, 0-9, _, max 20)" }); return; }
      if (RESERVED_NAMES.has(username)) { res.status(409).json({ error: "That name is reserved" }); return; }
      const clashU = await One("SELECT id FROM users WHERE username = ? AND id != ? LIMIT 1", [username, targetUid]);
      const clashA = await One("SELECT id FROM users WHERE alias = ? AND id != ? LIMIT 1", [username, targetUid]);
      if (clashU || clashA) { res.status(409).json({ error: "Username is taken" }); return; }
      const before = await One("SELECT username FROM users WHERE id = ?", [targetUid]);
      await Db().execute({ sql: "UPDATE users SET username = ? WHERE id = ?", args: [username, targetUid] });
      await LogAdmin(uid, "rename", targetUid, `${before?.username} -> ${username}`);
      res.status(200).json({ ok: true, username });
      return;
    }

    case "admin_template_delete": {
      if (!(await IsAdmin(uid))) { res.status(403).json({ error: "Forbidden" }); return; }
      const targetUid = Number(req.body.targetUid);
      if (!targetUid) { res.status(400).json({ error: "Missing targetUid" }); return; }
      await Db().execute({ sql: "DELETE FROM templates WHERE user_id = ?", args: [targetUid] });
      await LogAdmin(uid, "template_delete", targetUid, null);
      res.status(200).json({ ok: true });
      return;
    }

    case "admin_stats": {
      if (!(await IsAdmin(uid))) { res.status(403).json({ error: "Forbidden" }); return; }
      const D = Db();
      const [uTotal, views, views7, signups, storage] = await Promise.all([
        D.execute("SELECT COUNT(*) AS c FROM users"),
        D.execute("SELECT COUNT(*) AS c FROM page_views"),
        D.execute("SELECT COUNT(*) AS c FROM page_views WHERE viewed_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-7 days')"),
        D.execute("SELECT substr(created_at, 1, 10) AS d, COUNT(*) AS c FROM users WHERE created_at >= strftime('%Y-%m-%dT%H:%M:%fZ','now','-30 days') GROUP BY d ORDER BY d"),
        D.execute("SELECT COUNT(*) AS files, COALESCE(SUM(size), 0) AS bytes FROM hosted_files"),
      ]);
      res.status(200).json({
        ok: true,
        users: Number(uTotal.rows?.[0]?.c || 0),
        views: Number(views.rows?.[0]?.c || 0),
        views7d: Number(views7.rows?.[0]?.c || 0),
        signups30d: (signups.rows || []).map((R) => ({ day: R.d, count: Number(R.c) })),
        files: Number(storage.rows?.[0]?.files || 0),
        bytes: Number(storage.rows?.[0]?.bytes || 0),
      });
      return;
    }

    case "admin_storage": {
      if (!(await IsAdmin(uid))) { res.status(403).json({ error: "Forbidden" }); return; }
      const Rs = await Db().execute({
        sql: `SELECT h.user_id, u.username, COUNT(*) AS files, COALESCE(SUM(h.size), 0) AS bytes
          FROM hosted_files h LEFT JOIN users u ON u.id = h.user_id
          GROUP BY h.user_id ORDER BY bytes DESC LIMIT 50`,
        args: []
      });
      res.status(200).json({ ok: true, rows: Rs.rows || [] });
      return;
    }

    case "admin_storage_files": {
      if (!(await IsAdmin(uid))) { res.status(403).json({ error: "Forbidden" }); return; }
      const targetUid = Number(req.body.targetUid);
      if (!targetUid) { res.status(400).json({ error: "Missing targetUid" }); return; }
      const Rs = await Db().execute({
        sql: "SELECT id, kind, filename, content_type, size, size AS bytes, created_at FROM hosted_files WHERE user_id = ? ORDER BY created_at DESC",
        args: [targetUid]
      });
      res.status(200).json({ ok: true, files: Rs.rows || [] });
      return;
    }

    case "admin_storage_file_delete": {
      if (!(await IsAdmin(uid))) { res.status(403).json({ error: "Forbidden" }); return; }
      const fileId = String(req.body.fileId || "");
      if (!fileId) { res.status(400).json({ error: "Missing fileId" }); return; }
      const row = await One("SELECT user_id, filename FROM hosted_files WHERE id = ?", [fileId]);
      if (!row) { res.status(404).json({ error: "File not found" }); return; }
      await Db().execute({ sql: "DELETE FROM hosted_files WHERE id = ?", args: [fileId] });
      if (String(fileId).startsWith("u")) {
        const atype = String(fileId).split("-").slice(1).join("-");
        if (atype) await Db().execute({ sql: "DELETE FROM assets WHERE user_id = ? AND type = ?", args: [row.user_id, atype] });
      }
      await LogAdmin(uid, "file_delete", Number(row.user_id), `${fileId} (${row.filename})`);
      res.status(200).json({ ok: true });
      return;
    }

    case "admin_storage_wipe": {
      if (!(await IsAdmin(uid))) { res.status(403).json({ error: "Forbidden" }); return; }
      const targetUid = Number(req.body.targetUid);
      if (!targetUid) { res.status(400).json({ error: "Missing targetUid" }); return; }
      if (targetUid === 1) { res.status(403).json({ error: "That account cannot be wiped" }); return; }
      const gone = await Db().execute({
        sql: "DELETE FROM hosted_files WHERE user_id = ? AND id NOT GLOB 'u*'",
        args: [targetUid]
      });
      await LogAdmin(uid, "storage_wipe", targetUid, `${Number(gone.rowsAffected || 0)} files (profile assets kept)`);
      res.status(200).json({ ok: true, deleted: Number(gone.rowsAffected || 0) });
      return;
    }

    case "admin_alts": {
      if (!(await IsAdmin(uid))) { res.status(403).json({ error: "Forbidden" }); return; }
      const targetUid = Number(req.body.targetUid);
      if (!targetUid) { res.status(400).json({ error: "Missing targetUid" }); return; }
      const me = await One("SELECT id, signup_ip, email FROM users WHERE id = ?", [targetUid]);
      if (!me) { res.status(404).json({ error: "User not found" }); return; }
      let alts = [];
      if (me.signup_ip && me.signup_ip !== "unknown") {
        const Rs = await Db().execute({
          sql: "SELECT id, username, alias, email, created_at FROM users WHERE signup_ip = ? AND id != ? ORDER BY created_at LIMIT 50",
          args: [me.signup_ip, targetUid]
        });
        alts = Rs.rows || [];
      }
      res.status(200).json({ ok: true, ip: me.signup_ip || null, alts });
      return;
    }

    case "admin_log_list": {
      if (!(await IsAdmin(uid))) { res.status(403).json({ error: "Forbidden" }); return; }
      const Rs = await Db().execute({
        sql: `SELECT l.id, l.admin_id, u.username AS admin_name, l.action, l.target_uid, t.username AS target_name, l.detail, l.created_at
          FROM admin_log l LEFT JOIN users u ON u.id = l.admin_id LEFT JOIN users t ON t.id = l.target_uid
          ORDER BY l.id DESC LIMIT 100`,
        args: []
      });
      res.status(200).json({ ok: true, log: Rs.rows || [] });
      return;
    }

    default:
      res.status(400).json({ error: "Unknown action" });
  }
}

async function trackInfo(req, res) {
  const url = String(req.query.url || "");
  const m = url.match(/open\.spotify\.com\/track\/([a-zA-Z0-9]+)/);
  const id = m ? m[1] : null;
  if (!id) {
    res.status(400).json({ error: "Invalid Spotify URL" });
    return;
  }
  let title = "", artist = "", previewUrl = "", duration = 0, image = "", color = "", ytId = "";
  try {
    const r = await fetch(`https://open.spotify.com/embed/track/${id}`, {
      headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36" },
    });
    const html = await r.text();
    const m2 = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/);
    if (m2) {
      try {
        const json = JSON.parse(m2[1]);
        const entity = json?.props?.pageProps?.state?.data?.entity;
        if (entity) {
          title = String(entity.name || "");
          artist = Array.isArray(entity.artists) && entity.artists[0]?.name ? String(entity.artists[0].name) : "";
          previewUrl = String(entity.audioPreview?.url || entity.previewUrl || "");
          duration = Math.round(Number(entity.duration || 0) / 1000);
          const vi = entity.visualIdentity || {};
          if (Array.isArray(vi.image) && vi.image[0]?.url) image = String(vi.image[0].url);
          const bg = vi.backgroundBase;
          if (bg && typeof bg.red === "number" && typeof bg.green === "number" && typeof bg.blue === "number") {
            color = `rgb(${Math.round(bg.red)},${Math.round(bg.green)},${Math.round(bg.blue)})`;
          }
        }
      } catch {}
    }
  } catch (e) {
    console.error("spotify embed error:", e);
  }
  let synced = null;
  if (title && artist) {
    synced = await fetchSyncedLyrics(artist, title);
    try {
      const q = encodeURIComponent(`${artist} ${title} official audio`);
      const yt = await fetch(`https://www.youtube.com/results?search_query=${q}`, {
        headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36" },
      });
      ytId = pickYoutubeId(await yt.text());
    } catch {}
  }
  res.status(200).json({ title, artist, previewUrl, duration, synced, image, color, ytId });
}

async function lastfmInfo(req, res) {
  const username = String(req.query.user || "").trim().slice(0, 64);
  const key = process.env.LASTFM_API_KEY || "";
  if (!username) { res.status(400).json({ error: "Missing user" }); return; }
  const notSetUp = (why) => {
    console.error(`lastfm: ${why}`);
    res.status(503).json({ error: "Last.fm isn't set up on this site (LASTFM_API_KEY)." });
  };
  if (!key) { notSetUp("LASTFM_API_KEY is not set"); return; }
  try {
    const base = `https://ws.audioscrobbler.com/2.0/?api_key=${encodeURIComponent(key)}&format=json&user=${encodeURIComponent(username)}`;
    const [infoR, recentR] = await Promise.all([
      fetch(`${base}&method=user.getinfo`),
      fetch(`${base}&method=user.getrecenttracks&limit=4&extended=0`),
    ]);
    const info = await infoR.json().catch(() => null);
    // Last.fm's own codes: 6 no such user, 10 bad key, 26 key suspended
    if (info?.error === 10 || info?.error === 26) { notSetUp("LASTFM_API_KEY was rejected by Last.fm"); return; }
    if (info?.error === 6) { res.status(404).json({ error: "Last.fm user not found" }); return; }
    if (!infoR.ok) { res.status(502).json({ error: "Last.fm fetch failed" }); return; }
    // some users hide their recent tracks; that must not hide the whole card
    const recent = recentR.ok ? await recentR.json().catch(() => null) : null;
    const u = info?.user;
    if (!u || u.name === undefined) { res.status(404).json({ error: "Last.fm user not found" }); return; }
    const pickImg = (arr) => {
      if (!Array.isArray(arr)) return "";
      const big = arr.find((x) => x && (x.size === "extralarge" || x.size === "large") && x["#text"]);
      const any = arr.find((x) => x && x["#text"]);
      return String((big || any || {})["#text"] || "");
    };
    const tracks = Array.isArray(recent?.recenttracks?.track) ? recent.recenttracks.track.slice(0, 4) : [];
    res.setHeader("Cache-Control", "public, max-age=60, s-maxage=300, stale-while-revalidate=600");
    res.status(200).json({
      name: String(u.name || username),
      playcount: Number(u.playcount || 0),
      artistCount: Number(u.artist_count || 0),
      image: pickImg(u.image),
      tracks: tracks.map((t) => ({
        name: String(t.name || ""),
        artist: String(t.artist?.["#text"] || t.artist || ""),
        image: pickImg(t.image),
        uts: t.date?.uts ? Number(t.date.uts) : 0,
        nowPlaying: !!(t["@attr"] && t["@attr"].nowplaying === "true"),
      })),
    });
  } catch (e) {
    console.error("lastfm error:", e);
    res.status(502).json({ error: "Last.fm fetch failed" });
  }
}

async function robloxInfo(req, res) {
  const username = String(req.query.user || "").trim().replace(/^@/, "").slice(0, 32);
  if (!username) { res.status(400).json({ error: "Missing user" }); return; }
  const Ctrl = new AbortController();
  const Timer = setTimeout(() => Ctrl.abort(), 12000);
  const rj = async (url, init) => {
    try {
      const r = await fetch(url, { ...init, signal: Ctrl.signal });
      if (!r.ok) return null;
      return await r.json().catch(() => null);
    } catch { return null; }
  };
  try {
    const resolved = await rj("https://users.roblox.com/v1/usernames/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usernames: [username], excludeBannedUsers: true }),
    });
    const match = resolved?.data?.[0];
    if (!match?.id) { res.status(404).json({ error: "Roblox user not found" }); return; }
    const uid = Number(match.id);
    // Rolimons is undocumented: its own short limit, and the card shows a dash on failure
    const rolimons = (path) => fetch(`https://api.rolimons.com/players/v1/${path}/${uid}`, { signal: AbortSignal.timeout(4000) })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null);
    const [detail, friends, followers, thumb, player, assets] = await Promise.all([
      rj(`https://users.roblox.com/v1/users/${uid}`),
      rj(`https://friends.roblox.com/v1/users/${uid}/friends/count`),
      rj(`https://friends.roblox.com/v1/users/${uid}/followers/count`),
      rj(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${uid}&size=180x180&format=Png&isCircular=false`),
      rolimons("playerinfo"),
      rolimons("playerassets"),
    ]);
    if (!detail?.name) { res.status(404).json({ error: "Roblox user not found" }); return; }
    res.setHeader("Cache-Control", "public, max-age=60, s-maxage=300, stale-while-revalidate=600");
    res.status(200).json({
      id: uid,
      name: String(detail.name),
      displayName: String(detail.displayName || detail.name),
      created: String(detail.created || ""),
      avatar: String(thumb?.data?.[0]?.imageUrl || ""),
      friends: friends?.count === undefined || friends?.count === null ? null : Number(friends.count),
      followers: followers?.count === undefined || followers?.count === null ? null : Number(followers.count),
      rap: typeof player?.rap === "number" ? player.rap : null,
      limiteds: assets?.playerAssets ? Object.values(assets.playerAssets).reduce((n, ids) => n + (Array.isArray(ids) ? ids.length : 0), 0) : null,
    });
  } catch (e) {
    console.error("roblox error:", e);
    res.status(502).json({ error: "Roblox fetch failed" });
  } finally {
    clearTimeout(Timer);
  }
}

// stats need a key from fortnite-api.com; without one the card is just a link
async function fortniteInfo(req, res) {
  const name = String(req.query.user || "").trim().slice(0, 32);
  // the key saved in the database wins, so it can be changed without the host's settings
  const key = (await One("SELECT value FROM site_secrets WHERE name = 'fortnite_api_key'").catch(() => null))?.value || process.env.FORTNITE_API_KEY;
  if (!name || !key) { res.status(404).json({ error: "No stats", why: name ? "no key" : "no name" }); return; }
  try {
    const r = await fetch(`https://fortnite-api.com/v2/stats/br/v2?name=${encodeURIComponent(name)}`, { headers: { Authorization: key }, signal: AbortSignal.timeout(8000) });
    const o = r.ok ? (await r.json())?.data?.stats?.all?.overall : null;
    // Fortnite's own status code tells a bad key (401) from a private or unknown player (403, 404)
    if (!o) { res.status(404).json({ error: "No stats", why: r.status }); return; }
    res.setHeader("Cache-Control", "public, max-age=60, s-maxage=600, stale-while-revalidate=600");
    res.status(200).json({ wins: Number(o.wins), kills: Number(o.kills), kd: Number(o.kd) });
  } catch (e) {
    console.error("fortnite error:", e);
    res.status(502).json({ error: "Fortnite fetch failed" });
  }
}

async function fetchSyncedLyrics(artist, title) {
  try {
    const r = await fetch(`https://lrclib.net/api/get?artist_name=${encodeURIComponent(artist)}&track_name=${encodeURIComponent(title)}`);
    if (r.ok) {
      const j = await r.json();
      if (j && typeof j.syncedLyrics === "string" && j.syncedLyrics.trim()) return j.syncedLyrics;
    }
  } catch {}
  try {
    const r = await fetch(`https://lrclib.net/api/search?q=${encodeURIComponent(`${title} ${artist}`.trim())}`);
    if (!r.ok) return null;
    const arr = await r.json();
    if (!Array.isArray(arr)) return null;
    const syncedRes = arr.filter((x) => x && typeof x.syncedLyrics === "string" && x.syncedLyrics.trim());
    if (syncedRes.length === 0) return null;
    const t = title.toLowerCase().replace(/[\(\[].*?[\)\]]/g, "").trim();
    const a = artist.toLowerCase();
    const score = (x) => {
      const tn = String(x.trackName || "").toLowerCase().replace(/[\(\[].*?[\)\]]/g, "").trim();
      const an = String(x.artistName || "").toLowerCase();
      return (tn === t ? 3 : tn.includes(t) || t.includes(tn) ? 2 : 0) + (an === a ? 2 : an.includes(a) || a.includes(an) ? 1 : 0);
    };
    syncedRes.sort((x, y) => score(y) - score(x));
    return syncedRes[0].syncedLyrics;
  } catch {}
  return null;
}

function pickYoutubeId(html) {
  try {
    const m = html.match(/var ytInitialData = (\{.*?\});<\/script>/s);
    if (!m) return "";
    const data = JSON.parse(m[1]);
    const contents = data?.contents?.twoColumnSearchResultsRenderer?.primaryContents?.sectionListRenderer?.contents || [];
    let first = "";
    let topic = "";
    for (const sec of contents) {
      const items = sec?.itemSectionRenderer?.contents || [];
      for (const item of items) {
        const v = item?.videoRenderer;
        if (!v || !v.videoId) continue;
        if (!first) first = v.videoId;
        const owner = v?.ownerText?.runs?.[0]?.text || "";
        if (owner.includes("Topic")) { topic = v.videoId; break; }
      }
      if (topic) break;
    }
    return topic || first;
  } catch {
    return "";
  }
}

function sanitizeObject(obj, allowed) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
  const out = {};
  for (const key of Object.keys(obj)) {
    if (allowed.has(key)) out[key] = obj[key];
  }
  return out;
}

export const config = { supportsResponseStreaming: true };
