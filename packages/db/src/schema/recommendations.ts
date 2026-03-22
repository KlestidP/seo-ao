import { pgTable, uuid, varchar, text, integer, timestamp, pgEnum, index } from 'drizzle-orm/pg-core';
import { projects } from './projects';
import { auditRuns } from './audit-runs';
import { pages } from './pages';

export const recTypeEnum = pgEnum('recommendation_type', [
  'technical_fix',
  'content_gap',
  'clustering_gap',
  'brief_gap',
  'coverage_gap',
  'metadata_fix',
  'workflow_gap',
]);

export const recImpactEnum = pgEnum('recommendation_impact', ['low', 'medium', 'high']);
export const recEffortEnum = pgEnum('recommendation_effort', ['low', 'medium', 'high']);
export const recStatusEnum = pgEnum('recommendation_status', ['open', 'dismissed', 'done']);

export const recommendations = pgTable('recommendations', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  auditRunId: uuid('audit_run_id').references(() => auditRuns.id, { onDelete: 'set null' }),
  pageId: uuid('page_id').references(() => pages.id, { onDelete: 'set null' }),
  type: recTypeEnum('type').notNull(),
  title: varchar('title', { length: 500 }).notNull(),
  description: text('description').notNull(),
  rationale: text('rationale').notNull(),
  recommendedAction: text('recommended_action').notNull(),
  priorityScore: integer('priority_score').notNull().default(0),
  impact: recImpactEnum('impact').notNull(),
  effort: recEffortEnum('effort').notNull(),
  status: recStatusEnum('status').notNull().default('open'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index('idx_recommendations_project_id').on(table.projectId),
  index('idx_recommendations_priority').on(table.priorityScore),
]);
