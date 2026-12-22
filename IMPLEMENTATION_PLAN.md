# Implementation roadmap

## MVP scope

1. Landing page with original branding/design, responsive layout, country choice, language-ready strings and category picker.
2. Guest identity and ranked stranger matchmaking.
3. Five-question authoritative 1v1 match; synchronized timer, answer validation, scoring, opponent progress, result and rematch.
4. Private friend room invite link, waiting state, two-player join, cancellation and unranked rematch.
5. Country-level rating/leaderboard with documented, versioned rating formula and match counts; clear privacy explanation.
6. Device-scoped guest identity and local stats, with optional Google OAuth linking for cross-device profiles.
7. Question authoring/import validation, localized content structure, flag/shape asset pipeline with original/licensed materials.
8. Logging, metrics, moderation basics, rate limits, backups, accessible controls, mobile QA.

Do not reproduce the reference site's wording, visual composition, logos, flags/art treatment, question text, or distinctive assets. Build original content and identity.

## Phases and completion criteria

### Phase 0 — product rules and content (1–2 weeks)
- Define categories, question quality rubric, source/license requirements, scoring, rating formula, tie rules, country/region policy, guest retention and chat moderation policy.
- Prototype responsive match interaction and validate with a few users.
- Deliver: product spec, original design tokens, question schema, threat/data model.

### Phase 1 — single-player simulation and client shell (1–2 weeks)
- Build landing, category/country settings, mock five-question flow, result display, localization framework.
- Deliver: keyboard/touch accessible design, state handling, loading/error states.

### Phase 2 — guest API and persistence (2–3 weeks)
- PostgreSQL migrations; guest identity cookie; question service; match APIs; idempotent answers; deterministic scoring and rating transactions.
- Deliver: API integration tests for race/duplicate/timeout and migrations.

### Phase 3 — real-time ranked matches (2–3 weeks)
- Queue allocation, WebSocket gateway, server deadlines, event versioning, disconnect grace and state snapshot recovery.
- Deliver: two-browser end-to-end match, load tests and observability dashboards.

### Phase 4 — friend rooms and completion (1–2 weeks)
- Invite tokens, capacity/expiry/cancel, unranked policy, completed results and rematch flow.
- Deliver: independent-context E2E coverage for valid, expired, full, reused and abandoned invites.

### Phase 5 — guest identity and content operations (1–2 weeks)
- Keep guest stats attached to a browser-generated device ID. If the server needs identity for ranked matches, issue an HttpOnly session cookie and bind it to a pseudonymous player record.
- Add a small editorial workflow for reviewing the TMDB-backed 50-film pool, frame suitability, answer options, and country/director metadata.
- Deliver: tested guest reset/recovery behavior, pool-size checks, and content review tooling.

### Phase 6 — beta, operations and scale (ongoing)
- Tune matchmaking, content difficulty, rating behavior and regional latency; add operational tooling, backups, rollout controls and abuse detection.
- Scale realtime/Redis/DB based on measured contention, not assumed peak.

## Quality and test plan

- Unit: state machine, scoring, rating, answer validation, deadline boundaries and country aggregation.
- Integration: transactions and uniqueness constraints, duplicate/reordered events, concurrent answer submissions, room capacity and expiry.
- E2E with two isolated browser contexts: create/join friend room; queue pairing; answer; disconnect/resume; duplicate answer; refresh; close; complete/rematch.
- Load: queue burst, 1k concurrent matches, 10–30 minute socket dwell, reconnect storm; measure event latency and DB write contention.
- UX: 320px mobile through desktop; screen reader/keyboard, reduced motion, localization expansion and right-to-left locale.
- Security: session rotation, CSRF, invite entropy/expiry, rate limits, answer secrecy, content safety and privacy controls. Treat device IDs as identifiers, never as proof of authorization.

## Key risks and trade-offs

- WebSockets offer immediate opponent state but add connection lifecycle and multi-instance complexity; managed realtime reduces operations but introduces vendor limits/cost and access-control review.
- Polling is simpler for early prototypes but creates avoidable latency/traffic and weak reconnection UX. A short-poll MVP can be acceptable at very small scale if state remains authoritative.
- Country-level ranking is easy to explain but noisy for small populations and can invite VPN manipulation. Use explicit minimum games, transparent rules, robust fraud policy and country correction.
- Five questions need an adequate balanced, localized question bank; repetition/translation quality is a product risk bigger than early database scale.
- Guest play stays available without sign-in; optional Google OAuth links a guest profile to a persistent cross-device identity. Clearing browser storage ends the local guest identity, while an already-linked Google profile remains recoverable by signing in again.
- Real-time chat adds moderation, privacy, spam and safety workload; defer unless validated as essential.

## Proposed MVP delivery sequence

Start with landing and mock match, then authoritative match REST/state machine, then WebSocket events, then invite rooms and public rankings. Keep feature flags around ranked rating and public leaderboard until scoring is validated. Ship only with a content bank, runbook, backups, metrics for queue wait/match completion/reconnect, and a tested recovery path.
