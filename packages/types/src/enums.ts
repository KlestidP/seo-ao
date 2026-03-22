export enum ProjectStatus {
  Active = 'active',
  Paused = 'paused',
  Archived = 'archived',
}

export enum JobStatus {
  Pending = 'pending',
  Running = 'running',
  Completed = 'completed',
  Failed = 'failed',
}

export enum JobType {
  SitemapImport = 'sitemap_import',
  PageCrawl = 'page_crawl',
  KeywordClustering = 'keyword_clustering',
  BriefGeneration = 'brief_generation',
  AuditRun = 'audit_run',
}

export enum AuditSeverity {
  Critical = 'critical',
  Warning = 'warning',
  Info = 'info',
}

export enum AuditCategory {
  Technical = 'technical',
  Content = 'content',
  OnPage = 'on_page',
  Performance = 'performance',
}

export enum SearchIntent {
  Informational = 'informational',
  Navigational = 'navigational',
  Commercial = 'commercial',
  Transactional = 'transactional',
}

export enum PageStatus {
  Discovered = 'discovered',
  Crawled = 'crawled',
  Analyzed = 'analyzed',
  Error = 'error',
}
