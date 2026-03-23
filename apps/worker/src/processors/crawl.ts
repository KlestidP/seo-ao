import { eq, sql } from 'drizzle-orm';
import { pages, jobRuns } from '@seo-ao/db';
import { getDb } from '../lib/db';
import { fetchPageMeta } from '../lib/html-parser';

export interface CrawlJobData {
  jobRunId: string;
  projectId: string;
}

export async function processPageCrawl(data: CrawlJobData): Promise<void> {
  const db = getDb();
  const { jobRunId, projectId } = data;
  const now = new Date();

  await db.update(jobRuns)
    .set({ status: 'running', startedAt: now })
    .where(eq(jobRuns.id, jobRunId));

  try {
    // Load all discovered pages for this project
    const allPages = await db.select()
      .from(pages)
      .where(eq(pages.projectId, projectId));

    // Only crawl pages that haven't been crawled yet or are in discovered/error state
    const toCrawl = allPages.filter((p) => p.status === 'discovered' || p.status === 'error');

    console.log(`Crawling ${toCrawl.length} of ${allPages.length} pages for project ${projectId}`);

    let crawled = 0;
    let errors = 0;
    const BATCH_SIZE = 5; // Crawl 5 at a time to be respectful

    for (let i = 0; i < toCrawl.length; i += BATCH_SIZE) {
      const batch = toCrawl.slice(i, i + BATCH_SIZE);

      const results = await Promise.allSettled(
        batch.map(async (page) => {
          try {
            const meta = await fetchPageMeta(page.url);

            await db.update(pages).set({
              title: meta.title,
              metaDescription: meta.metaDescription,
              statusCode: meta.statusCode,
              status: meta.statusCode >= 200 && meta.statusCode < 400 ? 'crawled' : 'error',
              lastCrawledAt: new Date(),
            }).where(eq(pages.id, page.id));

            return { success: true, url: page.url };
          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Unknown error';
            console.error(`Failed to crawl ${page.url}: ${msg}`);

            await db.update(pages).set({
              status: 'error',
              lastCrawledAt: new Date(),
            }).where(eq(pages.id, page.id));

            return { success: false, url: page.url };
          }
        }),
      );

      for (const r of results) {
        if (r.status === 'fulfilled' && r.value.success) {
          crawled++;
        } else {
          errors++;
        }
      }

      // Brief pause between batches to avoid hammering the target
      if (i + BATCH_SIZE < toCrawl.length) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }

    console.log(`Crawl complete: ${crawled} succeeded, ${errors} failed out of ${toCrawl.length}`);

    await db.update(jobRuns).set({
      status: 'completed',
      result: sql`${JSON.stringify({
        totalPages: allPages.length,
        crawled,
        errors,
        skipped: allPages.length - toCrawl.length,
      })}::jsonb`,
      finishedAt: new Date(),
    }).where(eq(jobRuns.id, jobRunId));

  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error(`Page crawl failed: ${errorMessage}`);

    await db.update(jobRuns).set({
      status: 'failed',
      error: errorMessage,
      finishedAt: new Date(),
    }).where(eq(jobRuns.id, jobRunId));

    throw err;
  }
}
