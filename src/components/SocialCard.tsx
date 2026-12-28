import { useEffect, useState } from "react";
import { SiChessdotcom, SiInstagram, SiKick, SiLichess, SiReddit, SiSnapchat, SiSpotify, SiSteam, SiTelegram, SiTiktok, SiX, SiYoutube } from "react-icons/si";
import { ProfileCard } from "./GithubCard";
import { SOCIALS, socialUrl, type SocialKind } from "../lib/widgets";

const ICONS = { youtube: SiYoutube, instagram: SiInstagram, tiktok: SiTiktok, x: SiX, snapchat: SiSnapchat, telegram: SiTelegram, reddit: SiReddit, steam: SiSteam, kick: SiKick, spotify: SiSpotify, chess: SiChessdotcom, lichess: SiLichess };

// only the two chess sites give stats without a key
const STATS: Partial<Record<SocialKind, { url: (u: string) => string; pick: (j: any) => [string, number | undefined][] }>> = {
  chess: { url: (u) => `https://api.chess.com/pub/player/${u}/stats`, pick: (j) => [["Rapid", j.chess_rapid?.last?.rating], ["Blitz", j.chess_blitz?.last?.rating], ["Bullet", j.chess_bullet?.last?.rating]] },
  lichess: { url: (u) => `https://lichess.org/api/user/${u}`, pick: (j) => [["Rapid", j.perfs?.rapid?.rating], ["Blitz", j.perfs?.blitz?.rating], ["Bullet", j.perfs?.bullet?.rating]] },
};

export default function SocialCard({ kind, value }: { kind: SocialKind; value: string }) {
  const [stats, setStats] = useState<[string, number | undefined][]>([]);
  useEffect(() => {
    let alive = true;
    setStats([]);
    const s = STATS[kind];
    if (s) fetch(s.url(encodeURIComponent(value))).then((r) => (r.ok ? r.json() : null)).then((j) => { if (alive && j) setStats(s.pick(j)); }).catch(() => {});
    return () => { alive = false; };
  }, [kind, value]);
  const Icon = ICONS[kind];
  const [label, action] = SOCIALS[kind];
  return <ProfileCard instant icon={<Icon size={20} />} name={value} sub={label} stats={stats} href={socialUrl(kind, value)} action={action} />;
}
