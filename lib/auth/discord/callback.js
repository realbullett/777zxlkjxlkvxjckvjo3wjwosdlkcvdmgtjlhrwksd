import { RESERVED_NAMES, ClaimedName } from "../../names.js";
import { ClientIp } from "../../limit.js";
import { SignUid, SessionCookie, UnsignToken, OAuthStateOk } from "../../session.js";
import { GetTurso } from "../../turso.js";
import { NotifySignup } from "../../notify.js";

function GetSessionUid(Req) {
  const Raw = (Req.headers.cookie || "").match(/(?:^|;\s*)sl_session=([^;]+)/)?.[1];
  if (!Raw) return null;
  try {
    return UnsignToken(decodeURIComponent(Raw));
  } catch {
    return null;
  }
}

const DefaultColors = {
  accent_color: "rgba(255, 255, 255, 0.05)",
  text_color: "#ffffff",
  background_color: "#080808",
  icon_color: "#ffffff",
  bg_effect_color: "rgba(255, 255, 255, 0.08)",
  primary_color: "rgba(255, 255, 255, 0.1)",
  secondary_color: "rgba(255, 255, 255, 0.15)",
};

async function MakeUniqueUsername(Base, Db) {
  const Sanitized = String(Base || "user").replace(/[^a-zA-Z0-9_]/g, "").toLowerCase().slice(0, 20) || "user";
  let Username = Sanitized;
  let I = 1;
  for (;;) {
    const Rs = await Db.execute({ sql: "SELECT id FROM users WHERE username = ? LIMIT 1", args: [Username] });
    if ((Rs.rows?.length || 0) === 0 && !RESERVED_NAMES.has(Username)) return Username;
    Username = `${Sanitized}_${I}`.slice(0, 24);
    I += 1;
  }
}

export default async function handler(req, res) {
  const ClientId = process.env.DISCORD_CLIENT_ID;
  const ClientSecret = process.env.DISCORD_CLIENT_SECRET;
  if (!ClientId || !ClientSecret) {
    res.status(500).json({ error: "Discord OAuth not configured" });
    return;
  }
  const { code: Code } = req.query || {};
  if (!Code) {
    res.status(400).json({ error: "Missing authorization code" });
    return;
  }
  const AppUrl = process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`;
  const RedirectUri = `${AppUrl}/api/auth/discord/callback`;
  if (!OAuthStateOk(req)) {
    // Forged or stale sign-in: start over from the login page.
    res.writeHead(302, { Location: `${AppUrl}/auth?oauth_retry=1` });
    res.end();
    return;
  }
  try {
    const TokenRes = await fetch("https://discord.com/api/oauth2/token", {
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
      console.error("Discord token error:", ErrText);
      res.status(500).json({ error: "Token exchange failed" });
      return;
    }
    const { access_token: AccessToken } = await TokenRes.json();
    const UserRes = await fetch("https://discord.com/api/users/@me", { headers: { Authorization: `Bearer ${AccessToken}` } });
    const User = await UserRes.json();
    // Without an id every failed lookup would land in the same account.
    if (!UserRes.ok || !User.id) { res.status(502).json({ error: "Discord sign-in failed, try again" }); return; }
    const DiscordId = String(User.id);
    const DiscordName = User.global_name || User.username;
    const AvatarUrl = User.avatar
      ? `https://cdn.discordapp.com/avatars/${User.id}/${User.avatar}.png`
      : `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(DiscordId) >> 22n) % 6n)}.png`;
    const Db = GetTurso();
    if (!Db) { res.status(500).json({ error: "turso not configured" }); return; }
    const SessionUid = GetSessionUid(req);
    let Uid;
    let CreatedName = "";
    if (SessionUid) {
      const CurRs = await Db.execute({ sql: "SELECT id, provider, provider_id, discord_id FROM users WHERE id = ? LIMIT 1", args: [SessionUid] });
      const Current = CurRs.rows?.[0];
      if (!Current) {
        res.status(401).json({ error: "Account not found" });
        return;
      }
      if (Current.discord_id === DiscordId || (Current.provider === "discord" && Current.provider_id === DiscordId)) {
        Uid = Current.id;
      } else {
        const ClashIdRs = await Db.execute({ sql: "SELECT id FROM users WHERE discord_id = ? AND id != ? LIMIT 1", args: [DiscordId, Current.id] });
        const ClashProvRs = await Db.execute({ sql: "SELECT id FROM users WHERE provider = 'discord' AND provider_id = ? AND id != ? LIMIT 1", args: [DiscordId, Current.id] });
        if ((ClashIdRs.rows?.length || 0) > 0 || (ClashProvRs.rows?.length || 0) > 0) {
          res.status(409).json({ error: "This Discord account is already linked to a different sire.lol account." });
          return;
        }
        try {
          await Db.execute({ sql: "UPDATE users SET discord_id = ?, avatar_url = ? WHERE id = ?", args: [DiscordId, AvatarUrl, Current.id] });
        } catch (UpErr) {
          console.error("Discord link error:", UpErr);
          res.status(500).json({ error: "Failed to link Discord" });
          return;
        }
        Uid = Current.id;
      }
    } else {
      const ByLinkedRs = await Db.execute({ sql: "SELECT id FROM users WHERE discord_id = ? LIMIT 1", args: [DiscordId] });
      const ByLinked = ByLinkedRs.rows?.[0];
      if (ByLinked) {
        Uid = ByLinked.id;
      } else {
        const LegacyRs = await Db.execute({ sql: "SELECT id FROM users WHERE provider = 'discord' AND provider_id = ? LIMIT 1", args: [DiscordId] });
        const Legacy = LegacyRs.rows?.[0];
        if (Legacy) {
          Uid = Legacy.id;
          await Db.execute({ sql: "UPDATE users SET discord_id = ? WHERE id = ?", args: [DiscordId, Legacy.id] });
        } else {
          const Username = await MakeUniqueUsername(ClaimedName(req) || DiscordName, Db);
          const ReqIp = ClientIp(req);
          try {
            const Ins = await Db.execute({
              sql: "INSERT INTO users (provider, provider_id, username, email, avatar_url, discord_id, accent_color, text_color, background_color, icon_color, bg_effect_color, primary_color, secondary_color, panel_opacity, signup_ip, panel_pulse_enabled, panel_pulse_type, panel_pulse_color, panel_pulse_speed) VALUES ('discord', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, 1, 'lightning', '#38bdf8', 50)",
              args: [DiscordId, Username, (User.verified && User.email) || null, AvatarUrl, DiscordId, DefaultColors.accent_color, DefaultColors.text_color, DefaultColors.background_color, DefaultColors.icon_color, DefaultColors.bg_effect_color, DefaultColors.primary_color, DefaultColors.secondary_color, ReqIp]
            });
            Uid = Number(Ins.lastInsertRowid);
            CreatedName = Username;
          } catch (InsErr) {
            console.error("User creation error:", InsErr);
            res.status(500).json({ error: "User creation failed" });
            return;
          }
        }
      }
    }
    const BotToken = process.env.DISCORD_BOT_TOKEN;
    const GuildId = process.env.DISCORD_GUILD_ID;
    if (BotToken && GuildId) {
      fetch(`https://discord.com/api/guilds/${GuildId}/members/${User.id}`, {
        method: "PUT",
        headers: { "Authorization": `Bot ${BotToken}`, "Content-Type": "application/json" },
        body: JSON.stringify({ access_token: AccessToken }),
      }).catch(() => {});
    }
    const SuspRs = await Db.execute({ sql: "SELECT suspended FROM users WHERE id = ? LIMIT 1", args: [Uid] });
    if (Number(SuspRs.rows?.[0]?.suspended || 0) === 1) {
      res.writeHead(302, { Location: `${AppUrl}/auth?suspended=1` });
      res.end();
      return;
    }
    // Keep a copy on sire: the CDN link dies as soon as the user changes their Discord avatar.
    try {
      const Own = `${AppUrl}/i/u${Uid}-discord_avatar`;
      const Stored = `${Own}?v=${User.avatar}`;
      const CurRs = await Db.execute({ sql: "SELECT avatar_url FROM users WHERE id = ? LIMIT 1", args: [Uid] });
      const Cur = String(CurRs.rows?.[0]?.avatar_url || "");
      // Only replace a Discord picture, never one from another provider.
      if (Cur !== Stored && (!Cur || Cur.startsWith("https://cdn.discordapp.com/") || Cur.startsWith(Own))) {
        let Next = AvatarUrl;
        const Img = User.avatar ? await fetch(`${AvatarUrl}?size=256`, { signal: AbortSignal.timeout(5000) }).catch(() => null) : null;
        if (Img?.ok) {
          const Buf = Buffer.from(await Img.arrayBuffer());
          await Db.execute({
            sql: "INSERT INTO hosted_files (id, user_id, kind, filename, content_type, size, path, content) VALUES (?, ?, 'asset', 'discord_avatar.png', 'image/png', ?, ?, ?) ON CONFLICT(id) DO UPDATE SET size = excluded.size, content = excluded.content",
            args: [`u${Uid}-discord_avatar`, Uid, Buf.length, `asset/${Uid}/discord_avatar.png`, Buf],
          });
          Next = Stored;
        }
        await Db.execute({ sql: "UPDATE users SET avatar_url = ? WHERE id = ?", args: [Next, Uid] });
      }
    } catch (AvErr) {
      console.error("Discord avatar refresh error:", AvErr);
    }
    const Signed = SignUid(Uid);
    res.setHeader("Set-Cookie", SessionCookie(Signed));
    if (CreatedName) await NotifySignup({ Uid, Username: CreatedName, Provider: "discord" });
    res.writeHead(302, { Location: `${AppUrl}/auth?discord_success=true&uid=${Uid}&token=${encodeURIComponent(Signed)}` });
    res.end();
  } catch (Err) {
    console.error("Discord callback error:", Err);
    res.status(500).json({ error: "Internal server error" });
  }
}
