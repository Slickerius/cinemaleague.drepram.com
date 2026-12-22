# User journeys and application behavior

Evidence labels: **Observed** directly in browser; **Inferred** from visible product copy; **Unverified** not exercised successfully.

## Guest landing journey

```mermaid
flowchart TD
  A[Open /] --> B[Landing: mode, country, play actions]
  B --> C{Choose mode}
  C -->|General / Sports / History / Math / Flags / Shapes| D[Mode selected]
  D --> E{Play path}
  E -->|Play a stranger| F[Finding a stranger…]
  F --> G[Live 5-question duel]
  G --> H[Answer or time out]
  H --> I{More questions?}
  I -->|yes| G
  I -->|no| J[Result: score, rating delta, rematch and sharing]
  E -->|Play a friend| K[Create ?vs= invite]
  K --> L[Waiting for your friend…]
  L --> M[Share/copy link]
  M --> N[Opponent opens link; match start claimed by UI, unverified]
  L --> O[Cancel]
  B --> P[Open ranking / country details]
  B --> Q[Sign in with Google]
```

## Page structure / navigation

Single observed page at `/`, with a long scroll layout. Header: brand/home link, Sign in, Donate, quick language button, language selector. Main: mode selectors, headline and explanation, country currently represented, Change, Play a stranger, Play a friend, online count, profile pitch/Google sign-in. Further down: world ranking and unranked-progress list, explanation/disclosure and footer contact/legal/donate. Friend state is rendered at the same base path with `?vs=<opaque token>`.

## Interaction inventory

| Control | Observed result | Notes |
|---|---|---|
| General trivia | Pressed/selected by default | Behavior clear from selected state |
| Sports trivia, History trivia, Math, Flags NEW, Country shapes NEW | Buttons | Mode gameplay not tested |
| Change country | Button adjacent to current country | Selection dialog/options not tested |
| Play a stranger | Enters matchmaking; “Finding a stranger…” then live five-question match was observed | Timing and queue errors unknown |
| Play a friend | URL becomes `/?vs=...`; waiting lobby | Invitation link/copy/share controls; cancel. Friend exclusion from rankings stated |
| Sign in / Google | Opens sign-in surface | No auth completion; identity provider is Google |
| Ranking country row | Button; copy says tap to see head-to-head record | Detail state not tested |
| Rating methodology disclosure | Expandable disclosure | Underlying explanation not captured |
| Language selector | 20 language options | Translation coverage/local persistence untested |
| Taunt buttons / Mute taunts | Present in live match | Effects and delivery scope untested |
| Answer options | Four choices displayed | No answer was intentionally submitted; all five timed out in the observed match |

## Match screen observations

Visible text included “You”, user score `0`, “Rating 1200”, `Question 1 of 5`, opponent country United States, opponent score, a numeric countdown, a check/progress glyph, question and four answer choices. A subsequent live state showed a different question and opponent progress. The match completed after five unanswered questions: “You lost”, `0–5`, `0 of 5 right`, displayed `0–648`, rating `1182 (-18)`, opponent rating 1227. Result included Rematch, Play another stranger, post/copy result, ranking and report controls. The normal scoring formula remains unknown.

Footer/game overlay text includes fair-play language (“no AI or outside help”), states leaving during a question counts as wrong, and says there are 15 seconds to return after connection drop. This provides product expectations, not verified failure-test outcomes.

## Identity and persistence journey

Guest landing offers play without an account. A profile promotion offers stats across devices, avatar/banner and following. Sign-in dialog copy emphasizes post-match chat and persisted stats and describes stored data. Google client is present. No account was created; guest state on reload and match restoration were not tested. Observed initial storage: empty localStorage, sessionStorage `askedChat=1`; cookies included an opaque `sc_pass` and `g_state`. Treat as session-specific evidence only.

## Edge cases and status

- **Matchmaking wait:** “Finding a stranger…” observed; no timeout/cancel/error state established.
- **Friend invite opened in isolated browser:** the same invite URL showed a waiting-for-friend lobby in a separate headless browser context rather than a verified second-player match. Could be invite join behavior, token/session binding, or an automation limitation. Unresolved.
- **Refresh/tab close during game:** not deliberately tested; copy says leaving in a question counts as wrong. Match restore unknown.
- **Temporary network drop/rejoin:** not tested; UI claims 15-second reconnection grace.
- **Duplicate answer/simultaneous actions:** not tested.
- **Expired/occupied/full room:** not tested; no room-capacity semantics are exposed.
- **Mobile:** only viewport metadata observed; no mobile layout experiment.
- **Completion/rematch:** ranked result screen observed after five unanswered questions; Rematch and Play another stranger were offered. Friend rematch flow was not tested.

## First-party build interpretation

Use a small number of clear screens: landing, queue, match, result, friend-lobby, and country ranking. Keep URL/deep-link semantics for friend invitations, but let the server validate room state. Use browser history to make leave/refresh outcomes explicit. Localize labels and country naming without copying existing copy/art.

## Cinema League guest flow

Cinema League uses no Google sign-in, email form, or third-party identity provider. It creates a random UUID in local storage, labels the player as a guest, and keeps the ranked profile on that browser. This UUID does not authorize server actions and is not synced between devices. Six play modes use four question types: film, director, production country, and decade. A Bit of Everything and Hidden Gems combine those question types; Hidden Gems selects from the lower-audience tail of the catalogue. The private server catalogue combines a balanced TMDB pool with mapped Letterboxd films and deduplicates shared TMDB IDs.
