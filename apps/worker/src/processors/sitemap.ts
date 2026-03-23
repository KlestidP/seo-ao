import { eq, sql } from 'drizzle-orm';
import { sitemapImports, jobRuns, pages } from '@seo-ao/db';
import { getDb } from '../lib/db';
import { resolveSitemap, extractPath } from '../lib/sitemap-parser';

export interface SitemapJobData {
  jobRunId: string;
  sitemapImportId: string;
  projectId: string;
  sourceUrl: string;
}

export async function processSitemapImport(data: SitemapJobData): Promise<void> {
  const db = getDb();
  const { jobRunId, sitemapImportId, projectId, sourceUrl } = data;
  const now = new Date();

  await Promise.all([
    db.update(sitemapImports)
      .set({ status: 'running', startedAt: now })
      .where(eq(sitemapImports.id, sitemapImportId)),
    db.update(jobRuns)
      .set({ status: 'running', startedAt: now })
      .where(eq(jobRuns.id, jobRunId)),
  ]);

  try {
    // Resolve sitemap — handles both urlset and sitemapindex
    const { entries, sitemapsProcessed } = await resolveSitemap(sourceUrl);

    console.log(`Resolved ${entries.length} URLs from ${sitemapsProcessed} sitemap(s)`);

    if (entries.length === 0) {
      throw new Error('No URLs found in sitemap. Verify the URL returns valid sitemap XML.');
    }

    // Insert pages in batches, skipping duplicates
    const BATCH_SIZE = 100;
    let inserted = 0;

    for (let i = 0; i < entries.length; i += BATCH_SIZE) {
      const batch = entries.slice(i, i + BATCH_SIZE);
      const values = batch.map((entry) => ({
        projectId,
        url: entry.loc,
        path: extractPath(entry.loc),
        status: 'discovered' as const,
      }));

      const result = await db.insert(pages)
        .values(values)
        .onConflictDoNothing({ target: [pages.projectId, pages.url] })
        .returning({ id: pages.id });

      inserted += result.length;
    }

    console.log(`Inserted ${inserted} new pages (${entries.length - inserted} duplicates skipped)`);

    const finishedAt = new Date();
    await Promise.all([
      db.update(sitemapImports).set({
        status: 'completed',
        pagesDiscovered: entries.length,
        finishedAt,
      }).where(eq(sitemapImports.id, sitemapImportId)),
      db.update(jobRuns).set({
        status: 'completed',
        result: sql`${JSON.stringify({
          totalUrls: entries.length,
          newPages: inserted,
          duplicatesSkipped: entries.length - inserted,
          sitemapsProcessed,
        })}::jsonb`,
        finishedAt,
      }).where(eq(jobRuns.id, jobRunId)),
    ]);

    console.log(`Sitemap import ${sitemapImportId} completed`);

  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error(`Sitemap import ${sitemapImportId} failed: ${errorMessage}`);

    const finishedAt = new Date();
    await Promise.all([
      db.update(sitemapImports).set({ status: 'failed', finishedAt }).where(eq(sitemapImports.id, sitemapImportId)),
      db.update(jobRuns).set({ status: 'failed', error: errorMessage, finishedAt }).where(eq(jobRuns.id, jobRunId)),
    ]);

    throw err;
  }
}
