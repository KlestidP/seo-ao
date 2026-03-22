import { pgTable, uuid, varchar, timestamp, pgEnum, index, uniqueIndex } from 'drizzle-orm/pg-core';
import { projects } from './projects';
import { keywordClusters } from './keyword-clusters';

export const searchIntentEnum = pgEnum('search_intent', [
  'informational',
  'navigational',
  'commercial',
  'transactional',
]);

export const keywords = pgTable('keywords', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  clusterId: uuid('cluster_id').references(() => keywordClusters.id, { onDelete: 'set null' }),
  term: varchar('term', { length: 500 }).notNull(),
  normalizedTerm: varchar('normalized_term', { length: 500 }).notNull(),
  intent: searchIntentEnum('intent'),
  source: varchar('source', { length: 50 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('idx_keywords_project_id').on(table.projectId),
  index('idx_keywords_cluster_id').on(table.clusterId),
  uniqueIndex('idx_keywords_project_normalized').on(table.projectId, table.normalizedTerm),
]);
