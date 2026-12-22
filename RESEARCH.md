# Smartest Country — product and technical investigation

**Scope/date:** External, authorized browser observation on 2026-12-21. The site was explored as a guest in Chrome and in a separate headless browser context. This is a behavioral study, not a source-code or security audit. Evidence levels are marked **Observed**, **Inferred**, or **Unknown**. Avoid treating estimates as facts.

## Executive summary

Smartest Country is a browser-based country-vs-country trivia product. Its landing screen offers several quiz categories, country selection, a random-opponent mode, and a share-link friend mode. The product premise shown to guests is five general-knowledge questions against a random stranger; answers contribute to a country rating/record. A live match was observed with a question, four choices, player/opponent ratings and scores, a numeric countdown, and playful taunt controls. The UI says leaving during a question counts as wrong and connection loss allows 15 seconds to return. Sign-in is presented as optional for play/profile features but requested for chat and persistent cross-device profile/stats.

The landing page is long and contains a live online count and world ranking. It reports millions of matches and describes a chess-style rating, with countries/regions becoming ranked after 1,000 games. It has a compact header, category controls, country choice, match entry points, profile promotion, ranking content, donation/advertising links, and privacy/terms links. It advertises localized UI in 20 languages. Modes visibly named: General trivia, Sports trivia, History trivia, Math, Flags (NEW), Country shapes (NEW).

Most important architectural constraint: an actual multiplayer protocol could not be confirmed from the exposed browser observation. Request capture was initialized after initial document load and did not reveal match API calls; no WebSocket/SSE frames were captured. Do not assume a specific framework, database, hosting provider, or protocol. The application exposes `app.js`, `account.js`, and `/version.txt` as same-origin assets; that does not identify its implementation stack.

## Main features and functionality

- **Guest country-vs-country play (Observed):** “Play a stranger” starts matchmaking. A match screen was reached as a guest. One observed question was “Florida is a peninsula in which country?” with four country options; a later rendered match state showed another question and opponent activity. The current user was shown as “You”; opponent country shown as United States. Initial displayed ratings in one match were 1200 and 1219, later the opponent was at 1227. These are a single sample, not canonical starting values or formula evidence.
- **Friend match (Observed):** Clicking “Play a friend” changes URL to `/?vs=<opaque short token>` and shows “Waiting for your friend…”, a link field, Copy link, a share control, and cancel control. Copy is ordinary URL sharing. The visible text says the match starts as soon as a friend opens the link and that friend matches/rematches do not change ratings or country ranking. Actual successful join was not verified.
- **Quiz categories (Observed):** category buttons appear to select a mode. Only General was selected in the captured initial state; other mode gameplay was not verified.
- **Country identity (Observed):** default inferred location country in the session was Indonesia. A Change control is offered. Country selection behavior, geolocation source, and persistence were not tested.
- **World ranking (Observed):** ranked countries display rank, country, games, win percentage, rating. The page says a country/region is ranked after 1,000 games, and ranking is chess-style. Tapping a country is described as showing record against other countries; interaction was not tested. Below ranked entries, a list displays unranked progress such as `Djibouti 965/1000`.
- **Profile/sign-in (Observed):** Sign in and Sign in with Google controls. Promo says player profile saves stats on every device, supports picture/banner and following friends. A sign-in dialog (“Sign in to chat”) says sign-in enables chat after each match and stats across devices; it says display name, pictures, game stats and follows are kept, not email or real name. No authentication was completed.
- **In-game extras (Observed):** `GG`, `Nice one!`, `Too easy.`, `Lucky guess!`, `Wow!`, `Is that all?`, `Oops!`, `Bring it on!`, and “Mute taunts” were visible. Chat is described as after-match and sign-in gated. Taunts behavior was not clicked.
- **Completion (Observed):** The unattended match later reached a result screen: “You lost”, score `0–5`, `You got 0 of 5 right. 0–648`, country rating `1182 (-18) · Learner · opponent's rating 1227`, head-to-head `12799–15659`, and “Indonesia is number 109 in the world.” The interface offered Chat (closed; sign up), Rematch, Play another stranger, Post result on X, Copy result, See the world ranking, and Report opponent. Because no answer was submitted, this demonstrates timeout/inaction loss in this run, not the normal score formula.
- **Legal/monetization (Observed):** donation, advertising sponsorship/contact, Privacy policy, Terms of use. Details not explored.

## User journey and states

1. Load `/`; page shows site header, sign-in, language, mode selectors, country/region identity, stranger/friend actions, online count, profile promo, ranking, and footer.
2. Select category and/or change country (controls observed; detailed behavior not tested).
3. Choose stranger: matchmaking interim “Finding a stranger…”; then a live match was observed. Match UI contains five-question position, score/rating and opposing country, prompt/options, time indicator and taunts.
4. In an unattended run, five unanswered questions resolved as a loss: 0–5 and player rating delta −18. Result offered rematch, another stranger, sharing and reporting. Exact scoring/rating formula remains unknown.
5. Choose friend: create a share URL and wait; link opening should start match according to displayed copy. Cancel exists. Opponent join, gameplay and rematch were not verified.
6. Optional Google sign-in/profile for persistent identity, cross-device stats, pictures/banners/follows and post-match chat.

## Navigation and responsive behavior

- Observed URL paths are `/` and `/` with `?vs=<token>`; the query changes the friend lobby mode. No other route was verified. The page looks like a single-page app or a document with client-rendered dynamic sections; exact routing/render approach is unknown.
- Header includes brand/home link, sign-in, donate, a quick Bahasa Indonesia button, and a language select with English, Spanish, Portuguese, French, German, Turkish, Russian, Arabic, Hindi, Indonesian, Japanese, Korean, Italian, Simplified/Traditional Chinese, Polish, Serbian, Thai, Persian, Ukrainian.
- The first screen is a long scroll page; ranking is below match entry. Footer repeats contact/legal/donate links.
- **Mobile:** viewport meta includes `width=device-width, initial-scale=1, viewport-fit=cover` (observed from rendered document metadata). Actual mobile viewport layout and touch interactions were not verified. No claims about breakpoints.

## Rules and observable game logic

- Product text says five general-knowledge questions, random stranger, and every answer counts for the player's country.
- One active prompt showed four answer options. Countdown was visible as a number, and opponent progress/check state appeared. Actual duration, simultaneous-vs-turn semantics, scoring weights, answer locking, and timeout result are unknown.
- UI explicitly warns: “If you leave the page during a question, it counts as wrong. If your connection drops, you have 15 seconds to come back.” This is a product rule; the observed code path was not tested.
- Site footer says country/region ratings use chess-style ratings and low-game ratings stay close to 1500. The landing list showed concrete values and win rates. It is not enough evidence to derive Elo/K-factor or the conditions for rating updates.
- Friend matches and rematches are explicitly excluded from rating/ranking updates.
- Online count and total match count changed during observation, consistent with live aggregate updates; cadence/source not measured.
- No “daily” event, reset, challenge, or scheduled tournament was observed. Daily-reset behavior is unknown.

## Loading, errors, empty and completion states

- Matchmaking interim state observed (“Finding a stranger…”). Friend lobby waiting state observed.
- Sign-in modal observed after an attempt involving the stranger-play control (the exact trigger was obscured by a click interception; treat the prompt path as inconclusive). It offered Close and Google sign-in, and explained chat/profile benefits.
- A Cloudflare Insights script was blocked by the site's Content Security Policy in this browser. Site still rendered and worked. A WOFF2 parsing warning and unrelated extension/Grammarly console noise also appeared; do not attribute those to core app failure.
- No empty queue, no opponent-found timeout, reconnect banner, explicit error toast, or full/expired friend-room response was observed. Completion was observed after five unanswered questions (see above).

## Storage, identity, and persistence

- At initial landing, `localStorage` was empty; `sessionStorage` contained `askedChat=1`. This is only one origin/session sample.
- Same-origin cookies observed: `sc_pass` (HttpOnly, Secure, SameSite=Lax; opaque value not reproduced) and `g_state` (Google Identity Services related metadata). Cookie lifetime/rotation and session semantics were not established. Do not copy cookie values into product documents.
- Google identity client script was loaded. No signed-in session was established.
- Guest stats persistence, match restore after refresh, country choice persistence and server-side player identifier are unknown.

## Technical evidence and likely topology

**Observed:** title/SEO metadata; app scripts `app.js`, `account.js`; Google identity client; `/version.txt` fetches returning a short build-like token; country flag imagery; same-origin cookies; CSP; static social image `og.png`; live UI data. The app exposed a profile surface that mentions Google sign-in. The request listener attached after initial page navigation saw two `GET /version.txt` requests and no application API calls in its captured window. In-browser initial network capture was incomplete, so this is not evidence that no API exists.

**Reasonable inference:** persistent country ratings, match pairing and friend-room coordination need a backend or a backend-backed service. A real-time transport, short polling, or request/response sequence is likely, especially given shared opponent progress and reconnect language. A server-authoritative scoring/match model is recommended for a comparable product, but not established for this site. Countries, questions, translation strings and aggregate rankings require persistent content/statistics storage. High global online count suggests CDN/edge delivery and scalable service, but provider is unknown.

**Unknown:** frontend framework, UI library, state manager, deployment/hosting, database, server language, CDN vendor, API paths and schemas, transport, authentication token exchange, IP/geolocation handling, moderation, rate limits, matchmaking strategy, rating algorithm, question licensing/provenance, retention, scheduled jobs, and production topology. No proprietary source or private data was accessed.

## Screenshots and evidence references

- `smartestcountry-live-match.png` — captured result screen for the completed unattended match.
- `smartestcountry-question.png` — earlier screenshot captured after the page had transitioned back to a landing render; not match evidence.
- Observed UI text and values are recorded in this report and the companion files.

## Product implications for an independent build

Build original UI/content. Make anonymous play first-class, with optional account linking. Server-authoritative short matches (five questions) with explicit deadline and reconnect grace. Persist match and per-player submissions idempotently; broadcast state to both clients. Keep country rating updates scoped to ranked stranger matches; use an explicitly selected and versioned rating formula. Separate category/question content from gameplay. Include guest and friend modes, ranking pages, localized UI, identity/profile, and accessible mobile responsive layout. Follow companion `ARCHITECTURE.md`, `DATA_MODEL.md`, and `IMPLEMENTATION_PLAN.md`.
