// Keeps the discord_presence table fresh. Needs a host that runs all the time (not Vercel).
// Env: DISCORD_BOT_TOKEN, DISCORD_GUILD_ID, TURSO_DATABASE_URL, TURSO_AUTH_TOKEN
// Bot settings: turn on "Presence Intent" and "Server Members Intent". Start: node bot/presence.mjs
import { pathToFileURL } from "node:url";

const COLUMNS = ["discord_id", "username", "global_name", "display_name", "avatar", "public_flags", "status",
  "custom_status", "custom_status_emoji", "activity_name", "clan_tag", "clan_badge", "clan_guild_id", "avatar_decoration"];

export function toRow(member, presence) {
  const u = member.user;
  const activities = presence?.activities || [];
  const custom = activities.find((a) => a.type === 4);
  const clan = u.primary_guild?.identity_enabled === false ? null : u.primary_guild;
  return {
    discord_id: u.id,
    username: u.username ?? null,
    global_name: u.global_name ?? null,
    display_name: member.nick || u.global_name || u.username || null,
    avatar: u.avatar ?? null,
    public_flags: u.public_flags || 0,
    status: presence?.status || "offline",
    custom_status: custom?.state ?? null,
    custom_status_emoji: custom?.emoji ? JSON.stringify(custom.emoji) : null,
    activity_name: activities.find((a) => a.type !== 4)?.name ?? null,
    clan_tag: clan?.tag ?? null,
    clan_badge: clan?.badge ?? null,
    clan_guild_id: clan?.identity_guild_id ?? null,
    avatar_decoration: u.avatar_decoration_data?.asset ?? null,
  };
}

async function main() {
  const { DISCORD_BOT_TOKEN: token, DISCORD_GUILD_ID: guild, TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: authToken } = process.env;
  if (!token || !guild || !url) throw new Error("set DISCORD_BOT_TOKEN, DISCORD_GUILD_ID, TURSO_DATABASE_URL, TURSO_AUTH_TOKEN");
  const { createClient } = await import("@libsql/client");
  const db = createClient({ url, authToken });

  // only people who linked Discord to sire.lol are stored
  let linked = new Set();
  const members = new Map(), presences = new Map();
  const loadLinked = async () => {
    const r = await db.execute("SELECT discord_id FROM users WHERE discord_id IS NOT NULL");
    linked = new Set(r.rows.map((x) => String(x.discord_id)));
  };
  const save = async (id) => {
    const member = members.get(id);
    if (!member || !linked.has(id)) return;
    const row = toRow(member, presences.get(id));
    await db.execute({
      sql: `INSERT INTO discord_presence (${COLUMNS}, updated_at) VALUES (${COLUMNS.map(() => "?")}, strftime('%Y-%m-%dT%H:%M:%fZ','now'))
            ON CONFLICT(discord_id) DO UPDATE SET ${COLUMNS.slice(1).map((c) => `${c}=excluded.${c}`)}, updated_at=excluded.updated_at`,
      args: COLUMNS.map((c) => row[c]),
    });
  };
  const report = (e) => console.error("save failed:", e.message);
  await loadLinked();

  let ws;
  const connect = () => {
    ws = new WebSocket("wss://gateway.discord.gg/?v=10&encoding=json");
    let beat, seq = null, acked = true;
    const send = (op, d) => ws.send(JSON.stringify({ op, d }));
    ws.onmessage = ({ data }) => {
      const { op, t, s, d } = JSON.parse(data);
      if (s) seq = s;
      if (op === 10) {
        beat = setInterval(() => { if (!acked) return ws.close(4000); acked = false; send(1, seq); }, d.heartbeat_interval);
        // intents: guilds, members, presences
        send(2, { token, intents: 1 | 2 | 256, properties: { os: "linux", browser: "sire", device: "sire" } });
      }
      if (op === 11) acked = true;
      if (op === 1) send(1, seq);
      if (op === 7 || op === 9) ws.close(4000);
      if (op !== 0) return;
      if (t === "GUILD_CREATE" && d.id === guild) send(8, { guild_id: guild, query: "", limit: 0, presences: true });
      if (t === "GUILD_MEMBERS_CHUNK" && d.guild_id === guild) {
        for (const p of d.presences || []) presences.set(p.user.id, p);
        for (const m of d.members) { members.set(m.user.id, m); save(m.user.id).catch(report); }
        console.log(`loaded ${members.size} members`);
      }
      if ((t === "GUILD_MEMBER_ADD" || t === "GUILD_MEMBER_UPDATE") && d.guild_id === guild) {
        members.set(d.user.id, { ...members.get(d.user.id), ...d });
        save(d.user.id).catch(report);
      }
      if (t === "GUILD_MEMBER_REMOVE" && d.guild_id === guild) {
        // left the server: show them offline once, then stop refreshing
        presences.delete(d.user.id);
        save(d.user.id).catch(report);
        members.delete(d.user.id);
      }
      if (t === "PRESENCE_UPDATE" && d.guild_id === guild) {
        presences.set(d.user.id, d);
        save(d.user.id).catch(report);
      }
    };
    ws.onclose = ({ code }) => {
      clearInterval(beat);
      if ([4004, 4013, 4014].includes(code)) {
        console.error(`Discord refused the bot (${code}): check the token and the two intents`);
        process.exit(1);
      }
      setTimeout(connect, 5000);
    };
  };
  connect();
  // newly linked accounts, and a fresh updated_at for people whose status has not changed
  setInterval(() => loadLinked().then(() => Promise.all([...members.keys()].map(save))).catch(report), 5 * 60000);
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) main().catch((e) => { console.error(e.message); process.exit(1); });
