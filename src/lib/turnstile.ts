import { useEffect, useState } from "react";

const BuildKey: string = (import.meta as any).env?.VITE_TURNSTILE_SITE_KEY || "";

// The server says whether the human check is on and with which key.
// null while asking, "" when off.
export function useTurnstileKey() {
  const [Key, SetKey] = useState<string | null>(null);
  useEffect(() => {
    fetch("/api/turnstile-verify")
      .then((R) => (R.ok ? R.json() : Promise.reject()))
      .then((J) => SetKey(J.required ? String(J.siteKey) : ""))
      .catch(() => SetKey(BuildKey));
  }, []);
  return Key;
}
