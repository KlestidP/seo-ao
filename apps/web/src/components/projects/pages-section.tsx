'use client';

import type { Page } from '@seo-ao/types';
import { StatusBadge, Pagination } from './shared';

export interface PagesSectionProps {
  pages: Page[];
  meta: { total: number; page: number; pageSize: number };
  onPageChange: (page: number) => void;
  onRefresh: () => void;
}

export function PagesSection({ pages, meta, onPageChange, onRefresh }: PagesSectionProps) {
  const totalPages = Math.ceil(meta.total / meta.pageSize);

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          Pages {meta.total > 0 && <span className="text-sm font-normal text-gray-400">({meta.total})</span>}
        </h2>
        {meta.total > 0 && (
          <button onClick={onRefresh} className="text-xs text-gray-500 hover:text-gray-700">Refresh</button>
        )}
      </div>
      {pages.length === 0 ? (
        <p className="mt-3 text-sm text-gray-400">No pages discovered yet. Import a sitemap to get started.</p>
      ) : (
        <>
          <div className="mt-3 overflow-hidden rounded-md border border-gray-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-4 py-2 font-medium text-gray-600">URL</th>
                  <th className="px-4 py-2 font-medium text-gray-600">Path</th>
                  <th className="px-4 py-2 font-medium text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {pages.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-2 text-gray-700 max-w-md truncate">{p.url}</td>
                    <td className="px-4 py-2 text-gray-500 max-w-xs truncate">{p.path}</td>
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
