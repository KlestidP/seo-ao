# SEO AO — Autonomous Development Operating Manual

## Product

AI-powered SEO/GEO platform. Helps users create SEO projects, ingest site data, cluster keywords, generate content briefs, audit pages, and prioritize recommendations.

Production-oriented SaaS. Every change must serve the product.

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 15 / App Router / TypeScript / Tailwind |
| Backend API | Fastify 5 / TypeScript / Zod |
| Database | PostgreSQL / Drizzle ORM |
| Worker/Jobs | BullMQ + Redis |
| AI | OpenAI gpt-4o-mini (dev fallback available) |
| Monorepo | Turborepo / npm workspaces |

## Repository Structure

```
apps/
  api/          Fastify API (routes, services, validation)
  web/          Next.js frontend (dashboard, components)
  worker/       BullMQ processors (sitemap, cluster, brief, audit)
packages/
  types/        Shared TypeScript interfaces, DTOs, enums
  db/           Drizzle schema, migrations, client
  prompts/      AI prompt templates
scripts/        Dev tools (seed, etc.)
docs/           Workflow and architecture docs
.claude/
  commands/     Swarm skill definitions (slash commands)
```

## Swarm Roles (8 total)

| Role | Owns | Does NOT Touch |
|------|------|----------------|
| **queen_orchestrator** | Task decomposition, workflow enforcement | Implementation code |
| **system_architect** | Plans, acceptance criteria, cross-boundary design | Implementation code |
| **frontend_builder** | `apps/web/`, UI components | API internals, DB schema, worker |
| **backend_builder** | `apps/api/`, `packages/db/`, `packages/types/` | Frontend, worker internals |
| **worker_builder** | `apps/worker/`, `packages/prompts/` | Frontend, core API routes |
| **data_metrics_builder** | Metrics, scoring, analytics | Unrelated features |
| **quality_guardian** | Build validation, type checks, alignment | Feature implementation |
| **product_auditor** | User flow verification, regression checks | Code implementation |

See `docs/swarm-workflow.md` for the full workflow, phases, and hooks.

## Skills (Slash Commands)

| Command | Purpose |
|---------|---------|
| `/ship-feature` | Full feature lifecycle |
| `/fix-broken-build` | Diagnose and fix builds |
| `/add-metric` | Add tracking metrics |
| `/tune-recommendations` | Adjust scoring rules |
| `/add-worker-job` | Add background job types |
| `/audit-user-flow` | Trace user flows |
| `/stabilize-repo` | Comprehensive stability pass |
| `/prepare-demo` | Demo readiness check |

## Engineering Rules

### Code Quality
- TypeScript strict mode everywhere
- Zod validation at all system boundaries
- No `any` types
- Keep files under 500 lines
- One responsibility per file
- Named exports only

### Architecture
- Shared types in `packages/types` — never duplicate
- DB schema in `packages/db` — API and worker both import from here
- API routes are thin — logic lives in service files
- Frontend calls API only — never imports backend internals
- Worker jobs are idempotent where possible
- Validation schemas share `projectIdParamSchema` from `validation/shared.ts`

### What NOT To Do
- No giant rewrites — work incrementally
- No duplicated logic across apps
- No unrelated changes in a task
- No premature abstractions
- No files in root (except config)
- No mock data pretending to be features

### Security
- Never hardcode API keys, secrets, or credentials
- Never commit .env files
- Validate all user input at API boundaries

## Build & Validate

```bash
npm run build          # Turbo build all packages
npm run dev:api        # API on :3001
npm run dev:web        # Frontend on :3000
npm run dev:worker     # Background jobs
npm run db:push        # Push schema to database
npm run db:seed        # Seed dev user
```

Completion criteria for any task:
1. `npx turbo build --force` passes (0 errors)
2. No file exceeds 500 lines
3. Shared types are in `packages/types`
4. Acceptance criteria from plan are met
5. Affected user flows verified

## Database Schema (13 tables)

`users`, `projects`, `competitors`, `pages`, `sitemap_imports`, `job_runs`, `keywords`, `keyword_clusters`, `content_briefs`, `audit_runs`, `audit_issues`, `recommendations`

Schema files: `packages/db/src/schema/`

## API Routes (9 modules)

| Prefix | Module |
|--------|--------|
| `/api/projects` | Project CRUD + DELETE |
| `/api/projects/:projectId/sitemaps` | Sitemap import |
| `/api/projects/:projectId/pages` | Page listing |
| `/api/projects/:projectId/keywords` | Keyword import |
| `/api/projects/:projectId/clusters` | Clustering |
| `/api/projects/:projectId/briefs` | Brief generation |
| `/api/projects/:projectId/audits` | Audit runs + issues |
| `/api/projects/:projectId/recommendations` | Recommendations + status |
| `/api/projects/:projectId/metrics` | Health score + SEO/GEO metrics |

## Worker Queues (5 processors)

| Queue | Processor | Concurrency |
|-------|-----------|-------------|
| `sitemap-import` | `processors/sitemap.ts` | 3 |
| `keyword-clustering` | `processors/cluster.ts` | 2 |
| `brief-generation` | `processors/brief.ts` | 2 |
| `audit-run` | `processors/audit.ts` | 1 |
| `page-crawl` | `processors/crawl.ts` | 2 |

Queue constants must match between `apps/api/src/lib/queue.ts` and `apps/worker/src/lib/redis.ts`.
