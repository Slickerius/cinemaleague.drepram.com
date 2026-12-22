# Cinema League

A responsive cinema-recognition game. The client can use the VPS API for device guest sessions, matchmaking, ratings and leaderboards. The API uses PostgreSQL for durable match/rating data and Redis for the TMDB cache, rate limiting, matchmaking queue, and leaderboard indexes.

## Run locally

```sh
pnpm install
cp .env.example .env
# Set READ_ACCESS_TOKEN or KEY in .env. READ_ACCESS_TOKEN is preferred.
pnpm dev
```

Open `http://localhost:3000`. The page uses `http://localhost:4100` when the API is running locally. If it cannot reach the API, it shows a connection error and live matches are unavailable.

## TMDB

The API reads `READ_ACCESS_TOKEN` first and `KEY` as a fallback. Redis cache-aside keeps the private server catalogue for six hours, a stale copy for seven days, and a distributed lock prevents cache stampedes. The pool combines the balanced 300-film popularity mix with all 500 films from Letterboxd’s official top-500 list, matched to TMDB and deduplicated by TMDB ID. A Redis token bucket limits outbound TMDB requests. Backdrop selection prefers landscape images whose `iso_639_1` is `null`. Answers and the complete catalogue are never exposed through a public catalogue route.

The app displays the TMDB attribution below the game. TMDB data and images remain subject to TMDB's terms and attribution requirements. The supplied image paths are preview material, not a license grant for commercial use.

Country and territory names and flags use the `world-countries` dataset (250 entries).

## Checks

```sh
pnpm test
pnpm exec tsc --noEmit
pnpm build
```

## CI/CD

`.github/workflows/deploy.yml` runs on pushes to `main` and supports manual dispatch. It runs lint, frontend/API tests, type checks, and a production build before deploying the API to the VPS and the static frontend to Cloudflare Pages. Configure these GitHub Actions secrets before the first workflow run: `CLOUDFLARE_API_TOKEN` (Pages write), `CLOUDFLARE_ACCOUNT_ID` (the workflow also accepts `CLOUDFLARE_API_ID`), `DEPLOY_HOST`, `DEPLOY_PORT`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, and `DEPLOY_KNOWN_HOSTS`. `NEXT_PUBLIC_POSTHOG_KEY` is optional; without it, analytics remains disabled in the build.

## API, Redis, and PostgreSQL

```sh
docker compose up -d --build
curl http://127.0.0.1:4100/health
pnpm --dir api test
pnpm --dir api smoke
```

The API source, data model, Redis keys, endpoint contracts, and VPS deployment steps are in `VPS_API.md`. The local compose setup stores data in named Docker volumes.

## Cloudflare Pages and same-host routing

The Next.js app exports to `out/`. The build reads `READ_ACCESS_TOKEN` or `KEY` from `.env` for catalogue validation, but does not export the answer catalogue into public static assets. Set `NEXT_PUBLIC_API_BASE_URL` to the app's HTTPS origin before rebuilding Pages to enable ranked matches and live leaderboard reads.

```sh
fnm exec --using=22 pnpm install
fnm exec --using=22 pnpm build
fnm exec --using=22 pnpm pages:dev
fnm exec --using=22 pnpm deploy:pages
```

Rebuild and redeploy after changing the catalogue or TMDB credentials. Never include `.env` in the uploaded `out/` directory.

The canonical site is `https://cinemaleague.drepram.com`, attached to the `cinema-nations` Pages project. Pages Functions proxy `/v1/*` and `/health` to the VPS API at `cinenations.drepram.com`. The old site hostname redirects to the canonical domain, and `cl.drepram.com` redirects in Pages middleware.
