import { useEffect, useId, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

const variants = {
  primary: "bg-blue-600 text-white hover:bg-[#2a6af0]",
  quiet: "border border-[var(--sl-line)] bg-[var(--sl-surface-2)] text-[var(--sl-text)] hover:border-white/30 hover:bg-white/10",
  danger: "border border-red-400/30 bg-red-500/10 text-red-300 hover:bg-red-500/20",
};

export function buttonClass(variant: keyof typeof variants = "primary", compact = false) {
  return `relative inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-5 text-sm font-medium transition-colors active:scale-[.985] disabled:cursor-not-allowed disabled:opacity-50 ${compact ? "h-9 max-sm:h-11" : "h-11"} ${variants[variant]}`;
}

export function Button({ variant = "primary", compact = false, busy = false, className = "", children, disabled, type = "button", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants; compact?: boolean; busy?: boolean }) {
  return (
    <button type={type} disabled={disabled || busy} aria-busy={busy || undefined} className={`${buttonClass(variant, compact)} ${className}`} {...rest}>
      <span className={`inline-flex items-center justify-center gap-2 ${busy ? "invisible" : ""}`}>{children}</span>
      {busy ? <Loader2 size={18} aria-label="Working" className="absolute animate-spin" /> : null}
    </button>
  );
}

export const inputClass = "h-11 w-full rounded-xl border border-white/30 bg-[var(--sl-surface-2)] px-4 text-base text-white placeholder:text-white/55 sm:text-sm";

export function Field({ label, hint, error, after, className = "", ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; error?: string; after?: ReactNode }) {
  const id = useId();
  const note = error || hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-[var(--sl-text-2)]">{label}</label>
      <div className="relative">
        <input id={id} aria-invalid={!!error || undefined} aria-describedby={note ? `${id}-note` : undefined} className={`${inputClass} ${after ? "pr-24" : ""} ${className}`} {...rest} />
        {after ? <div className="absolute inset-y-0 right-1 flex items-center">{after}</div> : null}
      </div>
      {note ? <p id={`${id}-note`} role={error ? "alert" : undefined} className={`mt-1.5 text-[13px] leading-snug ${error ? "text-red-300" : "text-[var(--sl-text-2)]"}`}>{note}</p> : null}
    </div>
  );
}

// Holds the space while data loads; the word only appears if it takes more than a moment.
export function Loading({ className = "" }: { className?: string }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 300);
    return () => clearTimeout(t);
  }, []);
  return (
    <div role="status" className={`sl-surface flex items-center justify-center rounded-[20px] text-sm text-[var(--sl-text-2)] ${className}`}>
      {slow ? "Loading..." : ""}
    </div>
  );
}

export function Panel({ title, action, className = "", children }: { title?: string; action?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <section className={`sl-surface rounded-[20px] p-4 sm:p-6 ${className}`}>
      {title || action ? (
        <div className="mb-4 flex items-center justify-between gap-4">
          {title ? <h2 className="font-display text-lg font-semibold">{title}</h2> : <span />}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Toggle({ checked, onChange, className = "", label }: { checked: boolean; onChange: (v: boolean) => void; className?: string; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors before:absolute before:-inset-2.5 before:content-[''] ${checked ? "bg-blue-600" : "bg-white/25"} ${className}`}
    >
      <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${checked ? "translate-x-5" : ""}`} />
    </button>
  );
}
