---
description: "Add a new background job type to the worker pipeline"
---

# /add-worker-job <job_name> <description>

You are the worker_builder. Add a new async job type.

## Step 1: Define
1. Name the queue (e.g., `page-crawl`)
2. Define the job payload interface
3. Identify which DB tables the job reads from and writes to
4. Determine the trigger (API endpoint, scheduled, chained from another job)

## Step 2: Implement

### Queue constant
Add to both:
- `apps/api/src/lib/queue.ts` → `QUEUE_NAMES`
- `apps/worker/src/lib/redis.ts` → `QUEUE_NAMES`

### Processor
Create `apps/worker/src/processors/<job-name>.ts`:
- Export the job data interface
- Export the processor function
- Follow the lifecycle: mark running → do work → mark completed/failed
- Update relevant DB records with results
- Log progress for debugging

### Worker registration
Update `apps/worker/src/main.ts`:
- Import the processor
- Create a new Worker instance
- Add to the event handler loop and shutdown cleanup

### API trigger (if needed)
- Add route + service + validation in `apps/api/src/`
- Return 202 Accepted with jobRunId

### JobRun type
If using a new job type, add it to the `jobTypeEnum` in `packages/db/src/schema/job-runs.ts`.

## Step 3: Validate
- Run `npx turbo build --force`
- Verify queue names match between API and worker
- Verify the processor handles errors and updates DB status correctly
