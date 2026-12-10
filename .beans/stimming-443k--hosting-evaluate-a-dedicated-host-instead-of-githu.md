---
# stimming-443k
title: 'Hosting: evaluate a dedicated host instead of GitHub Pages'
status: in-progress
type: task
priority: normal
created_at: 2026-12-10T21:43:54Z
updated_at: 2026-12-10T22:28:21Z
parent: stimming-kdl6
---

Tom, 2026-12-10: "I need to think about how this project can be ported to a dedicated host vs. GitHub pages."

The site is static: tools/assemble-site.mjs (stimming-80x7) writes _site/ with only the public routes, and .github/workflows/pages.yml builds and publishes it. Any static host can serve that output.

- [ ] Options: managed static hosts (Netlify, Vercel, Cloudflare Pages) vs a VPS with CI deploy (rsync or a deploy action), vs staying on Pages
- [ ] What must keep working: npm run build + the assembler, custom domain and HTTPS, the share cards and stills as plain files, no workbenches in prod, asset sizes and bandwidth (big bakes)
- [ ] Deploy flow: push to main -> CI builds -> host; preview vs prod
- [ ] A written recommendation with a migration plan and cost, for Tom to rule on
