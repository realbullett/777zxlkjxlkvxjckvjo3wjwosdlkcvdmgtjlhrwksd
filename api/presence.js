import { pathToFileURL } from "node:url";
import { GetTurso, HasTurso } from "../lib/turso.js";
import { toRow } from "../bot/presence.mjs";

// Lanyard's user and activities are Discord's own shapes, so the bot's mapper applies.
export function fromLanyard(json) {
  const data = json?.success ? json.data : null;
  if (!data?.discord_user?.id) return null;
  const row = toRow({ user: data.discord_user }, { status: data.discord_status, activities: data.activities });
  return { ...row, updated_at: new Date().toISOString() };
}

async function lanyard(id) {
  if (!/^\d{1,25}$/.test(id)) return null;
  try {
    const r = await fetch(`https://api.lanyard.rest/v1/users/${id}`, { signal: AbortSignal.timeout(3000) });
    return r.ok ? fromLanyard(await r.json()) : null;
  } catch {
    return null;
  }
}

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
    const Stale = !(Date.now() - Date.parse(Row?.updated_at) < 15 * 60000);
    if (Row && Stale) Row = { ...Row, status: "offline", custom_status: null, custom_status_emoji: null, activity_name: null };
    const Owner = OwnerRs.rows?.[0];
    if (Owner && !Number(Owner.suspended) && !Number(Owner.hidden)) {
      if (Stale && Number(Owner.discord_rpc_enabled)) Row = (await lanyard(DiscordId)) || Row;
      if (Row && Number(Owner.discord_rpc_enabled)) { res.status(200).json({ presence: Row }); return; }
      // The avatar decoration has its own switch, so it survives with presence off.
      if (Row && !Number(Owner.hide_discord_decoration)) { res.status(200).json({ presence: { avatar_decoration: Row.avatar_decoration } }); return; }
    }
  } catch (Err) {
    console.error("presence db error:", Err);
  }
  res.status(200).json({ presence: null });
}

// self-check: node api/presence.js
if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const { default: assert } = await import("node:assert/strict");
  const row = fromLanyard({ success: true, data: { discord_status: "dnd", discord_user: { id: "1", username: "a", primary_guild: { tag: "T", badge: "b", identity_guild_id: "2" } },
    activities: [{ type: 4, state: "hi", emoji: { name: "x" } }, { type: 0, name: "Game" }] } });
  assert.deepEqual([row.status, row.custom_status, row.custom_status_emoji, row.activity_name, row.clan_tag, row.display_name], ["dnd", "hi", '{"name":"x"}', "Game", "T", "a"]);
  assert.equal(fromLanyard({ success: false }), null);
  console.log("ok");
}
