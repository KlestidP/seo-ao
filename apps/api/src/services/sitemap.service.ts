import { eq } from 'drizzle-orm';
import { sitemapImports, jobRuns, projects } from '@seo-ao/db';
import type { Database } from '@seo-ao/db';
import { getQueue, QUEUE_NAMES } from '../lib/queue';
import type { ImportSitemapBody } from '../validation/sitemaps';

export function createSitemapService(db: Database) {
  return {
    async startImport(projectId: string, userId: string, input: ImportSitemapBody) {
      // Verify project exists and belongs to user
      const [project] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, projectId));

      if (!project || project.userId !== userId) {
        return { error: 'project_not_found' as const };
      }

      // Create SitemapImport record
      const [sitemapImport] = await db.insert(sitemapImports).values({
        projectId,
        sourceUrl: input.sourceUrl,
        status: 'pending',
      }).returning();

      // Create JobRun record
      const [jobRun] = await db.insert(jobRuns).values({
        projectId,
        type: 'sitemap_import',
        status: 'pending',
        payload: {
          sitemapImportId: sitemapImport!.id,
          sourceUrl: input.sourceUrl,
        },
      }).returning();

      // Enqueue for worker processing
      try {
        const queue = getQueue(QUEUE_NAMES.SITEMAP_IMPORT);
        await queue.add('process', {
          jobRunId: jobRun!.id,
          sitemapImportId: sitemapImport!.id,
          projectId,
          sourceUrl: input.sourceUrl,
        }, {
          jobId: jobRun!.id,
        });
      } catch {
        // Queue not available — records exist, worker can pick up via polling later
        // Log but don't fail the request
      }

      return {
        sitemapImport: sitemapImport!,
        jobRun: jobRun!,
      };
    },

    async listByProject(projectId: string) {
      return db
        .select()
        .from(sitemapImports)
        .where(eq(sitemapImports.projectId, projectId));
    },
  };
}

export type SitemapService = ReturnType<typeof createSitemapService>;
