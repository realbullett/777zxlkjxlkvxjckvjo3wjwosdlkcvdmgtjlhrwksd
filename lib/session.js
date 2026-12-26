import crypto from "crypto";
import { ClientIp, Hit } from "./limit.js";

export const SESSION_MAX_AGE = 30 * 24 * 60 * 60;
export const VIEW_MIN_MS = 3000;
const VIEW_MAX_MS = 24 * 60 * 60 * 1000;
const VIEW_MAX_USES = 20; // one view plus a generous number of vote clicks

// Never a public fallback. Without SESSION_SECRET the key is derived from the database
// token, which the server already has; rotating that token signs everyone out.
function GetSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  const Db = process.env.TURSO_AUTH_TOKEN;
  if (!Db) throw new Error("Set SESSION_SECRET or TURSO_AUTH_TOKEN");
  return crypto.createHmac("sha256", Db).update("sire-session-v1").digest("hex");
}

function Mac(Data) {
  const Secret = GetSecret();
  return crypto.createHmac("sha256", Secret).update(Data).digest("hex");
}

function MacOk(Data, Sig) {
  const Want = Buffer.from(Mac(Data));
  const Got = Buffer.from(String(Sig || ""));
  return Got.length === Want.length && crypto.timingSafeEqual(Got, Want);
}

export function SignUid(Uid) {
  const Now = Date.now();
  const Data = `${Uid}.${Math.floor(Now / 1000) + SESSION_MAX_AGE}.${Now}`;
  return Buffer.from(`${Data}:${Mac(Data)}`).toString("base64url");
}

// Signature and expiry only. Tokens without an expiry and issue time are no longer accepted.
function ParseToken(Token) {
  try {
    const [Data, Sig] = Buffer.from(String(Token || ""), "base64url").toString().split(":");
    const Parts = /^(\d+)\.(\d+)\.(\d+)$/.exec(Data || "");
    if (!Parts || !MacOk(Data, Sig)) return null;
    if (Number(Parts[2]) < Date.now() / 1000) return null;
    return { Uid: Number(Parts[1]), At: Number(Parts[3]), Sig };
  } catch {
    return null;
  }
}

export const UnsignToken = (Token) => ParseToken(Token)?.Uid ?? null;

export const CookieToken = (req) => (req.headers?.cookie || "").match(/(?:^|;\s*)sl_session=([^;]+)/)?.[1] || "";

// For cookie-authenticated writes: the browser says where the request came from.
export function SameOrigin(req) {
  const Site = req.headers["sec-fetch-site"];
  if (Site) return Site === "same-origin" || Site === "none";
  const Origin = req.headers.origin;
  if (!Origin) return true; // not a browser, so there is no cookie to ride on
  try {
    const From = new URL(Origin).host;
    const App = process.env.APP_URL ? new URL(process.env.APP_URL).host : "";
    return [req.headers.host, req.headers["x-forwarded-host"], App].includes(From);
  } catch {
    return false;
  }
}

async function Mark(Db, Key, Value) {
  const Until = new Date(Date.now() + SESSION_MAX_AGE * 1000).toISOString();
  await Db.execute({ sql: "INSERT OR REPLACE INTO otps (email, otp, expires_at) VALUES (?, ?, ?)", args: [Key, Value, Until] });
}

// Revocation lives in the otps table (like lib/limit.js), so no migration is needed.
export async function RevokeSession(Db, Token) {
  const T = ParseToken(Token);
  if (T) await Mark(Db, `out:${T.Sig}`, "1");
}

export const RevokeUser = (Db, Uid) => Mark(Db, `kick:${Uid}`, String(Date.now()));

// The signed-in user behind the cookie, or null. A suspended account is reported as such.
export async function ReadSession(req, Db) {
  const T = ParseToken(CookieToken(req));
  if (!T) return null;
  if (req.method && req.method !== "GET" && req.method !== "HEAD" && !SameOrigin(req)) return null;
  const Rs = await Db.execute({
    sql: "SELECT users.*, EXISTS(SELECT 1 FROM otps WHERE email = ?) AS session_out, (SELECT otp FROM otps WHERE email = ?) AS session_cutoff FROM users WHERE id = ?",
    args: [`out:${T.Sig}`, `kick:${T.Uid}`, T.Uid],
  });
  const Row = Rs.rows?.[0];
  if (!Row) return null;
  if (Number(Row.suspended || 0) === 1) return { Uid: T.Uid, Suspended: true, Reason: Row.suspended_reason || null };
  if (Number(Row.session_out) || T.At <= Number(Row.session_cutoff || 0)) return null;
  return { Uid: T.Uid, Suspended: false };
}

// Proof that this server handed out the profile: to whom (address and browser) and when.
const ViewData = (Uid, At, req) => `view.${Uid}.${At}.${ClientIp(req)}|${req.headers["user-agent"] || ""}`;

// Visitor addresses are stored only as this keyed hash.
export const HashIp = (Ip) => crypto.createHmac("sha256", process.env.VIEW_IP_PEPPER || GetSecret()).update(String(Ip)).digest("hex");

export function SignView(Uid, req, At = Date.now()) {
  return `${At}.${Mac(ViewData(Uid, At, req))}`;
}

// "ok", "early" (same token works in a moment) or "stale" (fetch a new one: expired,
// used up, or the visitor changed network). Each "ok" spends one use.
export async function CheckView(Db, Token, Uid, req) {
  const [At, Sig] = String(Token || "").split(".");
  const Age = Date.now() - Number(At);
  if (!(Age <= VIEW_MAX_MS) || !MacOk(ViewData(Uid, At, req), Sig)) return "stale";
  if (Age < VIEW_MIN_MS) return "early";
  return (await Hit(Db, `vt:${Sig}`, VIEW_MAX_MS / 60000)) <= VIEW_MAX_USES ? "ok" : "stale";
}

export function StartOAuthState(res, AppUrl) {
  const State = crypto.randomBytes(16).toString("hex");
  res.setHeader("Set-Cookie", `sl_state=${State}; HttpOnly; SameSite=Lax; Max-Age=600; Path=/${AppUrl.startsWith("https") ? "; Secure" : ""}`);
  return State;
}

export function OAuthStateOk(req) {
  const Saved = (req.headers.cookie || "").match(/(?:^|;\s*)sl_state=([a-f0-9]{32})/)?.[1];
  return !!Saved && Saved === req.query?.state;
}

export function SessionCookie(Signed) {
  const Secure = process.env.VERCEL || String(process.env.APP_URL || "").startsWith("https") ? "; Secure" : "";
  return `sl_session=${Signed}; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}; Path=/${Secure}`;
}
