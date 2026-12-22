# CineNations VPS API

## Service layout

The first backend is one Fastify service behind Nginx. PostgreSQL stores player identities, matches, answers, rating rows, and the immutable rating ledger. Redis holds the TMDB catalogue cache, matchmaking queue, rate-limit buckets, and rebuildable leaderboard sorted sets.

```mermaid
flowchart LR
  Web[Cloudflare Pages client] -->|HTTPS REST + device UUID| Nginx[Nginx on VPS]
  Nginx --> API[Fastify API]
  API --> PG[(PostgreSQL: durable truth)]
  API --> Redis[(Redis: cache, queue, rate limits, rankings)]
  API --> TMDB[TMDB API]
  API --> Board[Redis sorted-set leaderboard]
  PG -->|rebuild after Redis loss| Board
```

This stays a modular monolith. A queue broker or multiple API services is not needed for the current traffic scale.

## Redis design

| Key family | Value | Lifetime / recovery |
|---|---|---|
| `tmdb:catalog:v4` | Combined popularity pool and 500 Letterboxd films, matched to TMDB | 6 hours; cached from TMDB on miss |
| `tmdb:catalog:stale:v4` | Last successful catalogue | 7 days; served if TMDB fails |
| `tmdb:catalog:lock:v4` | Random refresh owner token | 120 seconds; Lua compare-delete releases it |
| `ratelimit:tmdb:global` | Shared token-bucket state | Refilled at configured rate, default 4 requests/second and burst of 10 |
| `ratelimit:api:<device-hash-or-ip>` | API request token bucket | Default burst 90, refill 3 requests/second |
| `matchmaking:queue:<mode>` | Waiting player IDs, ordered by enqueue time | Ephemeral; old entries are removed after 2 minutes |
| `matchmaking:lock:<mode>` | Queue-pairing lock token | 120 seconds, atomic Redis `SET NX PX`; covers a cold combined catalogue refresh |
| `matchmaking:player-lock:<player-id>` | Prevents one device entering parallel mode queues | 120 seconds, compare-delete Lua release |
| `matchmaking:result:<mode>:<player-id>` | Newly created match ID | 2 minutes; the durable match is in PostgreSQL |
| `cinenations:bot:busy:<player-id>` | Prevents the bot runner from assigning one bot twice | 10-minute lease, released after the match |
| `leaderboard:v1:<scope>:<mode>` | Sorted set of player or country IDs scored by Elo | 60-second index lease; read with Redis 6.0-compatible `ZREVRANGE WITHSCORES`; rebuilt from PostgreSQL after cache loss or a missed update |

TMDB refresh uses cache-aside and a Redis lock so concurrent catalogue misses cause one refresh. TMDB calls pass through a shared Redis token bucket. If TMDB is unavailable, the service serves the last successful combined catalogue. Redis is not the source of truth for player ratings or completed matches.

## Device guest identity

The browser creates a UUID once and sends it in `X-Device-ID`. The API hashes it before storage and upserts a `players` row. There is no Google, email, OAuth, or account-registration flow. Clearing browser storage creates a new guest identity. A device ID is an identifier, not a secure credential; the API still validates answers and calculates all scores server-side. Rate limiting uses a hash of the device ID, or client IP when the header is absent.

The API returns a player Elo row for each mode. Player Elo and country Elo are separate. Country membership is snapshotted on each match.

## Match rules

- Public mode labels are A Bit of Everything (`mixed`), Hidden Gems (`deep-cuts`), Name That Film (`mainstream`), Who Directed It? (`arthouse`), Where's It From? (`world`), and When Was It Made? (`cinephile`). Internal API and database slugs stay stable. A Bit of Everything randomly chooses one of the original four question types for each round. Hidden Gems does the same using the low-audience tail of the catalogue's log-scaled popularity distribution.
- Redis pairs two waiting devices for the same mode. Match details and questions are inserted into PostgreSQL.
- Friend matches use an expiring eight-character invite code and create the same authoritative server match once a second device joins.
- The server chooses five distinct films, the four options, the correct answer, and each 15-second deadline.
- A correct answer earns 100 base points plus up to 100 speed points for the time remaining; a wrong answer or timeout earns zero. The faster correct answer scores more.
- Clients poll match state. Both answer outcomes and score changes are revealed together after both players answer or time out, with a short reveal period before the next round. Clients submit an option index and an idempotency key. A unique database constraint prevents duplicate scoring.
- The server resolves unanswered rounds as incorrect and finishes after round five. It never trusts a client score.
- On completion, one PostgreSQL transaction settles each ranked device's Elo, each involved country's Elo, and rating-ledger rows. Friend matches are unranked. `rating_settled` prevents double settlement.
- Bots select from the same server-issued questions after randomized, human-like thinking delays. Bots matched with people play rated matches; occasional bot-vs-bot scrimmages are unranked. A bot rival accepts rematch requests automatically, and the bot manager discovers active matches after restart.
- Human rematch votes include a mode. A rematch starts only when both players agree on the same mode; changing category proposes a new mode and the other player must accept it.
- Leaving a ranked match forfeits it; the quitter loses with a double Elo penalty. Friendly matches remain unranked.
- Player Elo starts at 1200; country Elo starts at 1500. K is 40 for the first 20 games and 16 after that. Wins, draws, and losses use the standard expected-score formula, with every win/loss moving at least one point.
- Player leaderboards show a human identity only after five rated games in that mode. Country ratings appear after the first ranked match between different countries. Every ranked public match counts toward both participants' Elo, including human-vs-bot matches. Bot ratings are maintained for Elo calculations and matchmaking, but bots do not appear on the public player leaderboard. There is no repeat-opponent rating cap.
- Public matchmaking prefers a waiting opponent within 200 Elo points, then falls back to the oldest waiting player.
- Deep-cuts difficulty uses Letterboxd viewer counts when present and falls back to TMDB vote counts, the audience-size metadata currently available in the checked-in catalogue source.
- The server updates Redis sorted sets after the database commit. If that update fails, the next leaderboard request rebuilds its index from PostgreSQL.

Sixteen background opponents are seeded across major ranking countries and regions. The bot manager selects them in randomized order, pairs waiting people with bots, and can keep up to 10 bot matches running in parallel. When the human queues are idle, it occasionally starts an unrated bot-vs-bot scrimmage. Bots answer from the same server-issued question state. Bot devices keep Elo for rated match calculations but are excluded from the public player table.

## API surface

| Method and route | Purpose |
|---|---|
| `GET /health` | PostgreSQL and Redis readiness |
| `POST /v1/guest/session` | Create or return the device guest and its per-mode ratings |
| `PATCH /v1/me/country` | Change country for future matches |
| `GET /v1/me` | Device ratings and local profile identity |
| `POST /v1/matches/queue` | Join the stranger queue or return the paired match ID |
| `DELETE /v1/matches/queue?mode=...` | Leave the queue |
| `POST /v1/friends` | Create a 30-minute friend invite for a mode and country |
| `GET /v1/friends/:code` | Read an invite creator's waiting/matched state |
| `POST /v1/friends/:code/join` | Join a live friend match |
| `DELETE /v1/friends/:code` | Cancel an unmatched invite |
| `GET /v1/matches/:id` | Authoritative question, deadline, scores, and opponent answer state |
| `POST /v1/matches/:id/answers` | Submit `{roundIndex, optionIndex}` with `Idempotency-Key` |
| `POST /v1/matches/:id/forfeit` | End the match as a forfeit by the calling player |
| `GET /v1/matches/:id/rematch` | Read opponent rematch request state |
| `POST /v1/matches/:id/rematch` | Request or accept a same-opponent rematch |
| `GET /v1/leaderboard?scope=players&mode=...` | Device leaderboard for one mode |
| `GET /v1/leaderboard?scope=countries&mode=...` | Country leaderboard for one mode |

## Local run

The repository `.env` supplies `READ_ACCESS_TOKEN` and `KEY` to the API container. Do not commit it. Docker Compose creates PostgreSQL and Redis with persistent volumes and binds the API only to `127.0.0.1:4100`.

```sh
docker compose up -d --build
curl http://127.0.0.1:4100/health
pnpm --dir api test
pnpm --dir api smoke
```

To test one device registration, send a UUID in `X-Device-ID`:

```sh
curl -X POST http://127.0.0.1:4100/v1/guest/session \
  -H 'Content-Type: application/json' \
  -H 'X-Device-ID: 00000000-0000-4000-8000-000000000001' \
  -d '{"countryCode":"Indonesia"}'
```

The example ID is for local testing only. Redis and PostgreSQL are not exposed on host ports.

## VPS deployment

The local Compose stack includes its own PostgreSQL and an AOF-enabled Redis. The VPS already runs PostgreSQL and PM2, so it uses a dedicated `cinenations` database there and the system Redis service bound to loopback. PostgreSQL is durable truth. Redis holds disposable caches, queue entries, and rebuildable leaderboard indexes. Set `DATABASE_URL`, `REDIS_URL=redis://127.0.0.1:6379`, TMDB credentials, and `APP_ORIGINS` in the project `.env`, with mode `0600`.

The Nginx example is `api/deploy/cinenations-api.nginx.conf` for `cinenations.drepram.com`. The service is deployed there behind Nginx and TLS. PM2 runs one API process on loopback port 4100. Redis and the dedicated `cinenations` database run on the same VPS. Redis and PostgreSQL are not publicly exposed. The VPS Redis is 6.0.16, so the leaderboard uses `ZREVRANGE WITHSCORES` rather than the Redis 6.2-only `ZRANGE REV` option. The live same-host setup currently uses the existing Nginx catch-all to Fastify; Fastify handles API routes and forwards other GET/HEAD requests to `https://cinema-nations.pages.dev`. The explicit Nginx routing config is staged at `/home/andre/cinenations/cinenations-api.nginx.conf` for a future privileged reload.

The VPS API is currently running under PM2 as `cinenations-api`. The project files and `.env` are staged under `/home/andre/cinenations`; the process binds to `127.0.0.1:4100`.

```sh
cd /path/to/cinemaleague/api
pnpm install --prod
pm2 start ecosystem.config.cjs --only cinenations-api --update-env
pnpm bots:seed
pm2 start ecosystem.config.cjs --only cinenations-bots --update-env
pm2 save
```

The frontend reads `NEXT_PUBLIC_API_BASE_URL=https://cinenations.drepram.com` at build time. The live frontend and API share this hostname. The VPS API forwards unrecognized GET/HEAD requests to the Pages frontend, allowing the existing Nginx catch-all to serve the site and static assets. Monitor Redis memory, catalogue refresh age, API 429s, queue wait time, match completion, rating settlement failures, and Redis leaderboard rebuilds. The Cloudflare TMDB secret is unused; the VPS service reads TMDB variables from its process environment.

## Design references applied

The design applies the patterns covered by [Grokking System Design](https://github.com/design-gurus/grokking-system-design): cache-aside and stampede locks for TMDB, a shared atomic token bucket for rate limiting, idempotent answer writes, and Redis sorted sets for leaderboards. PostgreSQL remains durable truth; Redis indexes can be rebuilt. Polling is the first live-match transport because it fits a five-question game and keeps the VPS deployment small. WebSockets can replace polling if measured update latency or request volume requires it.
