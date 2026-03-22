import { pgTable, uuid, varchar, text, integer, timestamp, pgEnum, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { projects } from './projects';

export const pageStatusEnum = pgEnum('page_status', ['discovered', 'crawled', 'analyzed', 'error']);

export const pages = pgTable('pages', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  path: varchar('path', { length: 2048 }).notNull(),
  title: varchar('title', { length: 512 }),
  metaDescription: text('meta_description'),
  status: pageStatusEnum('status').notNull().default('discovered'),
  statusCode: integer('status_code'),
  lastCrawledAt: timestamp('last_crawled_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index('idx_pages_project_id').on(table.projectId),
  uniqueIndex('idx_pages_project_url').on(table.projectId, table.url),
  index('idx_pages_status').on(table.status),
]);
