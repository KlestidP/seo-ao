import { pgTable, uuid, varchar, text, timestamp, pgEnum, index } from 'drizzle-orm/pg-core';
import { auditRuns } from './audit-runs';
import { projects } from './projects';
import { pages } from './pages';

export const auditSeverityEnum = pgEnum('audit_severity', ['critical', 'warning', 'info']);
export const auditCategoryEnum = pgEnum('audit_category', ['technical', 'content', 'on_page', 'coverage']);

export const auditIssues = pgTable('audit_issues', {
  id: uuid('id').primaryKey().defaultRandom(),
  auditRunId: uuid('audit_run_id').notNull().references(() => auditRuns.id, { onDelete: 'cascade' }),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  pageId: uuid('page_id').references(() => pages.id, { onDelete: 'set null' }),
  severity: auditSeverityEnum('severity').notNull(),
  category: auditCategoryEnum('category').notNull(),
  title: varchar('title', { length: 500 }).notNull(),
  description: text('description').notNull(),
  recommendation: text('recommendation'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('idx_audit_issues_run_id').on(table.auditRunId),
  index('idx_audit_issues_project_id').on(table.projectId),
  index('idx_audit_issues_severity').on(table.severity),
]);
