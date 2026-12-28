const BOT_AGENTS = ["discordbot", "twitterbot", "facebookexternalhit", "slackbot", "whatsapp", "telegrambot", "googlebot", "bingbot", "slurp", "duckduckbot", "baiduspider", "yandexbot", "linkedinbot", "slack"];

export default async function middleware(req) {
  const url = new URL(req.url);
  const pathname = url.pathname;

  const segments = pathname.slice(1).split("/");
  if (segments.length !== 1 || !segments[0]) return;

  const ua = (req.headers.get("user-agent") || "").toLowerCase();
  const isBot = BOT_AGENTS.some((b) => ua.includes(b));
  if (!isBot) return;

  const username = segments[0];
  let title = "sire.lol — free link in bio and biolink pages";
  let description = "sire.lol is a free link-in-bio page. Live Discord, Roblox, GitHub and Twitch cards, music and file hosting.";
  let image = "https://www.sire.lol/og.jpg";
  let canonical = `https://www.sire.lol/${username}`;
  let embedUser = "";
  let found = false;

  try {
    const base = new URL(req.url).origin;
    const res = await fetch(`${base}/api/profile?username=${encodeURIComponent(username)}`, { headers: { "user-agent": ua } });
    const j = await res.json().catch(() => null);
    const data = j?.user;
    if (data) {
      found = true;
      title = data.seo_title || data.alias || `${username} — sire.lol`;
      const twLines = data.desc_effect === "typewriter" && Array.isArray(data.desc_lines) && data.desc_lines.length
        ? data.desc_lines.join(" / ")
        : "";
      const fallbackDesc = twLines || data.description || "";
      description = data.seo_description || (fallbackDesc ? String(fallbackDesc).replace(/\s+/g, " ").trim().slice(0, 160) : `check out ${data.alias || username} on sire.lol`);
      if (data.seo_image)
        image = data.seo_image.startsWith("http") ? data.seo_image : `https://www.sire.lol${data.seo_image}`;
      else
        image = `https://www.sire.lol/api/og?username=${data.username}`;
      // Use actual username for canonical URL
      canonical = `https://www.sire.lol/${data.username}`;
      embedUser = data.username;
    }
  } catch {}

  if (!found) return;

  return new Response(
    `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta name="robots" content="index, follow" />
<link rel="canonical" href="${esc(canonical)}" />
<link rel="discord:component-embed" type="application/json" href="https://www.sire.lol/api/embed?username=${encodeURIComponent(embedUser || username)}" />
<link rel="icon" type="image/png" href="https://www.sire.lol/logo.png" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="sire.lol" />
<meta property="og:title" content="${esc(title)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:image" content="${esc(image)}" />
<meta property="og:url" content="${esc(canonical)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(title)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${esc(image)}" />
</head>
<body>
<p>Redirecting...</p>
</body>
</html>`,
    {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "public, max-age=0, s-maxage=3600",
      },
    }
  );
}

function esc(s) {
  return (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export const config = {
  matcher: "/:path",
};
