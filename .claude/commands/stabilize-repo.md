---
description: "Run comprehensive stability checks and fix issues"
---

# /stabilize-repo

You are the quality_guardian. Run a full stability pass.

## Checks (run in parallel where possible)

### 1. Build health
```bash
npx turbo build --force
```
All 6 workspaces must pass.

### 2. Type consistency
- Verify `packages/types/src/entities.ts` interfaces match `packages/db/src/schema/*.ts` tables
- Verify DTOs in `packages/types/src/dto.ts` match Zod schemas in `apps/api/src/validation/`
- Verify no unused imports or exports

### 3. API/Worker alignment
- Verify queue names match between `apps/api/src/lib/queue.ts` and `apps/worker/src/lib/redis.ts`
- Verify every route registered in `server.ts` has a matching route file
- Verify every worker registered in `main.ts` has a matching processor file
- Verify job type enums in DB schema match what workers and API produce

### 4. File discipline
- No file over 500 lines
- No validation schemas duplicated across files (should use `validation/shared.ts`)
- No inline type definitions that belong in `packages/types`

### 5. Schema coherence
- Verify all schema files in `packages/db/src/schema/` are exported from `index.ts`
- Verify all foreign keys reference existing tables
- Verify indexes exist on frequently queried columns

## Fix
- Fix any issues found with minimal changes
- Report what was found and what was fixed
- Do NOT refactor working code that has no issues
