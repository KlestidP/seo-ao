import { eq, and, count, sql, isNull } from 'drizzle-orm';
import {
  auditRuns, auditIssues, jobRuns,
  projects, pages, sitemapImports,
  keywords, keywordClusters, contentBriefs,
} from '@seo-ao/db';
import { getDb } from '../lib/db';

export interface AuditJobData {
  jobRunId: string;
  auditRunId: string;
  projectId: string;
}

interface Issue {
  pageId: string | null;
  severity: 'critical' | 'warning' | 'info';
  category: 'technical' | 'content' | 'on_page' | 'coverage';
  title: string;
  description: string;
  recommendation: string | null;
}

export async function processAudit(data: AuditJobData): Promise<void> {
  const db = getDb();
  const { jobRunId, auditRunId, projectId } = data;
  const now = new Date();

  // Mark running
  await Promise.all([
    db.update(auditRuns).set({ status: 'running', startedAt: now }).where(eq(auditRuns.id, auditRunId)),
    db.update(jobRuns).set({ status: 'running', startedAt: now }).where(eq(jobRuns.id, jobRunId)),
  ]);

  try {
    const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
    if (!project) throw new Error('Project not found');

    console.log(`Running audit for project "${project.name}"`);

    // Load data for checks
    const allPages = await db.select().from(pages).where(eq(pages.projectId, projectId));
    const [kwCountResult] = await db.select({ count: count() }).from(keywords).where(eq(keywords.projectId, projectId));
    const [clusterCountResult] = await db.select({ count: count() }).from(keywordClusters).where(eq(keywordClusters.projectId, projectId));
    const [briefCountResult] = await db.select({ count: count() }).from(contentBriefs).where(eq(contentBriefs.projectId, projectId));
    const smImports = await db.select().from(sitemapImports).where(eq(sitemapImports.projectId, projectId));

    const kwCount = kwCountResult?.count ?? 0;
    const clusterCount = clusterCountResult?.count ?? 0;
    const briefCount = briefCountResult?.count ?? 0;

    const issues: Issue[] = [];

    // ── Project-level checks ──────────────────────────

    // No pages at all
    if (allPages.length === 0) {
      issues.push({
        pageId: null,
        severity: 'critical',
        category: 'coverage',
        title: 'No pages discovered',
        description: 'This project has no pages. Import a sitemap to discover pages on your domain.',
        recommendation: 'Go to the sitemap import section and add your sitemap URL.',
      });
    }

    // No sitemap imports
    if (smImports.length === 0) {
      issues.push({
        pageId: null,
        severity: 'warning',
        category: 'coverage',
        title: 'No sitemap imported',
        description: 'No sitemap has been imported for this project yet.',
        recommendation: 'Import your sitemap.xml to discover all indexable pages.',
      });
    }

    // Failed sitemap imports
    const failedImports = smImports.filter((si) => si.status === 'failed');
    if (failedImports.length > 0) {
      issues.push({
        pageId: null,
        severity: 'warning',
        category: 'technical',
        title: `${failedImports.length} sitemap import(s) failed`,
        description: `The following sitemaps could not be imported: ${failedImports.map((si) => si.sourceUrl).join(', ')}`,
        recommendation: 'Verify the sitemap URLs are accessible and return valid XML.',
      });
    }

    // Keywords but no clusters
    if (kwCount > 0 && clusterCount === 0) {
      issues.push({
        pageId: null,
        severity: 'warning',
        category: 'content',
        title: 'Keywords not clustered',
        description: `${kwCount} keywords have been imported but no clusters have been generated.`,
        recommendation: 'Generate keyword clusters to organize your content strategy.',
      });
    }

    // Clusters but no briefs
    if (clusterCount > 0 && briefCount === 0) {
      issues.push({
        pageId: null,
        severity: 'info',
        category: 'content',
        title: 'No content briefs generated',
        description: `${clusterCount} keyword cluster(s) exist but no content briefs have been created.`,
        recommendation: 'Generate content briefs from your clusters to guide content creation.',
      });
    }

    // Unclustered keywords
    if (kwCount > 0) {
      const [unclusteredResult] = await db.select({ count: count() }).from(keywords)
        .where(and(eq(keywords.projectId, projectId), isNull(keywords.clusterId)));

      const unclustered = unclusteredResult?.count ?? 0;
      if (unclustered > 0 && clusterCount > 0) {
        issues.push({
          pageId: null,
          severity: 'info',
          category: 'content',
          title: `${unclustered} keyword(s) not assigned to any cluster`,
          description: 'Some keywords were not matched to a cluster during the last clustering run.',
          recommendation: 'Re-run clustering or manually review unassigned keywords.',
        });
      }
    }

    // ── Page-level checks ─────────────────────────────

    let pagesWithIssues = 0;

    // Track pages missing title/meta
    const pagesMissingTitle: string[] = [];
    const pagesMissingMeta: string[] = [];
    const pagesStillDiscovered: string[] = [];

    for (const page of allPages) {
      let pageHasIssue = false;

      if (!page.title) {
        pagesMissingTitle.push(page.url);
        if (pagesMissingTitle.length <= 10) {
          issues.push({
            pageId: page.id,
            severity: 'warning',
            category: 'on_page',
            title: 'Missing page title',
            description: `Page ${page.path} has no title tag.`,
            recommendation: 'Add a unique, keyword-rich title tag (50-60 characters).',
          });
        }
        pageHasIssue = true;
      }

      if (!page.metaDescription) {
        pagesMissingMeta.push(page.url);
        if (pagesMissingMeta.length <= 10) {
          issues.push({
            pageId: page.id,
            severity: 'info',
            category: 'on_page',
            title: 'Missing meta description',
            description: `Page ${page.path} has no meta description.`,
            recommendation: 'Add a compelling meta description (120-160 characters) to improve CTR.',
          });
        }
        pageHasIssue = true;
      }

      if (page.status === 'discovered') {
        pagesStillDiscovered.push(page.url);
        pageHasIssue = true;
      }

      if (page.status === 'error') {
        issues.push({
          pageId: page.id,
          severity: 'critical',
          category: 'technical',
          title: 'Page in error state',
          description: `Page ${page.path} is in an error state${page.statusCode ? ` (HTTP ${page.statusCode})` : ''}.`,
          recommendation: 'Investigate and fix the page, or remove it from the sitemap.',
        });
        pageHasIssue = true;
      }

      if (pageHasIssue) pagesWithIssues++;
    }

    // Aggregate summaries for large sets
    if (pagesMissingTitle.length > 10) {
      issues.push({
        pageId: null,
        severity: 'warning',
        category: 'on_page',
        title: `${pagesMissingTitle.length} pages missing title`,
        description: `A total of ${pagesMissingTitle.length} pages have no title tag. Individual issues shown for the first 10.`,
        recommendation: 'Prioritize adding title tags to all pages, starting with high-traffic ones.',
      });
    }

    if (pagesMissingMeta.length > 10) {
      issues.push({
        pageId: null,
        severity: 'info',
        category: 'on_page',
        title: `${pagesMissingMeta.length} pages missing meta description`,
        description: `A total of ${pagesMissingMeta.length} pages have no meta description.`,
        recommendation: 'Add meta descriptions to improve click-through rates from search results.',
      });
    }

    if (pagesStillDiscovered.length > 0) {
      issues.push({
        pageId: null,
        severity: 'info',
        category: 'coverage',
        title: `${pagesStillDiscovered.length} page(s) not yet crawled`,
        description: 'These pages were discovered via sitemap but have not been crawled or analyzed.',
        recommendation: 'Page crawling will be available in a future update to collect title and metadata.',
      });
    }

    // Duplicate paths check
    const pathCounts = new Map<string, number>();
    for (const page of allPages) {
      pathCounts.set(page.path, (pathCounts.get(page.path) ?? 0) + 1);
    }
    const duplicatePaths = [...pathCounts.entries()].filter(([, c]) => c > 1);
    if (duplicatePaths.length > 0) {
      issues.push({
        pageId: null,
        severity: 'warning',
        category: 'technical',
        title: `${duplicatePaths.length} duplicate path(s) detected`,
        description: `Multiple URLs resolve to the same path: ${duplicatePaths.slice(0, 5).map(([p, c]) => `${p} (${c}x)`).join(', ')}.`,
        recommendation: 'Consolidate duplicate URLs using canonical tags or redirects.',
      });
    }

    console.log(`Audit found ${issues.length} issues (${pagesWithIssues} pages with issues)`);

    // Persist issues
    if (issues.length > 0) {
      const BATCH = 50;
      for (let i = 0; i < issues.length; i += BATCH) {
        await db.insert(auditIssues).values(
          issues.slice(i, i + BATCH).map((issue) => ({
            auditRunId,
            projectId,
            pageId: issue.pageId,
            severity: issue.severity,
            category: issue.category,
            title: issue.title,
            description: issue.description,
            recommendation: issue.recommendation,
          })),
        );
      }
    }

    // Build summary
    const summaryData = {
      totalPages: allPages.length,
      pagesWithIssues,
      critical: issues.filter((i) => i.severity === 'critical').length,
      warning: issues.filter((i) => i.severity === 'warning').length,
      info: issues.filter((i) => i.severity === 'info').length,
    };

    // Mark completed
    const finishedAt = new Date();
    await Promise.all([
      db.update(auditRuns).set({
        status: 'completed',
        issuesFound: issues.length,
        summary: sql`${JSON.stringify(summaryData)}::jsonb`,
        finishedAt,
      }).where(eq(auditRuns.id, auditRunId)),
      db.update(jobRuns).set({
        status: 'completed',
        result: sql`${JSON.stringify(summaryData)}::jsonb`,
        finishedAt,
      }).where(eq(jobRuns.id, jobRunId)),
    ]);

    console.log(`Audit completed: ${issues.length} issues found`);

  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error(`Audit failed: ${errorMessage}`);
    const finishedAt = new Date();
    await Promise.all([
      db.update(auditRuns).set({ status: 'failed', finishedAt }).where(eq(auditRuns.id, auditRunId)),
      db.update(jobRuns).set({ status: 'failed', error: errorMessage, finishedAt }).where(eq(jobRuns.id, jobRunId)),
    ]);
    throw err;
  }
}
