import { eq, desc, count } from 'drizzle-orm';
import { pages, projects, jobRuns, auditIssues, auditRuns } from '@seo-ao/db';
import type { Database } from '@seo-ao/db';
import type { PageListQuery } from '../validation/pages';
import { getQueue, QUEUE_NAMES } from '../lib/queue';
import { escapeHtml } from '../lib/sanitize';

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

      return {
        items: items.map((p) => ({ ...p, title: escapeHtml(p.title), metaDescription: escapeHtml(p.metaDescription) })),
        total: totalResult[0]?.count ?? 0,
        page: query.page,
        pageSize: query.pageSize,
      };
    },

    async getPageDetail(projectId: string, pageId: string) {
      const [page] = await db.select().from(pages)
        .where(eq(pages.id, pageId));

      if (!page || page.projectId !== projectId) return null;

      // Get audit issues for this page from the latest audit run
      const [latestRun] = await db.select({ id: auditRuns.id }).from(auditRuns)
        .where(eq(auditRuns.projectId, projectId))
        .orderBy(desc(auditRuns.createdAt)).limit(1);

      let issues: Array<{ id: string; severity: string | null; category: string | null; title: string; description: string; recommendation: string | null }> = [];
      if (latestRun) {
        issues = await db.select({
          id: auditIssues.id,
          severity: auditIssues.severity,
          category: auditIssues.category,
          title: auditIssues.title,
          description: auditIssues.description,
          recommendation: auditIssues.recommendation,
        }).from(auditIssues)
          .where(eq(auditIssues.pageId, pageId));
      }

      return { ...page, title: escapeHtml(page.title), metaDescription: escapeHtml(page.metaDescription), issues };
    },

    async triggerCrawl(projectId: string, userId: string) {
      const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
      if (!project || project.userId !== userId) {
        return { error: 'project_not_found' as const };
      }

      const [pageCount] = await db.select({ c: count() }).from(pages).where(eq(pages.projectId, projectId));
      if (!pageCount || pageCount.c === 0) {
        return { error: 'no_pages' as const };
      }

      const [jobRun] = await db.insert(jobRuns).values({
        projectId,
        type: 'page_crawl',
        status: 'pending',
        payload: { pageCount: pageCount.c },
      }).returning();

      try {
        const queue = getQueue(QUEUE_NAMES.PAGE_CRAWL);
        await queue.add('process', {
          jobRunId: jobRun!.id,
          projectId,
        }, { jobId: jobRun!.id });
      } catch {
        // Queue unavailable
      }

      return { jobRun: jobRun! };
    },
  };
}

export type PageService = ReturnType<typeof createPageService>;
