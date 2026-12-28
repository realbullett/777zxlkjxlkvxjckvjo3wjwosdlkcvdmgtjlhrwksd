import { GetTurso, HasTurso } from "../lib/turso.js";

export default async function handler(req, res) {
  const DiscordId = String(req.query.discord_id || req.query.discordId || "").trim();
  if (!DiscordId) { res.status(400).json({ error: "Missing discord_id" }); return; }
  if (!HasTurso()) { res.status(500).json({ error: "No DB configured" }); return; }
  try {
    const Db = GetTurso();
    const Rs = await Db.execute({ sql: "SELECT * FROM discord_presence WHERE discord_id = ? LIMIT 1", args: [DiscordId] });
    const OwnerRs = await Db.execute({ sql: "SELECT discord_rpc_enabled, hide_discord_decoration, suspended, hidden FROM users WHERE discord_id = ? LIMIT 1", args: [DiscordId] });
    let Row = Rs.rows?.[0];
    // the bot rewrites rows every 5 minutes; an old row means it stopped, so never show an old status as current
    if (Row && !(Date.now() - Date.parse(Row.updated_at) < 15 * 60000)) Row = { ...Row, status: "offline", custom_status: null, custom_status_emoji: null, activity_name: null };
    const Owner = OwnerRs.rows?.[0];
    if (Row && Owner && !Number(Owner.suspended) && !Number(Owner.hidden)) {
      if (Number(Owner.discord_rpc_enabled)) { res.status(200).json({ presence: Row }); return; }
      // The avatar decoration has its own switch, so it survives with presence off.
      if (!Number(Owner.hide_discord_decoration)) { res.status(200).json({ presence: { avatar_decoration: Row.avatar_decoration } }); return; }
    }
  } catch (Err) {
    console.error("presence db error:", Err);
  }
  res.status(200).json({ presence: null });
}
