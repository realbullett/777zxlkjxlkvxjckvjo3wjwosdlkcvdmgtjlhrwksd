// Counts hits on a key inside a time window. Reuses the otps table so no migration is needed.
export async function Hit(Db, Key, Minutes) {
  const Now = new Date().toISOString();
  const Until = new Date(Date.now() + Minutes * 60 * 1000).toISOString();
  const Rs = await Db.execute({
    sql: "INSERT INTO otps (email, otp, expires_at) VALUES (?, '1', ?) ON CONFLICT(email) DO UPDATE SET otp = CASE WHEN expires_at > ? THEN CAST(otp AS INTEGER) + 1 ELSE 1 END, expires_at = CASE WHEN expires_at > ? THEN expires_at ELSE excluded.expires_at END RETURNING otp",
    args: [Key, Until, Now, Now],
  });
  // Now and then, drop expired rows so counters do not pile up.
  if (Math.random() < 0.01) await Db.execute({ sql: "DELETE FROM otps WHERE expires_at < ?", args: [Now] }).catch(() => {});
  return Number(Rs.rows?.[0]?.otp || 0);
}

export const ClientIp = (req) => String(req.headers["x-vercel-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
