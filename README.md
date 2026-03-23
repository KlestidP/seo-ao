# SEO AO

AI-powered SEO platform for site analysis, keyword clustering, content brief generation, and technical auditing.

## Prerequisites

- **Node.js** >= 20
- **PostgreSQL** >= 14
- **Redis** >= 6 (for background job processing)
- **npm** >= 10

## Quick Start

```bash
# 1. Clone and install
git clone <repo-url> && cd seo-ao
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env with your PostgreSQL and Redis connection details

# 3. Create the database
createdb seo_ao  # or via psql: CREATE DATABASE seo_ao;

# 4. Push schema to database
npm run db:push

# 5. Seed development user
npm run db:seed

# 6. Start all services (3 terminals)
npm run dev:api      # API server on :3001
npm run dev:worker   # Background job processor
npm run dev:web      # Frontend on :3000

# 7. Open http://localhost:3000
```

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `REDIS_URL` | No | `redis://localhost:6379` | Redis connection for BullMQ |
| `PORT` | No | `3001` | API server port |
| `NEXT_PUBLIC_API_URL` | No | `http://localhost:3001` | API URL for frontend |
| `OPENAI_API_KEY` | No | — | OpenAI key for AI features (dev fallback works without it) |

## Project Structure

```
apps/
  api/          Fastify API server
  web/          Next.js frontend
  worker/       BullMQ background job processor
packages/
  types/        Shared TypeScript interfaces and DTOs
  db/           Drizzle ORM schema and database client
  prompts/      AI prompt templates
scripts/
  seed-dev-user.ts   Dev user seed script
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev:api` | Start API in dev mode |
| `npm run dev:web` | Start frontend in dev mode |
| `npm run dev:worker` | Start worker in dev mode |
| `npm run build` | Build all packages |
| `npm run db:push` | Push schema to database (dev) |
| `npm run db:generate` | Generate migration files |
| `npm run db:migrate` | Run migrations |
| `npm run db:studio` | Open Drizzle Studio |
| `npm run db:seed` | Seed development user |

## MVP Demo Flow

1. Open `http://localhost:3000`
2. **Create a project** — enter name, domain, country
3. **Import a sitemap** — paste a sitemap.xml URL
4. **View discovered pages** — pages appear after worker processes the sitemap
5. **Import keywords** — enter target keywords (one per line)
6. **Generate clusters** — AI groups keywords into topic clusters
7. **Generate briefs** — create content briefs from clusters
8. **Run audit** — check project for SEO issues
9. **Generate recommendations** — get prioritized action items

## Deployment

### Frontend (Vercel)
```bash
# Framework: Next.js
# Root directory: apps/web
# Build command: cd ../.. && npx turbo build --filter=@seo-ao/web
# Output directory: apps/web/.next
# Environment variables: NEXT_PUBLIC_API_URL, NEXT_PUBLIC_SUPABASE_URL
```

### API (Railway / Render)
```bash
# Build: npm run build
# Start: node apps/api/dist/server.js
# Environment variables: DATABASE_URL, REDIS_URL, PORT, SUPABASE_SERVICE_ROLE_KEY, OPENAI_API_KEY
```

### Worker (Railway / Render)
```bash
# Build: npm run build
# Start: node apps/worker/dist/main.js
# Environment variables: DATABASE_URL, REDIS_URL, OPENAI_API_KEY
```

### Required Services
- **Supabase** — PostgreSQL database + Auth
- **Upstash** — Redis for BullMQ job queues
- **OpenAI** — AI-powered clustering and brief generation (optional)

## CI/CD

GitHub Actions runs on every push to main:
- Builds all 6 workspaces
- Runs API tests (14)
- Runs Worker tests (37)

Configure `DATABASE_URL` and `REDIS_URL` as GitHub Secrets.

## Auth

Uses Supabase Auth. In dev mode (no `SUPABASE_SERVICE_ROLE_KEY`), all requests use a hardcoded dev user. In production, requests require a Bearer token from Supabase Auth.

## Tech Stack

- **Frontend**: Next.js 15, React 19, Tailwind CSS, TypeScript
- **API**: Fastify 5, Zod validation, Supabase Auth, TypeScript
- **Database**: PostgreSQL (Supabase), Drizzle ORM
- **Worker**: BullMQ, Redis (Upstash)
- **AI**: OpenAI gpt-4o-mini (optional, dev fallback available)
- **Monorepo**: Turborepo, npm workspaces
- **CI**: GitHub Actions
