'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, ApiError } from '@/lib/api';

export default function NewProjectPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const form = new FormData(e.currentTarget);
    const name = (form.get('name') as string).trim();
    const domain = (form.get('domain') as string).trim();
    const targetCountry = (form.get('targetCountry') as string).trim() || undefined;
    const targetLanguage = (form.get('targetLanguage') as string).trim() || undefined;
    const competitorsRaw = (form.get('competitors') as string).trim();
    const competitors = competitorsRaw
      ? competitorsRaw.split(',').map((s) => s.trim()).filter(Boolean)
      : undefined;

    if (!name || !domain) {
      setError('Name and domain are required.');
      setSubmitting(false);
      return;
    }

    try {
      await api.post('/api/projects', { name, domain, targetCountry, targetLanguage, competitors });
      router.push('/projects');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create project');
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-6">
        <Link href="/projects" className="text-sm text-gray-500 hover:text-gray-700">
          &larr; Back to projects
        </Link>
      </div>

      <h1 className="text-2xl font-bold">New Project</h1>
      <p className="mt-1 text-sm text-gray-500">Set up a new SEO project for your domain.</p>

      {error && (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700">
            Project Name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            placeholder="My Website SEO"
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
          />
        </div>

        <div>
          <label htmlFor="domain" className="block text-sm font-medium text-gray-700">
            Domain
          </label>
          <input
            id="domain"
            name="domain"
            type="text"
            required
            placeholder="example.com"
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="targetCountry" className="block text-sm font-medium text-gray-700">
              Country
            </label>
            <input
              id="targetCountry"
              name="targetCountry"
              type="text"
              placeholder="US"
              maxLength={10}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
            />
          </div>
          <div>
            <label htmlFor="targetLanguage" className="block text-sm font-medium text-gray-700">
              Language
            </label>
            <input
              id="targetLanguage"
              name="targetLanguage"
              type="text"
              placeholder="en"
              maxLength={10}
              className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
            />
          </div>
        </div>

        <div>
          <label htmlFor="competitors" className="block text-sm font-medium text-gray-700">
            Competitors
          </label>
          <input
            id="competitors"
            name="competitors"
            type="text"
            placeholder="competitor1.com, competitor2.com"
            className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-gray-500 focus:outline-none focus:ring-1 focus:ring-gray-500"
          />
          <p className="mt-1 text-xs text-gray-400">Comma-separated domains (optional)</p>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {submitting ? 'Creating...' : 'Create Project'}
          </button>
          <Link href="/projects" className="text-sm text-gray-500 hover:text-gray-700">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
