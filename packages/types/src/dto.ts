// ─── Project DTOs ────────────────────────────────────
export interface CreateProjectInput {
  name: string;
  domain: string;
  targetCountry?: string;
  targetLanguage?: string;
  competitors?: string[];
}

export interface UpdateProjectInput {
  name?: string;
  targetCountry?: string;
  targetLanguage?: string;
}

// ─── Sitemap DTOs ────────────────────────────────────
export interface ImportSitemapInput {
  projectId: string;
  sourceUrl: string;
}

// ─── Keyword DTOs ────────────────────────────────────
export interface ImportKeywordsInput {
  keywords: string[];
}

export interface ClusterKeywordsInput {
  projectId: string;
}

// ─── Brief DTOs ──────────────────────────────────────
export interface GenerateBriefInput {
  projectId: string;
  targetKeyword: string;
  pageId?: string;
  clusterId?: string;
}

// ─── Audit DTOs ──────────────────────────────────────
export interface RunAuditInput {
  projectId: string;
  pageIds?: string[];  // if empty, audit all pages
}

// ─── API Response Wrapper ────────────────────────────
export interface ApiResponse<T> {
  data: T;
  meta?: {
    total?: number;
    page?: number;
    pageSize?: number;
  };
}

export interface ApiError {
  error: string;
  message: string;
  statusCode: number;
}
