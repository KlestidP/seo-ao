import { eq, desc, count } from 'drizzle-orm';
import { pages } from '@seo-ao/db';
import type { Database } from '@seo-ao/db';
import type { PageListQuery } from '../validation/pages';

export function createPageService(db: Database) {
  return {
    async listByProject(projectId: string, query: PageListQuery) {
      const offset = (query.page - 1) * query.pageSize;

      const [items, totalResult] = await Promise.all([
        db.select()
          .from(pages)
          .where(eq(pages.projectId, projectId))
          .orderBy(desc(pages.createdAt))
          .limit(query.pageSize)
          .offset(offset),
        db.select({ count: count() })
          .from(pages)
          .where(eq(pages.projectId, projectId)),
      ]);

      const total = totalResult[0]?.count ?? 0;

      return {
        items,
        total,
        page: query.page,
        pageSize: query.pageSize,
      };
    },
  };
}

export type PageService = ReturnType<typeof createPageService>;
