import type { SyntheticEvent } from "react";

// Inline so the fallback itself can never 404.
const BLANK_AVATAR = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#2b2b31"/><circle cx="32" cy="25" r="12" fill="#6b6b75"/><path d="M10 64a22 20 0 0 1 44 0z" fill="#6b6b75"/></svg>')}`;

export const avatarFallback = (e: SyntheticEvent<HTMLImageElement>) => {
  if (e.currentTarget.src !== BLANK_AVATAR) e.currentTarget.src = BLANK_AVATAR;
};
