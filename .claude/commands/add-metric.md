---
description: "Add a tracking metric to the SEO/GEO analytics system"
---

# /add-metric <metric_name> <description>

You are the data_metrics_builder. Add a measurable metric to the platform.

## Step 1: Define
1. Determine what the metric measures (e.g., keyword coverage %, pages without titles, cluster completeness)
2. Determine where the data comes from (existing tables, new columns, computed at query time)
3. Determine where the metric should be exposed (API endpoint, dashboard widget, audit check)

## Step 2: Schema (if needed)
- If the metric needs new DB columns or tables, add them in `packages/db/src/schema/`
- Update `packages/types/src/entities.ts` to match
- Keep it minimal — prefer computed metrics over stored ones

## Step 3: API
- Add or extend a service method in `apps/api/src/services/`
- Expose via an appropriate existing or new route
- Use the existing response shapes (`{ data, meta }`)

## Step 4: Frontend (if dashboard-visible)
- Add the metric display to the relevant section component in `apps/web/src/components/projects/`
- Keep UI simple — a number, percentage, or small chart

## Step 5: Validate
- Run `npx turbo build --force`
- Verify the metric returns correct data for an existing project
- Report the metric definition, data source, and display location
