export const googleSessionCookieName = "cinema_league_session";
export const googleSessionTtlSeconds = 30 * 24 * 60 * 60;

export function readCookie(cookieHeader, cookieName) {
  if (typeof cookieHeader !== "string") return null;
  for (const cookie of cookieHeader.split(";")) {
    const separator = cookie.indexOf("=");
    if (separator < 0) continue;
    if (cookie.slice(0, separator).trim() === cookieName) return cookie.slice(separator + 1).trim();
  }
  return null;
}

export function googleProfileFromPayload(payload) {
  if (!payload || typeof payload.sub !== "string" || !payload.sub) return null;
  if (typeof payload.email !== "string" || !payload.email || payload.email_verified !== true) return null;
  return {
    subject: payload.sub,
    email: payload.email.toLowerCase(),
    displayName: typeof payload.name === "string" && payload.name ? payload.name : null,
    avatarUrl: typeof payload.picture === "string" && payload.picture ? payload.picture : null,
  };
}

export function googleSessionCookie(token, maxAge = googleSessionTtlSeconds) {
  return `${googleSessionCookieName}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export function clearGoogleSessionCookie() {
  return `${googleSessionCookieName}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}
