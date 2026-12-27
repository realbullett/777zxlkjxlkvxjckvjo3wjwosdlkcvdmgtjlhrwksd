import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import Logo from "./Logo";
import { buttonClass } from "./ui";

const DISCORD = "https://discord.gg/Ve5wsrfMhX";
const item = "inline-flex min-h-11 items-center rounded-lg px-1 text-sm font-medium text-[var(--sl-text-2)] transition-colors hover:text-white";

export const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      menuButton.current?.focus();
    };
    const onTap = (e: PointerEvent) => { if (!(e.target as Element).closest?.("#nav-menu, [aria-controls='nav-menu']")) setOpen(false); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onTap);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("pointerdown", onTap); };
  }, [open]);

  const links = (
    <>
      <Link to="/" className={item} onClick={() => setOpen(false)}>Home</Link>
      <Link to="/leaderboard" className={item} onClick={() => setOpen(false)}>Leaderboard</Link>
      <a href={DISCORD} target="_blank" rel="noopener noreferrer" className={item}>Discord</a>
    </>
  );

  return (
    <header className="pointer-events-none fixed left-0 top-0 z-50 w-full px-4 py-3">
      <nav aria-label="Main" className="sl-glass pointer-events-auto mx-auto flex h-14 max-w-5xl items-center justify-between rounded-full px-3 sm:px-5">
        <span aria-hidden="true" className={`pointer-events-none absolute inset-0 rounded-full bg-[#05070c]/60 transition-opacity duration-200 ${scrolled ? "opacity-100" : "opacity-0"}`} />
        <div className="relative flex items-center gap-6">
          <Link to="/" aria-label="sire.lol home" className="grid h-11 w-11 shrink-0 place-items-center rounded-full">
            <Logo ClassName="h-7 w-7" />
          </Link>
          <div className="hidden items-center gap-6 md:flex">{links}</div>
        </div>
        <div className="relative flex items-center gap-2 sm:gap-4">
          <Link to="/auth" className={`${item} max-md:hidden`}>Sign in</Link>
          <Link to="/auth" className={buttonClass("primary", true)}>Register</Link>
          <button ref={menuButton} type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="nav-menu" aria-label="Menu" className="grid h-11 w-11 cursor-pointer place-items-center rounded-full md:hidden">
            {open ? <X size={18} strokeWidth={1.75} /> : <Menu size={18} strokeWidth={1.75} />}
          </button>
        </div>
      </nav>
      {open ? (
        <div id="nav-menu" className="sl-surface pointer-events-auto mx-auto mt-2 flex max-w-5xl flex-col rounded-[20px] !bg-[#0d1322] px-5 py-3 md:hidden">
          {links}
          <Link to="/auth" className={item}>Sign in</Link>
        </div>
      ) : null}
    </header>
  );
};
