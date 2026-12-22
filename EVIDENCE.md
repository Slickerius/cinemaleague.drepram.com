# Evidence log and unresolved questions

## Session record

- **Date:** 2026-12-21.
- **Access:** ordinary browser session, no account sign-in, plus separate headless browser context. No private endpoints, token guessing, or exploit testing.
- **Initial page:** `https://smartestcountry.com/`; title “Smartest Country: quiz a random stranger for your country”.
- **Relevant screenshot:** `smartestcountry-question.png` in workspace. Capture happened after the view had shifted to landing content, so it is not authoritative visual evidence of the live match.
- **Result screenshot:** `smartestcountry-live-match.png` shows the final unattended ranked match result.

## Verified observations

1. Landing copy calls the product five general knowledge questions against a random stranger; every answer counts for the player's country.
2. Mode controls: General trivia (selected), Sports trivia, History trivia, Math, Flags NEW, Country shapes NEW.
3. Browser session country displayed as Indonesia, with Change control.
4. Stranger action reached “Finding a stranger…” and a live match UI was later observed. Match had five-question progress, one question and four options, “You” and United States opponent, scores/ratings, countdown, opponent progress/check indicator and taunt controls.
5. Game text says leaving during a question counts as wrong and connection loss allows 15 seconds to return.
6. Friend action navigated to `/?vs=uferrka4pq` (sample token not reusable by design) and showed waiting lobby, share/copy link and cancel. UI says opening link starts match and says friend matches/rematches do not change ratings/ranking.
7. Separate headless context visiting that invite URL showed the same waiting-friend lobby; no join was verified.
8. Landing ranking copy: 12,864,742 matches at the initial read (live totals changed later); country/region ranked after 1,000 games; rating is “chess style”. Ranking rows include games, win percentage, rating. Unranked progress examples visible.
9. Profile promo says cross-device stats, picture/banner, follows; sign-in modal says sign-in enables chat after each match and claims it stores display name, pictures, game stats and follows, not email or real name.
10. Language select showed 20 listed languages.
11. Initial browser storage sample: localStorage empty; sessionStorage `askedChat=1`. Cookies included `sc_pass` (HttpOnly, Secure, Lax) and `g_state`; values intentionally omitted.
12. Scripts `app.js`, `account.js`, Google Identity client observed. `/version.txt` fetched twice after listener attachment, HTTP 200, body hash-like. Site Insights script was blocked by CSP in browser.
13. Listener started post-load; captured no game API calls. No WebSocket/SSE frame payload verified.
14. With no submitted answers, the match completed as “You lost”, score `0–5`, `You got 0 of 5 right. 0–648`, rating `1182 (-18) · Learner · opponent's rating 1227`; head-to-head and rank callouts appeared. Result controls included chat signup, Rematch, Play another stranger, Post result on X, Copy result, See the world ranking, Report opponent.

## Assumptions and confidence

| Statement | Status | Reason |
|---|---|---|
| Match state requires server coordination | Reasonable inference, medium | Random pairing/shared opponent progress/ranking; could be another architecture |
| A WebSocket is used | Unknown | No protocol URL/frame captured |
| `sc_pass` is guest/player auth | Unknown | Name suggests pass but semantics not examined |
| App is React/Vue/Svelte/etc. | Unknown | Asset names alone do not identify framework |
| CDN or hosting is Cloudflare | Unknown | blocked Cloudflare Insights asset is not sufficient evidence |
| User country comes from IP geolocation | Inference, low | Location country shown but selection/source untested |
| Ratings are Elo | Unknown | Site only says chess-style; formula not derivable |
| Friend invite successfully joins across contexts | Unverified | Independent browser retained waiting screen |
| Daily reset/events exist | Unknown | None visible in examined landing/game journey |

## Unresolved questions for future observation

- Which user action triggers the “Sign in to chat” dialog? Is stranger play truly guest-available under all conditions?
- Does a friend URL join immediately, require choosing a mode, or require an already-known player token? Does the link expire and how is a full/used room presented?
- How does a normal answered match score? The only completed result observed was all unanswered and is not sufficient to infer scoring.
- Complete one match, record actual answer acceptance, opponent synchronization, countdown duration, transition timing, timeout and final result.
- How do category selections affect room pairing and question mix? Are questions shared for both players and shown simultaneously?
- Does country selection persist across reload/device? Can a user choose a country different from inferred location, and is it rate-limited?
- Does guest state survive reload? How does refresh, tab close or network interruption affect match; can it resume inside the stated 15-second window?
- What is the rating formula and when do ratings/country aggregates update? How are draw/forfeit handled?
- Are chats/taunts sent realtime, and which modes permit them?
- Which request origins, methods, schemas and protocols carry queue, match, answers, rankings, account and room state? Capture from before page load in DevTools.
- Frontend framework, render hydration, cache headers, deployment/CDN, database, scheduled jobs, retention and moderation architecture.
- Mobile breakpoints, keyboard controls, accessibility and actual responsive behavior.

## Why details are omitted

No specific endpoint, WebSocket, payload, rating formula, database/vendor, successful friend join or completed-match outcome is reported because the browser evidence did not establish them. This avoids fabricating implementation details. The companion architecture/schema are deliberately recommendations for a new product rather than reverse-engineered internals.
