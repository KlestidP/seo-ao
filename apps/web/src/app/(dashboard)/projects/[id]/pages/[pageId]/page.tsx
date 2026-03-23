'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';
import type { Page, AuditIssue } from '@seo-ao/types';
import { StatusBadge } from '@/components/projects/shared';

interface PageWithIssues extends Page {
  issues: AuditIssue[];
}

interface PageDetailResponse {
  data: PageWithIssues;
}

export default function PageDetailPage() {
  const { id: projectId, pageId } = useParams<{ id: string; pageId: string }>();
  const [page, setPage] = useState<PageWithIssues | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<PageDetailResponse>(`/api/projects/${projectId}/pages/${pageId}`)
      .then((res) => setPage(res.data))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load page'))
      .finally(() => setLoading(false));
  }, [projectId, pageId]);

  if (loading) return <p className="text-sm text-gray-500">Loading page...</p>;
  if (error) return <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>;
  if (!page) return <div className="text-sm text-gray-500">Page not found.</div>;

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Link href={`/projects/${projectId}`} className="hover:text-gray-700">Project</Link>
        <span>/</span>
        <span className="text-gray-700">Page Detail</span>
      </div>

      {/* Page info */}
      <div className="rounded-md border border-gray-200 bg-white p-5">
        <div className="flex items-start justify-between">
          <h1 className="text-lg font-bold text-gray-900 break-all">{page.url}</h1>
          <StatusBadge status={page.status} />
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase text-gray-400">Path</dt>
            <dd className="mt-0.5 text-sm text-gray-700">{page.path}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-gray-400">Status Code</dt>
            <dd className="mt-0.5 text-sm text-gray-700">{page.statusCode ?? 'Not crawled'}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium uppercase text-gray-400">Title</dt>
            <dd className="mt-0.5 text-sm text-gray-700">{page.title ?? <span className="text-gray-300">No title found</span>}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium uppercase text-gray-400">Meta Description</dt>
            <dd className="mt-0.5 text-sm text-gray-700">{page.metaDescription ?? <span className="text-gray-300">No meta description found</span>}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-gray-400">Last Crawled</dt>
            <dd className="mt-0.5 text-sm text-gray-700">{page.lastCrawledAt ? new Date(page.lastCrawledAt).toLocaleString() : 'Never'}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-gray-400">Discovered</dt>
            <dd className="mt-0.5 text-sm text-gray-700">{new Date(page.createdAt).toLocaleString()}</dd>
          </div>
        </dl>
      </div>

      {/* Audit Issues */}
      <div>
        <h2 className="text-lg font-semibold">
          Audit Issues {page.issues.length > 0 && <span className="text-sm font-normal text-gray-400">({page.issues.length})</span>}
        </h2>

        {page.issues.length === 0 ? (
          <p className="mt-2 text-sm text-gray-400">No issues found for this page.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {page.issues.map((issue) => (
              <div key={issue.id} className="rounded-md border border-gray-200 bg-white px-4 py-3">
                <div className="flex items-center gap-2">
                  <SeverityBadge severity={issue.severity ?? 'info'} />
                  <span className="inline-flex rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-500">
                    {(issue.category ?? '').replace('_', ' ')}
                  </span>
                  <span className="text-sm font-medium text-gray-900">{issue.title}</span>
                </div>
                <p className="mt-1 ml-24 text-sm text-gray-600">{issue.description}</p>
                {issue.recommendation && (
                  <p className="mt-1 ml-24 text-sm text-gray-400">{issue.recommendation}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SeverityBadge({ severity }: { severity: string }) {
  const colors: Record<string, string> = {
    critical: 'bg-red-100 text-red-700',
    warning: 'bg-yellow-100 text-yellow-700',
    info: 'bg-blue-50 text-blue-600',
  };
  return (
    <span className={`inline-flex w-16 justify-center rounded px-2 py-0.5 text-xs font-medium ${colors[severity] ?? 'bg-gray-100 text-gray-600'}`}>
      {severity}
    </span>
  );
}
