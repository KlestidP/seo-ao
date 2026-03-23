import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { eq } from 'drizzle-orm';
import { createDb } from '@seo-ao/db';
import { projects, pages, jobRuns } from '@seo-ao/db';

const DEV_USER_ID = '00000000-0000-0000-0000-000000000001';

let db: ReturnType<typeof createDb>;
let projectId: string;
let jobRunId: string;

beforeAll(async () => {
  db = createDb(process.env['DATABASE_URL']!);

  // Create test project
  const [project] = await db.insert(projects).values({
    userId: DEV_USER_ID,
    name: 'Crawl Processor Test',
    domain: 'crawl-test.example.com',
  }).returning();
  projectId = project!.id;

  // Insert test pages — mix of real and fake URLs
  await db.insert(pages).values([
    { projectId, url: 'https://www.google.com', path: '/', status: 'discovered' as const },
    { projectId, url: 'https://httpstat.us/404', path: '/404-page', status: 'discovered' as const },
    { projectId, url: 'https://www.google.com/about', path: '/about', status: 'crawled' as const, title: 'Already Crawled' },
  ]);

  // Create job run
  const [job] = await db.insert(jobRuns).values({
    projectId,
    type: 'page_crawl',
    status: 'pending',
    payload: {},
  }).returning();
  jobRunId = job!.id;
});

afterAll(async () => {
  if (projectId) {
    await db.delete(projects).where(eq(projects.id, projectId));
  }
});

describe('crawl processor integration', () => {
  it('processes pages and updates status correctly', async () => {
    // Import dynamically to ensure env is loaded
    const { processPageCrawl } = await import('../processors/crawl');

    await processPageCrawl({ jobRunId, projectId });

    // Verify job completed
    const [job] = await db.select().from(jobRuns).where(eq(jobRuns.id, jobRunId));
    expect(job!.status).toBe('completed');
    expect(job!.finishedAt).not.toBeNull();
    expect(job!.result).toBeDefined();

    const result = job!.result as { totalPages: number; crawled: number; errors: number; skipped: number };
    expect(result.totalPages).toBe(3);
    expect(result.skipped).toBe(1); // the already-crawled page

    // Verify the google page was crawled successfully
    const allPages = await db.select().from(pages).where(eq(pages.projectId, projectId));
    const googlePage = allPages.find((p) => p.url === 'https://www.google.com');
    expect(googlePage!.status).toBe('crawled');
    expect(googlePage!.title).toBe('Google');
    expect(googlePage!.statusCode).toBe(200);
    expect(googlePage!.lastCrawledAt).not.toBeNull();

    // Verify the already-crawled page was skipped
    const aboutPage = allPages.find((p) => p.path === '/about');
    expect(aboutPage!.title).toBe('Already Crawled');
    expect(aboutPage!.status).toBe('crawled');

    // Verify the 404 page got error status
    const errorPage = allPages.find((p) => p.path === '/404-page');
    expect(errorPage!.status).toBe('error');
    expect(errorPage!.lastCrawledAt).not.toBeNull();
  });
});
