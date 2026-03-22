'use client';

import { useState } from 'react';
import type { AuditRun, AuditIssue, AuditRunSummary } from '@seo-ao/types';
import { api, ApiError } from '@/lib/api';
import { StatusBadge, FeedbackMessage, type FeedbackMsg } from './shared';

export interface AuditSectionProps {
  projectId: string;
  auditRuns: AuditRun[];
  issues: AuditIssue[];
  onRefresh: () => void;
}

const severityOrder: Record<string, number> = { critical: 0, warning: 1, info: 2 };

export function AuditSection({ projectId, auditRuns, issues, onRefresh }: AuditSectionProps) {
  const [running, setRunning] = useState(false);
  const [message, setMessage] = useState<FeedbackMsg>(null);

  const latestRun = auditRuns[0] ?? null;
  const summary = latestRun?.summary as AuditRunSummary | null;
  const sortedIssues = [...issues].sort((a, b) => (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9));

  async function handleRunAudit() {
    setRunning(true);
    setMessage(null);
    try {
      await api.post(`/api/projects/${projectId}/audits/run`, {});
      setMessage({ type: 'success', text: 'Audit started. Refreshing shortly...' });
      setTimeout(onRefresh, 3000);
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof ApiError ? err.message : 'Failed to start audit' });
    } finally {
      setRunning(false);
    }
  }

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">SEO Audit</h2>
        <div className="flex items-center gap-3">
          {latestRun && (
            <button onClick={onRefresh} className="text-xs text-gray-500 hover:text-gray-700">Refresh</button>
          )}
          <button
            onClick={handleRunAudit}
            disabled={running}
            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {running ? 'Running...' : latestRun ? 'Re-run Audit' : 'Run Audit'}
          </button>
        </div>
      </div>
      <FeedbackMessage message={message} />

      {/* Summary bar */}
      {latestRun && summary && (
        <div className="mt-3 flex items-center gap-4 rounded-md border border-gray-200 bg-white p-4">
          <div className="text-sm">
            <span className="font-medium text-gray-700">Last audit: </span>
            <StatusBadge status={latestRun.status} />
            <span className="ml-2 text-gray-400 text-xs">{new Date(latestRun.createdAt).toLocaleString()}</span>
          </div>
          <div className="ml-auto flex gap-4 text-sm">
            <span><span className="font-medium text-red-600">{summary.critical}</span> critical</span>
            <span><span className="font-medium text-yellow-600">{summary.warning}</span> warnings</span>
            <span><span className="font-medium text-gray-500">{summary.info}</span> info</span>
          </div>
        </div>
      )}

      {/* No audit yet */}
      {!latestRun && (
        <p className="mt-3 text-sm text-gray-400">No audit has been run yet. Click &ldquo;Run Audit&rdquo; to check your project for SEO issues.</p>
      )}

      {/* Issues list */}
      {sortedIssues.length > 0 && (
        <div className="mt-4 space-y-2">
          {sortedIssues.map((issue) => (
            <div key={issue.id} className="rounded-md border border-gray-200 bg-white px-4 py-3">
              <div className="flex items-start gap-2">
                <SeverityBadge severity={issue.severity} />
                <CategoryBadge category={issue.category} />
                <span className="text-sm font-medium text-gray-900">{issue.title}</span>
              </div>
              <p className="mt-1 text-sm text-gray-600 ml-[110px]">{issue.description}</p>
              {issue.recommendation && (
                <p className="mt-1 text-sm text-gray-400 ml-[110px]">{issue.recommendation}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {latestRun && latestRun.status === 'completed' && sortedIssues.length === 0 && (
        <p className="mt-3 text-sm text-green-600">No issues found. Your project looks good!</p>
      )}
    </section>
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

function CategoryBadge({ category }: { category: string }) {
  return (
    <span className="inline-flex w-20 justify-center rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-500">
      {category.replace('_', ' ')}
    </span>
  );
}
