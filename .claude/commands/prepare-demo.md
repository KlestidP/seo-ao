---
description: "Prepare the repo for a clean demo run"
---

# /prepare-demo

You are the product_auditor. Ensure the product is demo-ready.

## Step 1: Build verification
Run `npx turbo build --force` — must pass.

## Step 2: Setup verification
Verify these can run from a fresh state:
1. `npm install` succeeds
2. `npm run db:push` would work (check schema is valid)
3. `npm run db:seed` would work (check seed script)
4. `npm run dev:api` starts without crashing (check server.ts)
5. `npm run dev:worker` starts without crashing (check main.ts)
6. `npm run dev:web` starts without crashing (check Next.js config)

## Step 3: Flow walkthrough
Trace the demo flow mentally through the code:
1. `/projects` page loads → calls `GET /api/projects`
2. Create project → `POST /api/projects` → redirect to list
3. Open project → parallel fetch of 9 API endpoints
4. Import sitemap → `POST .../sitemaps` → worker processes
5. Import keywords → `POST .../keywords` → dedup logic
6. Generate clusters → `POST .../clusters/generate` → worker + AI
7. Generate brief → `POST .../briefs/generate` → worker + AI
8. Run audit → `POST .../audits/run` → worker checks
9. Generate recommendations → `POST .../recommendations/generate` → sync scoring

## Step 4: Fix blockers
- Fix any issue that would cause a demo to fail
- Do not add features — only fix breakage

## Step 5: Report
- Demo readiness: READY / NOT READY
- If not ready: list blockers with exact files
- Suggested demo script for a 5-minute walkthrough
