import { eq, desc, count, and, isNull } from 'drizzle-orm';
import {
  recommendations, projects, pages, sitemapImports,
  keywords, keywordClusters, contentBriefs,
  auditRuns,
} from '@seo-ao/db';
import type { Database } from '@seo-ao/db';

// ─── Scoring constants ───────────────────────────────

const IMPACT_WEIGHT = { high: 30, medium: 20, low: 10 } as const;
const EFFORT_PENALTY = { high: 15, medium: 8, low: 2 } as const;

type Impact = 'high' | 'medium' | 'low';
type Effort = 'high' | 'medium' | 'low';
type RecType = 'technical_fix' | 'content_gap' | 'clustering_gap' | 'brief_gap' | 'coverage_gap' | 'metadata_fix' | 'workflow_gap';

interface RecCandidate {
  type: RecType;
  title: string;
  description: string;
  rationale: string;
  recommendedAction: string;
  impact: Impact;
  effort: Effort;
  pageId?: string;
  auditRunId?: string;
}

function score(impact: Impact, effort: Effort, countModifier: number = 0): number {
  return Math.round(IMPACT_WEIGHT[impact] - EFFORT_PENALTY[effort] + Math.min(countModifier, 20));
}

// ─── Service ─────────────────────────────────────────

export function createRecommendationService(db: Database) {
  return {
    async generate(projectId: string, userId: string) {
      const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
      if (!project || project.userId !== userId) {
        return { error: 'project_not_found' as const };
      }

      // Load project state
      const [pageCount] = await db.select({ count: count() }).from(pages).where(eq(pages.projectId, projectId));
      const [kwCount] = await db.select({ count: count() }).from(keywords).where(eq(keywords.projectId, projectId));
      const [clusterCount] = await db.select({ count: count() }).from(keywordClusters).where(eq(keywordClusters.projectId, projectId));
      const [briefCount] = await db.select({ count: count() }).from(contentBriefs).where(eq(contentBriefs.projectId, projectId));
      const smImports = await db.select().from(sitemapImports).where(eq(sitemapImports.projectId, projectId));

      const totalPages = pageCount?.count ?? 0;
      const totalKw = kwCount?.count ?? 0;
      const totalClusters = clusterCount?.count ?? 0;
      const totalBriefs = briefCount?.count ?? 0;

      // Load latest audit run
      const [latestAuditRun] = await db.select()
        .from(auditRuns)
        .where(eq(auditRuns.projectId, projectId))
        .orderBy(desc(auditRuns.createdAt))
        .limit(1);

      // Audit issue details available for future rule expansion

      // Page-level counts — separate uncrawled vs crawled-but-missing
      const [crawledCount] = await db.select({ count: count() }).from(pages)
        .where(and(eq(pages.projectId, projectId), eq(pages.status, 'crawled')));
      const [crawledMissingTitle] = await db.select({ count: count() }).from(pages)
        .where(and(eq(pages.projectId, projectId), eq(pages.status, 'crawled'), isNull(pages.title)));
      const [crawledMissingMeta] = await db.select({ count: count() }).from(pages)
        .where(and(eq(pages.projectId, projectId), eq(pages.status, 'crawled'), isNull(pages.metaDescription)));
      const [discoveredOnlyCount] = await db.select({ count: count() }).from(pages)
        .where(and(eq(pages.projectId, projectId), eq(pages.status, 'discovered')));
      const [unclusteredKwCount] = await db.select({ count: count() }).from(keywords)
        .where(and(eq(keywords.projectId, projectId), isNull(keywords.clusterId)));

      const totalCrawled = crawledCount?.count ?? 0;
      const missingTitles = crawledMissingTitle?.count ?? 0;
      const missingMetas = crawledMissingMeta?.count ?? 0;
      const discoveredOnly = discoveredOnlyCount?.count ?? 0;
      const unclusteredKw = unclusteredKwCount?.count ?? 0;
      const failedImports = smImports.filter((si) => si.status === 'failed').length;

      // ── Generate recommendations ────────────────────

      const candidates: RecCandidate[] = [];

      // Coverage gaps
      if (smImports.length === 0) {
        candidates.push({
          type: 'coverage_gap',
          title: 'Import your sitemap',
          description: 'No sitemap has been imported yet. This is the foundation for all page-level analysis.',
          rationale: 'Without a sitemap, the platform cannot discover or analyze your pages.',
          recommendedAction: 'Go to the Import Sitemap section and add your sitemap.xml URL.',
          impact: 'high',
          effort: 'low',
        });
      }

      if (totalPages === 0 && smImports.length > 0) {
        candidates.push({
          type: 'coverage_gap',
          title: 'No pages discovered from sitemap',
          description: 'A sitemap was imported but no pages were found. The sitemap may be empty or invalid.',
          rationale: 'Page discovery is required before any SEO analysis can begin.',
          recommendedAction: 'Verify your sitemap contains valid <loc> entries and re-import.',
          impact: 'high',
          effort: 'medium',
        });
      }

      if (failedImports > 0) {
        candidates.push({
          type: 'technical_fix',
          title: `Fix ${failedImports} failed sitemap import(s)`,
          description: `${failedImports} sitemap import(s) failed. These sitemaps could not be fetched or parsed.`,
          rationale: 'Failed imports mean missing page coverage, which blindspots your SEO analysis.',
          recommendedAction: 'Check the sitemap URLs for accessibility and valid XML structure, then re-import.',
          impact: 'high',
          effort: 'low',
        });
      }

      // Workflow gaps
      if (totalKw === 0 && totalPages > 0) {
        candidates.push({
          type: 'workflow_gap',
          title: 'Import target keywords',
          description: `You have ${totalPages} pages but no keywords. Keywords are needed for clustering and content briefs.`,
          rationale: 'Keywords drive the clustering, brief generation, and content optimization workflow.',
          recommendedAction: 'Go to the Keywords section and import your target keywords.',
          impact: 'high',
          effort: 'low',
        });
      }

      if (totalKw > 0 && totalClusters === 0) {
        candidates.push({
          type: 'clustering_gap',
          title: 'Generate keyword clusters',
          description: `${totalKw} keywords imported but not clustered. Clustering groups related keywords into content topics.`,
          rationale: 'Clusters organize your keyword strategy and enable targeted content briefs.',
          recommendedAction: 'Click "Generate Clusters" in the Keyword Clusters section.',
          impact: 'high',
          effort: 'low',
        });
      }

      if (totalClusters > 0 && totalBriefs === 0) {
        candidates.push({
          type: 'brief_gap',
          title: 'Generate content briefs',
          description: `${totalClusters} cluster(s) exist but no content briefs have been generated.`,
          rationale: 'Content briefs translate keyword clusters into actionable writing guides.',
          recommendedAction: 'Click "Generate Brief" on each cluster card to create structured briefs.',
          impact: 'high',
          effort: 'low',
        });
      }

      if (totalClusters > 0 && totalBriefs > 0 && totalBriefs < totalClusters) {
        const missing = totalClusters - totalBriefs;
        candidates.push({
          type: 'brief_gap',
          title: `Generate briefs for ${missing} remaining cluster(s)`,
          description: `${totalBriefs} of ${totalClusters} clusters have briefs. ${missing} still need content briefs.`,
          rationale: 'Full brief coverage ensures every topic cluster has a content plan.',
          recommendedAction: 'Generate briefs for the remaining clusters.',
          impact: 'medium',
          effort: 'low',
        });
      }

      if (unclusteredKw > 0 && totalClusters > 0) {
        candidates.push({
          type: 'clustering_gap',
          title: `${unclusteredKw} keyword(s) not assigned to clusters`,
          description: 'Some keywords were not matched during the last clustering run.',
          rationale: 'Unclustered keywords represent missed content opportunities.',
          recommendedAction: 'Re-run clustering or review unassigned keywords manually.',
          impact: 'low',
          effort: 'low',
        });
      }

      // Metadata fixes — only for pages that have been crawled
      if (missingTitles > 0 && totalCrawled > 0) {
        const pct = totalCrawled > 0 ? Math.round((missingTitles / totalCrawled) * 100) : 0;
        candidates.push({
          type: 'metadata_fix',
          title: `Add title tags to ${missingTitles} page(s)`,
          description: `${missingTitles} of ${totalCrawled} crawled pages (${pct}%) are missing a title tag on your site.`,
          rationale: 'Title tags are a top-3 on-page ranking factor and directly affect click-through rate.',
          recommendedAction: 'Add unique, keyword-rich title tags (50-60 characters) to these pages on your website.',
          impact: missingTitles > totalCrawled * 0.3 ? 'high' : 'medium',
          effort: missingTitles > 20 ? 'high' : 'medium',
        });
      }

      if (missingMetas > 0 && totalCrawled > 0) {
        const pct = totalCrawled > 0 ? Math.round((missingMetas / totalCrawled) * 100) : 0;
        candidates.push({
          type: 'metadata_fix',
          title: `Add meta descriptions to ${missingMetas} page(s)`,
          description: `${missingMetas} of ${totalCrawled} crawled pages (${pct}%) are missing a meta description on your site.`,
          rationale: 'Meta descriptions improve CTR from search results, even though they are not a direct ranking factor.',
          recommendedAction: 'Add compelling meta descriptions (120-160 characters) to these pages.',
          impact: 'medium',
          effort: missingMetas > 20 ? 'medium' : 'low',
        });
      }

      if (discoveredOnly > 0 && totalPages > 0) {
        candidates.push({
          type: 'coverage_gap',
          title: `Crawl ${discoveredOnly} uncrawled page(s)`,
          description: `${discoveredOnly} of ${totalPages} pages have not been crawled yet. Crawling fetches title tags and meta descriptions.`,
          rationale: 'Without crawl data, metadata coverage, audit quality, and GEO readiness scores cannot be calculated accurately.',
          recommendedAction: 'Click "Crawl Pages" in the Pages section to fetch metadata for all discovered pages.',
          impact: 'high',
          effort: 'low',
        });
      }

      // Audit-based: no audit run yet
      if (!latestAuditRun) {
        candidates.push({
          type: 'workflow_gap',
          title: 'Run your first SEO audit',
          description: 'No audit has been run for this project. Audits identify technical and content issues.',
          rationale: 'Regular audits catch problems early and keep your SEO health on track.',
          recommendedAction: 'Click "Run Audit" in the SEO Audit section.',
          impact: 'high',
          effort: 'low',
        });
      }

      // Score and persist
      const scored = candidates.map((c) => {
        // Count modifier: more items affected = higher urgency
        let countMod = 0;
        if (c.type === 'metadata_fix') countMod = Math.min(missingTitles + missingMetas, 50) / 5;
        if (c.type === 'coverage_gap' && totalPages === 0) countMod = 10;
        if (c.type === 'clustering_gap') countMod = Math.min(totalKw, 100) / 10;

        return { ...c, priorityScore: score(c.impact, c.effort, countMod) };
      });

      scored.sort((a, b) => b.priorityScore - a.priorityScore);

      // Clear old recommendations and insert new
      await db.delete(recommendations).where(eq(recommendations.projectId, projectId));

      if (scored.length > 0) {
        await db.insert(recommendations).values(
          scored.map((r) => ({
            projectId,
            auditRunId: latestAuditRun?.id ?? null,
            pageId: r.pageId ?? null,
            type: r.type,
            title: r.title,
            description: r.description,
            rationale: r.rationale,
            recommendedAction: r.recommendedAction,
            priorityScore: r.priorityScore,
            impact: r.impact,
            effort: r.effort,
            status: 'open' as const,
          })),
        );
      }

      return { generated: scored.length };
    },

    async listByProject(projectId: string) {
      return db.select()
        .from(recommendations)
        .where(eq(recommendations.projectId, projectId))
        .orderBy(desc(recommendations.priorityScore));
    },

    async updateStatus(id: string, status: 'open' | 'dismissed' | 'done') {
      const [updated] = await db.update(recommendations)
        .set({ status })
        .where(eq(recommendations.id, id))
        .returning();
      return updated ?? null;
    },
  };
}

export type RecommendationService = ReturnType<typeof createRecommendationService>;
