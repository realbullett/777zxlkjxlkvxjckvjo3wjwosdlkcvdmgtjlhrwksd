import { useEffect, useState, type MouseEvent, type ReactNode } from "react";
import { Plus } from "lucide-react";
import SireBackdrop from "./SireBackdrop";
import ScrollBackdrop from "./ScrollBackdrop";
import { PLATFORMS } from "../lib/platforms";
import { avatarFallback } from "../lib/img";
import { MAX_PROJECTS, normalizeProjects, projectLink, type ProjectItem } from "../lib/widgets";

type OwnerUser = {
  id: number;
  username: string;
  display_name: string | null;
  description: string | null;
  desc_lines: string[] | null;
  widgets: unknown;
};

// Saved text is cut at 200 characters; drop the half sentence that leaves behind.
export function wholeSentences(text: string) {
  if (text.length < 200) return text;
  const end = Math.max(...[...text.matchAll(/[.!?](?=\s|$)/g)].map((m) => m.index + 1), 0);
  return end ? text.slice(0, end) : text;
}

function Box({ project, onLink }: { project: ProjectItem; onLink: (url: string, e: MouseEvent) => void }) {
  const [dead, setDead] = useState("");
  const link = projectLink(project.url);
  const picture = project.banner && dead !== project.banner ? project.banner : "";
  const Tag = link ? "a" : "div";
  return (
    <Tag
      {...(link ? { href: link, target: "_blank", rel: "noopener noreferrer", onClick: (e: MouseEvent) => onLink(link, e) } : {})}
      className={`sl-box relative ${picture ? "isolate bg-[#0d1322]" : "sl-glass"}`}
    >
      {picture ? (
        <>
          <img src={picture} alt="" onError={() => setDead(picture)} className="absolute inset-0 -z-10 h-full w-full object-cover" />
          <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/60 via-45% to-transparent to-75%" />
        </>
      ) : null}
      <span className="block break-words font-display text-[22px] font-semibold leading-tight sm:text-[26px]">{project.name || "Project"}</span>
      {project.description ? (
        <span className="sl-box-clamp mt-1.5 break-words text-sm leading-normal text-[var(--sl-text-2)]">{wholeSentences(project.description)}</span>
      ) : null}
    </Tag>
  );
}

export default function OwnerPage({ user, avatar, background, video, links, onLink, onProjectLink, children }: {
  user: OwnerUser;
  background?: string | null;
  video?: string | null;
  avatar: string;
  links: Record<string, string>;
  onLink: (key: string, url: string, e: MouseEvent) => void;
  onProjectLink: (url: string, e: MouseEvent) => void;
  children?: ReactNode;
}) {
  // Only a shortcut to the dashboard, not a permission check: the dashboard does its own.
  const [isOwner, setOwner] = useState(false);
  useEffect(() => {
    fetch("/api/auth/verify").then((r) => r.json()).then((s) => setOwner(!!s?.authed && s.uid === user.id)).catch(() => {});
  }, [user.id]);

  const raw = (user.widgets as { projects?: Record<string, unknown> } | null)?.projects;
  const projects = (normalizeProjects(raw || null)?.projects || []).filter((p) => p.banner || p.name || p.description || projectLink(p.url));
  const spare = isOwner ? MAX_PROJECTS - projects.length : 0;
  const bio = (Array.isArray(user.desc_lines) && user.desc_lines.find(Boolean)) || user.description;
  const taken = new Set(projects.map((p) => projectLink(p.url)).filter(Boolean));
  const foot = Object.entries(links).filter(([, url]) => url && !taken.has(projectLink(url)));

  return (
    <div className="relative isolate min-h-screen text-[var(--sl-text)]">
      {background || video ? <ScrollBackdrop image={background} video={video} /> : <SireBackdrop />}
      {children}
      <main className="mx-auto w-full max-w-[1008px] px-4 py-12 sm:px-6 sm:py-24">
        <header className="flex items-center gap-4 sm:gap-6">
          <div className="sl-photo sl-glass h-24 w-24 shrink-0 rounded-[32px] p-1.5 sm:h-32 sm:w-32">
            <img src={avatar} alt="" onError={avatarFallback} className="h-full w-full rounded-[26px] object-cover" />
          </div>
          <div className="min-w-0">
            <p className="break-words font-display text-2xl font-semibold leading-tight">{user.display_name || user.username}</p>
            {bio ? <p className="mt-1 break-words text-base text-[var(--sl-text-2)]">{bio}</p> : null}
          </div>
        </header>
        <h1 className="mb-6 mt-12 font-display text-[clamp(32px,4.5vw,52px)] font-semibold leading-[1.05] tracking-[-0.03em]">My Projects</h1>
        {projects.length || spare ? (
          <ul className="sl-boxes">
            {projects.map((p, i) => (
              <li key={i}>
                <Box project={p} onLink={onProjectLink} />
              </li>
            ))}
            {Array.from({ length: spare }, (_, i) => (
              <li key={`add-${i}`}>
                <a href={`/dashboard?uid=${user.id}&tab=widgets`} className="sl-box items-center !justify-center gap-2 border border-dashed border-white/30 bg-[var(--sl-surface)] text-sm font-medium">
                  <Plus size={18} strokeWidth={1.75} /> Add project
                </a>
              </li>
            ))}
          </ul>
        ) : null}
        {foot.length ? (
          <ul className="mt-8 flex flex-wrap gap-x-5">
            {foot.map(([key, url]) => (
              <li key={key}>
                <a href={url} target="_blank" rel="noopener noreferrer" onClick={(e) => onLink(key, url, e)} className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--sl-text-2)] hover:text-white">
                  {PLATFORMS.find((p) => p.id === key)?.name || key}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </main>
    </div>
  );
}
