import { Hit, ClientIp } from "../limit.js";
import { SignUid, SessionCookie } from "../session.js";
import { SIGNUPS_OPEN } from "../names.js";
import { GetTurso } from "../turso.js";
import { NotifySignup } from "../notify.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  const { email: Email, otp: Otp } = req.body || {};
  if (!Email || !Otp) { res.status(400).json({ error: "Missing fields" }); return; }
  const Db = GetTurso();
  if (!Db) { res.status(500).json({ error: "turso not configured" }); return; }
  const PendingRs = await Db.execute({ sql: "SELECT * FROM pending_registrations WHERE email = ? LIMIT 1", args: [String(Email)] });
  const Pending = PendingRs.rows?.[0];
  // an older account that never confirmed its email also gets a code at sign-in
  const Unverified = Pending ? null : (await Db.execute({ sql: "SELECT id, suspended FROM users WHERE email = ? AND provider = 'email' AND COALESCE(email_verified, 0) != 1 LIMIT 1", args: [String(Email)] })).rows?.[0];
  if (!Pending && !Unverified) {
    res.status(400).json({ error: "No pending registration for this email" });
    return;
  }
  // per email+IP so strangers cannot lock someone out; the looser total still stops guessing from many IPs
  if (await Hit(Db, `otp:${Email}:${ClientIp(req)}`, 10) > 5 || await Hit(Db, `otpall:${Email}`, 10) > 50) { res.status(429).json({ error: "Too many attempts. Try again in 10 minutes." }); return; }
  const OtpRs = await Db.execute({ sql: "SELECT * FROM otps WHERE email = ? LIMIT 1", args: [String(Email)] });
  const Stored = OtpRs.rows?.[0];
  const NowIso = new Date().toISOString();
  if (!Stored || String(Stored.otp) !== String(Otp) || String(Stored.expires_at) <= NowIso) {
    res.status(400).json({ error: "Invalid or expired OTP" });
    return;
  }
  if (Unverified) {
    await Db.execute({ sql: "DELETE FROM otps WHERE email = ?", args: [String(Email)] });
    if (Number(Unverified.suspended || 0) === 1) { res.status(403).json({ error: "This account has been suspended" }); return; }
    await Db.execute({ sql: "UPDATE users SET email_verified = 1 WHERE id = ?", args: [Unverified.id] });
    res.setHeader("Set-Cookie", SessionCookie(SignUid(Number(Unverified.id))));
    res.status(200).json({ ok: true, uid: Number(Unverified.id) });
    return;
  }
  const Taken = await Db.execute({ sql: "SELECT 1 FROM users WHERE username = ? OR alias = ? LIMIT 1", args: [String(Pending.username), String(Pending.username)] });
  await Db.execute({ sql: "DELETE FROM otps WHERE email = ?", args: [String(Email)] });
  if (Taken.rows?.length) {
    await Db.execute({ sql: "DELETE FROM pending_registrations WHERE email = ?", args: [String(Email)] });
    res.status(409).json({ error: "That username was taken while you were verifying. Sign up again with another one." });
    return;
  }
  if (!SIGNUPS_OPEN) { res.status(403).json({ error: "New signups are closed for now." }); return; }
  let Uid = null;
  try {
    const Ins = await Db.execute({
      sql: "INSERT INTO users (provider, provider_id, username, email, password_hash, email_verified, accent_color, text_color, background_color, icon_color, bg_effect_color, primary_color, secondary_color, panel_opacity, signup_ip, panel_pulse_enabled, panel_pulse_type, panel_pulse_color, panel_pulse_speed) VALUES ('email', ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, 0, ?, 1, 'lightning', '#38bdf8', 50)",
      args: [String(Pending.email), String(Pending.username), String(Pending.email), String(Pending.password_hash), "rgba(255, 255, 255, 0.05)", "#ffffff", "#080808", "#ffffff", "rgba(255, 255, 255, 0.08)", "rgba(255, 255, 255, 0.1)", "rgba(255, 255, 255, 0.15)", String(Pending.ip || "unknown")]
    });
    Uid = Number(Ins.lastInsertRowid);
  } catch (Err) {
    console.error("User creation error:", Err);
    res.status(500).json({ error: "Failed to create account" });
    return;
  }
  if (!Uid) { res.status(500).json({ error: "Failed to create account" }); return; }
  await Db.execute({ sql: "INSERT OR IGNORE INTO ip_registrations (ip, created_at) VALUES (?, ?)", args: [String(Pending.ip), NowIso] });
  await Db.execute({ sql: "DELETE FROM pending_registrations WHERE email = ?", args: [String(Email)] });
  await NotifySignup({ Uid, Username: String(Pending.username), Provider: "email" });
  const Signed = SignUid(Uid);
  res.setHeader("Set-Cookie", SessionCookie(Signed));
  res.status(200).json({ ok: true, uid: Uid });
}
