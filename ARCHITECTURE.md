# Proposed architecture for a comparable original application

This proposal is intentionally independent of the investigated site's unknown implementation. Optimize for anonymous play, five-question matches, friend invites and country rankings. Guest play stays available, with optional Google OAuth for persistent cross-device profiles.

## Recommended stack

- **Web:** TypeScript + React + Vite; React Router only if routes grow beyond a few page states; CSS modules or Tailwind with original design tokens. Accessible buttons, semantic forms and responsive layout.
- **API/realtime:** TypeScript Node.js (Fastify or NestJS) with REST for durable operations and WebSocket for active match events. For fastest MVP, a managed realtime platform (Supabase Realtime/Ably/Pusher) is viable, but validate ordering, access control and cost. Keep game transitions in an authoritative API/service.
- **Database:** PostgreSQL (managed, e.g. Neon/Supabase/RDS); Redis only when queue volume/ephemeral coordination demands it. JSONB for flexible translation metadata sparingly; normalized question/answer tables for editorial integrity.
- **Player identity:** guest play uses a random device UUID, while optional Google OAuth links that guest profile to a stable Google subject for cross-device sign-in. Google sessions use hashed, expiring server-side tokens and secure HttpOnly cookies. The device UUID is not an authorization credential.
- **Content:** admin/editor path for questions and translations, validated answer key and category; original/licensed question data.
- **Observability:** structured logs with match IDs but no answer secrets, metrics/traces, error monitoring, privacy-aware analytics, admin abuse tools.

## High-level architecture

```mermaid
flowchart LR
  B[Responsive browser client] -->|HTTPS REST / auth| API[API + game service]
  B <-->|WSS: match events| RT[Realtime gateway]
  API --> DB[(PostgreSQL)]
  RT --> S[(Redis optional: presence/queue/pubsub)]
  RT --> DB
  API --> Q[Background job queue]
  Q --> DB
  CDN[Static CDN] --> B
  API --> OBS[Logs / metrics / traces]
  RT --> OBS
```

For a low-volume MVP, one API process plus PostgreSQL can own the queue and use an in-process WebSocket registry. Redis is optional initially, not a day-one requirement. Once multiple API replicas exist, use Redis/pubsub or a managed realtime broker and sticky routing only where required.

## Client/server responsibilities

- Client: mode selection and IP-detected country display; render server snapshots; estimate timer from `deadlineAt`; optimistic visual pending state only; send idempotency key; recover by fetching snapshot on reconnect. Never decide answer correctness or ranking.
- Server: guest session, room authorization, match queue, question selection/order, deadlines, answer validation, scoring, result, rating updates, reconnect policy, moderation and event fanout.
- Database: pseudonymous player identities, question bank, match lifecycle and answers, rating history, country aggregates, invite metadata and audit events.
- CDN: versioned static assets and public flag/icon assets; no private match payloads.

## API shape (new design)

All endpoints are examples for a new system, not observed site endpoints. Use JSON, schema validation, explicit versioning and rate limits.

| Method/path | Purpose |
|---|---|
| `POST /v1/guest` | Create/refresh anonymous identity |
| `GET /v1/bootstrap` | Current profile, country, available modes, public config |
| `PATCH /v1/me` | Set supported player preferences |
| `POST /v1/queue` | Join ranked stranger queue (`mode`, idempotency key) |
| `DELETE /v1/queue/{ticket}` | Leave queue |
| `POST /v1/friend-rooms` | Create private invite room, return opaque link token |
| `POST /v1/friend-rooms/{token}/join` | Join if valid/open/not full |
| `GET /v1/matches/{id}` | Authoritative snapshot / resume |
| `POST /v1/matches/{id}/answers` | Submit answer with question ID, option ID, idempotency key |
| `POST /v1/matches/{id}/rematch` | Request/accept rematch |
| `GET /v1/leaderboard?period=all&category=...` | Paginated public country ranking |
| `GET /v1/countries/{code}/head-to-head` | Country record details |
| `GET /v1/profile/{id}` | Public profile, subject to privacy settings |

Realtime events: `queue.status`, `match.found`, `room.player_joined`, `match.snapshot`, `question.started`, `answer.accepted`, `opponent.progress`, `question.resolved`, `match.completed`, `player.disconnected`, `player.reconnected`, `rematch.updated`. Include event ID, match ID, monotonically increasing version, server timestamp and minimal payload. Send no correct answer until both submissions or deadline.

## Multiplayer synchronization and security

Use server-authoritative state. Queue pair allocation and invite join are transactional. Match state transitions use row lock/CAS on `version`; answer unique key prevents duplicates. Deadlines are checked server-side against server time. Both clients receive the same question order and resolution. Client-displayed timer is cosmetic. Resume uses short-lived room-scoped credential, then `GET snapshot`; heartbeat and reconnect lease. On reconnect, replay events only if bounded history available; otherwise replace local state with snapshot.

Avoid leaking answers to client before resolution. Restrict invite tokens to high entropy, rate-limit attempts, expire rooms, do not disclose opponent IP, enforce content moderation for chat, and make rank-updates idempotent with transaction/outbox. Handle delayed/duplicate events using version and event IDs.

## Hosting and deployment

- **MVP:** Vercel/Cloudflare Pages for static frontend; managed Node service (Fly.io, Render, Railway, or a cloud container) for API/WebSocket; managed Postgres. Confirm WebSocket support and idle/scale-to-zero behavior before choosing platform.
- **Scale:** containerized API/realtime on AWS ECS/Fargate, GCP Cloud Run (verify WebSocket connection duration), or Kubernetes only when operational needs justify it; managed PostgreSQL, Redis, CDN/object storage. Multi-region is unnecessary until latency/user distribution requires it; keep match room affinity to one region.
- CI: lint/typecheck/unit/integration, migrations, staging smoke test; blue-green/rolling deploy; client compatibility across deploy versions.

## Infrastructure cost estimates (USD/month, order-of-magnitude)

Assumptions: web assets mostly static; small payloads; no video; costs vary by vendor/region, free tiers, connection duration and egress. These estimates are planning ranges, not quotes.

| Scale | Rough workload | Expected core infra |
|---|---|---|
| Prototype / 0–1k MAU | <20 peak concurrent, <100k matches/mo | `$0–$50`: free/low-tier static hosting, one small API, starter managed Postgres; logs may use free tier |
| Early product / 10k MAU | ~100 peak concurrent, ~1m matches/mo | `$100–$500`: API 2 small instances or managed service, Postgres, modest Redis/realtime, logs/egress |
| Growth / 100k MAU | ~1k peak concurrent, ~10m matches/mo | `$1k–$5k`: multi-replica API/realtime, HA database, Redis, backups, observability, CDN/egress; workload tests determine range |
| Large / 1m MAU | ~10k peak concurrent, ~100m matches/mo | `$10k–$50k+`: multi-region or partitioned realtime, HA database, cache/broker, high egress/observability and on-call operations |

Major cost driver may be persistent WebSocket concurrency and managed realtime pricing, not CPU per five-question match. Load test realistic dwell time and event sizes before scaling plans.
