import { pgTable, uuid, varchar, timestamp, index } from 'drizzle-orm/pg-core';
import { projects } from './projects';

export const competitors = pgTable('competitors', {
  id: uuid('id').primaryKey().defaultRandom(),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'cascade' }),
  domain: varchar('domain', { length: 512 }).notNull(),
  name: varchar('name', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  index('idx_competitors_project_id').on(table.projectId),
]);
