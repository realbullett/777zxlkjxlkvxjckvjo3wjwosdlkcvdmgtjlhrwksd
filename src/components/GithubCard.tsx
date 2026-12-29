import { useEffect, useState, type ReactNode } from "react";
import { motion } from "motion/react";

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const text = { color: "var(--text-color, #ffffff)" };

type ShellProps = {
  instant: boolean;
  loading?: boolean;
  error?: string;
  image?: string;
  name?: string;
  sub?: ReactNode;
  stats?: [string, number | null | undefined][];
  href?: string;
  action?: string;
};

/** Card frame shared with TwitchCard. */
export function ProfileCard({ instant, loading, error, image, icon, name = "", sub, stats = [], href, action, color }: ShellProps & { icon?: import("react").ReactNode; color?: string }) {
  // black or white, whichever reads on the brand colour
  const ink = color && parseInt(color.slice(1, 3), 16) * 0.299 + parseInt(color.slice(3, 5), 16) * 0.587 + parseInt(color.slice(5), 16) * 0.114 > 150 ? "#000" : "#fff";
  const [deadImage, setDeadImage] = useState("");
  return (
    <motion.div
      initial={instant ? false : { opacity: 0, y: -28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 22 }}
      className="flex h-full w-full min-w-0 flex-col gap-2 rounded-xl border border-white/[.08] bg-black/[.28] p-3"
      style={color ? { background: `linear-gradient(140deg, ${color}38, rgba(0,0,0,.34) 62%)`, borderColor: `${color}59` } : undefined}
    >
      {loading ? (
        <div className="flex animate-pulse items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-white/10" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-2/3 rounded bg-white/10" />
            <div className="h-3 w-1/2 rounded bg-white/10" />
          </div>
        </div>
      ) : error ? (
        <p className="text-sm" style={{ ...text, opacity: 0.5 }}>{error}</p>
      ) : (
        <div className="flex items-center gap-3">
          {image && image !== deadImage ? (
            <img src={image} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" onError={() => setDeadImage(image)} />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/10 font-semibold" style={color ? { background: color, color: ink } : text}>
              {icon ?? name.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1" style={text}>
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="truncate text-xs opacity-55">{sub}</p>
          </div>
        </div>
      )}
      {stats.length > 0 && (
        <div className="grid grid-cols-3 gap-1.5 text-center" style={text}>
          {stats.map(([label, value]) => (
            <div key={label} className="min-w-0 rounded-lg bg-white/[.06] px-0.5 py-1.5">
              <p className="text-[13px] font-semibold">{value == null ? "—" : compact.format(value)}</p>
              <p className="truncate text-[10px] tracking-tight opacity-55">{label}</p>
            </div>
          ))}
        </div>
      )}
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="mt-auto flex h-11 items-center justify-center rounded-lg bg-white/[.08] text-xs font-semibold hover:bg-white/[.14] sm:h-8"
          style={{ ...text, textDecoration: "none" }}
        >
          {action}
        </a>
      )}
    </motion.div>
  );
}

type GithubUser = { login: string; name: string | null; avatar_url: string; followers: number; following: number; public_repos: number };

export default function GithubCard({ config, instant = false }: { config: { username: string }; instant?: boolean }) {
  const username = (config.username || "").trim().replace(/^@/, "");
  const [result, setResult] = useState<{ for: string; user?: GithubUser; error?: string } | null>(null);

  useEffect(() => {
    if (!username) return;
    const done = (r: { user?: GithubUser; error?: string }) => setResult({ for: username, ...r });
    const missing = "Couldn't find this GitHub user.";
    if (!/^[a-z\d][a-z\d-]{0,38}$/i.test(username)) { done({ error: missing }); return; }
    const key = `gh:${username.toLowerCase()}`;
    try {
      const hit = JSON.parse(sessionStorage.getItem(key) || "null");
      if (hit?.login) { done({ user: hit }); return; }
    } catch { /* storage blocked or bad entry: just fetch */ }
    let alive = true;
    fetch(`https://api.github.com/users/${username}`)
      .then(async (r) => {
        if (!r.ok) {
          if (alive) done({ error: r.status === 404 ? missing : "GitHub is busy. Try again later." });
          return;
        }
        const user: GithubUser = await r.json();
        try { sessionStorage.setItem(key, JSON.stringify(user)); } catch { /* cache is optional */ }
        if (alive) done({ user });
      })
      .catch(() => { if (alive) done({ error: "GitHub is busy. Try again later." }); });
    return () => { alive = false; };
  }, [username]);

  if (!username) return null;
  const current = result?.for === username ? result : null;
  const user = current?.user;
  return (
    <ProfileCard
      instant={instant}
      loading={!current}
      error={current?.error}
      image={user?.avatar_url}
      name={user?.name || user?.login}
      sub={user && `@${user.login}`}
      stats={user ? [["Repos", user.public_repos], ["Followers", user.followers], ["Following", user.following]] : []}
      href={user && `https://github.com/${user.login}`}
      action="View on GitHub"
    />
  );
}
