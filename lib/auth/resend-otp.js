import { Hit } from "../limit.js";
import crypto from "crypto";
import { GetTurso } from "../turso.js";

const EmailJsServiceId = process.env.EMAILJS_SERVICE_ID;
const EmailJsTemplateId = process.env.EMAILJS_TEMPLATE_ID;
const EmailJsUserId = process.env.EMAILJS_USER_ID;
const EmailJsAccessToken = process.env.EMAILJS_ACCESS_TOKEN;

function GenerateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

async function SendOtpEmail(Email, Otp) {
  if (!EmailJsServiceId || !EmailJsTemplateId || !EmailJsUserId) {
    if (process.env.VERCEL) { console.error("EmailJS not configured"); return false; }
    console.log("EmailJS not configured, OTP for", Email, "is", Otp);
    return true;
  }
  try {
    const Res = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        service_id: EmailJsServiceId,
        template_id: EmailJsTemplateId,
        user_id: EmailJsUserId,
        accessToken: EmailJsAccessToken,
        template_params: { to_email: Email, otp: Otp },
      }),
    });
    if (!Res.ok) { const Text = await Res.text(); console.error("EmailJS error:", Text); return false; }
    return true;
  } catch (Err) { console.error("EmailJS send error:", Err); return false; }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  const { email: Email } = req.body || {};
  if (!Email) { res.status(400).json({ error: "Missing email" }); return; }
  const Db = GetTurso();
  if (!Db) { res.status(500).json({ error: "turso not configured" }); return; }
  const PendingRs = await Db.execute({ sql: "SELECT email FROM pending_registrations WHERE email = ? LIMIT 1", args: [String(Email)] });
  const Unverified = PendingRs.rows?.length ? null : (await Db.execute({ sql: "SELECT 1 FROM users WHERE email = ? AND provider = 'email' AND COALESCE(email_verified, 0) != 1 AND EXISTS (SELECT 1 FROM otps WHERE email = ?) LIMIT 1", args: [String(Email), String(Email)] })).rows?.[0];
  if (!PendingRs.rows?.length && !Unverified) { res.status(404).json({ error: "No pending registration for this email" }); return; }
  if (await Hit(Db, `send:${Email}`, 1) > 1) { res.status(429).json({ error: "Wait a minute before asking for another code." }); return; }
  const Otp = GenerateOtp();
  const ExpiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
  await Db.execute({ sql: "INSERT OR REPLACE INTO otps (email, otp, expires_at) VALUES (?, ?, ?)", args: [String(Email), Otp, ExpiresAt] });
  await Db.execute({ sql: "UPDATE pending_registrations SET expires_at = ? WHERE email = ?", args: [ExpiresAt, String(Email)] });
  await SendOtpEmail(String(Email), Otp);
  res.status(200).json({ ok: true });
}
