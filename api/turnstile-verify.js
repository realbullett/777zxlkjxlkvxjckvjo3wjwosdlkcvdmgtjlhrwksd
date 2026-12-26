import { ClientIp as getClientIp } from "../lib/limit.js";
import { CaptchaConfig, VerifyTurnstile } from "../lib/auth/register.js";


export default async function handler(req, res) {
  if (req.method === "GET") {
    const { required, siteKey } = CaptchaConfig();
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ required, siteKey });
    return;
  }
  if (req.method !== "POST") { res.status(405).json({ ok: false, error: "Method not allowed" }); return; }
  const Token = String(req.body?.token || "");
  if (!Token) { res.status(400).json({ ok: false, error: "Missing token" }); return; }
  const Ok = await VerifyTurnstile(Token, getClientIp(req));
  if (!Ok) { res.status(400).json({ ok: false, error: "Verification failed" }); return; }
  res.status(200).json({ ok: true });
}
