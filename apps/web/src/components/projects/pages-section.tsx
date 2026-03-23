'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Page } from '@seo-ao/types';
import { api, ApiError } from '@/lib/api';
import { useJobPoll } from '@/lib/use-job-poll';
import { StatusBadge, Pagination, FeedbackMessage, type FeedbackMsg } from './shared';

export interface PagesSectionProps {
  projectId: string;
  pages: Page[];
  meta: { total: number; page: number; pageSize: number };
  onPageChange: (page: number) => void;
  onRefresh: () => void;
}

export function PagesSection({ projectId, pages, meta, onPageChange, onRefresh }: PagesSectionProps) {
  const totalPages = Math.ceil(meta.total / meta.pageSize);
  const [crawling, setCrawling] = useState(false);
  const [message, setMessage] = useState<FeedbackMsg>(null);
  const [pollActive, setPollActive] = useState(false);

  const discoveredCount = pages.filter((p) => p.status === 'discovered').length;

  useJobPoll(pollActive, () => {
    onRefresh();
    // Stop polling once no more discovered pages
    if (discoveredCount === 0) setPollActive(false);
  }, 4000);

  async function handleCrawl() {
    setCrawling(true);
    setMessage(null);
    try {
      await api.post(`/api/projects/${projectId}/pages/crawl`, {});
      setMessage({ type: 'success', text: 'Page crawl started. Fetching titles and meta descriptions...' });
      setPollActive(true);
      onRefresh();
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof ApiError ? err.message : 'Failed to start crawl' });
    } finally {
      setCrawling(false);
    }
  }

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          Pages {meta.total > 0 && <span className="text-sm font-normal text-gray-400">({meta.total})</span>}
        </h2>
        <div className="flex items-center gap-3">
          {meta.total > 0 && (
            <button onClick={onRefresh} className="text-xs text-gray-500 hover:text-gray-700">Refresh</button>
          )}
          {meta.total > 0 && (
            <button
              onClick={handleCrawl}
              disabled={crawling}
              className="rounded-md bg-gray-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {crawling ? 'Crawling...' : discoveredCount > 0 ? `Crawl ${discoveredCount} Pages` : 'Re-crawl Pages'}
            </button>
          )}
        </div>
      </div>
      <FeedbackMessage message={message} />

      {pages.length === 0 ? (
        <p className="mt-3 text-sm text-gray-400">No pages discovered yet. Import a sitemap to get started.</p>
      ) : (
        <>
          <div className="mt-3 overflow-hidden rounded-md border border-gray-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-4 py-2 font-medium text-gray-600">Path</th>
                  <th className="px-4 py-2 font-medium text-gray-600">Title</th>
                  <th className="px-4 py-2 font-medium text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pages.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 text-gray-700 max-w-xs truncate" title={p.url}>
                      <Link href={`/projects/${projectId}/pages/${p.id}`} className="hover:underline">{p.path}</Link>
                    </td>
                    <td className="px-4 py-2 text-gray-500 max-w-sm truncate">{p.title ?? <span className="text-gray-300">--</span>}</td>
                    <td className="px-4 py-2"><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination current={meta.page} total={totalPages} onNavigate={onPageChange} />
        </>
      )}
    </section>
  );
}
