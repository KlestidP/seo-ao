'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';
import type { Project } from '@seo-ao/types';

interface ProjectWithSummary extends Project {
  summary: {
    pageCount: number;
    keywordCount: number;
    clusterCount: number;
    briefCount: number;
    openIssueCount: number;
    healthScore: number;
  };
}

interface ProjectListResponse {
  data: ProjectWithSummary[];
}

function HealthDot({ score }: { score: number }) {
  const color = score >= 70 ? 'bg-green-500' : score >= 40 ? 'bg-yellow-500' : score > 0 ? 'bg-red-500' : 'bg-gray-300';
  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${color}`} title={`Health: ${score}`} />;
}

export default function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectWithSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.get<ProjectListResponse>('/api/projects')
      .then((res) => setProjects(res.data))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load projects'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Projects</h1>
        <Link
          href="/projects/new"
          className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
        >
          New Project
        </Link>
      </div>

      <div className="mt-6">
        {loading && <p className="text-sm text-gray-500">Loading projects...</p>}

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && projects.length === 0 && (
          <div className="rounded-md border border-gray-200 bg-white p-8 text-center">
            <p className="text-gray-500">No projects yet.</p>
            <Link
              href="/projects/new"
              className="mt-3 inline-block text-sm font-medium text-gray-900 underline underline-offset-4 hover:text-gray-700"
            >
              Create your first project
            </Link>
          </div>
        )}

        {projects.length > 0 && (
          <div className="overflow-hidden rounded-md border border-gray-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="px-4 py-3 font-medium text-gray-600">Project</th>
                  <th className="px-4 py-3 font-medium text-gray-600">Domain</th>
                  <th className="px-4 py-3 font-medium text-gray-600 text-center">Health</th>
                  <th className="px-4 py-3 font-medium text-gray-600 text-center">Pages</th>
                  <th className="px-4 py-3 font-medium text-gray-600 text-center">Keywords</th>
                  <th className="px-4 py-3 font-medium text-gray-600 text-center">Clusters</th>
                  <th className="px-4 py-3 font-medium text-gray-600 text-center">Issues</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {projects.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <Link href={`/projects/${p.id}`} className="font-medium text-gray-900 hover:underline">
                        {p.name}
                      </Link>
                      {p.targetCountry && (
                        <span className="ml-2 text-xs text-gray-400">{p.targetCountry}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{p.domain}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <HealthDot score={p.summary.healthScore} />
                        <span className="text-xs text-gray-500">{p.summary.healthScore}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center text-gray-600">{p.summary.pageCount}</td>
                    <td className="px-4 py-3 text-center text-gray-600">{p.summary.keywordCount}</td>
                    <td className="px-4 py-3 text-center text-gray-600">{p.summary.clusterCount}</td>
                    <td className="px-4 py-3 text-center">
                      {p.summary.openIssueCount > 0 ? (
                        <span className="text-red-600">{p.summary.openIssueCount}</span>
                      ) : (
                        <span className="text-gray-400">0</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
