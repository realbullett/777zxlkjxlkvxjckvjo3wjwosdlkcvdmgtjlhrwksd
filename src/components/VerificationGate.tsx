import { useEffect, useMemo, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import Logo from "./Logo";
import SireBackdrop from "./SireBackdrop";
import { useTurnstileKey } from "../lib/turnstile";

type GateStatus = "idle" | "checking" | "failed";

export default function VerificationGate({ Username, OnVerified }: { Username?: string; OnVerified: () => void }) {
  const [Status, SetStatus] = useState<GateStatus>("idle");
  const [Err, SetErr] = useState("");
  const WidgetId = useRef<string | null>(null);
  const SiteKey = useTurnstileKey();
  const RayId = useMemo(() => Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join(""), []);

  useEffect(() => {
    if (SiteKey === null) return;
    if (!SiteKey) { OnVerified(); return; }
    let dead = false;
    const DoVerify = async (Token: string) => {
      if (!Token || dead) return;
      SetStatus("checking");
      SetErr("");
      try {
        const r = await fetch("/api/turnstile-verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: Token }),
        });
        const J = await r.json().catch(() => null);
        if (r.ok && J?.ok) {
          localStorage.setItem("sl_verified", "1");
          localStorage.setItem("sl_verified_at", String(Date.now()));
          OnVerified();
        } else {
          SetStatus("failed");
          SetErr(J?.error || "verification failed, try again");
          try { (window as any).turnstile?.reset?.(WidgetId.current || undefined); } catch {}
        }
      } catch {
        SetStatus("failed");
        SetErr("network hiccup, try again");
        try { (window as any).turnstile?.reset?.(WidgetId.current || undefined); } catch {}
      }
    };
    const doRender = () => {
      if (dead) return;
      const w = (window as any).turnstile;
      const slot = document.getElementById("GateTurnstileSlot");
      if (!w || !slot) { setTimeout(doRender, 300); return; }
      try {
        if (!WidgetId.current) WidgetId.current = w.render(slot, {
          sitekey: SiteKey,
          theme: "dark",
          size: "normal",
          callback: (t: string) => void DoVerify(t),
          "expired-callback": () => { SetStatus("idle"); SetErr("verification expired, do it again"); },
          "error-callback": () => { SetStatus("failed"); SetErr("something went wrong, try again"); },
        });
      } catch {}
    };
    if (!document.getElementById("TurnstileScript")) {
      const s = document.createElement("script");
      s.id = "TurnstileScript";
      s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
      s.async = true;
      s.defer = true;
      s.onload = doRender;
      s.onerror = () => { s.remove(); SetStatus("failed"); SetErr("the human check was blocked, turn off your ad blocker and reload"); };
      document.body.appendChild(s);
    } else doRender();
    return () => { dead = true; };
  }, [SiteKey]);

  // nothing to show until we know the check is on
  if (!SiteKey) return <div className="relative isolate min-h-screen"><SireBackdrop /></div>;

  return (
    <div className="relative isolate flex min-h-screen items-center justify-center px-4 py-10 text-white">
      <SireBackdrop />
      <main className="sl-glass w-full max-w-[420px] rounded-[28px] p-6 sm:p-8">
        <Logo ClassName="h-8 w-8" />
        <h1 className="mt-4 font-display text-[28px] font-semibold leading-tight tracking-[-0.02em]">Quick human check</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--sl-text-2)]">
          One check to keep bots off sire. Pass it and {Username ? `@${Username.toLowerCase()}` : "the biolink"} opens.
        </p>
        <div className="mt-6">
          <div
            id="GateTurnstileSlot"
            className={`inline-block transition-opacity ${Status === "checking" ? "pointer-events-none opacity-40" : ""}`}
          />
          <div className="mt-3 flex min-h-5 items-center">
            {Status === "checking" ? (
              <span role="status" className="flex items-center gap-2 text-[13px] text-[var(--sl-text-2)]">
                <Loader2 size={14} className="animate-spin text-blue-400" /> verifying — this may take a few seconds
              </span>
            ) : Status === "failed" || Err ? (
              <span role="alert" className="text-[13px] text-red-300">{Err}</span>
            ) : null}
          </div>
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sl-line)] pt-4 text-xs text-[var(--sl-text-2)]">
          <span className="font-mono">ray id: {RayId}</span>
          <span>protected by cloudflare turnstile</span>
        </div>
      </main>
    </div>
  );
}
