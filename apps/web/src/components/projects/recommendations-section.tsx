'use client';

import { useState } from 'react';
import type { Recommendation } from '@seo-ao/types';
import { api, ApiError } from '@/lib/api';
import { FeedbackMessage, type FeedbackMsg } from './shared';

interface GenerateResponse {
  data: { generated: number };
}

export interface RecommendationsSectionProps {
  projectId: string;
  recommendations: Recommendation[];
  onRefresh: () => void;
}

const impactColors: Record<string, string> = {
  high: 'bg-red-100 text-red-700',
  medium: 'bg-yellow-100 text-yellow-700',
  low: 'bg-gray-100 text-gray-600',
};

const effortColors: Record<string, string> = {
  high: 'bg-red-50 text-red-600',
  medium: 'bg-yellow-50 text-yellow-600',
  low: 'bg-green-50 text-green-600',
};

const typeLabels: Record<string, string> = {
  technical_fix: 'Technical',
  content_gap: 'Content',
  clustering_gap: 'Clustering',
  brief_gap: 'Brief',
  coverage_gap: 'Coverage',
  metadata_fix: 'Metadata',
  workflow_gap: 'Workflow',
};

export function RecommendationsSection({ projectId, recommendations, onRefresh }: RecommendationsSectionProps) {
  const [generating, setGenerating] = useState(false);
  const [message, setMessage] = useState<FeedbackMsg>(null);

  const openRecs = recommendations.filter((r) => r.status === 'open');
  const doneRecs = recommendations.filter((r) => r.status === 'done');

  async function handleGenerate() {
    setGenerating(true);
    setMessage(null);
    try {
      const res = await api.post<GenerateResponse>(`/api/projects/${projectId}/recommendations/generate`, {});
      setMessage({ type: 'success', text: `Generated ${res.data.generated} recommendation(s).` });
      onRefresh();
    } catch (err) {
      setMessage({ type: 'error', text: err instanceof ApiError ? err.message : 'Failed to generate' });
    } finally {
      setGenerating(false);
    }
  }

  async function handleDismiss(recId: string) {
    await api.patch(`/api/projects/${projectId}/recommendations/${recId}`, { status: 'dismissed' });
    onRefresh();
  }

  async function handleDone(recId: string) {
    await api.patch(`/api/projects/${projectId}/recommendations/${recId}`, { status: 'done' });
    onRefresh();
  }

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          Recommendations {openRecs.length > 0 && <span className="text-sm font-normal text-gray-400">({openRecs.length} open)</span>}
        </h2>
        <div className="flex items-center gap-3">
          {recommendations.length > 0 && (
            <button onClick={onRefresh} className="text-xs text-gray-500 hover:text-gray-700">Refresh</button>
          )}
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {generating ? 'Generating...' : recommendations.length > 0 ? 'Regenerate' : 'Generate Recommendations'}
          </button>
        </div>
      </div>
      <FeedbackMessage message={message} />

      {recommendations.length === 0 ? (
        <p className="mt-3 text-sm text-gray-400">No recommendations yet. Click &ldquo;Generate Recommendations&rdquo; to analyze your project.</p>
      ) : (
        <div className="mt-3 space-y-2">
          {openRecs.map((rec) => (
            <RecCard key={rec.id} rec={rec} onDismiss={handleDismiss} onDone={handleDone} />
          ))}
          {doneRecs.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium uppercase text-gray-400 mb-2">{doneRecs.length} completed</p>
              {doneRecs.map((rec) => (
                <div key={rec.id} className="rounded-md border border-gray-100 bg-gray-50 px-4 py-2 mb-1 opacity-60">
                  <span className="text-sm text-gray-500 line-through">{rec.title}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function RecCard({ rec, onDismiss, onDone }: { rec: Recommendation; onDismiss: (id: string) => void; onDone: (id: string) => void }) {
  return (
    <div className="rounded-md border border-gray-200 bg-white px-4 py-3">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-flex w-8 justify-center rounded bg-gray-900 px-1.5 py-0.5 text-xs font-bold text-white">
            {rec.priorityScore}
          </span>
          <span className={`inline-flex rounded px-2 py-0.5 text-xs font-medium ${impactColors[rec.impact] ?? ''}`}>
            {rec.impact}
          </span>
          <span className={`inline-flex rounded px-2 py-0.5 text-xs ${effortColors[rec.effort] ?? ''}`}>
            {rec.effort} effort
          </span>
          <span className="inline-flex rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-500">
            {typeLabels[rec.type] ?? rec.type}
          </span>
        </div>
        <div className="flex gap-1">
          <button onClick={() => onDone(rec.id)} className="rounded px-2 py-1 text-xs text-green-600 hover:bg-green-50">Done</button>
          <button onClick={() => onDismiss(rec.id)} className="rounded px-2 py-1 text-xs text-gray-400 hover:bg-gray-50">Dismiss</button>
        </div>
      </div>
      <h3 className="mt-2 text-sm font-medium text-gray-900">{rec.title}</h3>
      <p className="mt-1 text-sm text-gray-600">{rec.description}</p>
      <p className="mt-1 text-xs text-gray-400">{rec.rationale}</p>
      <p className="mt-2 text-sm text-gray-700">
        <span className="font-medium">Action:</span> {rec.recommendedAction}
      </p>
    </div>
  );
}
