# Hosting: a dedicated host instead of GitHub Pages

Status: evaluation for Tom · Bean: `stimming-443k` · 2026-12-10.

The site is static. `npm run build` compiles the TypeScript, `tools/assemble-site.mjs`
(stimming-80x7) writes `_site/` with only the public routes, and
`.github/workflows/pages.yml` publishes it. **Any static host can serve that output.**
The choice is about deploy flow, domain, cost and whether we ever want server-side code —
not about porting the app.

## Options

### 1. Stay on GitHub Pages

- Free, zero ops, already working, custom domain + HTTPS supported.
- Limits that could bite later: no server-side logic, one site per repo (no real PR
  previews), soft 1 GB site and 100 GB/month bandwidth caps, little cache control.
- Our `_site` is ~17 MB minified, so size and bandwidth are non-issues today.

### 2. Managed static hosts — Cloudflare Pages, Netlify, Vercel

- Same output, free tiers, **PR deploy previews**, instant rollbacks, global CDN,
  automatic HTTPS, custom domains.
- Build: `npm ci && npm run build && node tools/assemble-site.mjs`, publish `_site/`.
- Cloudflare Pages stands out: unlimited bandwidth, generous free builds, and it fits a
  later move to Cloudflare Workers if we ever want server-side code. Netlify/Vercel are
  equivalent alternates with slightly tighter free limits.
- No new application code needed; the existing build+assemble step is the whole contract.

### 3. A VPS (Hetzner-class, ~€5/month)

- Full control: any server-side code (a model writing blog entries server-side, private
  endpoints, dynamic APIs), custom caching, any runtime.
- Costs real ops: OS updates, TLS (Caddy or nginx+certbot), monitoring, backups.
- Deploy: CI builds `_site/`, then `rsync -az --delete _site/ host:/var/www/stimming/`
  over SSH. Caddy terminates HTTPS.

## Recommendation

- **If the pain is just "better hosting than Pages"**: go **Cloudflare Pages**. It is the
  smallest migration with real gains (previews, rollbacks, CDN), and the free tier covers
  us. Keep the Pages workflow as a fallback during the switch.
- **If the deeper goal is dynamic features** (model-written blog entries, APIs): a small
  VPS is the honest answer — but don't take one on for a static site alone.
- **If there is no concrete pain**: staying on Pages is a legitimate choice; it is free
  and working. Revisit when a requirement appears.

## Migration plan (Cloudflare Pages, if Tom picks it)

1. Create the Pages project, connect the repo. Build command
   `npm ci && npm run build && node tools/assemble-site.mjs`; output `_site/`.
2. Every push to `main` deploys to production; PRs get preview URLs automatically.
3. Verify the public routes against the Pages deployment (menu, a toy, a share card, a still).
4. Point the domain when happy; keep the GitHub Pages workflow as a rollback for a month.
5. Only then retire the Pages workflow.

No application changes are required for options 1–2. A VPS (option 3) wants a small
`Caddyfile` and the rsync deploy step, plus a decision about backups.
