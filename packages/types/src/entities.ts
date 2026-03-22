import {
  ProjectStatus,
  JobStatus,
  JobType,
  SearchIntent,
  PageStatus,
} from './enums';

// ─── User ────────────────────────────────────────────
export interface User {
  id: string;
  email: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Project ─────────────────────────────────────────
export interface Project {
  id: string;
  userId: string;
  name: string;
  domain: string;
  targetCountry: string | null;
  targetLanguage: string | null;
  status: ProjectStatus;
  createdAt: Date;
  updatedAt: Date;
}

// ─── Competitor ──────────────────────────────────────
export interface Competitor {
  id: string;
  projectId: string;
  domain: string;
  name: string | null;
  createdAt: Date;
}

// ─── Page ────────────────────────────────────────────
export interface Page {
  id: string;
  projectId: string;
  url: string;
  path: string;
  title: string | null;
  metaDescription: string | null;
  status: PageStatus;
  statusCode: number | null;
  lastCrawledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

// ─── SitemapImport ───────────────────────────────────
export interface SitemapImport {
  id: string;
  projectId: string;
  sourceUrl: string;
  status: JobStatus;
  pagesDiscovered: number;
  startedAt: Date | null;
  finishedAt: Date | null;
  createdAt: Date;
}

// ─── Keyword ─────────────────────────────────────────
export interface Keyword {
  id: string;
  projectId: string;
  clusterId: string | null;
  term: string;
  normalizedTerm: string;
  intent: SearchIntent | null;
  source: string | null;
  createdAt: Date;
}

// ─── KeywordCluster ──────────────────────────────────
export interface KeywordCluster {
  id: string;
  projectId: string;
  name: string;
  primaryKeywordId: string | null;
  keywordCount: number;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── ContentBrief ────────────────────────────────────
export interface BriefOutlineItem {
  heading: string;
  notes?: string;
}

export interface BriefFaqItem {
  question: string;
  answer: string;
}

export interface ContentBrief {
  id: string;
  projectId: string;
  clusterId: string;
  targetKeyword: string;
  searchIntent: string | null;
  title: string;
  h1: string;
  summary: string;
  outline: BriefOutlineItem[];
  faqItems: BriefFaqItem[];
  internalLinks: string[];
  notes: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── AuditRun ────────────────────────────────────────
export interface AuditRunSummary {
  totalPages: number;
  pagesWithIssues: number;
  critical: number;
  warning: number;
  info: number;
}

export interface AuditRun {
  id: string;
  projectId: string;
  status: string;
  issuesFound: number;
  summary: AuditRunSummary | null;
  startedAt: Date | null;
  finishedAt: Date | null;
  createdAt: Date;
}

// ─── AuditIssue ──────────────────────────────────────
export interface AuditIssue {
  id: string;
  auditRunId: string;
  projectId: string;
  pageId: string | null;
  category: string;
  severity: string;
  title: string;
  description: string;
  recommendation: string | null;
  createdAt: Date;
}

// ─── Recommendation ──────────────────────────────────
export interface Recommendation {
  id: string;
  projectId: string;
  auditRunId: string | null;
  pageId: string | null;
  type: string;
  title: string;
  description: string;
  rationale: string;
  recommendedAction: string;
  priorityScore: number;
  impact: string;
  effort: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─── JobRun ──────────────────────────────────────────
export interface JobRun {
  id: string;
  projectId: string;
  type: JobType;
  status: JobStatus;
  payload: Record<string, unknown>;
  result: Record<string, unknown> | null;
  error: string | null;
  startedAt: Date | null;
  finishedAt: Date | null;
  createdAt: Date;
}
