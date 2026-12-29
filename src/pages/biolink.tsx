import { useEffect, useState, useRef, useCallback } from "react";
import type { CSSProperties } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence, LayoutGroup, type Variants } from "motion/react";
import { Eye, Link as LinkIcon, ThumbsUp, ThumbsDown, Calendar, CheckCircle2, X, ChevronDown, ChevronUp, MapPin } from "lucide-react";
import { PLATFORMS } from "../lib/platforms";
import { CUSTOM_FONT_FAMILY, ResolveFontFamily, CustomFontFace, ToSameOriginUrl } from "../lib/fonts";
import { RainEffect, SnowEffect, AuroraEffect, TvStaticEffect, ParticlesEffect, GalaxyEffect, MatrixEffect, SpotlightEffect, FireEffect, StarsEffect, BubblesEffect, FogEffect, HeartsEffect, LeavesEffect, LightningEffect, WavesEffect } from "../components/BackgroundEffect";
import { ConstellationEffect, FirefliesEffect, WarpEffect, RipplesEffect } from "../components/ExtraEffects";
import NameFx from "../components/NameFx";
import SongPlayer from "../components/SongPlayer";
import SocialCard from "../components/SocialCard";
import LiquidLens from "../components/LiquidLens";
import { glassStyle, parseGlass } from "../lib/glass";
import VolumeControl from "../components/VolumeControl";
import { PanelTracer } from "../components/PanelTracer";
import DiscordRPC, { HideDecoration } from "../components/DiscordRPC";
import { avatarFallback } from "../lib/img";
import DiscordServerCard from "../components/DiscordServerCard";
import RobloxCard from "../components/RobloxCard";
import GithubCard, { ProfileCard } from "../components/GithubCard";
import TwitchCard from "../components/TwitchCard";
import LastfmCard from "../components/LastfmCard";
import ClockWidget from "../components/ClockWidget";
import SEO from "../components/SEO";
import { CursorEffect } from "../components/CursorEffect";
import AboutPage from "../components/AboutPage";
import SongPage from "../components/SongPage";
import ProjectsPage from "../components/ProjectsPage";
import ScrollBackdrop from "../components/ScrollBackdrop";
import SireBackdrop from "../components/SireBackdrop";
import { buttonClass } from "../components/ui";
import { cardWidths, isSocial, normalizeWidgets, shownPages, defaultLabel, type CardConfig, type Tile } from "../lib/widgets";
import { VerifiedIcon } from "../components/VerifiedIcon";
import { PlayClickSound } from "../lib/click-sounds";
import VerificationGate from "../components/VerificationGate";
import { OWNER_ID } from "../lib/widgets";

const BADGE_FILES: Record<string, string> = {
  verified: "verified.png",
  premium: "premium.png",
  og: "og.gif",
  booster: "booster.png",
  staff: "staff.webp",
  bug: "bug.gif",
  corrupt: "corrupt.gif",
  owner: "owner.gif",
  halloween: "halloween.gif",
  gold: "gold.png",
  silver: "silver.png",
  bronze: "bronze.png",
  mostliked: "mostliked.gif",
};

const BADGE_LABELS: Record<string, string> = {
  og: "OG",
  premium: "Premium",
  verified: "Verified",
  booster: "Booster",
  staff: "Staff",
  bug: "bug hunter",
  corrupt: "Corrupt",
  owner: "Owner",
  halloween: "Halloween",
  gold: "Gold",
  silver: "Silver",
  bronze: "Bronze",
  mostliked: "Most loved",
};

const BADGE_DESCS: Record<string, string> = {
  og: "secured this badge in the early days of sire.lol",
  premium: "exclusive badge for premium supporters",
  verified: "officially verified account on sire.lol",
  booster: "thank you for boosting the discord server",
  staff: "member of the sire.lol staff team",
  bug: "reported bugs that made sire.lol better",
  corrupt: "corrupted... don't ask questions",
  owner: "the owner of sire.lol",
  halloween: "limited time badge — claimed during halloween",
  gold: "Ranked #1 on the sire leaderboard",
  silver: "Ranked #2 on the sire leaderboard",
  bronze: "Ranked #3 on the sire leaderboard",
  mostliked: "Most loved profile on sire.lol",
};

const dropContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.05 } },
};
const dropItem: Variants = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] } },
};

const PREMIUM_DISPLAY_EFFECTS = new Set(["glitch", "neon", "gradient-flow", "shine-sweep"]);
const PREMIUM_CURSORS = new Set(["ribbon", "orbit", "halo", "web", "glyphs", "ripple"]);
const PREMIUM_BG_EFFECTS = new Set(["particles", "galaxy", "matrix", "spotlight", "bubbles", "hearts", "leaves", "lightning"]);

type User = {
  badge_size?: number;
  member_no?: number;
  id: number;
  username: string;
  alias: string | null;
  display_name: string | null;
  email: string;
  avatar_url: string;
  discord_id: string | null;
  discord_rpc_enabled: boolean | null;
  views_blacklisted: boolean;
  created_at: string | null;
  show_joindate: boolean | null;
  show_views: boolean | null;
  country: string | null;
  panel_glow_mode: string | null;
  panel_glow_color: string | null;
  panel_glow_color_2: string | null;
  panel_glow_spread: number | null;
  panel_pulse_enabled: boolean | null;
  panel_pulse_color: string | null;
  panel_pulse_speed: number | null;
  panel_pulse_type: string | null;
  show_votes: boolean | null;
  custom_font_scope: string | null;
  description: string | null;
  accent_color: string | null;
  text_color: string | null;
  background_color: string | null;
  icon_color: string | null;
  bg_effect_color: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  show_username: boolean | null;
  display_effect: string | null;
  sparkle_intensity: number | null;
  font: string | null;
  video_audio: boolean | null;
  bg_effect: string | null;
  song_platform: string | null;
  song_id: string | null;
  song_color?: string | null;
  song_start?: number;
  song_end?: number;
  panel_glass?: string | null;
  entry_text: string | null;
  entry_font: string | null;
  entry_color: string | null;
  entry_effect: string | null;
  desc_effect: string | null;
  desc_effect_speed: number | null;
  desc_lines: string[] | null;
  monochrome_icons: boolean;
  monochrome_badges: boolean;
  badge_color: string | null;
  banner_enabled: boolean;
  seo_title: string | null;
  seo_description: string | null;
  seo_image: string | null;
  seo_favicon: string | null;
  panel_mouse_follow: boolean | null;
  audio_volume: number | null;
  audio_autoplay: boolean | null;
  audio_loop: boolean | null;
  audio_shuffle: boolean | null;
  cursor_effect: string | null;
  click_sound: string | null;
  profile_layout: string | null;
  avatar_shape: string | null;
  avatar_size: number | null;
  avatar_offset_x: number | null;
  avatar_offset_y: number | null;
  name_offset_x: number | null;
  name_offset_y: number | null;
  badge_offset_x: number | null;
  badge_offset_y: number | null;
  desc_offset_x: number | null;
  desc_offset_y: number | null;
  song_offset_x: number | null;
  song_offset_y: number | null;
  discord_rpc_offset_x: number | null;
  discord_rpc_offset_y: number | null;
  hide_discord_decoration: boolean | null;
  panel_opacity: number | null;
  panel_hidden: boolean | null;
  widgets: unknown;
};

type Asset = {
  type: string;
  url: string;
};

const AdultDomains = ["onlyfans.com", "fansly.com", "pornhub.com", "xvideos.com", "xnxx.com", "xhamster.com", "chaturbate.com", "stripchat.com", "bongacams.com", "spankbang.com", "redtube.com", "youporn.com", "eporner.com", "erome.com", "motherless.com", "rule34.xxx", "nhentai.net", "hanime.tv", "cam4.com", "livejasmin.com", "manyvids.com"];

function HostOf(Url: string) {
  try {
    return new URL(Url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

function IsAdultLink(Url: string) {
  const Host = HostOf(Url);
  const Raw = Url.toLowerCase();
  return AdultDomains.some((D) => Host === D || Host.endsWith("." + D)) || /onlyfans|fansly|porn|xxx|nsfw|hentai|nhentai/.test(Raw);
}

// existing widgets get the card look from outside; no backdrop blur, it lags over video
const CARD_FRAME = "h-full min-w-0 overflow-hidden rounded-xl [&>*]:!h-full [&>*]:!rounded-xl [&>*]:!border [&>*]:!border-white/[.08] [&>*]:!bg-black/[.28] [&>*]:!p-3 [&>*]:![backdrop-filter:none] [&_*]:![backdrop-filter:none]";

function CardSlot({ card, discordId }: { card: CardConfig; discordId?: string | null }) {
  const { kind, value } = card;
  if (kind === "github") return <GithubCard config={{ username: value }} instant />;
  if (kind === "twitch") return <TwitchCard config={{ username: value }} instant />;
  if (kind === "roblox") return <RobloxSlot username={value} />;
  if (kind === "server") return <ServerSlot code={value} />;
  if (isSocial(kind)) return <SocialCard kind={kind} value={value} />;
  return (
    <div className={`empty:hidden ${CARD_FRAME}`}>
      {kind === "rpc" && discordId ? <DiscordRPC discordId={discordId} /> : null}
      {kind === "lastfm" ? <LastfmCard config={{ username: value }} instant /> : null}
      {kind === "clock" ? <ClockWidget widget={{ id: value, type: "clock", timeZone: value, label: defaultLabel(value) }} /> : null}
    </div>
  );
}

// undefined while loading, null when it failed
function useJson(url: string) {
  const [data, setData] = useState<any>(undefined);
  useEffect(() => {
    let alive = true;
    setData(undefined);
    fetch(url)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (alive) setData(j); })
      .catch(() => { if (alive) setData(null); });
    return () => { alive = false; };
  }, [url]);
  return data;
}

function RobloxSlot({ username }: { username: string }) {
  const user = useJson(`/api/me?action=roblox&user=${encodeURIComponent(username)}`);
  const ok = !!user?.name;
  return (
    <ProfileCard
      instant
      loading={user === undefined}
      error={user !== undefined && !ok ? "Couldn't load this Roblox user." : undefined}
      image={user?.avatar}
      name={user?.displayName}
      sub={ok ? `@${user.name}` : undefined}
      color="#e2231a"
      stats={ok ? [["RAP", user.rap], ["Limiteds", user.limiteds], ["Friends", user.friends]] : []}
      href={ok ? `https://www.rolimons.com/player/${user.id}` : undefined}
      action="View on Rolimons"
    />
  );
}

function ServerSlot({ code }: { code: string }) {
  const invite = useJson(`https://discord.com/api/v10/invites/${encodeURIComponent(code)}?with_counts=true`);
  const guild = invite?.guild;
  return (
    <ProfileCard
      instant
      loading={invite === undefined}
      error={invite !== undefined && !guild ? "Couldn't load this Discord server." : undefined}
      image={guild?.icon ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.png?size=128` : undefined}
      name={guild?.name}
      sub="Discord server"
      stats={guild ? [["Online", invite.approximate_presence_count], ["Members", invite.approximate_member_count]] : []}
      href={guild ? `https://discord.gg/${encodeURIComponent(code)}` : undefined}
      action="Join"
    />
  );
}

// uploaded audio: a single track with no file name
function AudioBar({ audio, volume, onVolume }: { audio: { current: HTMLAudioElement | null }; volume: number; onVolume: (v: number) => void }) {
  const [now, setNow] = useState({ at: 0, length: 0, playing: false });
  useEffect(() => {
    const timer = setInterval(() => {
      const a = audio.current;
      if (a) setNow({ at: a.currentTime, length: a.duration || 0, playing: !a.paused });
    }, 500);
    return () => clearInterval(timer);
  }, [audio]);
  return (
    <div className="flex h-[60px] w-full items-center gap-3 rounded-xl border border-white/[.08] bg-black/[.28] px-3 text-white">
      <button
        type="button"
        aria-label={now.playing ? "pause" : "play"}
        onClick={() => { const a = audio.current; if (!a) return; if (a.paused) { delete a.dataset.stopped; a.play().catch(() => {}); } else { a.dataset.stopped = "1"; a.pause(); } }}
        className="h-11 w-8 shrink-0 cursor-pointer"
      >
        {now.playing ? "\u275a\u275a" : "\u25b6"}
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold">Profile song</p>
        <input type="range" aria-label="seek" min={0} max={now.length || 1} step={0.1} value={now.at} onChange={(e) => { if (audio.current) audio.current.currentTime = Number(e.target.value); }} className="h-1 w-full accent-white" />
      </div>
      <input type="range" aria-label="volume" min={0} max={100} value={volume} onChange={(e) => onVolume(Number(e.target.value))} className="h-1 w-16 shrink-0 accent-white" />
    </div>
  );
}

export default function Biolink() {
  const { username } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [decoUrl, setDecoUrl] = useState<string>("");
  // background sound goes quiet while one of the page's song players is playing
  const [songs, setSongs] = useState(0);
  const songOn = songs > 0;
  useEffect(() => {
    const count = (e: Event) => setSongs((n) => Math.max(0, n + (e as CustomEvent).detail));
    window.addEventListener("sire-song", count);
    return () => window.removeEventListener("sire-song", count);
  }, []);
  const [isPhone, setIsPhone] = useState(() => window.matchMedia("(max-width: 767px)").matches);
  useEffect(() => {
    const narrow = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsPhone(narrow.matches);
    narrow.addEventListener("change", sync);
    return () => narrow.removeEventListener("change", sync);
  }, []);
  const [assets, setAssets] = useState<Asset[]>([]);
  // visitors without an account get a button to make their own page
  const [guest, setGuest] = useState(false);
  useEffect(() => { fetch("/api/me").then((r) => setGuest(r.status === 401)).catch(() => {}); }, []);
  const [notFound, setNotFound] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [Verified, SetVerified] = useState(() => {
    if (localStorage.getItem("sl_verified") !== "1") return false;
    const At = Number(localStorage.getItem("sl_verified_at") || 0);
    return !!At && Date.now() - At < 30 * 24 * 60 * 60 * 1000;
  });
  const [entered, setEntered] = useState(new URLSearchParams(window.location.search).get("entry") === "skip");
  const Preview = new URLSearchParams(window.location.search).has("preview");
  const [viewCount, setViewCount] = useState<number | null>(null);
  // inside the dashboard preview: unsaved settings arrive here, dragged positions go back
  const patchRef = useRef<Record<string, unknown>>({});
  const [moving, setMoving] = useState(false);
  const [tiles, setTiles] = useState<Tile[] | null>(null);
  const [panel, setPanel] = useState<{ w: number; h: number } | null>(null);
  const [likes, setLikes] = useState(0);
  const [dislikes, setDislikes] = useState(0);
  const [myVote, setMyVote] = useState(0);
  const [badges, setBadges] = useState<string[]>([]);
  const [badgePrefs, setBadgePrefs] = useState<Record<string, { hidden: boolean; byName: boolean }>>({});
  const visibleBadges = badges.filter((b) => !badgePrefs[b]?.hidden);
  const showVerifiedByName = badges.includes("verified") && !!badgePrefs.verified?.byName;
  const BadgeTint = String(user?.badge_color || "").trim();
  const [links, setLinks] = useState<Record<string, string>>({});
  const [hoveredBadge, setHoveredBadge] = useState<string | null>(null);
  const [hoveredUid, setHoveredUid] = useState(false);
  const [LinkWarn, SetLinkWarn] = useState<{ Url: string; Adult: boolean } | null>(null);
  const [activePage, setActivePage] = useState(0);
  useEffect(() => {
    if (!LinkWarn) return;
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") SetLinkWarn(null); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [LinkWarn]);
  const cardRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const activePageRef = useRef(0);
  const enterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The server's proof of when the profile was opened; refreshes keep the first one.
  const viewRef = useRef({ uid: 0, at: 0, vt: "" });
  const [Volume, SetVolume] = useState(() => {
    const Stored = localStorage.getItem("sire_volume");
    if (Stored === null) return 100;
    const N = Number(Stored);
    return Number.isFinite(N) ? Math.max(0, Math.min(100, N)) : 100;
  });
  const [Muted, SetMuted] = useState(() => localStorage.getItem("sire_muted") === "1");

  const getPageTops = () =>
    Array.from(document.querySelectorAll<HTMLElement>(".snap-page")).map((el) => el.getBoundingClientRect().top + window.scrollY);

  const UserRefresh = useCallback(async () => {
    if (!username || !Verified) return;
    let vid = localStorage.getItem("sl_visitor");
    if (!vid) {
      vid = crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("sl_visitor", vid);
    }
    let Status = 0;
    const J = await fetch(`/api/profile?username=${encodeURIComponent(username)}&voter=${encodeURIComponent(vid)}`)
      .then((R) => { Status = R.status; return R.ok ? R.json().catch(() => null) : null; })
      .catch(() => null);
    if (!J?.user) return Status === 404 ? "missing" : "error";
    if (J.vt && (viewRef.current.uid !== J.user.id || Date.now() - viewRef.current.at > 12 * 3600000)) {
      viewRef.current = { uid: J.user.id, at: Date.now(), vt: J.vt };
    }
    setUser({ ...J.user, ...patchRef.current });
    if (typeof J.views === "number") setViewCount(J.views);
    if (typeof J.likes === "number") setLikes(J.likes);
    if (typeof J.dislikes === "number") setDislikes(J.dislikes);
    if (typeof J.mine === "number") setMyVote(J.mine);
    if (Array.isArray(J.badges)) setBadges(J.badges);
    if (J.badgePrefs && typeof J.badgePrefs === "object") setBadgePrefs(J.badgePrefs);
    if (J.links) setLinks(J.links);
    if (Array.isArray(J.assets)) setAssets(J.assets);
    return "ok";
  }, [username, Verified]);

  useEffect(() => {
    if (!Preview || window.parent === window) return;
    const onMessage = (e: MessageEvent) => {
      const d = e.data?.sirePreview;
      if (e.origin !== location.origin || e.source !== window.parent || !d) return;
      patchRef.current = d.patch;
      setUser((u) => (u ? { ...u, ...d.patch } : u));
      setMoving(!!d.moving);
      if (Array.isArray(d.tiles)) setTiles(d.tiles);
      if (d.panel) setPanel(d.panel);
      if (d.moving) setEntered(true);
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ sireReady: true }, location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, [Preview, Verified]);

  const userRef = useRef<any>(null);
  userRef.current = user;
  useEffect(() => {
    if (!moving) return;
    let stop = () => {};
    // a block in the cards layout: drag it anywhere in the panel, or pull its corner to size it
    const dragTile = (e: PointerEvent, id: string, sizing: boolean) => {
      const els = [...document.querySelectorAll<HTMLElement>("[data-block]")];
      const grid = els[0]?.parentElement;
      if (!grid) return;
      const W = grid.clientWidth;
      // start from where everything is on screen now; the list's order is the stacking order
      const list: Tile[] = els
        .sort((a, b) => (Number(a.style.zIndex) || 0) - (Number(b.style.zIndex) || 0))
        .map((el) => ({ id: el.dataset.block!, wide: el.dataset.wide === "1", x: (el.offsetLeft / W) * 100, y: el.offsetTop, w: (el.offsetWidth / W) * 100, h: el.offsetHeight }));
      const [own] = list.splice(list.findIndex((t) => t.id === id), 1);
      let next = list.concat(own), moved = false;
      const move = (m: PointerEvent) => {
        const dx = m.clientX - e.clientX, dy = m.clientY - e.clientY;
        if (!moved && Math.hypot(dx, dy) < 4) return;
        moved = true;
        const t = { ...own };
        if (sizing) {
          t.w = Math.min(100 - own.x!, Math.max(12, own.w! + (dx / W) * 100));
          t.h = Math.max(24, own.h! + dy);
        } else {
          t.x = Math.min(100 - own.w!, Math.max(0, own.x! + (dx / W) * 100));
          t.y = Math.max(0, own.y! + dy);
        }
        next = list.concat(t);
        setTiles(next);
      };
      const up = () => { stop(); if (moved) window.parent.postMessage({ sireTiles: next }, location.origin); };
      stop();
      stop = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    };
    // the panel's edges: it stays centred, so each side moves by the drag and the width by twice that
    const resize = (e: PointerEvent, axis: string) => {
      const card = cardRef.current!;
      const w0 = card.offsetWidth, h0 = card.offsetHeight;
      let size = { w: parseInt(card.style.width) || 0, h: parseInt(card.style.minHeight) || 0 };
      const move = (m: PointerEvent) => {
        if (axis.includes("x")) size = { ...size, w: Math.min(1200, Math.max(320, Math.round(w0 + 2 * (m.clientX - e.clientX)))) };
        if (axis.includes("y")) size = { ...size, h: Math.min(1200, Math.max(0, Math.round(h0 + m.clientY - e.clientY))) };
        setPanel(size);
      };
      const up = () => { stop(); window.parent.postMessage({ sirePanel: size }, location.origin); };
      stop();
      stop = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
    };
    const down = (e: PointerEvent) => {
      const el = e.target as Element;
      const axis = el.closest?.("[data-resize]")?.getAttribute("data-resize");
      if (axis) { e.preventDefault(); return resize(e, axis); }
      const piece = el.closest?.("[data-move]");
      const tile = el.closest?.<HTMLElement>("[data-block]");
      // inside a block only the header's own pieces move freely; everything else drags the block
      const key = !tile || tile.dataset.block === "head" ? piece?.getAttribute("data-move") : null;
      if (!key && !tile) return;
      e.preventDefault();
      const corner = !!el.closest?.("[data-size]");
      if (!key || corner) return dragTile(e, tile!.dataset.block!, corner);
      const from = { x: e.clientX, y: e.clientY, ox: userRef.current?.[`${key}_offset_x`] || 0, oy: userRef.current?.[`${key}_offset_y`] || 0 };
      const move = (m: PointerEvent) => {
        const x = Math.round(from.ox + m.clientX - from.x), y = Math.round(from.oy + m.clientY - from.y);
        const patch = { [`${key}_offset_x`]: x, [`${key}_offset_y`]: y };
        patchRef.current = { ...patchRef.current, ...patch };
        setUser((u) => (u ? { ...u, ...patch } : u));
        window.parent.postMessage({ sireMoved: { key, x, y } }, location.origin);
      };
      stop();
      stop = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", stop); };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", stop);
    };
    const click = (e: MouseEvent) => { e.preventDefault(); e.stopPropagation(); };
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("click", click, true);
    return () => { stop(); window.removeEventListener("pointerdown", down, true); window.removeEventListener("click", click, true); };
  }, [moving]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    activePageRef.current = 0;
    setActivePage(0);
    if (!username || !Verified) return;
    // son turso via /api kills cached egress :sob:
    setNotFound(false);
    setLoadFailed(false);
    UserRefresh().then((Result) => {
      if (Result === "missing") setNotFound(true);
      if (Result === "error") setLoadFailed(true);
    });
  }, [username, Verified]);

  useEffect(() => {
    const Did = user?.discord_id;
    if (!Did || user?.hide_discord_decoration) { setDecoUrl(""); return; }
    fetch(`/api/presence?discord_id=${encodeURIComponent(Did)}`)
      .then((R) => (R.ok ? R.json().catch(() => null) : null))
      .then((J) => {
        const Deco = J?.presence?.avatar_decoration;
        setDecoUrl(Deco ? `https://cdn.discordapp.com/avatar-decoration-presets/${Deco}.png` : "");
      })
      .catch(() => {});
  }, [user?.id, user?.discord_id, user?.hide_discord_decoration]);

  // live rev poll — dashboard save bumps rev, we swap the profile in without a reload :sob:
  useEffect(() => {
    const Uid = user?.id;
    if (!Uid) return;
    let Last = "";
    const t = setInterval(() => {
      if (document.hidden) return;
      fetch(`/api/me?action=rev&uid=${Uid}`, { cache: "no-store" })
        .then((R) => (R.ok ? R.json() : null))
        .then((J) => {
          if (!J) return;
          const Rev = String(J.rev || "");
          if (!Last) { Last = Rev; return; }
          if (Rev !== Last) {
            Last = Rev;
            UserRefresh();
          }
        })
        .catch(() => {});
    }, 3000);
    return () => clearInterval(t);
  }, [user?.id, UserRefresh]);

  const goToPage = (i: number) => {
    const pages = user ? 1 + shownPages(normalizeWidgets(user.widgets), badges.includes("premium")).length : 1;
    const idx = Math.max(0, Math.min(pages - 1, i));
    if (idx === activePageRef.current) return;
    activePageRef.current = idx;
    setActivePage(idx);
    const targetY = getPageTops()[idx] ?? idx * window.innerHeight;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  useEffect(() => {
    if (!user) return;
    const pages = 1 + shownPages(normalizeWidgets(user.widgets), badges.includes("premium")).length;
    const onScroll = () => {
      const tops = getPageTops();
      const y = window.scrollY;
      let idx = 0;
      for (let i = 0; i < tops.length; i++) {
        if (tops[i] <= y + window.innerHeight * 0.5) idx = i;
      }
      idx = Math.min(pages - 1, Math.max(0, idx));
      activePageRef.current = idx;
      setActivePage(idx);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [user, badges]);

  useEffect(() => {
    if (!user) return;
    const root = document.documentElement;
    const on = shownPages(normalizeWidgets(user.widgets), badges.includes("premium")).length > 0;
    root.classList.toggle("snap-container", on);
    return () => root.classList.remove("snap-container");
  }, [user, badges]);

  const getAsset = (type: string) => assets.find((a) => a.type === type)?.url;

  // phones use their own background when one is set, so only one of the two is ever downloaded
  const phoneBg = isPhone && !!(getAsset("background_mobile") || getAsset("video_background_mobile"));
  const bg = getAsset(phoneBg ? "background_mobile" : "background");
  const videoBg = getAsset(phoneBg ? "video_background_mobile" : "video_background");
  const videoAudio = user?.video_audio || false;
  const banner = getAsset("banner");
  const pa = getAsset("profile_avatar");
  const audio1 = getAsset("audio_1");
  const audio2 = getAsset("audio_2");
  const audioTracks = [audio1, audio2].filter(Boolean) as string[];
  const [selectedAudio, setSelectedAudio] = useState<string | null>(null);

  useEffect(() => {
    if (audioTracks.length > 0) {
      if (user?.audio_shuffle) {
        const randomIndex = Math.floor(Math.random() * audioTracks.length);
        setSelectedAudio(audioTracks[randomIndex]);
      } else {
        setSelectedAudio(audioTracks[0]);
      }
    } else {
      setSelectedAudio(null);
    }
  }, [audioTracks.join("|"), user?.audio_shuffle]);

  const audio = selectedAudio || audio1 || null;
  const cursor = getAsset("custom_cursor");

  useEffect(() => {
    localStorage.setItem("sire_volume", String(Volume));
    localStorage.setItem("sire_muted", Muted ? "1" : "0");
  }, [Volume, Muted]);

  useEffect(() => {
    const Gain = Muted ? 0 : Volume / 100;
    if (audioRef.current) {
      audioRef.current.volume = Math.max(0, Math.min(1, ((user?.audio_volume ?? 30) / 100) * Gain));
      audioRef.current.muted = Muted || songOn;
    }
    if (videoRef.current) {
      videoRef.current.volume = Gain;
      videoRef.current.muted = !videoAudio || Preview || Muted || songOn;
    }
    // iPads stop the background when a song starts, so start it again afterwards
    const Bg = audioRef.current;
    if (entered && !songOn) {
      if (Bg?.paused && !Bg.ended && !Bg.dataset.stopped && (user?.audio_autoplay ?? true)) Bg.play().catch(() => {});
      if (videoRef.current?.paused) videoRef.current.play().catch(() => {});
    }
    window.dispatchEvent(new CustomEvent("sire-volume", { detail: { Gain } }));
  }, [Volume, Muted, songOn, audio, videoBg, videoAudio, user?.audio_volume, entered]);

  const ChangeVolume = (V: number) => {
    SetVolume(V);
    SetMuted(V === 0);
  };
  const ToggleMute = () => {
    if (!Volume) { SetVolume(50); SetMuted(false); return; }
    SetMuted((M) => !M);
  };

  const [cursorDataUrl, setCursorDataUrl] = useState<string | null>(null);

  // Apply user colors to CSS custom properties
  useEffect(() => {
    if (!user) return;
    const root = document.documentElement;
    if (user.accent_color) root.style.setProperty("--accent-color", user.accent_color);
    if (user.text_color) root.style.setProperty("--text-color", user.text_color);
    if (user.background_color) root.style.setProperty("--background-color", user.background_color);
    if (user.icon_color) root.style.setProperty("--icon-color", user.icon_color);
    if (user.bg_effect_color) root.style.setProperty("--bg-effect-color", user.bg_effect_color);
    if (user.primary_color) root.style.setProperty("--primary-color", user.primary_color);
    if (user.secondary_color) root.style.setProperty("--secondary-color", user.secondary_color);
    return () => {
      const root = document.documentElement;
      root.style.removeProperty("--accent-color");
      root.style.removeProperty("--text-color");
      root.style.removeProperty("--background-color");
      root.style.removeProperty("--icon-color");
      root.style.removeProperty("--bg-effect-color");
      root.style.removeProperty("--primary-color");
      root.style.removeProperty("--secondary-color");
    };
  }, [user]);

  // Keep video muted state in sync with videoAudio
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = !videoAudio || songOn;
    }
  }, [videoAudio]);

  useEffect(() => {
    if (!cursor) return;
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 32; c.height = 32;
      const ctx = c.getContext("2d")!;
      ctx.drawImage(img, 0, 0, 32, 32);
      setCursorDataUrl(c.toDataURL());
    };
    img.onerror = () => console.error("Cursor image failed to load:", cursor);
    img.src = ToSameOriginUrl(cursor);
  }, [cursor]);

  useEffect(() => {
    if (!cursorDataUrl) return;
    const style = document.createElement("style");
    style.id = "custom-cursor-style";
    style.textContent = `* { cursor: url("${cursorDataUrl}"), auto !important; }`;
    document.head.appendChild(style);
    return () => { const s = document.getElementById("custom-cursor-style"); if (s) s.remove(); };
  }, [cursorDataUrl]);

  useEffect(() => {
    if (!user || user.bg_effect !== "rain" || !entered) return;
    let timeout: ReturnType<typeof setTimeout>;
    let audio: AudioContext | null = null; // browsers limit how many can exist, so reuse one
    const thunder = () => {
      if (IsMuted()) { timeout = setTimeout(thunder, 8000); return; }
      const ctx = (audio ||= new AudioContext());
      const noise = ctx.createBufferSource();
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.8));
      noise.buffer = buf;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.5);
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(150, ctx.currentTime);
      noise.connect(filter).connect(gain).connect(ctx.destination);
      noise.start();
      noise.stop(ctx.currentTime + 2);
      timeout = setTimeout(thunder, 8000 + Math.random() * 17000);
    };
    timeout = setTimeout(thunder, 5000 + Math.random() * 10000);
    return () => { clearTimeout(timeout); audio?.close(); };
  }, [user, entered]);

  useEffect(() => {
    if (!user?.username) return;
    const text = "@" + user.username;
    let i = 0;
    let dir = 1;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      document.title = text.slice(0, i) + "|";
      i += dir;
      if (i > text.length) { i = text.length; dir = -1; timer = setTimeout(tick, 1500); return; }
      if (i < 0) { i = 0; dir = 1; timer = setTimeout(tick, 800); return; }
      timer = setTimeout(tick, 100 + Math.random() * 60);
    };
    timer = setTimeout(tick, 500);
    return () => { clearTimeout(timer); document.title = "sire.lol"; };
  }, [user?.username]);

  const getVisitorId = (): string => {
    let vid = localStorage.getItem("sl_visitor");
    if (!vid) {
      vid = crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36);
      localStorage.setItem("sl_visitor", vid);
    }
    return vid;
  };

  const relJoin = (iso: string | null | undefined): string => {
    if (!iso) return "";
    const ms = Date.now() - new Date(iso).getTime();
    if (isNaN(ms) || ms < 0) return "";
    const d = Math.floor(ms / 86400000);
    if (d < 1) return "today";
    if (d < 2) return "yesterday";
    if (d < 7) return `${d} days ago`;
    if (d < 14) return "last week";
    if (d < 30) return `${Math.floor(d / 7)} weeks ago`;
    if (d < 60) return "last month";
    if (d < 365) return `${Math.floor(d / 30)} months ago`;
    if (d < 730) return "last year";
    return `${Math.floor(d / 365)} years ago`;
  };

  useEffect(() => {
    return () => {
      if (enterTimerRef.current) clearTimeout(enterTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const Sound = user?.click_sound;
    if (!Sound) return;
    const OnClick = () => { if (!IsMuted()) PlayClickSound(Sound); };
    window.addEventListener("click", OnClick);
    return () => window.removeEventListener("click", OnClick);
  }, [user?.click_sound]);

  // Posts with the view token. A stale one (new network, long-open tab) is refetched and
  // tried once more; a token is only accepted a few seconds after it is issued.
  const postWithToken = async (url: string, body: Record<string, unknown>) => {
    const send = async () => {
      const r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, vt: viewRef.current.vt }),
      });
      return { ok: r.ok, J: await r.json().catch(() => null) };
    };
    const first = await send();
    if (first.J?.token !== "stale" && first.J?.token !== "early") return first;
    if (first.J.token === "stale") {
      viewRef.current = { uid: 0, at: 0, vt: "" };
      await UserRefresh();
    }
    await new Promise((done) => setTimeout(done, 3200));
    return send();
  };

  const voting = useRef(false);
  const castVote = async (vote: 1 | -1) => {
    if (!user || voting.current) return;
    voting.current = true;
    const prevVote = myVote;
    const failed = () => showVoteToast("That vote didn't count.", "Wait a moment and try again.", true);
    try {
      const { ok, J } = await postWithToken("/api/profile", { username: user.username, voter: getVisitorId(), vote });
      if (typeof J?.likes === "number") setLikes(J.likes);
      if (typeof J?.dislikes === "number") setDislikes(J.dislikes);
      if (!ok || !J || J.counted !== true) {
        if (J?.own) showVoteToast("That vote didn't count.", "You can't vote on your own page.", true);
        else failed();
        return;
      }
      const mine = Number(J.mine || 0);
      setMyVote(mine);
      playVoteSound(mine !== 0);
      if (mine === 1) showVoteToast("Your like got saved.", "The author will see it in their counter.");
      else if (mine === -1) showVoteToast("Your dislike got saved.", "The author will see it in their counter.");
      else showVoteToast(prevVote === 1 ? "Your like was removed." : "Your dislike was removed.", "The author will see it in their counter.");
    } catch {
      failed();
    } finally {
      voting.current = false;
    }
  };

  const voteToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [voteToast, setVoteToast] = useState<{ title: string; sub: string; bad?: boolean } | null>(null);
  const showVoteToast = (title: string, sub: string, bad = false) => {
    if (voteToastTimer.current) clearTimeout(voteToastTimer.current);
    setVoteToast({ title, sub, bad });
    voteToastTimer.current = setTimeout(() => setVoteToast(null), 3000);
  };

  const voteAudioRef = useRef<AudioContext | null>(null);
  const playVoteSound = (saved: boolean) => {
    if (IsMuted()) return;
    try {
      if (!voteAudioRef.current) voteAudioRef.current = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      const ctx = voteAudioRef.current;
      if (ctx.state === "suspended") void ctx.resume();
      const notes = saved ? [660, 880] : [520, 330];
      notes.forEach((f, i) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "sine"; o.frequency.value = f;
        const t = ctx.currentTime + i * 0.09;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.22, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        o.connect(g); g.connect(ctx.destination);
        o.start(t); o.stop(t + 0.14);
      });
    } catch { /* no audio */ }
  };

  const startViewTimer = () => {
    if (!Preview && user && !user.views_blacklisted) {
      enterTimerRef.current = setTimeout(async () => {
        if (document.visibilityState !== "visible") return;
        const vid = getVisitorId();
        const { J: res } = await postWithToken("/api/track-view", { user_id: user.id, visitor_id: vid, referrer: document.referrer });
        if (res?.counted) setViewCount((prev) => (prev !== null ? prev + 1 : prev));
      }, 3000);
    }
  };

  const handleEnter = async () => {
    window.scrollTo({ top: 0, behavior: "instant" });
    activePageRef.current = 0;
    setActivePage(0);
    setEntered(true);
    startViewTimer();
    if (!Preview && audioRef.current && (user?.audio_autoplay ?? true)) {
      audioRef.current.volume = Math.max(0, Math.min(1, ((user?.audio_volume ?? 30) / 100) * (Muted ? 0 : Volume / 100)));
      audioRef.current.muted = Muted || songOn;
      audioRef.current.loop = user?.audio_loop ?? true;
      audioRef.current.play().catch(() => {});
    }
    if (videoBg && videoRef.current) {
      videoRef.current.muted = !videoAudio || Preview || songOn;
      videoRef.current.play().catch(() => {});
    }
  };

  if (!Verified) {
    return <VerificationGate Username={username || undefined} OnVerified={() => SetVerified(true)} />;
  }

  if (loadFailed && !user) {
    return (
      <div className="relative isolate flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <SireBackdrop />
        <div className="sl-glass max-w-md rounded-[28px] p-8">
          <h1 className="font-display text-3xl font-semibold tracking-tight">Couldn't load this page</h1>
          <p className="mt-2 text-sm text-[var(--sl-text-2)]">Wait a minute, then try again.</p>
          <button type="button" onClick={() => window.location.reload()} className={`mt-6 ${buttonClass()}`}>Try again</button>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="relative isolate flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <SireBackdrop />
        <div className="sl-glass max-w-md rounded-[28px] p-8">
          <h1 className="font-display text-3xl font-semibold tracking-tight">This page doesn't exist</h1>
          <button type="button" onClick={() => navigate("/")} className={`mt-6 ${buttonClass()}`}>Go to sire.lol</button>
        </div>
      </div>
    );
  }

  if (!user) return null;

  const clickLink = (key: string, Url: string, E: { preventDefault: () => void }) => {
    fetch("/api/track-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "click", user_id: user.id, platform: key }),
    }).catch(() => {});
    const Adult = IsAdultLink(Url);
    if (Adult || !PLATFORMS.some((x) => x.id === key)) {
      E.preventDefault();
      SetLinkWarn({ Url, Adult });
    }
  };

  const warnDialog = LinkWarn && (
            <div
              className="fixed inset-0 z-[200] flex items-end justify-center bg-black/80 px-4 pb-5 backdrop-blur-md sm:items-center sm:px-6 sm:pb-0"
              onClick={() => SetLinkWarn(null)}
            >
              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                onClick={(E) => E.stopPropagation()}
                className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-[#0b0b0c] text-left text-white shadow-[0_30px_80px_rgba(0,0,0,0.85)]"
              >
                <div className={`h-px w-full ${LinkWarn.Adult ? "bg-gradient-to-r from-transparent via-red-500/60 to-transparent" : "bg-gradient-to-r from-transparent via-amber-500/60 to-transparent"}`} />
                <button
                  onClick={() => SetLinkWarn(null)}
                  className="absolute right-3 top-4 text-white/25 transition-colors hover:text-white"
                  aria-label="close"
                >
                  <X size={16} />
                </button>
                <div className="p-6 sm:p-7">
                  <img src="/pumpkin.gif" alt="" draggable={false} className="pointer-events-none mx-auto h-16 w-auto select-none" />
                  <h3 className="mt-3 break-all text-2xl font-black lowercase leading-tight tracking-tight">
                    {HostOf(LinkWarn.Url) || "unknown site"}
                  </h3>
                  <p className="mt-4 break-all font-mono text-[11.5px] leading-relaxed text-white/40">
                    {LinkWarn.Url}
                  </p>
                  <p className="mt-4 text-[13px] leading-relaxed text-white/45">
                    {LinkWarn.Adult
                      ? "this destination hosts adult content. only continue if you're 18 or older and okay with what's behind this door."
                      : "sire doesn't control this site or check what's on it. look over the address above before you go handing out your info."}
                  </p>
                  <div className="mt-6 flex flex-col gap-2">
                    <button
                      onClick={() => {
                        window.open(LinkWarn.Url, "_blank", "noopener,noreferrer");
                        SetLinkWarn(null);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-5 py-3 text-[13px] font-bold text-white transition-colors ${LinkWarn.Adult ? "bg-red-600 hover:bg-red-500" : "bg-blue-600 hover:bg-blue-500"}`}
                    >
                      <span>{LinkWarn.Adult ? "i'm 18+, continue" : "continue to site"}</span>
                      <span className="font-mono text-base leading-none">↗</span>
                    </button>
                    <button
                      onClick={() => SetLinkWarn(null)}
                      className="w-full rounded-xl px-5 py-2.5 text-[12px] font-semibold text-white/35 transition-colors hover:bg-white/[0.04] hover:text-white/70"
                    >
                      stay on sire
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
  );

  const seo = (
    <SEO
      title={user.seo_title || `${user.display_name || user.username} — sire.lol`}
      description={user.seo_description || ((user.desc_effect === "typewriter" && user.desc_lines?.length ? user.desc_lines.join(" / ") : user.description || "") || undefined)}
      image={user.seo_image || `/api/og?username=${user.username}`}
      path={`/${user.username}`}
      favicon={user.seo_favicon || undefined}
    />
  );

  const isPremium = badges.includes("premium");
  const glass = isPremium && !user.panel_hidden ? parseGlass(user.panel_glass) : null;
  const widgetCfg = normalizeWidgets(user.widgets);
  const panelSize = panel ?? widgetCfg.panel ?? { w: 0, h: 0 };
  const extraPages = shownPages(widgetCfg, isPremium);
  const pageCount = 1 + extraPages.length;
  // the site owner's page gets a background that moves with scrolling and popping project boxes
  const isOwnerPage = user.id === OWNER_ID;
  const scrollBg = isOwnerPage && !Preview && !!(bg || videoBg);
  const displayEffect =
    isPremium || !PREMIUM_DISPLAY_EFFECTS.has(user.display_effect || "")
      ? user.display_effect
      : "none";
  const bgEffect =
    isPremium || !PREMIUM_BG_EFFECTS.has(user.bg_effect || "")
      ? user.bg_effect
      : "none";
  const customFontAsset = assets.find((a) => a.type === "custom_font");
  const customFontUrl = customFontAsset?.url || "";
  const hasCustomFont = user.font === "Custom" && !!customFontUrl;
  const customFontAll = hasCustomFont && (user.custom_font_scope || "all") === "all";
  const sideKeys = ((widgetCfg.about?.side || []) as string[]).filter((k) => {
    if (k === "rpc") return !!(user.discord_rpc_enabled && user.discord_id);
    if (k === "clock") return !!widgetCfg.about?.clock;
    if (k === "server") return !!widgetCfg.about?.discordServer;
    if (k === "lastfm") return !!widgetCfg.about?.lastfm;
    if (k === "roblox") return !!widgetCfg.about?.roblox;
    return false;
  }).slice(0, user.profile_layout === "cards" ? 0 : 3);
  const IsCards = user.profile_layout === "cards";
  const cards = widgetCfg.cards.filter((x) => x.kind !== "rpc" || !!(user.discord_rpc_enabled && user.discord_id));
  const wideCard = cardWidths(cards);
  const hasSide = sideKeys.length > 0;
  const featFm = sideKeys.length === 3 && sideKeys.includes("lastfm");
  const ProfileLayout = user.profile_layout || "classic";
  const IsSplit = ProfileLayout === "split";
  const IsCompact = ProfileLayout === "compact";
  const IsGrid = IsSplit || IsCompact;
  const IsLeft = ProfileLayout === "left" || IsGrid || IsCards;
  const IsBadgesFirst = ProfileLayout === "badges";
  const FlowMeta = ProfileLayout !== "classic";
  const shift = (x?: number | null, y?: number | null) => ({ transform: `translate(${x || 0}px, ${y || 0}px)` });
  // the cards header is smaller, so the chosen size is scaled with it (96 is the default elsewhere)
  const cardsSize = Math.round((user.avatar_size || 96) * 2 / 3);
  const cardsAvatar = { width: cardsSize, height: cardsSize, ...shift(user.avatar_offset_x, user.avatar_offset_y) };
  const nameEl = (
    <>
                <motion.div variants={dropItem}>
                <h1
                  onMouseEnter={() => setHoveredUid(true)}
                  onMouseLeave={() => setHoveredUid(false)}
                  className={`inline-block text-2xl font-black tracking-tight mb-1 ${displayEffect !== "sparkle" && displayEffect !== "none" ? `display-effect-${displayEffect}` : ""}`}
                  style={{ color: "var(--text-color, #ffffff)", fontFamily: ResolveFontFamily(user.font, hasCustomFont) }}
                >
                  <NameFx effect={displayEffect} text={user.display_name || user.username} count={user.sparkle_intensity ?? 14} />
                  {showVerifiedByName && (
                    <VerifiedIcon className={`inline-block h-[1em] w-[1em] ml-2 -mt-1 ${user?.monochrome_icons ? "" : "text-[#1d9bf0]"}`} />
                  )}
                </h1>
                </motion.div>
                <AnimatePresence>
                  {hoveredUid && (
                    <motion.div
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 4 }}
                      transition={{ type: "spring", stiffness: 300, damping: 25 }}
                      className="absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#131316]/95 backdrop-blur-md border border-white/10 px-3 py-1.5 text-xs shadow-xl shadow-black/40 pointer-events-none"
                    >
                      <span className="text-white/40 font-semibold">uid</span>{" "}
                      <span className="text-blue-400 font-bold">#{user.member_no || user.id}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
</>
  );
  const badgePill = (
    <LayoutGroup>
                      <motion.div
                        layout
                        style={{ zoom: Math.min(150, Math.max(50, user.badge_size || 100)) / 100 }}
                        onMouseLeave={() => setHoveredBadge(null)}
                        className="flex w-fit max-w-full flex-wrap items-center justify-center gap-2 min-h-12 py-1.5 rounded-xl bg-white/[0.06] px-3"
                      >
                        {visibleBadges.map((b) => {
                          if (b === "verified") {
                            return (
                              <motion.div
                                key={b}
                                layout
                                variants={dropItem}
                                onMouseEnter={() => setHoveredBadge(b)}
                                className="relative flex items-center justify-center"
                              >
                                <motion.span
                                  className={`flex h-7 w-7 items-center justify-center ${BadgeTint ? "" : "text-white"} ${user?.monochrome_badges ? "opacity-70" : ""}`}
                                  style={BadgeTint ? { color: BadgeTint, filter: `drop-shadow(0 0 4px ${BadgeTint}) drop-shadow(0 0 9px ${BadgeTint})` } : undefined}
                                  whileHover={{ scale: 1.15 }}
                                  transition={{ type: "spring", stiffness: 300, damping: 15 }}
                                >
                                  <VerifiedIcon className="h-7 w-7" />
                                </motion.span>
                                {hoveredBadge === b && (
                                  <motion.div
                                    layoutId="tooltip"
                                    initial={{ opacity: 0, y: 4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: 4 }}
                                    transition={{ type: "spring", stiffness: 300, damping: 25 }}
                                    className="absolute -top-12 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#222] px-2.5 py-1.5 shadow-lg pointer-events-none z-20"
                                  >
                                    <span className="block text-xs font-semibold text-white/90 capitalize">{BADGE_LABELS[b] || b}</span>
                                    {BADGE_DESCS[b] ? <span className="block text-[10px] font-normal text-white/50 mt-0.5">{BADGE_DESCS[b]}</span> : null}
                                  </motion.div>
                                )}
                              </motion.div>
                            );
                          }
                          const src = BADGE_FILES[b] ? `/emojis/${BADGE_FILES[b]}` : null;
                          if (!src) return null;
                          return (
                            <motion.div
                              key={b}
                              layout
                              variants={dropItem}
                              onMouseEnter={() => setHoveredBadge(b)}
                              className="relative flex items-center justify-center"
                            >
                              {BadgeTint ? (
                                <motion.div
                                  className="h-9 w-9"
                                  style={{
                                    backgroundColor: BadgeTint,
                                    WebkitMaskImage: `url(${src})`,
                                    maskImage: `url(${src})`,
                                    WebkitMaskSize: "contain",
                                    maskSize: "contain",
                                    WebkitMaskRepeat: "no-repeat",
                                    maskRepeat: "no-repeat",
                                    WebkitMaskPosition: "center",
                                    maskPosition: "center",
                                    filter: `drop-shadow(0 0 4px ${BadgeTint}) drop-shadow(0 0 9px ${BadgeTint})`,
                                  }}
                                  whileHover={{ scale: 1.15 }}
                                  transition={{ type: "spring", stiffness: 300, damping: 15 }}
                                />
                              ) : (
                              <motion.img
                                src={src}
                                alt={b}
                                className={`${b === "halloween" ? "h-8 w-8" : "h-9 w-9"} object-contain ${b !== "booster" && b !== "halloween" ? "brightness-150" : ""} ${user?.monochrome_badges ? "grayscale brightness-150" : ""}`}
                                whileHover={{ scale: 1.15 }}
                                transition={{ type: "spring", stiffness: 300, damping: 15 }}
                              />
                              )}
                              {hoveredBadge === b && (
                          <motion.div
                            layoutId="tooltip"
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 4 }}
                            transition={{ type: "spring", stiffness: 300, damping: 25 }}
                            className="absolute -top-12 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#222] px-2.5 py-1.5 shadow-lg pointer-events-none z-20"
                          >
                            <span className="block text-xs font-semibold text-white/90 capitalize">{BADGE_LABELS[b] || b}</span>
                            {BADGE_DESCS[b] ? <span className="block text-[10px] font-normal text-white/50 mt-0.5">{BADGE_DESCS[b]}</span> : null}
                          </motion.div>
                        )}
                      </motion.div>
                    );
                  })}
                  </motion.div>
                </LayoutGroup>
  );
  const handleEl = (
    <>
              {user.show_username !== false && (
                <p className="text-xs mb-3" style={{ color: "var(--text-color, #ffffff)", opacity: 0.4 }}>@{user.username}</p>
              )}
              {user.country ? (
                <div className={`flex items-center gap-1.5 ${user.show_username !== false ? "" : "mb-3"} ${IsLeft || IsGrid ? "justify-start" : "justify-center"}`}>
                  <MapPin size={13} className="shrink-0" style={{ color: "var(--text-color, #ffffff)", opacity: 0.55 }} />
                  <span className="text-xs font-semibold lowercase" style={{ color: "var(--text-color, #ffffff)", opacity: 0.65 }}>{user.country}</span>
                </div>
              ) : null}
</>
  );
  const descEl = (
    <>
              <div data-move="desc" style={{ transform: `translate(${user.desc_offset_x || 0}px, ${user.desc_offset_y || 0}px)` }}>
              {user.desc_effect === "typewriter" ? (
                user.desc_lines?.length || user.description ? (
                  <TypewriterDesc lines={user.desc_lines?.length ? user.desc_lines : [user.description || ""]} speed={user.desc_effect_speed ?? 50} Left={IsLeft} />
                ) : null
              ) : user.description && (
                <p className={`text-sm ${IsLeft ? "max-w-md" : "max-w-xs mx-auto"} mb-6`} style={{ color: "var(--text-color, #ffffff)" }}>{user.description}</p>
              )}
              </div>
</>
  );
  const linksEl = (
    <>
              {Object.keys(links).length > 0 && (
                <div className={`flex items-center ${IsLeft ? "justify-start" : "justify-center"} flex-wrap mb-6 ${Object.keys(links).length > 1 ? "gap-2" : "gap-3"}`}>
                  {Object.keys(links).map((key) => {
                    const p = PLATFORMS.find((x) => x.id === key);
                    const Url = links[key] || "";
                    const Adult = IsAdultLink(Url);
                    const Host = HostOf(Url);
                    return (
                      <a
                        key={key}
                        href={Url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group relative transition-all hover:scale-110"
                        onClick={(E) => clickLink(key, Url, E)}
                      >
                        <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-max max-w-[240px] -translate-x-1/2 whitespace-normal rounded-lg border border-white/10 bg-black/90 px-2.5 py-1.5 text-center text-[10px] font-medium leading-tight text-white/75 opacity-0 shadow-xl backdrop-blur-md transition-opacity duration-150 group-hover:opacity-100">
                          {Adult ? (
                            <>
                              <span className="block font-bold text-red-400">18+ only</span>
                              <span className="block text-white/40">age-restricted · {Host || "external"}</span>
                            </>
                          ) : p ? (
                            <>
                              <span className="block">opens {p.name}</span>
                              <span className="block text-white/35">{Host}</span>
                            </>
                          ) : (
                            <>
                              <span className="block font-bold text-amber-300/90">custom link</span>
                              <span className="block max-w-[220px] truncate text-white/40">{Host || Url}</span>
                              <span className="block text-amber-300/70">continue at your own risk</span>
                            </>
                          )}
                        </span>
                        {p ? (
                          <img src={p.logoUrl} alt={p.name} className={`h-8 w-8 ${user.monochrome_icons ? "grayscale brightness-150" : ""}`} />
                        ) : (
                          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white">
                            <LinkIcon size={16} />
                          </span>
                        )}
                      </a>
                    );
                  })}
                </div>
              )}
</>
  );
  const footerEl = (
    <motion.div initial={{ opacity: 0 }} animate={entered ? { opacity: 1 } : {}} transition={{ duration: 0.4, delay: 0.5 }} className={`${IsGrid ? "col-start-1 col-span-2" : ""} ${IsBadgesFirst && FlowMeta ? "order-8" : ""} ${FlowMeta ? "flex w-full items-center justify-between mt-2" : ""}`}>
              {user.show_views !== false || (user.show_joindate !== false && user.created_at) ? (
              <div className={FlowMeta ? "group relative flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 backdrop-blur-sm" : "group absolute bottom-4 left-4 flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 backdrop-blur-sm cursor-default"}>
                {user.show_views !== false && (<>
                <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-black/80 px-2 py-1 text-[11px] font-medium text-white/80 opacity-0 transition-opacity group-hover:opacity-100">views</span>
                <Eye size={16} className="text-white shrink-0" />
                <span className="text-sm font-bold text-white tabular-nums min-w-[2ch] text-center">
                  {user.views_blacklisted ? "NULL" : viewCount ?? "–"}
                </span>
                </>)}
                  {!user.views_blacklisted && user.created_at && user.show_joindate !== false ? (
                    <>
                      {user.show_views !== false && <span className="h-4 w-px bg-white/20" />}
                      <span className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-black/80 px-2 py-1 text-[11px] font-medium text-white/80 opacity-0 transition-opacity group-hover:opacity-100">joined {relJoin(user.created_at)}</span>
                      <Calendar size={14} className="text-white/70" />
                      <span className="text-sm text-white/70">{relJoin(user.created_at)}</span>
                    </>
                  ) : null}
              </div>
              ) : null}
              {!user.views_blacklisted && user.show_votes !== false && (
                <div className={FlowMeta ? `relative flex items-center gap-1 rounded-xl bg-white/10 px-2 py-1.5 backdrop-blur-sm ${IsCards ? "ml-auto" : ""}` : "absolute bottom-4 right-4 flex items-center gap-1 rounded-xl bg-white/10 px-2 py-1.5 backdrop-blur-sm"}>
                  <button onClick={() => castVote(1)} aria-label="like profile" className="flex items-center gap-1 rounded-lg px-1.5 py-0.5 transition-all hover:scale-110">
                    <ThumbsUp size={16} className={myVote === 1 ? "text-green-400" : "text-white"} fill={myVote === 1 ? "currentColor" : "none"} />
                    <span className="text-sm font-bold text-white tabular-nums min-w-[2ch] text-center">{likes}</span>
                  </button>
                  <button onClick={() => castVote(-1)} aria-label="dislike profile" className="flex items-center gap-1 rounded-lg px-1.5 py-0.5 transition-all hover:scale-110">
                    <ThumbsDown size={16} className={myVote === -1 ? "text-red-400" : "text-white"} fill={myVote === -1 ? "currentColor" : "none"} />
                    <span className="text-sm font-bold text-white tabular-nums min-w-[2ch] text-center">{dislikes}</span>
                  </button>
                </div>
              )}
            </motion.div>
  );

  return (
    <HideDecoration.Provider value={!!user.hide_discord_decoration}>
    <>
      {hasCustomFont ? (
        <style>{CustomFontFace(customFontUrl, (customFontAsset as any)?.filename)}</style>
      ) : null}
      {seo}
      {moving && <style>{"[data-move]{outline:1px dashed rgba(255,255,255,.55);outline-offset:3px;cursor:grab;touch-action:none;user-select:none}[data-move] *{-webkit-user-drag:none}[data-move] iframe,[data-block] iframe{pointer-events:none}[data-block]{outline:1px dashed rgba(96,165,250,.8);outline-offset:2px;cursor:move;touch-action:none;user-select:none}[data-block] *{-webkit-user-drag:none}"}</style>}
      <div className={`relative min-h-screen overflow-clip ${scrollBg ? "isolate sl-scrollbg" : ""}`} style={{ backgroundColor: "var(--background-color, #080808)", fontFamily: customFontAll ? CUSTOM_FONT_FAMILY : undefined }}>
      {/* one screen tall and pinned: stretched over every page, the picture zoomed in */}
      {scrollBg ? <ScrollBackdrop image={bg} video={videoBg} /> : (
      <div className={`pointer-events-none overflow-hidden ${Preview ? "absolute inset-0" : "fixed inset-x-0 top-0 h-[100lvh]"}`}>
        {videoBg ? (
          <video
            key={videoBg}
            ref={videoRef}
            src={videoBg}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            className="absolute inset-0 h-full w-full object-cover"
            onLoadedMetadata={() => videoRef.current?.play().catch(() => {})}
          />
        ) : bg ? (
          <img src={bg} className="absolute inset-0 h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at 50% 0%, var(--bg-effect-color, #ffffff) 0%, transparent 70%)" }} />
        )}
      </div>
      )}
      {bgEffect && bgEffect !== "none" && (
      <div className="pointer-events-none fixed inset-0 z-[1]" style={(user.bg_effect_color ? { "--bg-effect-color": user.bg_effect_color } : {}) as CSSProperties}>
      {bgEffect === "rain" && <RainEffect />}
      {bgEffect === "snow" && <SnowEffect />}
      {bgEffect === "aurora" && <AuroraEffect />}
      {bgEffect === "tv" && <TvStaticEffect />}
      {bgEffect === "fire" && <FireEffect />}
      {bgEffect === "stars" && <StarsEffect />}
      {bgEffect === "fog" && <FogEffect />}
      {bgEffect === "waves" && <WavesEffect />}
      {bgEffect === "particles" && <ParticlesEffect />}
      {bgEffect === "galaxy" && <GalaxyEffect />}
      {bgEffect === "matrix" && <MatrixEffect />}
      {bgEffect === "spotlight" && <SpotlightEffect />}
      {bgEffect === "bubbles" && <BubblesEffect />}
      {bgEffect === "hearts" && <HeartsEffect />}
      {bgEffect === "leaves" && <LeavesEffect />}
      {bgEffect === "lightning" && <LightningEffect />}
      {bgEffect === "constellation" && <ConstellationEffect />}
      {bgEffect === "fireflies" && <FirefliesEffect />}
      {bgEffect === "warp" && <WarpEffect />}
      {bgEffect === "ripples" && <RipplesEffect />}
      </div>
      )}
      {user?.cursor_effect && user?.cursor_effect !== "none" && (isPremium || !PREMIUM_CURSORS.has(user.cursor_effect)) && <CursorEffect type={user.cursor_effect} />}
      <div className="absolute inset-0 bg-black/30" />

      <VolumeControl Volume={Volume} Muted={Muted} OnVolume={ChangeVolume} OnMute={ToggleMute} />
      {guest && entered && !Preview && (
        <a href="/auth" className="fixed right-4 top-4 z-50 flex h-10 items-center gap-1.5 rounded-full border border-white/15 bg-[#0d1322]/80 px-4 text-[13px] font-semibold text-white backdrop-blur-md transition-colors hover:bg-[#1a2540]">
          Claim your <span className="text-blue-300">sire.lol</span>
        </a>
      )}

      {audio && !Preview && <audio ref={audioRef} src={audio} loop />}

      <EntryOverlay
        entered={entered}
        handleEnter={handleEnter}
        text={user.entry_text || "click anywhere to enter"}
        fontFamily={ResolveFontFamily(user.entry_font, hasCustomFont)}
        color={user.entry_color || "rgba(255,255,255,0.5)"}
        effect={user.entry_effect || "none"}
      />

      <AnimatePresence>
        {voteToast && (
          <motion.div
            initial={{ opacity: 0, y: -24, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: -12, x: "-50%" }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            role="status"
            className={`${voteToast.bad ? "border-amber-500/30 bg-[#2e220a]/95" : "border-emerald-500/25 bg-[#0a2e1f]/95"} fixed top-6 left-1/2 z-[100] flex items-center gap-3 rounded-2xl border px-4 py-3 shadow-xl shadow-black/50 backdrop-blur-md max-w-[calc(100vw-2rem)]`}
          >
            {voteToast.bad ? <X size={22} className="text-amber-400 shrink-0" /> : <CheckCircle2 size={22} className="text-emerald-400 shrink-0" />}
            <div className="min-w-0 text-left">
              <p className="text-sm font-semibold text-white whitespace-nowrap">{voteToast.title}</p>
              <p className="text-xs text-white/60">{voteToast.sub}</p>
            </div>
            <button onClick={() => setVoteToast(null)} aria-label="dismiss" className="ml-1 text-emerald-100/40 hover:text-white transition-colors cursor-pointer shrink-0">
              <X size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

<motion.div
        id="bio-page-1"
        initial={{ opacity: 0, y: 20 }}
        animate={entered ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.5 }}
        className="relative z-0 flex min-h-screen snap-page"
      >
        <div style={panelSize.w ? { maxWidth: "100%" } : undefined} className={`m-auto text-center w-full ${IsCards ? "max-w-[502px] px-4 max-sm:pt-20" : hasSide ? (featFm ? "px-8 max-w-5xl" : "px-8 max-w-4xl") : "px-8 max-w-2xl"}`}>
          <div
            ref={cardRef}
            onMouseMove={(e) => {
              if (!user?.panel_mouse_follow || !cardRef.current) return;
              cardRef.current.style.transition = "none";
              const rect = cardRef.current.getBoundingClientRect();
              const x = e.clientX - rect.left;
              const y = e.clientY - rect.top;
              const centerX = rect.width / 2;
              const centerY = rect.height / 2;
              const moveX = ((x - centerX) / centerX) * 15;
              const moveY = ((y - centerY) / centerY) * 15;
              const rotateX = ((y - centerY) / centerY) * -10;
              const rotateY = ((x - centerX) / centerX) * 10;
              cardRef.current.style.transform = `translate(${moveX}px, ${moveY}px) perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
            }}
            onMouseLeave={() => {
              if (cardRef.current) {
                cardRef.current.style.transition = "transform 0.5s ease-out";
                cardRef.current.style.transform = "";
              }
            }}
            className={`relative ${glass ? "panel-glass" : ""} ${user?.panel_hidden && !FlowMeta ? "pb-16" : ""} ${user?.panel_hidden ? "" : `glass-card ${IsCards ? "!rounded-2xl p-4 sm:p-5" : "rounded-3xl p-8"} ${FlowMeta ? "" : "max-sm:pb-16"} backdrop-blur-2xl shadow-[0_8px_32px_0_rgba(0,0,0,0.37)]`} ${IsLeft ? "text-left" : ""} ${hasSide ? (featFm ? "xl:grid xl:grid-cols-[minmax(0,1fr)_460px] xl:gap-8 xl:text-left items-start" : "xl:grid xl:grid-cols-[minmax(0,1fr)_300px] xl:gap-8 xl:text-left items-start") : ""}`}
            style={{
              backgroundColor: (() => {
                if (user?.panel_hidden) return "transparent";
                const base = user?.accent_color || "rgba(255, 255, 255, 0.05)";
                const opacity = (user?.panel_opacity ?? 100) / 100;
                if (base.startsWith("rgba")) {
                  return base.replace(/[\d.]+\)$/, `${opacity})`);
                }
                if (base.startsWith("#")) {
                  const r = parseInt(base.slice(1, 3), 16);
                  const g = parseInt(base.slice(3, 5), 16);
                  const b = parseInt(base.slice(5, 7), 16);
                  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
                }
                return base;
              })(),
              ...(panelSize.w ? { width: panelSize.w, maxWidth: "calc(100vw - 32px)", marginInline: "auto" } : {}),
              ...(panelSize.h ? { minHeight: panelSize.h } : {}),
              ...(glass ? glassStyle(glass, user?.accent_color) : {}),
              borderColor: user?.panel_hidden ? "transparent" : "var(--primary-color, rgba(255, 255, 255, 0.1))",
              borderWidth: "1px",
              borderStyle: "solid",
              willChange: "transform",
              boxShadow: (() => {
                const Mode = user?.panel_glow_mode;
                const Col = user?.panel_glow_color || "#3b82f6"; // a glow picked without a colour still shows
                if (user?.panel_hidden || !Mode || Mode === "none") return "none";
                const Sp = user?.panel_glow_spread ?? 50;
                const B = 10 + Sp * 0.6;
                const T = Sp * 0.6;
                const Col2 = user?.panel_glow_color_2;
                if (Mode === "gradient" && Col2) return `0 0 ${B}px ${T}px ${Col}, 0 0 ${B * 0.55}px ${T * 0.5}px ${Col2}, 0 0 ${B * 0.28}px ${T * 0.22}px ${Col2}`;
                return `0 0 ${B}px ${T}px ${Col}`;
              })(),
            }}>
            {moving && ([["x", "right-0 top-1/2 h-16 w-3 -translate-y-1/2 cursor-ew-resize"], ["y", "bottom-0 left-1/2 h-3 w-16 -translate-x-1/2 cursor-ns-resize"], ["xy", "bottom-0 right-0 h-5 w-5 cursor-nwse-resize"]] as const).map(([axis, look]) => (
              <span key={axis} data-resize={axis} aria-hidden className={`absolute z-20 touch-none rounded-full bg-blue-400 ${look}`} />
            ))}
            {glass && <LiquidLens bend={glass.bend} blur={glass.blur} />}
            {!user?.panel_hidden && user?.panel_pulse_enabled && (user?.panel_pulse_color || user?.panel_pulse_type) ? (
              <div className={`pointer-events-none absolute inset-0 ${IsCards ? "rounded-2xl" : "rounded-3xl"}`}>
                <PanelTracer Type={user?.panel_pulse_type || null} Color={user?.panel_pulse_color || null} Speed={user?.panel_pulse_speed ?? null} />
              </div>
            ) : null}
            {IsCards ? (
              <motion.div variants={dropContainer} initial="hidden" animate={entered ? "show" : "hidden"} className="flex min-w-0 flex-col gap-4">
                {user.banner_enabled && banner ? <img src={banner} className="h-28 w-full rounded-xl object-cover" /> : null}
                {(() => {
                  const seen: Record<string, number> = {};
                  const cardBlocks = cards.map((card, i) => {
                    const base = `c:${card.kind}:${card.value}`;
                    seen[base] = (seen[base] || 0) + 1;
                    return { id: seen[base] > 1 ? `${base}:${seen[base]}` : base, wide: wideCard[i], el: <CardSlot card={card} discordId={user.discord_id} /> };
                  });
                  const linkBlock = Object.keys(links).length > 0 ? [{ id: "links", wide: true, el: <div className="[&>div]:!mb-0">{linksEl}</div> }] : [];
                  const blocks = [
                    { id: "head", wide: true, el: (
                <div className="flex items-start gap-3">
                  {pa || user.avatar_url ? (
                    <div data-move="avatar" className={`relative shrink-0 overflow-hidden ${user.avatar_shape === "rounded" ? "rounded-2xl" : "rounded-full"}`} style={cardsAvatar}>
                      <img src={pa || user.avatar_url || ""} className="h-full w-full object-cover" onError={avatarFallback} />
                      {decoUrl ? <img src={decoUrl} className="pointer-events-none absolute inset-0 h-full w-full" draggable={false} onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} /> : null}
                    </div>
                  ) : (
                    <div data-move="avatar" className={`shrink-0 border border-white/[0.06] bg-white/[0.04] ${user.avatar_shape === "rounded" ? "rounded-2xl" : "rounded-full"}`} style={cardsAvatar} />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <div data-move="name" className="relative min-w-0 max-w-full [&_h1]:!mb-0 [&_h1]:max-w-full [&_h1]:truncate [&_h1]:!text-[22px] [&_h1]:!font-semibold" style={shift(user.name_offset_x, user.name_offset_y)}>{nameEl}</div>
                      {visibleBadges.length > 0 && (
                        <motion.div data-move="badge" variants={dropContainer} style={shift(user.badge_offset_x, user.badge_offset_y)} className="max-w-full [&>div]:!min-h-[30px] [&>div]:!gap-1.5 [&>div]:!bg-white/[.08] [&>div]:!px-2 [&>div]:!py-[5px] [&_.h-7]:!h-5 [&_.h-7]:!w-5 [&_.h-8]:!h-5 [&_.h-8]:!w-5 [&_.h-9]:!h-5 [&_.h-9]:!w-5">
                          {badgePill}
                        </motion.div>
                      )}
                    </div>
                    {handleEl}
                  </div>
                </div>
                    ) },
                    ...(user.description || user.desc_lines?.length ? [{ id: "bio", wide: true, el: <div className="[&_p]:!mb-0">{descEl}</div> }] : []),
                    ...(user.discord_rpc_enabled && user.discord_id && !cards.some((x) => x.kind === "rpc") ? [{ id: "rpc", wide: true, el: <div style={shift(user.discord_rpc_offset_x, user.discord_rpc_offset_y)}><DiscordRPC discordId={user.discord_id} /></div> }] : []),
                    ...(widgetCfg.cardsBelow ? [...linkBlock, ...cardBlocks] : [...cardBlocks, ...linkBlock]),
                    ...(user.song_platform && user.song_id ? [{ id: "song", wide: true, el: <div style={shift(user.song_offset_x, user.song_offset_y)}><SongPlayer platform={user.song_platform as "youtube" | "spotify"} id={user.song_id} active={activePage === 0} start={user.song_start ?? 0} end={user.song_end ?? 0} color={user.song_color} fill /></div> }] : []),
                  ];
                  const saved: Tile[] = tiles ?? widgetCfg.tiles ?? [];
                  const free = saved.some((t) => t.w);
                  // a block added after the layout was arranged goes underneath everything
                  const floor = Math.max(0, ...saved.map((t) => (t.y || 0) + (t.h || 0)));
                  let added = 0;
                  const placed = blocks.map((x, i) => {
                    const at = saved.findIndex((t) => t.id === x.id);
                    const own = saved[at];
                    const box = !free ? null : own?.w ? { x: own.x!, y: own.y!, w: own.w, h: own.h! } : { x: 0, y: floor + 12 + added++ * 120, w: 100, h: 100 };
                    return { ...x, box, z: at < 0 ? saved.length + i : at, wide: own?.wide ?? x.wide };
                  });
                  // DOM order is reading order: it is what phones stack and screen readers follow
                  placed.sort((p, q) => (p.box && q.box ? p.box.y - q.box.y || p.box.x - q.box.x : p.z - q.z));
                  const height = Math.max(0, ...placed.map((x) => (x.box ? x.box.y + x.box.h : 0)));
                  return (
                    <div
                      style={free ? ({ "--board": `${height}px` } as CSSProperties) : undefined}
                      className={`relative grid grid-cols-1 gap-3 sm:grid-cols-2 ${free ? "sm:block sm:h-[var(--board)]" : ""}`}
                    >
                      {placed.map((x) => (
                        <motion.div
                          key={x.id}
                          data-block={x.id}
                          data-wide={x.wide ? "1" : "0"}
                          variants={dropItem}
                          style={{ zIndex: x.z + 1, ...(x.box ? ({ "--x": `${x.box.x}%`, "--y": `${x.box.y}px`, "--w": `${x.box.w}%`, "--h": `${x.box.h}px` } as CSSProperties) : {}) }}
                          className={`relative min-w-0 ${x.box ? "sm:absolute sm:left-[var(--x)] sm:top-[var(--y)] sm:flex sm:w-[var(--w)] sm:min-h-[var(--h)] sm:flex-col sm:[&>div]:flex-1" : x.wide ? "sm:col-span-2" : ""}`}
                        >
                          {x.el}
                          {moving && <span data-size="" aria-hidden className="absolute -bottom-1 -right-1 z-10 hidden h-4 w-4 cursor-nwse-resize touch-none rounded-full bg-blue-400 sm:block" />}
                        </motion.div>
                      ))}
                    </div>
                  );
                })()}
                {!(user.song_platform && user.song_id) && audio && !Preview ? (
                  <AudioBar audio={audioRef} volume={Muted ? 0 : Volume} onVolume={ChangeVolume} />
                ) : null}
                {footerEl}
              </motion.div>
            ) : (
            <motion.div variants={dropContainer} initial="hidden" animate={entered ? "show" : "hidden"} className={`min-w-0 ${IsGrid ? "grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 items-start" : `flex flex-col ${IsLeft ? "items-start" : "items-center"}`}`}>
            {user.banner_enabled && banner ? (
              <div
                className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-44 overflow-hidden rounded-t-3xl"
                style={{
                  maskImage: "linear-gradient(to bottom, #000 0%, #000 34%, transparent 95%)",
                  WebkitMaskImage: "linear-gradient(to bottom, #000 0%, #000 34%, transparent 95%)",
                }}
              >
                <img src={banner} className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/30" />
              </div>
            ) : null}
            <motion.div variants={dropItem} className={IsGrid ? "col-start-1 row-start-1 row-span-3 self-start" : IsBadgesFirst ? "order-2" : (user.banner_enabled && banner ? "pt-24" : "")}>
              {(() => {
                const shape = user.avatar_shape || "circle";
                const size = IsCompact ? Math.min(user.avatar_size || 96, 64) : (user.avatar_size || 96);
                const offX = user.avatar_offset_x || 0;
                const offY = user.avatar_offset_y || 0;
                const roundClass = shape === "rounded" ? "rounded-2xl" : "rounded-full";
                const src = pa || user.avatar_url;
                const alignClass = IsLeft ? "" : "mx-auto";
                return src ? (
                  <div data-move="avatar" className={`${roundClass} ${alignClass} mb-4 relative overflow-hidden`} style={{ width: size, height: size, transform: `translate(${offX}px, ${offY}px)` }}>
                    <img src={src} className="h-full w-full object-cover" onError={avatarFallback} />
                    {decoUrl ? <img src={decoUrl} className="pointer-events-none absolute inset-0 h-full w-full" draggable={false} onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} /> : null}
                  </div>
                ) : (
                  <div data-move="avatar" className={`${roundClass} ${alignClass} mb-4 bg-white/[0.04] border border-white/[0.06]`} style={{ width: size, height: size, transform: `translate(${offX}px, ${offY}px)` }} />
);
                })()}
              </motion.div>
              <div data-move="name" className={`relative w-fit ${IsGrid ? "col-start-2 row-start-1" : IsLeft ? "" : hasSide ? "mx-auto xl:mx-0" : "mx-auto"} ${IsBadgesFirst ? "order-3" : ""}`} style={{ transform: `translate(${user.name_offset_x || 0}px, ${user.name_offset_y || 0}px)` }}>
                {nameEl}
              </div>
              {visibleBadges.length > 0 && (
                <motion.div data-move="badge" variants={dropContainer} className={`max-w-full ${IsGrid ? "col-start-2 row-start-2" : IsBadgesFirst ? "order-first" : ""}`} style={{ transform: `translate(${user.badge_offset_x || 0}px, ${user.badge_offset_y || 0}px)` }}>
                  <div className={`flex items-center ${IsLeft ? "justify-start" : "justify-center"} ${IsGrid ? "mb-0" : "mb-4"}`}>
                    {badgePill}
              </div>
              </motion.div>
            )}
            <motion.div variants={dropItem} className={`${IsGrid ? "col-start-2 row-start-3" : ""} ${IsBadgesFirst ? "order-4" : ""}`}>
              {handleEl}
            </motion.div>
            <motion.div variants={dropItem} className={`${IsGrid ? "col-start-1 col-span-2 row-start-4 w-full" : ""} ${IsBadgesFirst ? "order-5" : ""}`}>
              {descEl}
            </motion.div>
            <motion.div variants={dropItem} className={`${IsGrid ? "col-start-1 col-span-2 row-start-5 w-full" : ""} ${IsBadgesFirst ? "order-6" : ""}`}>
              {(user.discord_rpc_enabled && user.discord_id) || (user.song_platform && user.song_id) ? (
                <div className={`flex flex-col ${IsLeft ? "items-start" : "items-center"} gap-3 mb-6 px-4`}>
                  {user.discord_rpc_enabled && user.discord_id && (
                    <div data-move="discord_rpc" className="w-full max-w-xs" style={{ transform: `translate(${user.discord_rpc_offset_x || 0}px, ${user.discord_rpc_offset_y || 0}px)` }}>
                      <DiscordRPC discordId={user.discord_id} />
                    </div>
                  )}
                  {user.song_platform && user.song_id && (
                    <div data-move="song" className={user.song_platform === "spotify" ? "w-full" : "w-full max-w-xs"} style={{ transform: `translate(${user.song_offset_x || 0}px, ${user.song_offset_y || 0}px)` }}>
                      <SongPlayer platform={user.song_platform as "youtube" | "spotify"} id={user.song_id} active={activePage === 0} start={user.song_start ?? 0} end={user.song_end ?? 0} color={user.song_color} />
                    </div>
                  )}
                </div>
              ) : null}
            </motion.div>
            <motion.div variants={dropItem} className={`${IsGrid ? "col-start-1 col-span-2 row-start-6 w-full" : ""} ${IsBadgesFirst ? "order-7" : ""}`}>
              {linksEl}
            </motion.div>
            {footerEl}
            </motion.div>
            )}
          {hasSide ? (
            <div className="min-w-0 text-left w-full">
              {featFm ? (
                <div className="grid gap-5 min-w-0 items-start sm:grid-cols-[minmax(0,1fr)_230px]">
                  <motion.div variants={dropItem} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.25 }} className="min-w-0 overflow-hidden">
                    {widgetCfg.about?.lastfm ? <LastfmCard config={widgetCfg.about.lastfm} instant /> : null}
                  </motion.div>
                  <div className="flex flex-col gap-5 min-w-0">
                    {sideKeys.filter((k) => k !== "lastfm").map((k) => (
                      <motion.div key={k} variants={dropItem} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.25 }} className="min-w-0 overflow-hidden">
                        {k === "rpc" && user.discord_id ? <DiscordRPC discordId={user.discord_id} wide /> : null}
                        {k === "clock" && widgetCfg.about?.clock ? <ClockWidget widget={widgetCfg.about.clock} /> : null}
                        {k === "server" && widgetCfg.about?.discordServer ? <DiscordServerCard config={widgetCfg.about.discordServer} instant /> : null}
                        {k === "roblox" && widgetCfg.about?.roblox ? <RobloxCard config={widgetCfg.about.roblox} instant /> : null}
                      </motion.div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-5 min-w-0">
                  {sideKeys.map((k) => (
                    <motion.div key={k} variants={dropItem} initial="hidden" whileInView="show" viewport={{ once: true, amount: 0.25 }} className="min-w-0 overflow-hidden">
                      {k === "rpc" && user.discord_id ? <DiscordRPC discordId={user.discord_id} wide /> : null}
                      {k === "clock" && widgetCfg.about?.clock ? <ClockWidget widget={widgetCfg.about.clock} /> : null}
                      {k === "server" && widgetCfg.about?.discordServer ? <DiscordServerCard config={widgetCfg.about.discordServer} instant /> : null}
                      {k === "lastfm" && widgetCfg.about?.lastfm ? <LastfmCard config={widgetCfg.about.lastfm} instant /> : null}
                      {k === "roblox" && widgetCfg.about?.roblox ? <RobloxCard config={widgetCfg.about.roblox} instant /> : null}
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
            </div>
          </div>
        </motion.div>
          {extraPages.includes("about") && widgetCfg.about ? (
            <motion.div
              id="bio-page-2"
              initial={{ opacity: 0 }}
              animate={entered ? { opacity: 1 } : {}}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="relative z-0 flex min-h-screen overflow-y-auto pl-8 pr-16 sm:px-16 pt-20 pb-28 snap-page allow-scroll"
            >
              <AboutPage config={widgetCfg.about} discordId={user.discord_id} discordEnabled={user.discord_rpc_enabled} />
            </motion.div>
          ) : null}
          {extraPages.includes("song") && widgetCfg.song ? (
            <motion.div
              id="bio-page-3"
              initial={{ opacity: 0 }}
              animate={entered ? { opacity: 1 } : {}}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="relative z-0 flex min-h-screen overflow-y-auto pl-8 pr-16 sm:px-16 pt-20 pb-28 snap-page allow-scroll"
            >
              <SongPage url={widgetCfg.song.url} active={entered && (isOwnerPage || activePage === 1 + extraPages.indexOf("song"))} silent={Preview} bgImage={bg} />
            </motion.div>
          ) : null}
          {extraPages.includes("projects") && widgetCfg.projects ? (
            <motion.div
              id="bio-page-4"
              initial={{ opacity: 0 }}
              animate={entered ? { opacity: 1 } : {}}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="relative z-0 flex min-h-screen overflow-y-auto pl-8 pr-16 sm:px-16 pt-20 pb-28 snap-page allow-scroll"
            >
              <ProjectsPage config={widgetCfg.projects} pop={isOwnerPage} onLink={(Url, E) => { E.preventDefault(); SetLinkWarn({ Url, Adult: IsAdultLink(Url) }); }} />
            </motion.div>
          ) : null}
          {pageCount > 1 ? (
            <div
              className="fixed right-6 top-1/2 z-[5] flex -translate-y-1/2 flex-col items-center rounded-full border border-white/10 bg-black/40 px-1 py-2 backdrop-blur-md transition-all hover:border-white/30"
              aria-label="page navigation"
            >
              {Array.from({ length: pageCount }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => goToPage(i)}
                  className={`group grid h-6 w-6 place-items-center rounded-full ${activePage === i ? "cursor-default" : "cursor-pointer"}`}
                  aria-label={`go to page ${i + 1}`}
                  aria-current={activePage === i ? "page" : undefined}
                >
                  <span className={`h-2 w-2 rounded-full transition-all duration-300 ${activePage === i ? "bg-white shadow-[0_0_6px_rgba(255,255,255,0.8)] scale-125" : "bg-white/40 group-hover:bg-white/70"}`} />
                </button>
              ))}
            </div>
          ) : null}
          {pageCount > 1 && entered ? (
            <motion.button
              onClick={() => goToPage(activePage < pageCount - 1 ? activePage + 1 : 0)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 1 }}
              className="fixed bottom-5 left-1/2 z-[5] flex -translate-x-1/2 cursor-pointer flex-col items-center gap-0.5 text-white/70 transition-colors hover:text-white"
              aria-label={activePage < pageCount - 1 ? "scroll for more" : "back to top"}
            >
              <span className="text-xs font-semibold tracking-wide drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">{activePage < pageCount - 1 ? "Scroll for more" : "Back to top"}</span>
              <motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }} className="flex">
                {activePage < pageCount - 1 ? <ChevronDown size={20} /> : <ChevronUp size={20} />}
              </motion.span>
            </motion.button>
          ) : null}
          {warnDialog}
      </div>
      </>
    </HideDecoration.Provider>
    );
}

// read from storage so sound effects and timers see the current choice
const IsMuted = () => localStorage.getItem("sire_muted") === "1";

function TypewriterDesc({ lines, speed, Left }: { lines: string[]; speed?: number; Left?: boolean }) {
  const [displayText, setDisplayText] = useState(lines[0] || "");
  const maxLine = lines.reduce((a, b) => a.length >= b.length ? a : b, "");
  useEffect(() => {
    if (lines.length === 0) return;
    let lineIdx = 0, charIdx = 0, dir = 1, pause = 0;
    setDisplayText("");
    const timer = setInterval(() => {
      if (pause > 0) { pause--; return; }
      charIdx += dir;
      const line = lines[lineIdx] || "";
      if (dir === 1) {
        setDisplayText(line.slice(0, charIdx));
        if (charIdx >= line.length) { pause = 4; dir = -1; }
      } else {
        setDisplayText(line.slice(0, charIdx));
        if (charIdx <= 0) { pause = 2; lineIdx = (lineIdx + 1) % lines.length; dir = 1; }
      }
    }, speed ?? 50);
    return () => clearInterval(timer);
  }, [lines.join("\n"), speed]);
  return (
    <p className={`text-sm ${Left ? "max-w-md" : "max-w-xs mx-auto"} mb-6`} style={{ color: "var(--text-color, #ffffff)", display: "grid" }}>
      <span className="invisible" style={{ gridArea: "1/1" }}>{maxLine}</span>
      <span style={{ gridArea: "1/1" }}>{displayText}</span>
    </p>
  );
}

function EntryOverlay({ entered, handleEnter, text, fontFamily, color, effect }: {
  entered: boolean;
  handleEnter: () => void;
  text: string;
  fontFamily: string;
  color: string;
  effect: string;
}) {
  const [displayText, setDisplayText] = useState(effect === "typewriter" ? "" : text);
  // keyboard users have nothing to click
  useEffect(() => {
    if (entered) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); handleEnter(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [entered, handleEnter]);

  useEffect(() => {
    if (effect !== "typewriter" || entered) { setDisplayText(text); return; }
    let i = 0;
    const timer = setInterval(() => {
      i++;
      setDisplayText(text.slice(0, i));
      if (i >= text.length) clearInterval(timer);
    }, 50);
    return () => clearInterval(timer);
  }, [text, effect, entered]);

  return (
    <AnimatePresence>
      {!entered && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-10 flex items-center justify-center cursor-pointer bg-black"
          onClick={handleEnter}
        >
          <motion.div
            animate={{ opacity: [0.75, 1, 0.75] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
            className="text-center"
          >
            <p className="text-lg lowercase" style={{ fontFamily, color }}>{displayText}</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
