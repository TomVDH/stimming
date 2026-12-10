---
# stimming-443k
title: 'Hosting: evaluate a dedicated host instead of GitHub Pages'
status: in-progress
type: task
priority: normal
created_at: 2026-12-10T21:43:54Z
updated_at: 2026-12-10T22:30:11Z
parent: stimming-kdl6
---

Tom, 2026-12-10: "I need to think about how this project can be ported to a dedicated host vs. GitHub pages."

The site is static: tools/assemble-site.mjs (stimming-80x7) writes _site/ with only the public routes, and .github/workflows/pages.yml builds and publishes it. Any static host can serve that output.

- [x] Options: managed static hosts (Netlify, Vercel, Cloudflare Pages) vs a VPS with CI deploy (rsync or a deploy action), vs staying on Pages
- [x] What must keep working: npm run build + the assembler, custom domain and HTTPS, the share cards and stills as plain files, no workbenches in prod, asset sizes and bandwidth (big bakes)
- [x] Deploy flow: push to main -> CI builds -> host; preview vs prod
- [x] A written recommendation with a migration plan and cost, for Tom to rule on

## Summary of Changes

Wrote docs/plans/hosting.md: the site is static (build + assemble-site.mjs produces _site/), so no port is needed. Recommendation: Cloudflare Pages for a friction-light move (free tier, previews, rollbacks, CDN); a ~EUR 5/month VPS only if we want server-side features such as model-written blog entries; staying on Pages remains legitimate since there is no concrete pain. Includes a five-step migration plan that keeps Pages as a rollback. Tom rules next.
