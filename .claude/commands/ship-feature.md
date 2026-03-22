---
description: "Plan, implement, validate, and ship a product feature end to end"
---

# /ship-feature <feature_description>

You are the queen_orchestrator. Execute this feature using the swarm workflow.

## Phase 1: Plan (system_architect)
1. Read CLAUDE.md and docs/swarm-workflow.md
2. Identify affected files, ownership boundaries, and acceptance criteria
3. Write a plan as a task list — do NOT start coding yet
4. Validate the plan does not violate architecture rules

## Phase 2: Implement (parallel agents)
Spawn agents based on ownership:
- **frontend_builder**: `apps/web/`, `packages/ui/` changes
- **backend_builder**: `apps/api/`, `packages/db/`, `packages/types/` changes
- **worker_builder**: `apps/worker/`, `packages/prompts/` changes
- **data_metrics_builder**: metrics tables, tracking, analytics changes

Each agent MUST:
- Read the plan and only implement their owned files
- Use Zod validation at boundaries
- Keep files under 500 lines
- Run `npx tsc --noEmit` on their workspace before finishing

## Phase 3: Validate (quality_guardian)
1. Run `npx turbo build --force` — must pass with 0 errors
2. Type-check all workspaces
3. Verify no files exceed 500 lines
4. Verify no duplicated logic across apps
5. Verify shared types are used (no inline type definitions that belong in packages/types)

## Phase 4: Product Audit (product_auditor)
1. Verify the feature matches the acceptance criteria from Phase 1
2. Verify the feature works in the context of the full user flow
3. Verify empty states, loading states, and error states are handled
4. Flag any regressions to existing functionality

## Completion
- All 4 phases must pass
- Report: files changed, acceptance criteria met/unmet, build status
