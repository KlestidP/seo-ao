import { pgTable, uuid, integer, timestamp, pgEnum, jsonb, index } from 'drizzle-orm/pg-core';
import { projects } from './projects';

export const auditRunStatusEnum = pgEnum('audit_run_status', ['pending', 'running', 'completed', 'failed']);

export const auditRuns = pgTable('audit_runs', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  status: auditRunStatusEnum('status').notNull().default('pending'),
  issuesFound: integer('issues_found').notNull().default(0),
  summary: jsonb('summary'),
  startedAt: timestamp('started_at', { withTimezone: true }),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('idx_audit_runs_project_id').on(table.projectId),
]);
