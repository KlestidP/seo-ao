'use client';

import { useState } from 'react';
import type { Keyword } from '@seo-ao/types';
import { api, ApiError } from '@/lib/api';
import { FeedbackMessage, Pagination, type FeedbackMsg } from './shared';

interface KeywordImportResponse {
  data: { imported: number; duplicatesSkipped: number };
}

export interface KeywordsSectionProps {
  projectId: string;
  keywords: Keyword[];
  meta: { total: number; page: number; pageSize: number };
  onPageChange: (page: number) => void;
  onRefresh: () => void;
}

export function KeywordsSection({ projectId, keywords, meta, onPageChange, onRefresh }: KeywordsSectionProps) {
  const [input, setInput] = useState('');
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState<FeedbackMsg>(null);

  const totalPages = Math.ceil(meta.total / meta.pageSize);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const raw = input.trim();
    if (!raw) return;

    const kws = raw.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
    if (kws.length === 0) return;

    setImporting(true);
    setMessage(null);
    try {
      const res = await api.post<KeywordImportResponse>(`/api/projects/${projectId}/keywords`, { keywords: kws });
      setMessage({
        type: 'success',
        text: `Imported ${res.data.imported} keywords${res.data.duplicatesSkipped > 0 ? ` (${res.data.duplicatesSkipped} duplicates skipped)` : ''}.`,
      });
      setInput('');
      onRefresh();
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof ApiError ? err.message : 'Failed to import keywords' });
    } finally {
      setImporting(false);
    }
  }

  return (
    <section>
      <h2 className="text-lg font-semibold">Keywords</h2>
      <form onSubmit={handleSubmit} className="mt-3">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={"Enter keywords, one per line or comma-separated:\nbest seo tools\ntechnical seo audit\nseo ai software"}
          rows={4}
          className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
        />
        <div className="mt-2 flex items-center gap-3">
          <button type="submit" disabled={importing} className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50">
            {importing ? 'Importing...' : 'Import Keywords'}
          </button>
          <span className="text-xs text-gray-400">One per line or comma-separated</span>
        </div>
      </form>
      <FeedbackMessage message={message} />

      <div className="mt-4">
        <p className="text-sm font-medium text-gray-600">
          {meta.total > 0 ? `${meta.total} keyword${meta.total === 1 ? '' : 's'}` : ''}
        </p>

        {keywords.length === 0 && !importing ? (
          <p className="mt-2 text-sm text-gray-400">No keywords imported yet.</p>
        ) : keywords.length > 0 ? (
          <>
            <div className="mt-2 overflow-hidden rounded-md border border-gray-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 font-medium text-gray-600">Keyword</th>
                    <th className="px-4 py-2 font-medium text-gray-600">Normalized</th>
                    <th className="px-4 py-2 font-medium text-gray-600">Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {keywords.map((kw) => (
                    <tr key={kw.id} className="hover:bg-gray-50">
                      <td className="px-4 py-2 text-gray-700">{kw.term}</td>
                      <td className="px-4 py-2 text-gray-400">{kw.normalizedTerm}</td>
                      <td className="px-4 py-2 text-gray-400">{kw.source ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination current={meta.page} total={totalPages} onNavigate={onPageChange} />
          </>
        ) : null}
      </div>
    </section>
  );
}
