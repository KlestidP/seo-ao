import { pgTable, uuid, text, integer, timestamp, pgEnum, index } from 'drizzle-orm/pg-core';
import { projects } from './projects';

export const sitemapImportStatusEnum = pgEnum('sitemap_import_status', ['pending', 'running', 'completed', 'failed']);

export const sitemapImports = pgTable('sitemap_imports', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  sourceUrl: text('source_url').notNull(),
  status: sitemapImportStatusEnum('status').notNull().default('pending'),
  pagesDiscovered: integer('pages_discovered').notNull().default(0),
  startedAt: timestamp('started_at', { withTimezone: true }),
  finishedAt: timestamp('finished_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('idx_sitemap_imports_project_id').on(table.projectId),
]);
