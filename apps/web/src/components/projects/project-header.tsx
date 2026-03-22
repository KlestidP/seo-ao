'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { Project, Competitor } from '@seo-ao/types';
import { api, ApiError } from '@/lib/api';
import { StatusBadge } from './shared';

export interface ProjectHeaderProps {
  project: Project & { competitors: Competitor[] };
}

export function ProjectHeader({ project }: ProjectHeaderProps) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      await api.del(`/api/projects/${project.id}`);
      router.push('/projects');
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to delete project');
      setDeleting(false);
      setConfirming(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <Link href="/projects" className="text-sm text-gray-500 hover:text-gray-700">&larr; All Projects</Link>
        {!confirming ? (
          <button
            onClick={() => setConfirming(true)}
            className="text-xs text-gray-400 hover:text-red-600"
          >
            Delete Project
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs text-red-600">Delete this project and all its data?</span>
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="rounded bg-red-600 px-3 py-1 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
            >
              {deleting ? 'Deleting...' : 'Confirm'}
            </button>
            <button
              onClick={() => setConfirming(false)}
              className="text-xs text-gray-500 hover:text-gray-700"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
      <h1 className="mt-2 text-2xl font-bold">{project.name}</h1>
      <p className="mt-1 text-sm text-gray-500">{project.domain}</p>
      <div className="mt-2 flex gap-4 text-xs text-gray-400">
        {project.targetCountry && <span>Country: {project.targetCountry}</span>}
        {project.targetLanguage && <span>Language: {project.targetLanguage}</span>}
        <StatusBadge status={project.status} />
      </div>
      {project.competitors.length > 0 && (
        <p className="mt-2 text-xs text-gray-400">
          Competitors: {project.competitors.map((c) => c.domain).join(', ')}
        </p>
      )}
    </div>
  );
}
