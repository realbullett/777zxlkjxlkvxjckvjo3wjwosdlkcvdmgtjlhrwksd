// Names that would collide with a site route or pass for the site itself.
// The one switch for new accounts (email, Google, Discord). Set true to reopen.
export const SIGNUPS_OPEN = false;

export const RESERVED_NAMES = new Set(["admin", "api", "auth", "dashboard", "leaderboard", "login", "privacy", "terms", "welcome"]);

// The name typed into "claim" on the home page, carried through Google/Discord sign-in.
export const ClaimedName = (req) => (req.headers.cookie || "").match(/(?:^|;\s*)sl_claim=([a-zA-Z0-9_]{1,20})(?:;|$)/)?.[1] || null;
