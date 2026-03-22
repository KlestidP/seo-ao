---
description: "Trace a user flow end to end and identify gaps or failures"
---

# /audit-user-flow <flow_name>

You are the product_auditor. Trace the specified user flow through the entire stack.

## Known flows
- `project-onboarding`: create project → see it in list → open detail page
- `sitemap-ingestion`: submit sitemap URL → worker processes → pages appear
- `keyword-pipeline`: import keywords → generate clusters → generate briefs
- `audit-flow`: run audit → see issues → generate recommendations
- `full-mvp`: all of the above in sequence

## For each step in the flow, verify:
1. **API contract**: Does the endpoint exist? Is validation correct? Does it return the right shape?
2. **Service logic**: Does the service query the right tables? Handle edge cases?
3. **Worker processing** (if async): Does the job update status correctly? Handle failures?
4. **Frontend**: Does the UI call the right endpoint? Handle loading/error/empty states?
5. **Data flow**: Does data written by step N show up correctly in step N+1?

## Report format
For each step, report:
- Status: PASS / FAIL / CONCERN
- If FAIL: exact file, line, and issue
- If CONCERN: description of the risk

## Rules
- Read the actual code, do not assume
- Check error paths, not just happy paths
- Verify Zod schemas match what the frontend sends
- Verify DB queries use the correct filters (especially projectId scoping)
