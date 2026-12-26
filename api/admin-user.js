import { ReadSession } from "../lib/session.js";
import { GetTurso, HasTurso } from "../lib/turso.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  if (!HasTurso()) { res.status(500).json({ error: "No DB configured" }); return; }
  try {
    const Db = GetTurso();
    const Session = await ReadSession(req, Db);
    if (!Session || Session.Suspended) { res.status(403).json({ error: "Forbidden" }); return; }
    const Uid = Session.Uid;
    if (Uid !== 1) {
      const AdminRs = await Db.execute({ sql: "SELECT is_admin FROM users WHERE id = ?", args: [Uid] });
      if (Number(AdminRs.rows?.[0]?.is_admin || 0) !== 1) { res.status(403).json({ error: "Forbidden" }); return; }
    }
    const Name = String(req.query.u || req.query.username || "").trim().toLowerCase();
    if (!Name) { res.status(400).json({ error: "Missing username" }); return; }
    const UserRs = await Db.execute({ sql: "SELECT id, username, alias, is_admin, suspended, suspended_reason, hidden FROM users WHERE username = ? OR alias = ? LIMIT 1", args: [Name, Name] });
    const Found = UserRs.rows?.[0] || null;
    if (!Found) { res.status(200).json({ user: null, badges: [] }); return; }
    const BadgeRs = await Db.execute({ sql: "SELECT badge FROM badges WHERE user_id = ?", args: [Found.id] });
    res.status(200).json({ user: Found, badges: (BadgeRs.rows || []).map((R) => R.badge) });
  } catch (Err) {
    res.status(500).json({ error: "Failed" });
  }
}
