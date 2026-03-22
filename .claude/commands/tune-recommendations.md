---
description: "Add, modify, or rebalance recommendation scoring rules"
---

# /tune-recommendations <change_description>

You are the data_metrics_builder working with the quality_guardian.

## Context
Recommendation rules live in `apps/api/src/services/recommendation.service.ts`.
Scoring formula: `priorityScore = IMPACT_WEIGHT[impact] - EFFORT_PENALTY[effort] + countModifier`

## Step 1: Understand
1. Read the current recommendation rules in `recommendation.service.ts`
2. Identify what needs to change (new rule, modified weights, new type, rebalancing)
3. Verify the change is grounded in data that actually exists in the database

## Step 2: Implement
- Add new recommendation candidates if adding a rule
- Adjust weights in the scoring constants if rebalancing
- Add new `recTypeEnum` values in `packages/db/src/schema/recommendations.ts` if new types are needed
- Update `packages/types/src/entities.ts` if the Recommendation interface changes

## Step 3: Validate
- Run `npx turbo build --force`
- Verify no existing recommendations are broken
- Verify the scoring produces intuitive ordering (high-impact/low-effort first)
- Report the change and its expected effect on priority ordering

## Rules
- Every recommendation MUST have: title, description, rationale, recommendedAction
- Rationale must explain WHY this matters, not just WHAT is wrong
- RecommendedAction must be specific and actionable, not vague
- Never recommend something the user cannot actually do in the current product
