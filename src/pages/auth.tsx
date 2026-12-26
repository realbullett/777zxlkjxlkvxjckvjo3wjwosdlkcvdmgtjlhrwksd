import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import SEO from "../components/SEO";
import Logo from "../components/Logo";
import SireBackdrop from "../components/SireBackdrop";
import { Button, Field } from "../components/ui";
import { useTurnstileKey } from "../lib/turnstile";

const EMAIL_REGISTRATIONS_DISABLED_UNTIL = new Date("2027-01-01T00:00:00Z");
const emailRegistrationsDisabled = Date.now() < EMAIL_REGISTRATIONS_DISABLED_UNTIL.getTime();

export default function AuthPage() {
  const navigate = useNavigate();
  const params = new URLSearchParams(window.location.search);
  const urlUsername = params.get("username") || "";
  const [isSignUp, setIsSignUp] = useState(true);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [username, setUsername] = useState(urlUsername);
  const [step, setStep] = useState<"form" | "otp">("form");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [pendingEmail, setPendingEmail] = useState("");
  const [otpTimer, setOtpTimer] = useState(0);
  const [resending, setResending] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [captchaBlocked, setCaptchaBlocked] = useState(false);
  useEffect(() => {
    if (/^[a-zA-Z0-9_]{1,20}$/.test(urlUsername)) document.cookie = `sl_claim=${urlUsername}; Path=/; Max-Age=600; SameSite=Lax`;
  }, [urlUsername]);
  const TurnstileSiteKey = useTurnstileKey();
  const oauthLocked = TurnstileSiteKey !== "" && !turnstileToken;
  const turnstileWidgetId = useRef<string | null>(null);

  useEffect(() => {
    if (step !== "form" || !TurnstileSiteKey) return;
    let dead = false;
    const doRender = () => {
      if (dead) return;
      const w = (window as any).turnstile;
      const slot = document.getElementById("TurnstileSlot");
      if (!w || !slot) { setTimeout(doRender, 300); return; }
      try {
        if (turnstileWidgetId.current) w.reset(turnstileWidgetId.current);
        else turnstileWidgetId.current = w.render(slot, {
          sitekey: TurnstileSiteKey,
          theme: "dark",
          callback: (t: string) => setTurnstileToken(t),
          "expired-callback": () => setTurnstileToken(""),
          "error-callback": () => setTurnstileToken(""),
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
      s.onerror = () => { s.remove(); setCaptchaBlocked(true); };
      document.body.appendChild(s);
    } else doRender();
    return () => { dead = true; };
  }, [step, TurnstileSiteKey]);

  useEffect(() => {
    if (step !== "otp") { setOtpTimer(0); return; }
    if (otpTimer <= 0) return;
    const id = setTimeout(() => setOtpTimer(otpTimer - 1), 1000);
    return () => clearTimeout(id);
  }, [step, otpTimer]);

  const handleResendOtp = async () => {
    setResending(true);
    setError("");
    try {
      const r = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: pendingEmail }),
      });
      const d = await r.json();
      if (!r.ok) { setError(d.error || "Failed to resend"); setResending(false); return; }
      setOtpTimer(60);
    } catch { setError("Failed to resend"); }
    setResending(false);
  };

  const isValidEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  useEffect(() => {
    const uid = params.get("uid");
    if (params.get("suspended") === "1") { setError("This account has been suspended."); }
    // the sign-in tab, because the closed sign-up tab hides errors
    if (params.get("oauth_retry") === "1") { setIsSignUp(false); setError("Sign-in expired, try again."); }
    if (params.get("discord_success") === "true" || params.get("google_success") === "true") {
      if (uid) { navigate(`/dashboard?uid=${uid}`, { replace: true }); return; }
    }
    localStorage.removeItem("sl_auth"); // where older builds kept the token
    fetch("/api/auth/verify").then(r => r.json()).then((data) => {
      if (data.authed) navigate(`/dashboard?uid=${data.uid}`, { replace: true });
    });
  }, [navigate]);

  const getStrength = (p: string) => {
    let score = 0;
    if (p.length >= 8) score++;
    if (p.length >= 14) score++;
    if (/[a-z]/.test(p) && /[A-Z]/.test(p)) score++;
    if (/\d/.test(p)) score++;
    if (/[^a-zA-Z0-9]/.test(p)) score++;
    return score;
  };

  const strength = getStrength(password);
  const strengthLabels = ["", "not acceptable", "weak", "decent", "strong", "very strong"];
  const strengthAdvice = ["", "this password is not acceptable. add another word or two. uncommon words are better.", "it must be strong and hard to guess.", "getting better, but keep going.", "strong. nearly there.", "now that's a password."];
  const strengthLabel = strengthLabels[strength];
  const advice = strengthAdvice[strength];

  const generatePassword = () => {
    const lower = "abcdefghijklmnopqrstuvwxyz";
    const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const digits = "0123456789";
    const symbols = "!@#$%^&*()-_=+[]{}|;:,.<>?";
    const all = lower + upper + digits + symbols;
    let p = "";
    p += lower[Math.floor(Math.random() * lower.length)];
    p += upper[Math.floor(Math.random() * upper.length)];
    p += digits[Math.floor(Math.random() * digits.length)];
    p += symbols[Math.floor(Math.random() * symbols.length)];
    for (let i = 0; i < 14; i++) {
      p += all[Math.floor(Math.random() * all.length)];
    }
    p = p.split("").sort(() => Math.random() - 0.5).join("");
    setPassword(p);
  };

  const heading = isSignUp ? "Create your page" : "Sign in";
  const emailOff = isSignUp && emailRegistrationsDisabled;
  const badEmail = emailTouched && !!email && !isValidEmail(email);
  const errorLine = error ? <p role="alert" className="text-center text-[13px] text-red-300">{error}</p> : null;

  return (
    <div className="relative isolate flex min-h-screen items-center justify-center px-4 py-10">
      <SEO title="sire.lol — sign in" description="sign in or create your sire.lol account." path="/auth" />
      <SireBackdrop />
      <main className="sl-glass w-full max-w-[420px] rounded-[28px] p-6 sm:p-8">
        <div className="mb-6 text-center">
          <button type="button" onClick={() => navigate("/")} aria-label="sire.lol home" className="cursor-pointer rounded-xl p-1">
            <Logo ClassName="h-9 w-9 text-xl mx-auto" />
          </button>
          <h1 className="mt-3 font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] text-white">{heading}</h1>
          <p className="mt-1 text-sm text-[var(--sl-text-2)]">the leading biolink platform</p>
        </div>

        {TurnstileSiteKey && (
          <div id="TurnstileSlot" className="flex justify-center mb-4" />
        )}

        <a
          href="/api/auth/discord"
          onClick={(e) => { if (oauthLocked) e.preventDefault(); }}
          aria-disabled={oauthLocked}
          className={`flex items-center justify-center gap-2 w-full rounded-xl py-3 text-sm font-semibold text-white transition ${oauthLocked ? "opacity-40 cursor-not-allowed" : "active:scale-[.985]"}`}
          style={{ backgroundColor: "#5865F2" }}
        >
          <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 127.14 96.36" fill="currentColor">
            <path d="M107.7,8.07A105.15,105.15,0,0,0,81.47,0a72.06,72.06,0,0,0-3.36,6.83A97.68,97.68,0,0,0,49,6.83,72.37,72.37,0,0,0,45.64,0,105.89,105.89,0,0,0,19.39,8.09C2.79,32.65-1.71,56.6.54,80.21h0A105.73,105.73,0,0,0,32.71,96.36,77.7,77.7,0,0,0,39.6,85.25a68.42,68.42,0,0,1-10.85-5.18c.91-.66,1.8-1.34,2.66-2a75.57,75.57,0,0,0,64.32,0c.87.71,1.76,1.39,2.66,2a68.68,68.68,0,0,1-10.87,5.19,77,77,0,0,0,6.89,11.1A105.25,105.25,0,0,0,126.6,80.22h0C129.24,52.84,122.09,29.11,107.7,8.07ZM42.45,65.69C36.18,65.69,31,60,31,53s5-12.74,11.43-12.74S54,46,53.89,53,48.84,65.69,42.45,65.69Zm42.24,0C78.41,65.69,73.25,60,73.25,53s5-12.74,11.44-12.74S96.23,46,96.12,53,91.08,65.69,84.69,65.69Z"/>
          </svg>
          Sign in with Discord
        </a>

        <a
          href="/api/auth/google"
          onClick={(e) => { if (oauthLocked) e.preventDefault(); }}
          aria-disabled={oauthLocked}
          className={`mt-3 flex items-center justify-center gap-2 w-full rounded-xl py-3 text-sm font-semibold text-white transition border border-white/30 bg-white/5 ${oauthLocked ? "opacity-40 cursor-not-allowed" : "active:scale-[.985]"}`}
        >
          <svg aria-hidden="true" className="w-4 h-4" viewBox="0 0 48 48">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
            <path fill="#FBBC05" d="M10.53 28.59A14.5 14.5 0 0 1 9.5 24c0-1.59.28-3.14.76-4.59l-7.98-6.19A23.99 23.99 0 0 0 0 24c0 3.77.87 7.35 2.56 10.56l7.97-5.97z"/>
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 5.97C6.51 42.62 14.62 48 24 48z"/>
          </svg>
          Continue with Google
        </a>
        {oauthLocked && TurnstileSiteKey && (
          <p className="text-center text-[13px] text-[var(--sl-text-2)] mt-3">{captchaBlocked ? "the captcha was blocked. turn off your ad blocker and reload" : "solve the captcha above to continue"}</p>
        )}

        {step === "form" && emailOff ? (
          <div className="mt-5 space-y-3">
            <p className="text-center text-[13px] leading-relaxed text-[var(--sl-text-2)]">New user registrations using emails have been disabled. Use Gmail or Discord to sign up.</p>
            {errorLine}
          </div>
        ) : (
          <>
            <div className="my-5 flex items-center gap-3 text-[13px] text-[var(--sl-text-2)]">
              <span className="h-px flex-1 bg-[var(--sl-line)]" />or<span className="h-px flex-1 bg-[var(--sl-line)]" />
            </div>
            <form onSubmit={async (e) => {
              e.preventDefault();
              setError("");
              if (step === "otp") {
                setLoading(true);
                try {
                  const r = await fetch("/api/auth/verify-otp", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: pendingEmail, otp }),
                  });
                  const d = await r.json();
                  if (!r.ok) { setError(d.error || "Verification failed"); setLoading(false); return; }
                  navigate(`/welcome?uid=${d.uid}`, { replace: true });
                } catch { setError("Something went wrong"); setLoading(false); }
                return;
              }
              if (isSignUp) {
                if (!username.trim()) { setError("Enter a username"); return; }
                if (!/^[a-zA-Z0-9_]{1,20}$/.test(username.trim())) { setError("Username can only contain letters, numbers, and underscores (max 20)"); return; }
                if (!isValidEmail(email)) { setError("Enter a valid email"); return; }
                if (TurnstileSiteKey && !turnstileToken) { setError("Complete the captcha first"); return; }
                setLoading(true);
                try {
                  const r = await fetch("/api/auth/register", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ username: username.trim(), email, password, turnstileToken }),
                  });
                  const d = await r.json();
                  if (!r.ok) {
                    setError(d.error || "Registration failed");
                    setLoading(false);
                    setTurnstileToken("");
                    try { (window as any).turnstile?.reset(turnstileWidgetId.current || undefined); } catch {}
                    return;
                  }
                  setPendingEmail(email);
                  setStep("otp");
                  setOtpTimer(60);
                  setLoading(false);
                } catch { setError("Something went wrong"); setLoading(false); }
              } else {
                if (!email.trim() && !username.trim()) { setError("Enter email or username"); return; }
                setLoading(true);
                try {
                  const r = await fetch("/api/auth/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ login: email.includes("@") ? email : username, password }),
                  });
                  const d = await r.json();
                  if (!r.ok) { setError(d.suspended && d.reason ? `This account has been suspended: ${d.reason}` : (d.error || "Login failed")); setLoading(false); return; }
                  if (d.needsOtp) {
                    setPendingEmail(d.email);
                    setStep("otp");
                    setOtpTimer(60);
                    setLoading(false);
                    return;
                  }
                  navigate(`/dashboard?uid=${d.uid}`, { replace: true });
                } catch { setError("Something went wrong"); setLoading(false); }
              }
            }} className="space-y-4" noValidate>
              {step === "otp" ? (
                <>
                  <Field
                    label="6-digit code"
                    hint={`Sent to ${pendingEmail}`}
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="000000"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="text-center font-mono"
                    autoFocus
                  />
                  <Button type="submit" className="w-full" busy={loading} disabled={otp.length !== 6}>Continue</Button>
                  <div className="flex items-center justify-between">
                    <Button variant="quiet" compact onClick={() => { setStep("form"); setOtp(""); setError(""); }}>Back</Button>
                    {otpTimer > 0 ? (
                      <p className="text-[13px] text-[var(--sl-text-2)]">Resend in {otpTimer}s</p>
                    ) : (
                      <Button variant="quiet" compact onClick={handleResendOtp} busy={resending}>Resend code</Button>
                    )}
                  </div>
                  {errorLine}
                </>
              ) : (
                <>
                  <Field
                    label={isSignUp ? "Username" : "Username or email"}
                    hint={isSignUp ? `sire.lol/${username}` : undefined}
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                  {isSignUp && (
                    <Field
                      label="Email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onBlur={() => setEmailTouched(true)}
                      error={badEmail ? "Enter a valid email" : undefined}
                    />
                  )}
                  <div>
                    <Field
                      label="Password"
                      type={showPassword ? "text" : "password"}
                      name={isSignUp ? "new-password" : "current-password"}
                      autoComplete={isSignUp ? "new-password" : "current-password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      after={
                        <button type="button" onClick={() => setShowPassword(!showPassword)} aria-pressed={showPassword} className="h-9 cursor-pointer rounded-lg px-3 text-[13px] font-medium text-[var(--sl-text-2)] hover:text-white">
                          {showPassword ? "Hide" : "Show"}<span className="sr-only"> password</span>
                        </button>
                      }
                    />
                    {isSignUp && (
                      <>
                        <div className="mt-2 flex items-center gap-3">
                          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
                            <div className="h-full rounded-full bg-blue-500 transition-[width]" style={{ width: `${(strength / 5) * 100}%` }} />
                          </div>
                          <span aria-live="polite" className="text-[13px] text-[var(--sl-text-2)]">{strengthLabel}</span>
                          <button type="button" onClick={generatePassword} className="min-h-9 cursor-pointer text-[13px] font-medium text-[var(--sl-accent-text)]">Generate</button>
                        </div>
                        {password && <p className="mt-1 text-[13px] leading-relaxed text-[var(--sl-text-2)]">{advice}</p>}
                      </>
                    )}
                  </div>
                  <Button type="submit" className="w-full" busy={loading} disabled={isSignUp ? (!isValidEmail(email) || !username.trim()) : (!password || (!email.trim() && !username.trim()))}>
                    {isSignUp ? "Create account" : "Sign in"}
                  </Button>
                  {errorLine}
                </>
              )}
            </form>
          </>
        )}

        <p className="mt-6 text-center text-[13px] text-[var(--sl-text-2)]">
          {isSignUp ? "Already have an account? " : "Don't have an account? "}
          <button type="button" onClick={() => setIsSignUp(!isSignUp)} className="min-h-9 cursor-pointer font-medium text-[var(--sl-accent-text)]">
            {isSignUp ? "Sign in" : "Sign up"}
          </button>
        </p>
      </main>
    </div>
  );
}
