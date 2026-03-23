'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import type { Project, Page, SitemapImport, Competitor, Keyword, ContentBrief, AuditRun, AuditIssue, Recommendation } from '@seo-ao/types';

import { ProjectHeader } from '@/components/projects/project-header';
import { SitemapSection } from '@/components/projects/sitemap-section';
import { PagesSection } from '@/components/projects/pages-section';
import { KeywordsSection } from '@/components/projects/keywords-section';
import { ClustersSection, type ClusterWithKeywords } from '@/components/projects/clusters-section';
import { BriefsSection } from '@/components/projects/briefs-section';
import { AuditSection } from '@/components/projects/audit-section';
import { RecommendationsSection } from '@/components/projects/recommendations-section';
import { MetricsSection, type ProjectMetrics } from '@/components/projects/metrics-section';

interface ProjectDetailResponse {
  data: Project & { competitors: Competitor[] };
}

interface SitemapListResponse {
  data: SitemapImport[];
}

interface PageListResponse {
  data: Page[];
  meta: { total: number; page: number; pageSize: number };
}

interface KeywordListResponse {
  data: Keyword[];
  meta: { total: number; page: number; pageSize: number };
}

interface ClusterListResponse {
  data: ClusterWithKeywords[];
}

interface BriefWithCluster extends ContentBrief {
  clusterName: string | null;
}

interface BriefListResponse {
  data: BriefWithCluster[];
}

interface AuditRunListResponse {
  data: AuditRun[];
}

interface AuditIssueListResponse {
  data: AuditIssue[];
}

interface RecListResponse {
  data: Recommendation[];
}

interface MetricsResponse {
  data: ProjectMetrics;
}

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();

  const [project, setProject] = useState<(Project & { competitors: Competitor[] }) | null>(null);
  const [sitemapImports, setSitemapImports] = useState<SitemapImport[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [pageMeta, setPageMeta] = useState({ total: 0, page: 1, pageSize: 50 });
  const [kwList, setKwList] = useState<Keyword[]>([]);
  const [kwMeta, setKwMeta] = useState({ total: 0, page: 1, pageSize: 100 });
  const [clusters, setClusters] = useState<ClusterWithKeywords[]>([]);
  const [briefs, setBriefs] = useState<BriefWithCluster[]>([]);
  const [auditRunsList, setAuditRunsList] = useState<AuditRun[]>([]);
  const [auditIssuesList, setAuditIssuesList] = useState<AuditIssue[]>([]);
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [metrics, setMetrics] = useState<ProjectMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [projectRes, sitemapsRes, pagesRes, kwRes, clusterRes, briefRes, auditRunsRes, auditIssuesRes, recsRes, metricsRes] = await Promise.all([
        api.get<ProjectDetailResponse>(`/api/projects/${id}`),
        api.get<SitemapListResponse>(`/api/projects/${id}/sitemaps`),
        api.get<PageListResponse>(`/api/projects/${id}/pages?page=1&pageSize=50`),
        api.get<KeywordListResponse>(`/api/projects/${id}/keywords?page=1&pageSize=100`),
        api.get<ClusterListResponse>(`/api/projects/${id}/clusters`),
        api.get<BriefListResponse>(`/api/projects/${id}/briefs`),
        api.get<AuditRunListResponse>(`/api/projects/${id}/audits`),
        api.get<AuditIssueListResponse>(`/api/projects/${id}/audits/issues`),
        api.get<RecListResponse>(`/api/projects/${id}/recommendations`),
        api.get<MetricsResponse>(`/api/projects/${id}/metrics`).catch(() => ({ data: null as ProjectMetrics | null })),
      ]);
      setProject(projectRes.data);
      setSitemapImports(sitemapsRes.data);
      setPages(pagesRes.data);
      setPageMeta(pagesRes.meta);
      setKwList(kwRes.data);
      setKwMeta(kwRes.meta);
      setClusters(clusterRes.data);
      setBriefs(briefRes.data);
      setAuditRunsList(auditRunsRes.data);
      setAuditIssuesList(auditIssuesRes.data);
      setRecs(recsRes.data);
      setMetrics(metricsRes.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load project');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadData(); }, [loadData]);

  async function loadPage(pageNum: number) {
    try {
      const res = await api.get<PageListResponse>(`/api/projects/${id}/pages?page=${pageNum}&pageSize=50`);
      setPages(res.data);
      setPageMeta(res.meta);
    } catch { /* keep existing */ }
  }

  async function loadKwPage(pageNum: number) {
    try {
      const res = await api.get<KeywordListResponse>(`/api/projects/${id}/keywords?page=${pageNum}&pageSize=100`);
      setKwList(res.data);
      setKwMeta(res.meta);
    } catch { /* keep existing */ }
  }

  if (loading) return <p className="text-sm text-gray-500">Loading project...</p>;
  if (error) return <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>;
  if (!project) return <div className="text-sm text-gray-500">Project not found.</div>;

  return (
    <div className="space-y-8">
      <ProjectHeader project={project} />
      <MetricsSection metrics={metrics} />
      <RecommendationsSection projectId={id} recommendations={recs} onRefresh={loadData} />
      <SitemapSection projectId={id} sitemapImports={sitemapImports} onRefresh={loadData} />
      <PagesSection projectId={id} pages={pages} meta={pageMeta} onPageChange={loadPage} onRefresh={loadData} />
      <KeywordsSection projectId={id} keywords={kwList} meta={kwMeta} onPageChange={loadKwPage} onRefresh={loadData} />
      <ClustersSection projectId={id} clusters={clusters} briefs={briefs} hasKeywords={kwMeta.total > 0} onRefresh={loadData} />
      <BriefsSection briefs={briefs} message={null} onRefresh={loadData} />
      <AuditSection projectId={id} auditRuns={auditRunsList} issues={auditIssuesList} onRefresh={loadData} />
    </div>
  );
}
