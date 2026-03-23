import { eq, and, count, desc, isNotNull } from 'drizzle-orm';
import {
  projects, pages, keywords, keywordClusters,
  contentBriefs, auditRuns, auditIssues, recommendations,
  sitemapImports,
} from '@seo-ao/db';
import type { Database } from '@seo-ao/db';

export interface ProjectMetrics {
  healthScore: number;
  ingestionCoverage: number;
  metadataCoverage: number;
  keywordCoverage: number;
  clusterCoverage: number;
  briefCoverage: number;
  auditHealth: number;
  geoReadiness: number;
  counts: {
    pages: number;
    keywords: number;
    clusters: number;
    briefs: number;
    openIssues: number;
    openRecommendations: number;
  };
  rationale: Record<string, string>;
}

export interface ProjectListSummary {
  pageCount: number;
  keywordCount: number;
  clusterCount: number;
  briefCount: number;
  openIssueCount: number;
  healthScore: number;
}

function pct(numerator: number, denominator: number): number {
  if (denominator === 0) return 0;
  return Math.round((numerator / denominator) * 100);
}

function clamp(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function createMetricsService(db: Database) {
  return {
    async getProjectMetrics(projectId: string): Promise<ProjectMetrics | null> {
      const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
      if (!project) return null;

      // Counts
      const [pageC] = await db.select({ c: count() }).from(pages).where(eq(pages.projectId, projectId));
      const [kwC] = await db.select({ c: count() }).from(keywords).where(eq(keywords.projectId, projectId));
      const [clC] = await db.select({ c: count() }).from(keywordClusters).where(eq(keywordClusters.projectId, projectId));
      const [brC] = await db.select({ c: count() }).from(contentBriefs).where(eq(contentBriefs.projectId, projectId));

      const totalPages = pageC?.c ?? 0;
      const totalKw = kwC?.c ?? 0;
      const totalClusters = clC?.c ?? 0;
      const totalBriefs = brC?.c ?? 0;

      // Page metadata coverage
      const [withTitle] = await db.select({ c: count() }).from(pages)
        .where(and(eq(pages.projectId, projectId), isNotNull(pages.title)));
      const [withMeta] = await db.select({ c: count() }).from(pages)
        .where(and(eq(pages.projectId, projectId), isNotNull(pages.metaDescription)));
      const pagesWithTitle = withTitle?.c ?? 0;
      const pagesWithMeta = withMeta?.c ?? 0;

      // Keyword clustering coverage
      const [clusteredKw] = await db.select({ c: count() }).from(keywords)
        .where(and(eq(keywords.projectId, projectId), isNotNull(keywords.clusterId)));

      // Sitemap imports
      const [smCount] = await db.select({ c: count() }).from(sitemapImports)
        .where(eq(sitemapImports.projectId, projectId));

      // Audit issues (latest run)
      const [latestRun] = await db.select().from(auditRuns)
        .where(eq(auditRuns.projectId, projectId))
        .orderBy(desc(auditRuns.createdAt)).limit(1);

      let criticalIssues = 0;
      let warningIssues = 0;
      let totalIssues = 0;
      if (latestRun) {
        const issues = await db.select({ severity: auditIssues.severity }).from(auditIssues)
          .where(eq(auditIssues.auditRunId, latestRun.id));
        totalIssues = issues.length;
        criticalIssues = issues.filter((i) => i.severity === 'critical').length;
        warningIssues = issues.filter((i) => i.severity === 'warning').length;
      }

      // Open recommendations
      const [openRecs] = await db.select({ c: count() }).from(recommendations)
        .where(and(eq(recommendations.projectId, projectId), eq(recommendations.status, 'open')));

      // ── Compute metrics ─────────────────────────────

      // Ingestion coverage: have we imported a sitemap and discovered pages?
      const ingestionCoverage = clamp(
        ((smCount?.c ?? 0) > 0 ? 40 : 0) +
        (totalPages > 0 ? 40 : 0) +
        (totalPages > 10 ? 20 : totalPages > 0 ? 10 : 0),
      );

      // Metadata coverage: % of pages with both title and meta description
      const metadataCoverage = totalPages > 0
        ? clamp(pct(pagesWithTitle, totalPages) * 0.6 + pct(pagesWithMeta, totalPages) * 0.4)
        : 0;

      // Keyword coverage: do keywords exist, are they clustered?
      const keywordCoverage = clamp(
        (totalKw > 0 ? 40 : 0) +
        (totalKw > 0 ? pct(clusteredKw?.c ?? 0, totalKw) * 0.6 : 0),
      );

      // Cluster coverage: % of keywords in clusters
      const clusterCoverage = totalKw > 0 ? pct(clusteredKw?.c ?? 0, totalKw) : 0;

      // Brief coverage: % of clusters with briefs
      const briefCoverage = totalClusters > 0 ? pct(totalBriefs, totalClusters) : 0;

      // Audit health: inverse of weighted issue severity
      const auditHealth = latestRun
        ? clamp(100 - (criticalIssues * 25) - (warningIssues * 10) - ((totalIssues - criticalIssues - warningIssues) * 2))
        : 0;

      // GEO readiness: composite of content structure readiness for generative engine visibility
      // Each component is 0-20, total 0-100
      const geoFaqScore = totalBriefs >= totalClusters && totalClusters > 0 ? 20 : totalBriefs > 0 ? Math.round((totalBriefs / Math.max(totalClusters, 1)) * 20) : 0;
      const geoTopicScore = totalClusters >= 5 ? 20 : totalClusters >= 3 ? 15 : totalClusters > 0 ? Math.round((totalClusters / 5) * 20) : 0;
      const geoLinkScore = totalPages >= 20 ? 20 : totalPages >= 5 ? 15 : totalPages > 0 ? Math.round((totalPages / 20) * 20) : 0;
      const geoBriefScore = Math.round(briefCoverage * 0.2);
      const geoMetaScore = Math.round(metadataCoverage * 0.2);
      const geoReadiness = clamp(geoFaqScore + geoTopicScore + geoLinkScore + geoBriefScore + geoMetaScore);

      // Health score: weighted composite
      const healthScore = clamp(Math.round(
        ingestionCoverage * 0.15 +
        metadataCoverage * 0.15 +
        keywordCoverage * 0.15 +
        clusterCoverage * 0.10 +
        briefCoverage * 0.10 +
        auditHealth * 0.15 +
        geoReadiness * 0.20,
      ));

      return {
        healthScore,
        ingestionCoverage,
        metadataCoverage,
        keywordCoverage,
        clusterCoverage,
        briefCoverage,
        auditHealth,
        geoReadiness,
        counts: {
          pages: totalPages,
          keywords: totalKw,
          clusters: totalClusters,
          briefs: totalBriefs,
          openIssues: totalIssues,
          openRecommendations: openRecs?.c ?? 0,
        },
        rationale: {
          healthScore: 'Weighted composite: ingestion 15%, metadata 15%, keywords 15%, clusters 10%, briefs 10%, audit 15%, GEO 20%',
          ingestionCoverage: 'Sitemap imported (40pts) + pages discovered (40pts) + 10+ pages (20pts)',
          metadataCoverage: 'Title coverage (60%) + meta description coverage (40%)',
          keywordCoverage: 'Keywords exist (40pts) + clustering rate (60%)',
          clusterCoverage: '% of keywords assigned to clusters',
          briefCoverage: '% of clusters with generated briefs',
          auditHealth: '100 - (critical*25 + warning*10 + info*2). 0 if no audit run.',
          geoReadiness: 'FAQ/brief coverage (0-20) + topic breadth (0-20) + internal link base (0-20) + brief completeness (0-20) + metadata (0-20)',
        },
      };
    },

    async getProjectListSummaries(projectIds: string[]): Promise<Map<string, ProjectListSummary>> {
      const result = new Map<string, ProjectListSummary>();

      for (const pid of projectIds) {
        const [pc] = await db.select({ c: count() }).from(pages).where(eq(pages.projectId, pid));
        const [kc] = await db.select({ c: count() }).from(keywords).where(eq(keywords.projectId, pid));
        const [cc] = await db.select({ c: count() }).from(keywordClusters).where(eq(keywordClusters.projectId, pid));
        const [bc] = await db.select({ c: count() }).from(contentBriefs).where(eq(contentBriefs.projectId, pid));

        const [latestRun] = await db.select({ id: auditRuns.id }).from(auditRuns)
          .where(eq(auditRuns.projectId, pid))
          .orderBy(desc(auditRuns.createdAt)).limit(1);
        let issueCount = 0;
        if (latestRun) {
          const [ic] = await db.select({ c: count() }).from(auditIssues).where(eq(auditIssues.auditRunId, latestRun.id));
          issueCount = ic?.c ?? 0;
        }

        const totalPages = pc?.c ?? 0;
        const totalKw = kc?.c ?? 0;
        const totalClusters = cc?.c ?? 0;
        const totalBriefs = bc?.c ?? 0;
        const hasSitemap = totalPages > 0 ? 40 : 0;
        const simpleHealth = clamp(Math.round(
          (hasSitemap + (totalPages > 10 ? 20 : 0)) * 0.3 +
          (totalKw > 0 ? 30 : 0) * 0.25 +
          (totalClusters > 0 ? 30 : 0) * 0.2 +
          (totalBriefs > 0 ? 30 : 0) * 0.15 +
          (issueCount === 0 && latestRun ? 30 : 0) * 0.1,
        ));

        result.set(pid, {
          pageCount: totalPages,
          keywordCount: totalKw,
          clusterCount: totalClusters,
          briefCount: totalBriefs,
          openIssueCount: issueCount,
          healthScore: simpleHealth,
        });
      }

      return result;
    },
  };
}

export type MetricsService = ReturnType<typeof createMetricsService>;
