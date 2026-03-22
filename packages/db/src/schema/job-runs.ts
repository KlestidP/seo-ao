import { pgTable, uuid, text, timestamp, pgEnum, jsonb, index } from 'drizzle-orm/pg-core';
import { projects } from './projects';

export const jobTypeEnum = pgEnum('job_type', [
  'sitemap_import',
  'page_crawl',
  'keyword_clustering',
  'brief_generation',
  'audit_run',
]);

export const jobStatusEnum = pgEnum('job_status', ['pending', 'running', 'completed', 'failed']);

export const jobRuns = pgTable('job_runs', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  type: jobTypeEnum('type').notNull(),
  status: jobStatusEnum('status').notNull().default('pending'),
  payload: jsonb('payload').notNull().default({}),
  result: jsonb('result'),
  error: text('error'),
  startedAt: timestamp('started_at', { withTimezone: true }),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('idx_job_runs_project_id').on(table.projectId),
  index('idx_job_runs_status').on(table.status),
  index('idx_job_runs_type').on(table.type),
]);
