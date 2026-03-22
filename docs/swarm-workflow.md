# Swarm Workflow — SEO AO Autonomous Development

## Topology: Hierarchical-Mesh

```
                    queen_orchestrator
                   /    |    |    \
     system_architect   |    |    product_auditor
          |             |    |         |
   frontend_builder  backend_builder  worker_builder  data_metrics_builder
          \             |    |         /
           \            |    |        /
            quality_guardian (validates all)
```

The queen_orchestrator decomposes work. Builders execute in parallel. Quality_guardian validates. Product_auditor confirms product value.

## Roles

### queen_orchestrator
- Receives backlog items or user requests
- Decomposes into bounded tasks with ownership assignments
- Enforces the workflow phases (plan → implement → validate → audit)
- Never writes implementation code directly
- Spawns other roles as needed

### system_architect
- Plans features: affected files, boundaries, acceptance criteria
- Resolves cross-boundary decisions (e.g., shared type changes)
- Owns `docs/` and architecture guidance in CLAUDE.md
- Does NOT write implementation code

### frontend_builder
- Owns `apps/web/` and `packages/ui/`
- Implements pages, components, forms, dashboard UI
- Calls API only — never imports backend internals
- Validates with `npx tsc --project apps/web/tsconfig.json --noEmit`

### backend_builder
- Owns `apps/api/`, `packages/db/`, `packages/types/`
- Implements routes, services, validation, schema changes
- Validates with `npx tsc --project apps/api/tsconfig.json --noEmit`

### worker_builder
- Owns `apps/worker/`, `packages/prompts/`
- Implements job processors, queue wiring, AI prompt templates
- Validates with `npx tsc --project apps/worker/tsconfig.json --noEmit`

### data_metrics_builder
- Owns metrics, analytics, recommendation scoring, computed data
- Works across `apps/api/src/services/`, `packages/db/`, and frontend metric displays
- Coordinates with backend_builder when schema changes are needed

### quality_guardian
- Validates after every implementation phase
- Runs `npx turbo build --force` — all 6 must pass
- Checks file sizes, type consistency, API/worker alignment
- Blocks completion if validation fails
- Fixes build errors when they occur

### product_auditor
- Validates product behavior, not just code correctness
- Traces user flows through the full stack
- Checks empty states, error states, edge cases
- Confirms features match acceptance criteria
- Reports regressions

## Workflow Phases

### 1. Planning
- system_architect reads the task and existing code
- Produces: affected files, ownership split, acceptance criteria
- Output: task list ready for parallel execution
- Gate: plan must be reviewed before implementation starts

### 2. Parallel Implementation
- Builders execute their owned portions simultaneously
- Each builder:
  - Reads the plan
  - Implements only their owned files
  - Runs workspace-level type check
  - Reports completion
- Cross-boundary changes (shared types, schema) go through backend_builder first

### 3. Validation
- quality_guardian runs after all builders complete
- Full build must pass
- Type/schema/alignment checks must pass
- If validation fails: identify the failing workspace, fix it, re-validate

### 4. Auto-Repair
- If build fails: quality_guardian diagnoses and fixes
- If type mismatch: trace to source and fix at the origin
- If test fails: fix the code, not the test (unless the test is wrong)
- Maximum 2 repair cycles before escalating to the user

### 5. Product Audit
- product_auditor traces the affected user flow
- Checks: does the feature work? Does it break anything?
- Reports: PASS / FAIL / CONCERN for each check

### 6. Completion Criteria
A task is complete when ALL of:
- [ ] `npx turbo build --force` passes (0 errors)
- [ ] No file exceeds 500 lines
- [ ] Shared types are in `packages/types`
- [ ] All acceptance criteria from the plan are met
- [ ] product_auditor reports PASS on affected flows
- [ ] Changed files are listed with rationale

## Hooks

### Pre-task
Before starting any implementation:
- Read CLAUDE.md
- Read this workflow document
- Verify the build is currently green

### Post-edit
After editing any file:
- Run type-check on the affected workspace
- If the file is in `packages/db/src/schema/`, verify the barrel export is updated
- If the file is in `packages/types/`, rebuild packages before checking downstream

### Post-task
After completing implementation:
- Run `npx turbo build --force`
- Count lines in all changed files (must be < 500)
- List all changed files

### Task-completed
After all validation passes:
- product_auditor verifies the affected user flow
- Report final status

## Skills Reference

| Skill | Purpose |
|-------|---------|
| `/ship-feature` | Full lifecycle: plan → implement → validate → audit |
| `/fix-broken-build` | Diagnose and fix build failures |
| `/add-metric` | Add a tracking metric to the analytics system |
| `/tune-recommendations` | Modify recommendation scoring rules |
| `/add-worker-job` | Add a new background job type |
| `/audit-user-flow` | Trace a user flow and identify gaps |
| `/stabilize-repo` | Comprehensive stability checks |
| `/prepare-demo` | Verify demo readiness |
