'use client';

import { useState } from 'react';
import type { SitemapImport } from '@seo-ao/types';
import { api, ApiError } from '@/lib/api';
import { useJobPoll } from '@/lib/use-job-poll';
import { StatusBadge, FeedbackMessage, type FeedbackMsg } from './shared';

export interface SitemapSectionProps {
  projectId: string;
  sitemapImports: SitemapImport[];
  onRefresh: () => void;
}

export function SitemapSection({ projectId, sitemapImports, onRefresh }: SitemapSectionProps) {
  const [sourceUrl, setSourceUrl] = useState('');
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<FeedbackMsg>(null);

  const hasRunning = sitemapImports.some((si) => si.status === 'pending' || si.status === 'running');

  useJobPoll(hasRunning, onRefresh);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!sourceUrl.trim()) return;
    setImporting(true);
    setMessage(null);
    try {
      await api.post(`/api/projects/${projectId}/sitemaps`, { sourceUrl: sourceUrl.trim() });
      setMessage({ type: 'success', text: 'Sitemap import started...' });
      setSourceUrl('');
      onRefresh();
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof ApiError ? err.message : 'Failed to start import' });
    } finally {
      setImporting(false);
    }
  }

  return (
    <>
      <section>
        <h2 className="text-lg font-semibold">Import Sitemap</h2>
        <form onSubmit={handleSubmit} className="mt-3 flex gap-3">
          <input
            type="url"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://example.com/sitemap.xml"
            required
            className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
          />
          <button type="submit" disabled={importing} className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50">
            {importing ? 'Importing...' : 'Import'}
          </button>
        </form>
        <FeedbackMessage message={message} />
      </section>

      {sitemapImports.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Sitemap Imports</h2>
          <div className="mt-3 overflow-hidden rounded-md border border-gray-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-4 py-2 font-medium text-gray-600">Source URL</th>
                  <th className="px-4 py-2 font-medium text-gray-600">Status</th>
                  <th className="px-4 py-2 font-medium text-gray-600">Pages Found</th>
                  <th className="px-4 py-2 font-medium text-gray-600">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {sitemapImports.map((si) => (
                  <tr key={si.id}>
                    <td className="px-4 py-2 text-gray-700 max-w-xs truncate">{si.sourceUrl}</td>
                    <td className="px-4 py-2"><StatusBadge status={si.status} /></td>
                    <td className="px-4 py-2 text-gray-600">{si.pagesDiscovered}</td>
                    <td className="px-4 py-2 text-gray-400 text-xs">{new Date(si.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
