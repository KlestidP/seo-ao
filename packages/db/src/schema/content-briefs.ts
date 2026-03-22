import { pgTable, uuid, varchar, text, timestamp, pgEnum, jsonb, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { projects } from './projects';
import { keywordClusters } from './keyword-clusters';

export const briefStatusEnum = pgEnum('brief_status', ['generating', 'generated', 'failed']);

export const contentBriefs = pgTable('content_briefs', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  clusterId: uuid('cluster_id').notNull().references(() => keywordClusters.id, { onDelete: 'cascade' }),
  targetKeyword: varchar('target_keyword', { length: 500 }).notNull(),
  searchIntent: varchar('search_intent', { length: 50 }),
  title: varchar('title', { length: 512 }).notNull(),
  h1: varchar('h1', { length: 512 }).notNull(),
  summary: text('summary').notNull(),
  outline: jsonb('outline').notNull().default([]),
  faqItems: jsonb('faq_items').notNull().default([]),
  internalLinks: jsonb('internal_links').notNull().default([]),
  notes: text('notes'),
  status: briefStatusEnum('status').notNull().default('generating'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index('idx_content_briefs_project_id').on(table.projectId),
  uniqueIndex('idx_content_briefs_cluster').on(table.projectId, table.clusterId),
]);
