'use client';

import { useState } from 'react';
import type { KeywordCluster, ContentBrief } from '@seo-ao/types';
import { api, ApiError } from '@/lib/api';
import { useJobPoll } from '@/lib/use-job-poll';
import { StatusBadge, FeedbackMessage, type FeedbackMsg } from './shared';

export interface ClusterWithKeywords extends KeywordCluster {
  primaryKeyword: string | null;
  keywords: string[];
}

export interface ClustersSectionProps {
  projectId: string;
  clusters: ClusterWithKeywords[];
  briefs: ContentBrief[];
  hasKeywords: boolean;
  onRefresh: () => void;
}

export function ClustersSection({ projectId, clusters, briefs, hasKeywords, onRefresh }: ClustersSectionProps) {
  const [clustering, setClustering] = useState(false);
  const [clusterMsg, setClusterMsg] = useState<FeedbackMsg>(null);
  const [generatingBriefFor, setGeneratingBriefFor] = useState<string | null>(null);
  const [briefMsg, setBriefMsg] = useState<FeedbackMsg>(null);
  const [pollActive, setPollActive] = useState(false);

  useJobPoll(pollActive, () => { onRefresh(); setPollActive(false); }, 4000);

  async function handleGenerate() {
    setClustering(true);
    setClusterMsg(null);
    try {
      await api.post(`/api/projects/${projectId}/clusters/generate`, {});
      setClusterMsg({ type: 'success', text: 'Clustering started...' });
      setPollActive(true);
      onRefresh();
    } catch (err) {
      setClusterMsg({ type: 'error', text: err instanceof ApiError ? err.message : 'Failed to start clustering' });
    } finally {
      setClustering(false);
    }
  }

  async function handleGenerateBrief(clusterId: string) {
    setGeneratingBriefFor(clusterId);
    setBriefMsg(null);
    try {
      await api.post(`/api/projects/${projectId}/briefs/generate`, { clusterId });
      setBriefMsg({ type: 'success', text: 'Brief generation started...' });
      setPollActive(true);
      onRefresh();
    } catch (err) {
      setBriefMsg({ type: 'error', text: err instanceof ApiError ? err.message : 'Failed to start brief generation' });
    } finally {
      setGeneratingBriefFor(null);
    }
  }

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          Keyword Clusters {clusters.length > 0 && <span className="text-sm font-normal text-gray-400">({clusters.length})</span>}
        </h2>
        <div className="flex items-center gap-3">
          {clusters.length > 0 && (
            <button onClick={onRefresh} className="text-xs text-gray-500 hover:text-gray-700">Refresh</button>
          )}
          <button
            onClick={handleGenerate}
            disabled={clustering || !hasKeywords}
            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {clustering ? 'Clustering...' : clusters.length > 0 ? 'Re-cluster' : 'Generate Clusters'}
          </button>
        </div>
      </div>
      <FeedbackMessage message={clusterMsg} />
      <FeedbackMessage message={briefMsg} />

      {!hasKeywords && clusters.length === 0 && (
        <p className="mt-3 text-sm text-gray-400">Import keywords first, then generate clusters.</p>
      )}

      {clusters.length > 0 && (
        <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clusters.map((c) => (
            <div key={c.id} className="rounded-md border border-gray-200 bg-white p-4">
              <div className="flex items-start justify-between">
                <h3 className="font-medium text-gray-900">{c.name}</h3>
                <StatusBadge status={c.status} />
              </div>
              {c.primaryKeyword && (
                <p className="mt-1 text-xs text-gray-500">Primary: {c.primaryKeyword}</p>
              )}
              <p className="mt-1 text-xs text-gray-400">{c.keywordCount} keyword{c.keywordCount === 1 ? '' : 's'}</p>
              {c.keywords.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {c.keywords.slice(0, 8).map((kw) => (
                    <span key={kw} className="inline-flex rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">
                      {kw}
                    </span>
                  ))}
                  {c.keywords.length > 8 && (
                    <span className="inline-flex rounded bg-gray-50 px-1.5 py-0.5 text-xs text-gray-400">
                      +{c.keywords.length - 8} more
                    </span>
                  )}
                </div>
              )}
              <button
                onClick={() => handleGenerateBrief(c.id)}
                disabled={generatingBriefFor === c.id}
                className="mt-3 w-full rounded border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                {generatingBriefFor === c.id ? 'Generating...' : briefs.some((b) => b.clusterId === c.id) ? 'Regenerate Brief' : 'Generate Brief'}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
