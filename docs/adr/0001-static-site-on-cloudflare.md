# 0001. A static site, hosted on Cloudflare

Accepted, 2026-12-20.

**Context.** The site has no login, database or API (the chatbot's API route was removed). Two people push to the repo.
Vercel's free plan only deploys commits written by the account owner when the repo is private, and the domain is already
on Cloudflare.

**Decision.** `npm run build` writes plain files to `out/` (`output: "export"`). Cloudflare builds and serves them on every
push to V1 (`wrangler.jsonc`). Security headers are in `public/_headers`.

**Consequences.**
- No API routes, server actions, or `cacheComponents` / `partialPrefetching` (Next.js refuses them with a static export).
- `next/image` doesn't resize: images are prepared by hand: WebP, about 2000 px wide and under 150 KB.
- On Windows, a local build logs 404s for `__next.….txt` files: a Next.js file naming bug. The Linux build is fine.
- Change it if the site needs a real server feature. A contact form alone can use a small form service.
