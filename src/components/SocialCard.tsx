import { useEffect, useState, type ComponentType } from "react";
import { Gamepad2, Box } from "lucide-react";
import { SiBluesky, SiChessdotcom, SiFortnite, SiInstagram, SiKick, SiKofi, SiLetterboxd, SiLichess, SiOsu, SiPatreon, SiPinterest, SiPlaystation, SiReddit, SiSnapchat, SiSoundcloud, SiSpotify, SiSteam, SiTelegram, SiThreads, SiTiktok, SiValorant, SiX, SiYoutube } from "react-icons/si";
import { ProfileCard } from "./GithubCard";
import { SOCIALS, socialUrl, type SocialKind } from "../lib/widgets";

// icon and brand colour
const LOOK: Record<SocialKind, [ComponentType<{ size?: number }>, string]> = {
  youtube: [SiYoutube, "#ff0033"], instagram: [SiInstagram, "#e1306c"], tiktok: [SiTiktok, "#25f4ee"], x: [SiX, "#8899a6"],
  snapchat: [SiSnapchat, "#fffc00"], telegram: [SiTelegram, "#26a5e4"], reddit: [SiReddit, "#ff4500"], steam: [SiSteam, "#4682b4"],
  kick: [SiKick, "#53fc18"], spotify: [SiSpotify, "#1db954"], chess: [SiChessdotcom, "#81b64c"], lichess: [SiLichess, "#bababa"],
  fortnite: [SiFortnite, "#9d4dfa"], valorant: [SiValorant, "#ff4655"], minecraft: [Box, "#5b8731"], playstation: [SiPlaystation, "#0070d1"],
  xbox: [Gamepad2, "#107c10"], osu: [SiOsu, "#ff66aa"], soundcloud: [SiSoundcloud, "#ff5500"], bluesky: [SiBluesky, "#0085ff"],
  threads: [SiThreads, "#aaaaaa"], pinterest: [SiPinterest, "#bd081c"], letterboxd: [SiLetterboxd, "#00c030"], patreon: [SiPatreon, "#ff424d"],
  kofi: [SiKofi, "#ff5e5b"],
};

type Live = { stats?: [string, number | undefined][]; image?: string };
const chess = (j: any): [string, number | undefined][] => [["Rapid", j.chess_rapid?.last?.rating], ["Blitz", j.chess_blitz?.last?.rating], ["Bullet", j.chess_bullet?.last?.rating]];

// real numbers where a site gives them to anyone; u arrives URL-encoded
const LIVE: Partial<Record<SocialKind, { url: (u: string) => string; pick: (j: any) => Live }>> = {
  chess: { url: (u) => `https://api.chess.com/pub/player/${u}/stats`, pick: (j) => ({ stats: chess(j) }) },
  lichess: { url: (u) => `https://lichess.org/api/user/${u}`, pick: (j) => ({ stats: [["Rapid", j.perfs?.rapid?.rating], ["Blitz", j.perfs?.blitz?.rating], ["Bullet", j.perfs?.bullet?.rating]] }) },
  bluesky: { url: (u) => `https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=${u}`, pick: (j) => ({ image: j.avatar, stats: [["Followers", j.followersCount], ["Following", j.followsCount], ["Posts", j.postsCount]] }) },
  fortnite: { url: (u) => `/api/me?action=fortnite&user=${u}`, pick: (j) => ({ stats: [["Wins", j.wins], ["Kills", j.kills], ["K/D", j.kd]] }) },
};

export default function SocialCard({ kind, value }: { kind: SocialKind; value: string }) {
  const [live, setLive] = useState<Live>({});
  useEffect(() => {
    let alive = true;
    setLive({});
    const s = LIVE[kind];
    if (s) fetch(s.url(encodeURIComponent(value))).then((r) => (r.ok ? r.json() : null)).then((j) => { if (alive && j) setLive(s.pick(j)); }).catch(() => {});
    return () => { alive = false; };
  }, [kind, value]);
  const [Icon, color] = LOOK[kind];
  const [label, action] = SOCIALS[kind];
  const image = kind === "minecraft" ? `https://crafthead.net/avatar/${encodeURIComponent(value)}/80` : live.image;
  return <ProfileCard instant color={color} image={image} icon={<Icon size={20} />} name={value} sub={label} stats={live.stats} href={socialUrl(kind, value)} action={action} />;
}
