'use client';

import { useState } from 'react';
import type { AuditRun, AuditIssue, AuditRunSummary } from '@seo-ao/types';
import { api, ApiError } from '@/lib/api';
import { useJobPoll } from '@/lib/use-job-poll';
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
  const [showHistory, setShowHistory] = useState(false);

  const completedRuns = auditRuns.filter((r) => r.status === 'completed');
  const latestRun = completedRuns[0] ?? null;
  const previousRun = completedRuns[1] ?? null;
  const hasRunningAudit = auditRuns.some((r) => r.status === 'pending' || r.status === 'running');

  useJobPoll(hasRunningAudit, onRefresh);

  const summary = latestRun?.summary as AuditRunSummary | null;
  const prevSummary = previousRun?.summary as AuditRunSummary | null;
  const sortedIssues = [...issues].sort((a, b) => (severityOrder[a.severity] ?? 9) - (severityOrder[b.severity] ?? 9));

  async function handleRunAudit() {
    setRunning(true);
    setMessage(null);
    try {
      await api.post(`/api/projects/${projectId}/audits/run`, {});
      setMessage({ type: 'success', text: 'Audit started...' });
      onRefresh();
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
          {completedRuns.length > 1 && (
            <button onClick={() => setShowHistory(!showHistory)} className="text-xs text-gray-500 hover:text-gray-700">
              {showHistory ? 'Hide History' : `History (${completedRuns.length})`}
            </button>
          )}
          {latestRun && (
            <button onClick={onRefresh} className="text-xs text-gray-500 hover:text-gray-700">Refresh</button>
          )}
          <button
            onClick={handleRunAudit}
            disabled={running || hasRunningAudit}
            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {running || hasRunningAudit ? 'Running...' : latestRun ? 'Re-run Audit' : 'Run Audit'}
          </button>
        </div>
      </div>
      <FeedbackMessage message={message} />

      {/* Summary bar with trend */}
      {latestRun && summary && (
        <div className="mt-3 rounded-md border border-gray-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <div className="text-sm">
              <span className="font-medium text-gray-700">Latest audit: </span>
              <StatusBadge status={latestRun.status} />
              <span className="ml-2 text-gray-400 text-xs">{new Date(latestRun.createdAt).toLocaleString()}</span>
            </div>
            <div className="flex gap-4 text-sm">
              <TrendStat label="critical" value={summary.critical} prev={prevSummary?.critical} color="text-red-600" />
              <TrendStat label="warnings" value={summary.warning} prev={prevSummary?.warning} color="text-yellow-600" />
              <TrendStat label="info" value={summary.info} prev={prevSummary?.info} color="text-gray-500" />
            </div>
          </div>
          {summary.totalPages > 0 && (
            <p className="mt-2 text-xs text-gray-400">
              Scanned {summary.totalPages} pages, {summary.pagesWithIssues} with issues
            </p>
          )}
        </div>
      )}

      {/* Audit history */}
      {showHistory && completedRuns.length > 1 && (
        <div className="mt-3 overflow-hidden rounded-md border border-gray-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50">
              <tr>
                <th className="px-4 py-2 font-medium text-gray-600">Date</th>
                <th className="px-4 py-2 font-medium text-gray-600 text-center">Critical</th>
                <th className="px-4 py-2 font-medium text-gray-600 text-center">Warning</th>
                <th className="px-4 py-2 font-medium text-gray-600 text-center">Info</th>
                <th className="px-4 py-2 font-medium text-gray-600 text-center">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {completedRuns.map((run, idx) => {
                const s = run.summary as AuditRunSummary | null;
                return (
                  <tr key={run.id} className={idx === 0 ? 'bg-blue-50/30' : ''}>
                    <td className="px-4 py-2 text-gray-600 text-xs">
                      {new Date(run.createdAt).toLocaleString()}
                      {idx === 0 && <span className="ml-1 text-blue-600 font-medium">(latest)</span>}
                    </td>
                    <td className="px-4 py-2 text-center text-red-600">{s?.critical ?? 0}</td>
                    <td className="px-4 py-2 text-center text-yellow-600">{s?.warning ?? 0}</td>
                    <td className="px-4 py-2 text-center text-gray-500">{s?.info ?? 0}</td>
                    <td className="px-4 py-2 text-center font-medium">{run.issuesFound}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* No audit yet */}
      {!latestRun && !hasRunningAudit && (
        <p className="mt-3 text-sm text-gray-400">No audit has been run yet. Click &ldquo;Run Audit&rdquo; to check your project.</p>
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

function TrendStat({ label, value, prev, color }: { label: string; value: number; prev?: number; color: string }) {
  const diff = prev !== undefined ? value - prev : null;
  return (
    <span className="text-sm">
      <span className={`font-medium ${color}`}>{value}</span> {label}
      {diff !== null && diff !== 0 && (
        <span className={`ml-1 text-xs ${diff > 0 ? 'text-red-500' : 'text-green-500'}`}>
          {diff > 0 ? `+${diff}` : diff}
        </span>
      )}
    </span>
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
