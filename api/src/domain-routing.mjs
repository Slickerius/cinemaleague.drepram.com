export const canonicalDomain = "cinemaleague.drepram.com";

const legacyDomains = new Set(["cinenations.drepram.com", "cl.drepram.com"]);

export function canonicalRedirectForRequest(hostHeader, requestTarget) {
  const hostname = String(hostHeader ?? "").split(":", 1)[0].toLowerCase();
  if (!legacyDomains.has(hostname)) return null;
  const target = String(requestTarget || "/");
  const path = target.split(/[?#]/, 1)[0];
  if (path === "/" || path === "/health" || path.startsWith("/v1/")) return null;
  return `https://${canonicalDomain}${target.startsWith("/") ? target : `/${target}`}`;
}
