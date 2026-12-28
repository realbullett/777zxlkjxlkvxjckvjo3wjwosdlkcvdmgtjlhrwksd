import { RESERVED_NAMES, ClaimedName, SIGNUPS_OPEN } from "../../names.js";
import { ClientIp } from "../../limit.js";
import { SignUid, SessionCookie, OAuthStateOk } from "../../session.js";
import { GetTurso } from "../../turso.js";
import { NotifySignup } from "../../notify.js";

async function MakeUniqueUsername(Base, Db) {
  const Sanitized = String(Base || "user").replace(/[^a-zA-Z0-9_]/g, "").toLowerCase().slice(0, 20) || "user";
  let Username = Sanitized;
  let I = 1;
  for (;;) {
    const Rs = await Db.execute({ sql: "SELECT id FROM users WHERE username = ? OR alias = ? LIMIT 1", args: [Username, Username] });
    if ((Rs.rows?.length || 0) === 0 && !RESERVED_NAMES.has(Username)) return Username;
    Username = `${Sanitized.slice(0, 19 - String(I).length)}_${I}`;
    I += 1;
  }
}

async function UpsertUser(Provider, ProviderId, Username, Email, AvatarUrl, Db, Ip) {
  const ExistingRs = await Db.execute({ sql: "SELECT id, username FROM users WHERE provider = ? AND provider_id = ? LIMIT 1", args: [Provider, String(ProviderId)] });
  const Existing = ExistingRs.rows?.[0];
  if (Existing) {
    await Db.execute({ sql: "UPDATE users SET email = COALESCE(?, email), avatar_url = ? WHERE id = ?", args: [Email || null, AvatarUrl || null, Existing.id] });
    return { Uid: Number(Existing.id), Created: false, Username: String(Existing.username || "") };
  }
  if (!SIGNUPS_OPEN) return { Closed: true };
  let FinalName = String(Username || "user").replace(/[^a-zA-Z0-9_]/g, "").toLowerCase().slice(0, 20) || "user";
  FinalName = await MakeUniqueUsername(FinalName, Db);
  const Ins = await Db.execute({
    sql: "INSERT INTO users (provider, provider_id, username, email, avatar_url, accent_color, text_color, background_color, icon_color, bg_effect_color, primary_color, secondary_color, panel_opacity, signup_ip, panel_pulse_enabled, panel_pulse_type, panel_pulse_color, panel_pulse_speed) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 1, 'lightning', '#38bdf8', 50)",
    args: [Provider, String(ProviderId), FinalName, Email || null, AvatarUrl || null, "rgba(255, 255, 255, 0.05)", "#ffffff", "#080808", "#ffffff", "rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.1)", "rgba(255, 255, 255, 0.15)", Ip || "unknown"]
  });
  return { Uid: Number(Ins.lastInsertRowid), Created: true, Username: FinalName };
}

export default async function handler(req, res) {
  const ClientId = process.env.GOOGLE_CLIENT_ID;
  const ClientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!ClientId || !ClientSecret) {
    res.status(500).json({ error: "Google OAuth not configured" });
    return;
  }
  const { code: Code } = req.query || {};
  if (!Code) {
    res.status(400).json({ error: "Missing authorization code" });
    return;
  }
  const AppUrl = process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`;
  const RedirectUri = `${AppUrl}/api/auth/google/callback`;
  if (!OAuthStateOk(req)) {
    // Forged or stale sign-in: start over from the login page.
    res.writeHead(302, { Location: `${AppUrl}/auth?oauth_retry=1` });
    res.end();
    return;
  }
  try {
    const TokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: ClientId,
        client_secret: ClientSecret,
        grant_type: "authorization_code",
        code: String(Code),
        redirect_uri: RedirectUri,
      }),
    });
    if (!TokenRes.ok) {
      const ErrText = await TokenRes.text();
      console.error("Google token error:", ErrText);
      res.status(500).json({ error: "Token exchange failed" });
      return;
    }
    const { access_token: AccessToken } = await TokenRes.json();
    const UserRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", { headers: { Authorization: `Bearer ${AccessToken}` } });
    const User = await UserRes.json();
    // Without an id every failed lookup would land in the same account.
    if (!UserRes.ok || !User.id) { res.status(502).json({ error: "Google sign-in failed, try again" }); return; }
    const Db = GetTurso();
    if (!Db) { res.status(500).json({ error: "turso not configured" }); return; }
    let Uid = null;
    let CreatedName = "";
    try {
      const ReqIp = ClientIp(req);
      const R = await UpsertUser("google", String(User.id), ClaimedName(req) || User.name, User.verified_email === false ? null : User.email, User.picture, Db, ReqIp);
      if (R.Closed) { res.writeHead(302, { Location: `${AppUrl}/auth?closed=1` }); res.end(); return; }
      Uid = R.Uid;
      if (R.Created) CreatedName = R.Username;
    } catch (UpErr) {
      console.error("Google upsert error:", UpErr);
    }
    if (!Uid) { res.status(500).json({ error: "User creation failed" }); return; }
    const SuspRs = await Db.execute({ sql: "SELECT suspended FROM users WHERE id = ? LIMIT 1", args: [Uid] });
    if (Number(SuspRs.rows?.[0]?.suspended || 0) === 1) {
      res.writeHead(302, { Location: `${AppUrl}/auth?suspended=1` });
      res.end();
      return;
    }
    const Signed = SignUid(Uid);
    res.setHeader("Set-Cookie", SessionCookie(Signed));
    if (CreatedName) await NotifySignup({ Uid, Username: CreatedName, Provider: "google" });
    res.writeHead(302, { Location: `${AppUrl}/auth?google_success=true&uid=${Uid}` });
    res.end();
  } catch (Err) {
    console.error("Google callback error:", Err);
    res.status(500).json({ error: "Internal server error" });
  }
}
