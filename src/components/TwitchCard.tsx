import { useEffect, useState } from "react";
import { ProfileCard } from "./GithubCard";

type TwitchUser = {
  displayName: string;
  logo: string | null;
  followers: number | null;
  stream: { title: string | null; viewersCount: number | null } | null;
};

export default function TwitchCard({ config, instant = false }: { config: { username: string }; instant?: boolean }) {
  const username = (config.username || "").trim().replace(/^@/, "").toLowerCase();
  const valid = /^\w{1,25}$/.test(username);
  // user: null = no such channel, undefined = service unavailable (plain link card)
  const [result, setResult] = useState<{ for: string; user?: TwitchUser | null } | null>(null);

  useEffect(() => {
    if (!valid) return;
    let alive = true;
    fetch(`https://api.ivr.fi/v2/twitch/user?login=${username}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (alive) setResult({ for: username, user: Array.isArray(j) ? j[0] ?? null : undefined }); })
      .catch(() => { if (alive) setResult({ for: username }); });
    return () => { alive = false; };
  }, [username, valid]);

  if (!username) return null;
  const current = result?.for === username ? result : null;
  const user = valid ? current?.user : null;
  if (user === null && (current || !valid)) return <ProfileCard instant={instant} error="Couldn't find this Twitch channel." />;
  const live = user?.stream;
  return (
    <ProfileCard
      instant={instant}
      loading={!current}
      image={user?.logo || undefined}
      name={current ? user?.displayName || username : ""}
      sub={live ? <><span className="font-semibold text-red-500">LIVE</span> {live.title}</> : user ? "Offline" : "Twitch"}
      stats={user ? [["Followers", user.followers], ...(live ? [["Viewers", live.viewersCount] as [string, number | null]] : [])] : []}
      href={current ? `https://www.twitch.tv/${username}` : undefined}
      action={live ? "Watch live" : "View on Twitch"}
    />
  );
}
