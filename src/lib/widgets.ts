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
};

export type ProjectsPageConfig = {
  projects: ProjectItem[];
};

export const MAX_PROJECTS = 4;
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

export type WidgetsConfig = {
  pages: number;
  about: AboutPageConfig | null;
  song: SongPageConfig | null;
  projects: ProjectsPageConfig | null;
};

export const emptyWidgets = (): WidgetsConfig => ({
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
