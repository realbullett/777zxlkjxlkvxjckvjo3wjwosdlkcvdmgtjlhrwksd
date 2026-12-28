import { useEffect, useRef, useState } from "react";
import { motion, LayoutGroup } from "motion/react";
import { ChevronDown, Crown, LogOut, Menu, PanelLeftClose, PanelLeftOpen, User as UserIcon, X } from "lucide-react";
import { avatarFallback } from "../lib/img";

export type SideTab = { id: string; label: string; icon: any };

const GROUPS: [string, string[]][] = [
  ["Page", ["customize", "layouts", "design", "widgets", "links", "templates"]],
  ["Account", ["overview", "visibility", "badges", "premium", "data"]],
  ["Files", ["imagehost", "filehost"]],
  ["More", ["leaderboard", "admin"]],
];
const PREMIUM = new Set(["premium", "imagehost", "filehost"]);
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type Props = {
  tabs: readonly SideTab[];
  subs: Record<string, string[]>;
  active: string;
  activeSub: { tab: string; sub: string } | null;
  openNav: string | null;
  isAdmin: boolean;
  onTab: (id: string) => boolean;
  onSub: (id: string, sub: string) => boolean;
  onHome: () => void;
  onSignOut: () => void;
  name: string;
  avatar: string | null;
};

function Nav({ rail, group, onDone, ...p }: Props & { rail: boolean; group: string; onDone?: () => void }) {
  const [query, setQuery] = useState("");
  const fade = `whitespace-nowrap transition-opacity duration-150 ${rail ? "sr-only opacity-0" : "opacity-100"}`;
  const match = (t: SideTab) => [t.label, ...(p.subs[t.id] || [])].join(" ").toLowerCase().includes(rail ? "" : query.trim().toLowerCase());
  const visible = p.tabs.filter((t) => (t.id !== "admin" || p.isAdmin) && match(t));
  return (
    <LayoutGroup id={group}>
      <button type="button" onClick={p.onHome} aria-label="sire.lol home" className="mb-3 flex h-11 shrink-0 cursor-pointer items-center px-3 font-display text-xl font-semibold">
        {rail ? "s" : "sire"}<span className="text-blue-400">.</span>{rail ? "" : "lol"}
      </button>
      {rail ? null : (
        <input type="search" aria-label="Search dashboard" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} className="mb-2 h-10 w-full shrink-0 rounded-xl border border-white/30 bg-white/5 px-3 text-base text-white placeholder:text-white/55 md:text-sm" />
      )}
      <motion.div layoutScroll className="min-h-0 flex-1 overflow-y-auto">
        {GROUPS.map(([title, ids]) => {
          const list = ids.map((id) => visible.find((t) => t.id === id)).filter(Boolean) as SideTab[];
          if (!list.length) return null;
          return (
            <div key={title} className="mb-3">
              <p className={rail ? "sr-only" : "px-3 pb-1 text-xs font-medium text-[var(--sl-text-2)]"}>{title}</p>
              {list.map((t) => {
                const Icon = t.icon;
                const on = p.active === t.id;
                const subs = rail ? null : p.subs[t.id] || null;
                const q = query.trim().toLowerCase();
                const open = !!subs && (p.openNav === t.id || (!!q && subs.some((s) => s.toLowerCase().includes(q))));
                return (
                  <div key={t.id}>
                    <button
                      type="button"
                      onClick={() => { if (p.onTab(t.id) && !subs) onDone?.(); }}
                      aria-current={on ? "page" : undefined}
                      aria-expanded={subs ? open : undefined}
                      aria-label={rail ? t.label : undefined}
                      title={rail ? t.label : undefined}
                      className={`relative flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 text-sm font-medium transition-colors max-md:h-11 ${on ? "text-white" : "text-[var(--sl-text-2)] hover:bg-white/5 hover:text-white"}`}
                    >
                      {on ? <motion.span layoutId="lit" aria-hidden="true" transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }} className="absolute inset-0 rounded-xl border border-white/15 bg-white/[0.08]" /> : null}
                      <Icon size={18} strokeWidth={1.75} className="relative shrink-0" />
                      <span className={`relative ${fade}`}>{sentence(t.label)}</span>
                      {rail ? null : (
                        <span className="relative ml-auto flex items-center gap-2">
                          {PREMIUM.has(t.id) ? <Crown size={14} strokeWidth={1.75} aria-label="Premium" /> : null}
                          {subs ? <ChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} /> : null}
                        </span>
                      )}
                    </button>
                    {open ? (
                      <div className="sl-subs my-0.5 ml-5 flex flex-col border-l border-[var(--sl-line)] pl-3">
                        {subs!.map((s) => {
                          const lit = p.activeSub?.tab === t.id && p.activeSub?.sub === s;
                          return (
                            <button key={s} type="button" onClick={() => { if (p.onSub(t.id, s)) onDone?.(); }} className={`relative flex min-h-9 cursor-pointer items-center rounded-lg px-3 text-left text-[13px] max-md:min-h-11 ${lit ? "text-[var(--sl-accent-text)]" : "text-[var(--sl-text-2)] hover:text-white"}`}>
                              <span aria-hidden="true" className={`absolute -left-3 top-1/2 h-px w-3 ${lit ? "bg-[var(--sl-accent-text)]" : "bg-[var(--sl-line)]"}`} />
                              {sentence(s)}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          );
        })}
        {visible.length === 0 ? <p className="px-3 py-2 text-sm text-[var(--sl-text-2)]">No match</p> : null}
      </motion.div>
      <div className={`mt-2 flex shrink-0 items-center gap-3 rounded-xl bg-white/5 ${rail ? "flex-col p-1" : "px-3 py-2"}`}>
        <div className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-white/10">
          {p.avatar ? <img src={p.avatar} alt="" className="h-full w-full object-cover" onError={avatarFallback} /> : <UserIcon size={16} />}
        </div>
        <p className={`min-w-0 flex-1 truncate text-sm ${fade}`}>{p.name}</p>
        <button type="button" onClick={p.onSignOut} aria-label="Sign out" title="Sign out" className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-lg text-[var(--sl-text-2)] hover:bg-red-500/10 hover:text-red-300 max-md:h-11 max-md:w-11">
          <LogOut size={18} strokeWidth={1.75} />
        </button>
      </div>
    </LayoutGroup>
  );
}

// Straight left edge, right edge bowed inward by d px at the middle.
export function curve(w: number, h: number, d: number) {
  const r = 24, c = w - (d * 4) / 3;
  return `M${r} 0H${w - r}Q${w} 0 ${w} ${r}C${c} ${h * 0.3} ${c} ${h * 0.7} ${w} ${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`;
}

export default function DashSidebar(p: Props) {
  const [rail, setRail] = useState(() => localStorage.getItem("sl_rail") === "1");
  const [open, setOpen] = useState(false);
  // a native modal dialog gives the focus trap and Escape for free
  const sheet = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = sheet.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const panel = useRef<HTMLElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const watch = new ResizeObserver(() => setBox({ w: el.offsetWidth, h: el.offsetHeight }));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const shape = box.w ? curve(box.w, box.h, rail ? 10 : 28) : "";
  const toggle = () => { localStorage.setItem("sl_rail", rail ? "0" : "1"); setRail(!rail); };
  return (
    <>
      <aside ref={panel} aria-label="Dashboard" style={shape ? { clipPath: `path("${shape}")` } : undefined} className={`sl-glass before:hidden sticky top-3 z-20 m-3 mr-0 hidden h-[calc(100vh-24px)] shrink-0 flex-col self-start transition-[width] duration-200 motion-reduce:transition-none rounded-[24px] py-3 pl-3 md:flex ${rail ? "w-[80px] pr-5" : "w-[276px] pr-10"}`}>
        {shape ? (
          <svg aria-hidden="true" className="pointer-events-none absolute left-0 top-0" width={box.w} height={box.h} fill="none">
            <path d={shape} stroke="rgba(191,219,254,.6)" strokeWidth={2} />
          </svg>
        ) : null}
        <Nav {...p} rail={rail} group="desk" />
        <button type="button" onClick={toggle} aria-label={rail ? "Expand sidebar" : "Collapse sidebar"} title={rail ? "Expand sidebar" : "Collapse sidebar"} className="mt-1 grid h-9 shrink-0 cursor-pointer place-items-center rounded-lg text-[var(--sl-text-2)] hover:bg-white/5 hover:text-white">
          {rail ? <PanelLeftOpen size={18} strokeWidth={1.75} /> : <PanelLeftClose size={18} strokeWidth={1.75} />}
        </button>
      </aside>
      <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-haspopup="dialog" className="sl-glass fixed left-3 top-3 z-40 grid h-12 w-12 cursor-pointer place-items-center rounded-2xl md:hidden">
        <Menu size={20} strokeWidth={1.75} />
      </button>
      <dialog ref={sheet} aria-label="Dashboard menu" onClose={() => setOpen(false)} onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }} className="sl-drawer m-0 h-[100dvh] max-h-none w-[min(300px,85vw)] border-r border-[var(--sl-line)] bg-[#0d1322] p-0 text-[var(--sl-text)] backdrop:bg-black/70 md:hidden">
        {/* always rendered so it is still there while the drawer slides out */}
          <div className="flex h-full flex-col p-3">
            <button type="button" onClick={() => setOpen(false)} aria-label="Close menu" className="absolute right-3 top-3 grid h-11 w-11 cursor-pointer place-items-center rounded-xl">
              <X size={20} strokeWidth={1.75} />
            </button>
            <Nav {...p} rail={false} group="sheet" onDone={() => setOpen(false)} />
          </div>
      </dialog>
    </>
  );
}
