# Network and browser evidence

## Method and limits

Used Playwriter browser automation in a normal Chrome session plus an independent headless browser session. A page request/response listener was attached after the first document had already loaded. It captured only a small later window and therefore misses initial page APIs, cache hits, service-worker traffic, or requests completed before listener attachment. CDP WebSocket event hooks were enabled after match interactions; no frame trace was captured. No API endpoint is invented below.

## Observed first-party and third-party resources

| Resource | Evidence | Meaning/limits |
|---|---|---|
| `https://smartestcountry.com/` | Main document | Landing + client dynamic states |
| `/app.js` | Script `src` from rendered document | Main application script name; framework unknown |
| `/account.js` | Script `src` from rendered document | Account-related script name; contents not copied/analyzed |
| `/version.txt` | Two GET fetches captured; HTTP 200, short hash-like body | Build/version check is reasonable inference; exact purpose unknown |
| `https://accounts.google.com/gsi/client` | Script `src` | Google Identity Services client loaded |
| `https://static.cloudflareinsights.com/beacon.min.js/...` | CSP violation in console | Cloudflare Insights attempt was blocked in this browser. Does not prove host uses Cloudflare for all traffic |
| `https://play.google.com/log?...` | POST ping captured | Browser/Google-related telemetry, not confidently first-party game traffic |
| Chrome extension script URL | Extension request | Not site traffic |

Static metadata from the rendered document included canonical URL, Open Graph image `https://smartestcountry.com/og.png`, title/description, and mobile viewport meta. Flag images/assets were present in the ranking/identity UI; image CDN/provider was not determined.

## Request trace summary

- After attaching listeners, captured two `GET https://smartestcountry.com/version.txt` requests, both `200` with body `9d940dd46d941682` (sample observed, may change by deployment).
- Captured no application API requests in that listener window. This is not evidence of no API: listeners attached after document load; the app may use WebSockets, polling, cached data, or a different origin.
- No WebSocket URL, SSE endpoint, long-poll endpoint, or game request/response schema was verified. No raw payloads are available to report.
- Online count and leaderboard totals changed while the page was open, showing that displayed aggregates refresh or that page state was refreshed from changing data; request mechanism/frequency unknown.

## Cookies and storage (sample)

- Initial `localStorage`: empty object.
- Initial `sessionStorage`: `askedChat: "1"`.
- Cookies for `smartestcountry.com`: `sc_pass` (HttpOnly, Secure, SameSite=Lax, opaque value omitted) and `g_state` (non-HttpOnly Google Identity Services state). Do not infer application session semantics from names alone.
- No signed-in state was obtained. Cookie retention/refresh, CSRF protection, OAuth callback, server session store and guest identity persistence remain unknown.

## Protocol investigation gaps

To obtain a defensible trace in a future authorized session: start DevTools/Playwright network and WebSocket listeners before loading the page; record initial document, redirects, all origins, request methods/status/content types, initiator and timing; capture only non-sensitive match payloads from a test match; redact cookies/tokens/user identifiers; compare idle, queue, active question, answer, completion, friend room, reconnect. Determine whether app traffic uses fetch/XHR, WebSocket, SSE, or polling. Do not replay private requests or enumerate tokens.

## Inference boundaries

**Confirmed:** the browser runs scripts and has same-origin version checks, Google sign-in client and cookies; observed UI state changes include matchmaking and active game. **Likely but unconfirmed:** game state is coordinated by a server because stranger pairing and opponent progress are shared. **Unknown:** API surface, HTTP methods, realtime technology, backend auth, cache headers, payload schemas, rate limits, origins, latency, retry strategy, authoritative state, database and deployment. Architecture diagrams in companion docs are proposals, not network findings.
