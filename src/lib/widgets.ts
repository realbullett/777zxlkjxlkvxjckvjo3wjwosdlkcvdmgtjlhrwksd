export type ClockWidgetConfig = {
  id: string;
  type: "clock";
  label: string;
  timeZone: string;
  mouseFollow?: boolean;
};

export type WidgetConfig = ClockWidgetConfig;

export type SideWidgetKey = "rpc" | "lastfm" | "clock" | "server" | "roblox";

export const SIDE_WIDGET_KEYS: SideWidgetKey[] = ["rpc", "lastfm", "clock", "server", "roblox"];

export const SIDE_WIDGET_LABELS: Record<SideWidgetKey, string> = {
  rpc: "Discord status",
  lastfm: "Last.fm",
  clock: "Clock",
  server: "Discord server",
  roblox: "Roblox",
};

export const MAX_SIDE_WIDGETS = 3;

export type AboutPageConfig = {
  title: string;
  description: string;
  clock: ClockWidgetConfig | null;
  tags: string[];
  discordServer: DiscordServerConfig | null;
  lastfm: LastfmConfig | null;
  roblox: RobloxConfig | null;
  side: SideWidgetKey[];
};

export type DiscordServerConfig = {
  inviteCode: string;
};

export type LastfmConfig = {
  username: string;
};

export type RobloxConfig = {
  username: string;
};

export function parseInviteCode(raw: string): string {
  const s = String(raw || "").trim();
  if (!s) return "";
  const m = s.match(/(?:discord\.gg\/|discord\.com\/invite\/)([a-zA-Z0-9-]+)/);
  return (m ? m[1] : s).slice(0, 32);
}

export const MAX_TAGS = 6;

export const LANGUAGE_TAGS = [
  "JavaScript",
  "TypeScript",
  "Python",
  "Java",
  "C",
  "C++",
  "C#",
  "Go",
  "Rust",
  "Ruby",
  "PHP",
  "Swift",
  "Kotlin",
  "HTML",
  "CSS",
  "SQL",
  "Luau",
  "React",
  "Node.js",
  "Tailwind",
  "Figma",
  "Photoshop",
  "Illustrator",
  "Premiere Pro",
  "After Effects",
  "DaVinci Resolve",
  "Blender",
  "Unity",
  "Unreal Engine",
  "Roblox Studio",
];

export type SongPageConfig = {
  url: string;
};

export type ProjectItem = {
  banner: string;
  video: string;
  name: string;
  description: string;
  url: string;
  /** a full row in the media's own shape, so nothing is cropped */
  full?: boolean;
};

export type ProjectsPageConfig = {
  projects: ProjectItem[];
};

export const MAX_PROJECTS = 4;
// accounts allowed bigger uploads (api/me.js enforces the same list)
export const uploadMb = (uid: number | undefined, normal: number) => (uid === 2 ? 100 : uid === 1 ? 50 : normal);
export const OWNER_ID = 2; // has the /obc page; by id, never by name: names can change

export const emptyProject = (): ProjectItem => ({ banner: "", video: "", name: "", description: "", url: "" });

// Only web addresses are ever turned into links; the server applies the same rule on save.
// A bare domain like example.com/page gets https:// (api/me.js does the same).
export const projectLink = (raw: unknown): string => {
  try {
    let s = String(raw || "").trim();
    if (/^[^\s/:@?#]+\.[^\s/:@?#]+(:\d+)?([/?#]|$)/.test(s)) s = `https://${s}`;
    const u = new URL(s);
    return (u.protocol === "http:" || u.protocol === "https:") && u.href.length <= 500 ? u.href : "";
  } catch {
    return "";
  }
};

// the "cards" profile layout: an ordered list, so there can be two of a kind
// link cards: [name, button text, address the handle is added to]
export const SOCIALS = {
  youtube: ["YouTube", "Watch on YouTube", "https://www.youtube.com/@"],
  instagram: ["Instagram", "Follow", "https://www.instagram.com/"],
  tiktok: ["TikTok", "Follow", "https://www.tiktok.com/@"],
  x: ["X", "Follow", "https://x.com/"],
  snapchat: ["Snapchat", "Add me", "https://www.snapchat.com/add/"],
  telegram: ["Telegram", "Message", "https://t.me/"],
  reddit: ["Reddit", "View profile", "https://www.reddit.com/user/"],
  steam: ["Steam", "View profile", "https://steamcommunity.com/id/"],
  kick: ["Kick", "Watch on Kick", "https://kick.com/"],
  spotify: ["Spotify profile", "Listen", "https://open.spotify.com/user/"],
  chess: ["Chess.com", "View profile", "https://www.chess.com/member/"],
  lichess: ["Lichess", "View profile", "https://lichess.org/@/"],
  fortnite: ["Fortnite", "View stats", "https://fortnitetracker.com/profile/all/"],
  valorant: ["Valorant", "View on Tracker", "https://tracker.gg/valorant/profile/riot/"],
  minecraft: ["Minecraft", "View skin", "https://namemc.com/profile/"],
  playstation: ["PlayStation", "View trophies", "https://psnprofiles.com/"],
  xbox: ["Xbox", "View gamertag", "https://www.xboxgamertag.com/search/"],
  osu: ["osu!", "View profile", "https://osu.ppy.sh/users/"],
  soundcloud: ["SoundCloud", "Listen", "https://soundcloud.com/"],
  bluesky: ["Bluesky", "Follow", "https://bsky.app/profile/"],
  threads: ["Threads", "Follow", "https://www.threads.net/@"],
  pinterest: ["Pinterest", "Follow", "https://www.pinterest.com/"],
  letterboxd: ["Letterboxd", "View films", "https://letterboxd.com/"],
  patreon: ["Patreon", "Support", "https://www.patreon.com/"],
  kofi: ["Ko-fi", "Support", "https://ko-fi.com/"],
} as const;
export type SocialKind = keyof typeof SOCIALS;
export const isSocial = (kind: string): kind is SocialKind => Object.prototype.hasOwnProperty.call(SOCIALS, kind);
export const socialUrl = (kind: SocialKind, value: string) =>
  (kind === "steam" && /^\d{17}$/.test(value) ? "https://steamcommunity.com/profiles/" : SOCIALS[kind][2]) + encodeURIComponent(value);
const HANDLE = /^[A-Za-z0-9_][A-Za-z0-9_.-]{0,39}$/;
// gamer names may hold spaces, other alphabets and a #tag
const GAMER = /^[\p{L}\p{N}_][^/\\?<>]{0,31}$/u;
const GAMER_KINDS = ["fortnite", "valorant", "xbox"];

export const CARD_LABELS = {
  server: "Discord server",
  rpc: "Discord status",
  roblox: "Roblox",
  github: "GitHub",
  twitch: "Twitch",
  lastfm: "Last.fm",
  clock: "Clock",
  ...(Object.fromEntries(Object.entries(SOCIALS).map(([k, v]) => [k, v[0]])) as Record<SocialKind, string>),
};
export type CardKind = keyof typeof CARD_LABELS;
export type CardConfig = { kind: CardKind; value: string; size?: "half" | "full" };
export const MAX_CARDS = 12;

// api/me.js checks the same patterns on save
const CARD_VALUES: Record<CardKind, RegExp> = {
  server: /^[A-Za-z0-9-]{1,32}$/,
  rpc: /^$/,
  roblox: /^[A-Za-z0-9_]{1,32}$/,
  github: /^[A-Za-z0-9-]{1,39}$/,
  twitch: /^[A-Za-z0-9_]{1,25}$/,
  lastfm: /^[A-Za-z0-9_-]{1,64}$/,
  clock: /^[A-Za-z0-9_+/-]{1,64}$/,
  ...(Object.fromEntries(Object.keys(SOCIALS).map((k) => [k, GAMER_KINDS.includes(k) ? GAMER : HANDLE])) as Record<SocialKind, RegExp>),
};

// Intl throws on an unknown zone, which would blank the whole profile
function validCard(kind: CardKind, value: string): boolean {
  if (!CARD_VALUES[kind].test(value)) return false;
  if (kind !== "clock") return true;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

// takes "name", "@name" or a pasted link; "" when it can't be used
export function cleanCardValue(kind: CardKind, raw: unknown): string {
  if (kind === "rpc") return "";
  let s = String(raw || "").trim();
  if (kind === "server") s = s.replace(/^(https?:\/\/)?(www\.)?(discord\.gg|discord\.com\/invite)\//i, "").split(/[/?#]/)[0];
  else if (GAMER_KINDS.includes(kind)) {
    if (/^https?:\/\//i.test(s)) {
      try { s = decodeURIComponent(s.replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop() || ""); } catch { s = ""; }
    }
  } else if (isSocial(kind)) {
    // a pasted link keeps its last part; a YouTube channel id is not a handle
    s = /\/channel\//i.test(s) ? "" : (s.replace(/[?#].*$/, "").replace(/\/+$/, "").split("/").pop() || "").replace(/^@/, "");
  } else if (kind !== "clock") {
    s = s.replace(/^(https?:\/\/)?(www\.)?(github\.com|twitch\.tv|last\.fm\/user)\//i, "").replace(/^@/, "").split(/[/?#]/)[0];
  }
  if (kind === "bluesky" && s && !s.includes(".")) s += ".bsky.social";
  return validCard(kind, s) ? s : "";
}

export function normalizeCards(raw: unknown): CardConfig[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is CardConfig => !!x && typeof x.value === "string" && Object.prototype.hasOwnProperty.call(CARD_VALUES, x.kind))
    .filter((x) => validCard(x.kind, x.value))
    .slice(0, MAX_CARDS)
    .map(({ kind, value, size }) => (size === "half" || size === "full" ? { kind, value, size } : { kind, value }));
}

// which cards take the whole row: chosen size first, then Last.fm, then one left alone on its row
export function cardWidths(cards: CardConfig[]): boolean[] {
  const wide = cards.map((c) => c.size === "full" || (!c.size && c.kind === "lastfm"));
  let alone = -1;
  const fill = () => { if (alone >= 0 && !cards[alone].size) wide[alone] = true; alone = -1; };
  wide.forEach((w, i) => {
    if (w) fill();
    else alone = alone < 0 ? i : -1;
  });
  fill();
  return wide;
}

export type ExtraPage = "about" | "song" | "projects";

// the pages after the card that visitors actually get: within the chosen count, minus the ones switched off
export const shownPages = (w: WidgetsConfig, premium: boolean): ExtraPage[] => {
  const count = premium ? w.pages : Math.min(w.pages, 2);
  return (["about", "song", "projects"] as const).filter((key, i) => count >= i + 2 && !!w[key] && !w.skip?.includes(key));
};

// a block of the cards layout, placed in the dashboard preview. Once it has a box (x and w in % of the panel,
// y and h in px) the blocks sit freely; phones stack them top to bottom.
export type Tile = { id: string; wide: boolean; x?: number; y?: number; w?: number; h?: number };

export type WidgetsConfig = {
  cards: CardConfig[];
  tiles?: Tile[];
  panel?: { w: number; h: number };
  cardsBelow?: boolean;
  skip?: ExtraPage[];
  pages: number;
  about: AboutPageConfig | null;
  song: SongPageConfig | null;
  projects: ProjectsPageConfig | null;
};

export const emptyWidgets = (): WidgetsConfig => ({
  cards: [],
  pages: 1,
  about: null,
  song: null,
  projects: null,
});

export const defaultAboutPage = (): AboutPageConfig => {
  const tz = browserTimeZone();
  return {
    title: "About me",
    description: "",
    clock: { id: widgetId(), type: "clock", timeZone: tz, label: defaultLabel(tz), mouseFollow: false },
    tags: [],
    discordServer: null,
    lastfm: null,
    roblox: null,
    side: [],
  };
};

export const defaultSongPage = (): SongPageConfig => ({ url: "" });

export const defaultProjectsPage = (): ProjectsPageConfig => ({ projects: [emptyProject()] });

export function normalizeProjects(p: Record<string, unknown> | null): ProjectsPageConfig | null {
  if (p && Array.isArray(p.projects)) {
    const items = (p.projects as unknown[])
      .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
      .map((x) => ({
        banner: String(x.banner || ""),
        video: String(x.video || ""),
        name: String(x.name || ""),
        description: String(x.description || ""),
        url: String(x.url || ""),
        full: x.full === true,
      }));
    return { projects: items.slice(0, MAX_PROJECTS) };
  }
  if (p) {
    return {
      projects: [{ banner: String(p.banner || ""), video: String(p.video || ""), name: String(p.name || ""), description: String(p.description || ""), url: String(p.url || "") }],
    };
  }
  return null;
}

export function normalizeWidgets(raw: unknown): WidgetsConfig {
  if (Array.isArray(raw)) {
    const clock = (raw as ClockWidgetConfig[]).find((w) => w && w.type === "clock");
    if (!clock) return emptyWidgets();
    return {
      cards: [],
      pages: 2,
      about: { title: "About me", description: "", clock: safeClock(clock), tags: [], discordServer: null, lastfm: null, roblox: null, side: [] },
      song: null,
      projects: null,
    };
  }
  if (!raw || typeof raw !== "object") return emptyWidgets();
  const w = raw as Partial<WidgetsConfig>;
  const pages = Math.max(1, Math.min(4, Math.round(Number(w.pages) || 1)));
  const a = w.about && typeof w.about === "object" ? (w.about as Partial<AboutPageConfig>) : null;
  const clock = a?.clock && typeof a.clock === "object" ? (a.clock as ClockWidgetConfig) : null;
  const tags = Array.isArray(a?.tags)
    ? (a.tags as unknown[]).map((t) => String(t || "").trim()).filter(Boolean).slice(0, MAX_TAGS)
    : [];
  const s = w.song && typeof w.song === "object" ? (w.song as Partial<SongPageConfig>) : null;
  const p = w.projects && typeof w.projects === "object" ? (w.projects as Record<string, unknown>) : null;
  const ds = a?.discordServer && typeof a.discordServer === "object" ? (a.discordServer as Partial<DiscordServerConfig>) : null;
  const lf = a?.lastfm && typeof a.lastfm === "object" ? (a.lastfm as Partial<LastfmConfig>) : null;
  const inviteCode = parseInviteCode(String(ds?.inviteCode || ""));
  const lastfmUser = String(lf?.username || "").trim().slice(0, 64);
  const rbx = a?.roblox && typeof a.roblox === "object" ? (a.roblox as Partial<RobloxConfig>) : null;
  const robloxUser = String(rbx?.username || "").trim().replace(/^@/, "").slice(0, 32);
  const side = Array.isArray(a?.side)
    ? [...new Set((a.side as unknown[]).map((k) => String(k || "").trim()))]
        .filter((k): k is SideWidgetKey => (SIDE_WIDGET_KEYS as string[]).includes(k))
        .slice(0, MAX_SIDE_WIDGETS)
    : [];
  return {
    cards: normalizeCards(w.cards),
    panel: { w: Number(w.panel?.w) || 0, h: Number(w.panel?.h) || 0 },
    tiles: (Array.isArray(w.tiles) ? w.tiles : []).filter((t) => t && typeof t.id === "string"),
    cardsBelow: !!w.cardsBelow,
    skip: (["about", "song", "projects"] as const).filter((k) => Array.isArray(w.skip) && w.skip.includes(k)),
    pages,
    about: pages >= 2 ? {
      title: String(a?.title || "About me"),
      description: String(a?.description || ""),
      clock: clock ? safeClock(clock) : null,
      tags,
      discordServer: inviteCode ? { inviteCode } : null,
      lastfm: lastfmUser ? { username: lastfmUser } : null,
      roblox: robloxUser ? { username: robloxUser } : null,
      side,
    } : null,
    song: pages >= 3 ? { url: String(s?.url || "") } : null,
    projects: pages >= 4 ? normalizeProjects(p) : null,
  };
}

export type TimezonePreset = {
  tz: string;
  label: string;
  offset: number;
};

export const TIMEZONE_PRESETS: TimezonePreset[] = [
  { tz: "Etc/GMT+12", label: "Baker Island", offset: -12 },
  { tz: "Pacific/Pago_Pago", label: "American Samoa", offset: -11 },
  { tz: "Pacific/Honolulu", label: "Honolulu", offset: -10 },
  { tz: "America/Anchorage", label: "Anchorage", offset: -9 },
  { tz: "America/Los_Angeles", label: "Los Angeles", offset: -8 },
  { tz: "America/Denver", label: "Denver", offset: -7 },
  { tz: "America/Chicago", label: "Chicago", offset: -6 },
  { tz: "America/New_York", label: "New York", offset: -5 },
  { tz: "America/Halifax", label: "Halifax", offset: -4 },
  { tz: "America/Sao_Paulo", label: "São Paulo", offset: -3 },
  { tz: "Atlantic/South_Georgia", label: "South Georgia", offset: -2 },
  { tz: "Atlantic/Azores", label: "Azores", offset: -1 },
  { tz: "Europe/London", label: "London", offset: 0 },
  { tz: "Europe/Paris", label: "Paris", offset: 1 },
  { tz: "Europe/Helsinki", label: "Helsinki", offset: 2 },
  { tz: "Europe/Istanbul", label: "Istanbul", offset: 3 },
  { tz: "Europe/Moscow", label: "Moscow", offset: 3 },
  { tz: "Asia/Dubai", label: "Dubai", offset: 4 },
  { tz: "Asia/Kabul", label: "Kabul", offset: 4.5 },
  { tz: "Asia/Karachi", label: "Karachi", offset: 5 },
  { tz: "Asia/Kolkata", label: "Kolkata", offset: 5.5 },
  { tz: "Asia/Kathmandu", label: "Kathmandu", offset: 5.75 },
  { tz: "Asia/Dhaka", label: "Dhaka", offset: 6 },
  { tz: "Asia/Yangon", label: "Yangon", offset: 6.5 },
  { tz: "Asia/Bangkok", label: "Bangkok", offset: 7 },
  { tz: "Asia/Singapore", label: "Singapore", offset: 8 },
  { tz: "Australia/Perth", label: "Perth", offset: 8 },
  { tz: "Asia/Tokyo", label: "Tokyo", offset: 9 },
  { tz: "Australia/Adelaide", label: "Adelaide", offset: 9.5 },
  { tz: "Australia/Sydney", label: "Sydney", offset: 10 },
  { tz: "Pacific/Noumea", label: "New Caledonia", offset: 11 },
  { tz: "Pacific/Auckland", label: "Auckland", offset: 12 },
  { tz: "Pacific/Tongatapu", label: "Tonga", offset: 13 },
  { tz: "Pacific/Kiritimati", label: "Kiribati", offset: 14 },
];

export const widgetId = () =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export const browserTimeZone = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};

// Intl throws on an unknown zone, which would blank the whole profile
const safeClock = (clock: ClockWidgetConfig): ClockWidgetConfig => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: clock.timeZone });
    return { ...clock };
  } catch {
    return { ...clock, timeZone: "UTC" };
  }
};

export const defaultLabel = (timeZone: string): string => {
  const parts = timeZone.split("/");
  const last = parts[parts.length - 1] || timeZone;
  return last.replace(/_/g, " ");
};

export const tzOffsetHours = (timeZone: string, now = new Date()): number => {
  try {
    const val =
      new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "shortOffset" })
        .formatToParts(now)
        .find((p) => p.type === "timeZoneName")?.value || "";
    const m = val.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
    if (m) {
      const sign = m[1] === "-" ? -1 : 1;
      const h = parseInt(m[2], 10);
      const min = m[3] ? parseInt(m[3], 10) : 0;
      return sign * (h + min / 60);
    }
  } catch {}
  return 0;
};

export const gmtLabel = (timeZone: string, now = new Date()): string => {
  const off = tzOffsetHours(timeZone, now);
  const sign = off >= 0 ? "+" : "-";
  const abs = Math.abs(off);
  const h = Math.floor(abs);
  const m = Math.round((abs - h) * 60);
  return m === 0 ? `GMT${sign}${h}` : `GMT${sign}${h}:${String(m).padStart(2, "0")}`;
};

export const clockParts = (timeZone: string, now = new Date()) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(now);
  const get = (type: string) => {
    const n = Number(parts.find((p) => p.type === type)?.value || 0);
    return n === 24 ? 0 : n;
  };
  return { hours: get("hour"), minutes: get("minute"), seconds: get("second") };
};

export const timeLabel = (timeZone: string, now = new Date()): string => {
  const { hours, minutes, seconds } = clockParts(timeZone, now);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

export const dateLabel = (timeZone: string, now = new Date()): string =>
  new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", month: "short", day: "2-digit" }).format(now);

export const timezoneForLongitude = (longitude: number): string => {
  const target = longitude / 15;
  let best = "UTC";
  let bestDiff = Infinity;
  for (const p of TIMEZONE_PRESETS) {
    const off = tzOffsetHours(p.tz);
    const diff = Math.abs(off - target);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = p.tz;
    }
  }
  return best;
};

export const findMyTimeZone = (): Promise<string> =>
  new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Geolocation is not available on this device."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(timezoneForLongitude(pos.coords.longitude)),
      () => reject(new Error("Couldn't detect your location. Check your browser's location permission.")),
      { timeout: 8000, maximumAge: 60000 }
    );
  });

if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) {
  console.assert(cleanCardValue("github", "https://github.com/a-b/repo") === "a-b", "card: link");
  console.assert(cleanCardValue("twitch", "<b>") === "", "card: html");
  console.assert(cleanCardValue("instagram", "https://instagram.com/a.b_c/?x=1") === "a.b_c" && cleanCardValue("x", "..") === "", "card: social");
  console.assert(cardWidths([{ kind: "x", value: "a" }]).join() === "true" && cardWidths([{ kind: "x", value: "a", size: "half" }]).join() === "false", "card: widths");
  console.assert(normalizeCards([{ kind: "nope", value: "x" }, ...Array(20).fill({ kind: "server", value: "abc" })]).length === MAX_CARDS, "card: unknown and cap");
}
