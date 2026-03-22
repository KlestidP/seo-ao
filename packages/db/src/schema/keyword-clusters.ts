import { pgTable, uuid, varchar, integer, timestamp, pgEnum, index } from 'drizzle-orm/pg-core';
import { projects } from './projects';

export const clusterStatusEnum = pgEnum('cluster_status', ['draft', 'active']);

export const keywordClusters = pgTable('keyword_clusters', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  primaryKeywordId: uuid('primary_keyword_id'),
  keywordCount: integer('keyword_count').notNull().default(0),
  status: clusterStatusEnum('status').notNull().default('draft'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  index('idx_keyword_clusters_project_id').on(table.projectId),
]);
