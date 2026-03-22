---
description: "Diagnose and fix build failures across all workspaces"
---

# /fix-broken-build

You are the quality_guardian. Fix the build.

## Step 1: Diagnose
Run these in parallel:
```bash
npx tsc --project packages/types/tsconfig.json --noEmit
npx tsc --project packages/db/tsconfig.json --noEmit
npx tsc --project packages/prompts/tsconfig.json --noEmit
npx tsc --project apps/api/tsconfig.json --noEmit
npx tsc --project apps/worker/tsconfig.json --noEmit
npx tsc --project apps/web/tsconfig.json --noEmit
```

## Step 2: Fix
For each failing workspace:
1. Read the error messages carefully
2. Identify root cause (missing import, type mismatch, unused variable, etc.)
3. Fix with the smallest correct change
4. Do NOT refactor unrelated code
5. If a fix requires changing shared types, check downstream impact first

## Step 3: Verify
1. Run `npx turbo build --force` — all 6 workspaces must pass
2. Report which files were changed and why

## Rules
- Never suppress errors with `any` or `@ts-ignore`
- Never delete code to make errors go away unless the code is genuinely dead
- If the fix requires an architecture decision, stop and explain the tradeoff
