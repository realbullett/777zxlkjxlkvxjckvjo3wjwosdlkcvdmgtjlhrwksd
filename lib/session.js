import crypto from "crypto";

export const SESSION_MAX_AGE = 30 * 24 * 60 * 60;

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

export function SignUid(Uid) {
  const Data = `${Uid}.${Math.floor(Date.now() / 1000) + SESSION_MAX_AGE}`;
  return Buffer.from(`${Data}:${Mac(Data)}`).toString("base64url");
}

export function UnsignToken(Token) {
  try {
    const [Data, Sig] = Buffer.from(String(Token || ""), "base64url").toString().split(":");
    if (!Data || Sig !== Mac(Data)) return null;
    const [Uid, Expires] = Data.split(".");
    // Tokens issued before expiry existed have none and stay valid.
    if (Expires && Number(Expires) < Date.now() / 1000) return null;
    return Number(Uid);
  } catch {
    return null;
  }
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
