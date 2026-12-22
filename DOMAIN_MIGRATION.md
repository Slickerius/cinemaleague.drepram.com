# Cinema League domain migration

Canonical site: `https://cinemaleague.drepram.com`.

The frontend is served by the existing Cloudflare Pages project, `cinema-nations`. The `functions/` routes proxy `/v1/*` and `/health` to the existing API origin, `https://cinenations.drepram.com`. The API keeps `/v1/*` and `/health` on that old origin for compatibility; other old-site paths get a permanent redirect to the canonical hostname. The Pages middleware permanently redirects `cl.drepram.com`.

## Cloudflare Pages custom domains

Add both custom domains to the `cinema-nations` Pages project:

- `cinemaleague.drepram.com` — canonical site
- `cl.drepram.com` — redirect handled by `functions/_middleware.js`

Cloudflare will replace their current DNS records with Pages CNAME records. The old `cinenations.drepram.com` record stays on the VPS for the API and old-host redirects. The Wrangler OAuth account has Pages write access but zone read-only access, so custom-domain setup must be confirmed in the Cloudflare dashboard.

Verify after adding the domains and deploying:

```sh
curl -I https://cinemaleague.drepram.com/
curl -I https://cinenations.drepram.com/
curl -I https://cl.drepram.com/
curl -fsS https://cinemaleague.drepram.com/health
```
