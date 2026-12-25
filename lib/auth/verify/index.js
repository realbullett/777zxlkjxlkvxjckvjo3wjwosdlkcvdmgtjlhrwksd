import { UnsignToken } from "../../session.js";

function ParseCookies(CookieHeader) {
  if (!CookieHeader) return {};
  const Result = {};
  String(CookieHeader).split(";").forEach((Pair) => {
    const [Key, ...Rest] = Pair.trim().split("=");
    if (Key) Result[Key.trim()] = Rest.join("=").trim();
  });
  return Result;
}

export default async function handler(req, res) {
  const MagicToken = req.query.token;
  const SessionToken = req.query.s;
  const Cookie = ParseCookies(req.headers.cookie);
  const CookieSession = Cookie?.sl_session;
  if (MagicToken) {
    const Uid = UnsignToken(String(MagicToken));
    if (!Uid) { res.status(200).json({ authed: false }); return; }
    res.status(200).json({ authed: true, uid: Uid, sessionToken: String(MagicToken) });
    return;
  }
  if (SessionToken) {
    const Uid = UnsignToken(String(SessionToken));
    if (!Uid) { res.status(200).json({ authed: false }); return; }
    res.status(200).json({ authed: true, uid: Uid });
    return;
  }
  if (CookieSession) {
    const Uid = UnsignToken(String(CookieSession));
    if (Uid) { res.status(200).json({ authed: true, uid: Uid }); return; }
  }
  res.status(200).json({ authed: false });
}
