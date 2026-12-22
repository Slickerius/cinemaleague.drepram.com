# Conceptual data model

The following is a proposed schema for an independently built product. It is not a claim about Smartest Country's database.

## Entities

| Entity | Important fields | Relationships / rules |
|---|---|---|
| `PlayerIdentity` | `id`, `device_id_hash`, `country_code`, `created_at`, `last_seen_at` | Pseudonymous guest identity. Hash the browser's device ID before storing it server-side. It is not an authentication credential. |
| `GoogleIdentity` | Google subject ID, player ID, verified email, optional display name/avatar | A verified Google identity links to one persistent player; email is not used as the identity key. |
| `AuthSession` | hashed random token, player ID, expiry, created/last-seen timestamps | Secure HttpOnly session cookie resolves the same profile across devices; raw session tokens are not stored. |
| `Country` | `code`, names by locale, region type, flag asset key, enabled | Referenced by player and rating rows; country is derived from the IP country header and snapshotted per match. |
| `Film` | `id`, `tmdb_id`, title, original title, release year, original language, director, production countries, vote count, curated flag | One TMDB movie can appear in each of the four Cinema League trivia modes |
| `FilmBackdrop` | `id`, `film_id`, TMDB file path, image language, aspect ratio, selected flag | Select a landscape image with `iso_639_1 = null`; retain TMDB attribution and source metadata |
| `Question` | `id`, `film_id`, `category_id`, status, difficulty, prompt, source, version | Question type selects film, director, production country, or decade. Has 2+ answer options and one correct option. |
| `Category` | `id`, `slug`, localized label, active flag | Name That Film, Who Directed It?, Where's It From?, and When Was It Made? Each mode draws from the balanced 300-film core plus the 500 mapped Letterboxd films, deduplicated by TMDB ID. |
| `AnswerOption` | `id`, `question_id`, ordinal, localized text/asset, `is_correct` | Correct answer accessible only to server before resolution |
| `Match` | `id`, `mode` (`ranked`/`friend`), `status`, category, `created_at`, `started_at`, `completed_at`, `version`, `round_count`, `region` | Has 2 players, 5 rounds target; friend mode is always unranked by policy |
| `MatchPlayer` | `match_id`, `player_id`, slot, country snapshot, score, rating_before/after, connected state, joined/left timestamps, outcome | Unique `(match_id, player_id)` and slot; store country snapshot so later preferences don't rewrite history |
| `Round` | `id`, `match_id`, sequence, `question_id`, `state`, `started_at`, `deadline_at`, `resolved_at`, correct option | Unique `(match_id, sequence)`; server owns ordering/deadline |
| `AnswerSubmission` | `id`, `round_id`, `player_id`, option, submitted_at, correctness, points, idempotency key | Unique `(round_id, player_id)` and unique idempotency key; late attempts are rejected/recorded separately |
| `CountryRating` | `country_code`, `category_id?`, rating, games, wins, draws, losses, updated_at, version | Current aggregate; unique country + category scope |
| `RatingLedger` | `id`, match_id, country, rating_before, delta, rating_after, reason, created_at | One idempotent ranked update per match/country; immutable audit trail |
| `FriendRoom` | `id`, token_hash, creator_player_id, status, expires_at, match_id?, created_at | Token stored as hash; at most two active participants; no public listing |
| `GameEvent` | `id`, match_id, sequence, event_type, payload, created_at | Minimal event log/outbox for recovery and delivery; redact secrets |
| `DailyAggregate` (optional) | date, country, category, games, wins, points | Only if product adds daily leaderboard/challenges; no daily-reset feature was confirmed in investigated site |

## State transitions

```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> matched: atomic pair
  queued --> cancelled: user cancels
  queued --> expired: queue policy
  matched --> active: initialize five rounds
  active --> reconnect_grace: player transport lost
  reconnect_grace --> active: authenticated resume
  reconnect_grace --> completed: lease expires / policy
  active --> completed: all rounds resolved
  matched --> abandoned: startup failure/room timeout
  completed --> rematch_pending: request
  rematch_pending --> active: both accept, new match ID
  rematch_pending --> completed: decline/expiry
```

## Data movement

1. Browser establishes guest identity; API resolves or creates `PlayerIdentity` and assigns country from the IP location header.
2. Stranger queue pairs two eligible identities. Friend room uses hashed invite token, expiry and two-seat lock.
3. Match service selects eligible questions and persists `Match`, `MatchPlayer`, and five `Round` records before event publication.
4. Round event includes prompt/options and deadline. Each answer insert is validated against current version/state/deadline and uniqueness constraint.
5. After both answers or timeout, server computes correctness/points and stores resolution; event broadcast advances both clients.
6. Completion transaction writes outcome and (ranked only) country ledger/aggregate changes. An outbox worker ensures notification delivery and avoids duplicate rating updates.
7. Leaderboard reads aggregate tables, cached briefly; country detail can query head-to-head match aggregates.

## Indexes and constraints

- `Match(status, created_at)` for active cleanup; `MatchPlayer(player_id, joined_at desc)` for history.
- `Round(match_id, sequence)` unique; index active deadlines for scheduler.
- `AnswerSubmission(round_id, player_id)` unique; idempotency unique per player/session scope.
- `CountryRating(country_code, category_id)` unique; leaderboard index `(category_id, rating desc)`.
- `FriendRoom(token_hash)` unique; expiry/status index for cleanup.
- `RatingLedger(match_id, country_code)` unique to prevent duplicate settlement.
- Retain privacy-aware audit and deletion procedures; account erasure must pseudonymize/aggregate historical match data according to policy.
