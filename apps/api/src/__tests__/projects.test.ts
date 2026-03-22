import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import { projectRoutes } from '../routes/projects';
import { keywordRoutes } from '../routes/keywords';
import { recommendationRoutes } from '../routes/recommendations';
import { metricsRoutes } from '../routes/metrics';

const app = Fastify();
let createdProjectId: string;

beforeAll(async () => {
  app.register(cors);
  app.register(projectRoutes, { prefix: '/api/projects' });
  app.register(keywordRoutes, { prefix: '/api/projects/:projectId/keywords' });
  app.register(recommendationRoutes, { prefix: '/api/projects/:projectId/recommendations' });
  app.register(metricsRoutes, { prefix: '/api/projects/:projectId/metrics' });
  await app.ready();
});

afterAll(async () => {
  // Clean up test project
  if (createdProjectId) {
    const { getDb } = await import('../lib/db');
    const { projects } = await import('@seo-ao/db');
    const { eq } = await import('drizzle-orm');
    const db = getDb();
    await db.delete(projects).where(eq(projects.id, createdProjectId));
  }
  await app.close();
});

describe('Project CRUD', () => {
  it('POST /api/projects — creates a project', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/projects',
      payload: { name: 'Test Project', domain: 'test-integration.com', targetCountry: 'US' },
    });
    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.body);
    expect(body.data.name).toBe('Test Project');
    expect(body.data.domain).toBe('test-integration.com');
    expect(body.data.id).toBeDefined();
    createdProjectId = body.data.id;
  });

  it('POST /api/projects — rejects empty name', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/projects',
      payload: { name: '', domain: 'x.com' },
    });
    expect(res.statusCode).toBe(400);
  });

  it('GET /api/projects — lists projects with summaries', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/projects' });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(Array.isArray(body.data)).toBe(true);
    const found = body.data.find((p: { id: string }) => p.id === createdProjectId);
    expect(found).toBeDefined();
    expect(found.summary).toBeDefined();
    expect(typeof found.summary.pageCount).toBe('number');
  });

  it('GET /api/projects/:id — returns project with competitors', async () => {
    const res = await app.inject({ method: 'GET', url: `/api/projects/${createdProjectId}` });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.id).toBe(createdProjectId);
    expect(Array.isArray(body.data.competitors)).toBe(true);
  });

  it('GET /api/projects/:id — returns 404 for missing project', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/projects/00000000-0000-0000-0000-000000000099' });
    expect(res.statusCode).toBe(404);
  });

  it('PATCH /api/projects/:id — updates project', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: `/api/projects/${createdProjectId}`,
      payload: { name: 'Updated Test Project' },
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.name).toBe('Updated Test Project');
  });
});

describe('Keyword Import', () => {
  it('POST /api/projects/:projectId/keywords — imports and deduplicates', async () => {
    const res = await app.inject({
      method: 'POST',
      url: `/api/projects/${createdProjectId}/keywords`,
      payload: { keywords: ['seo tools', 'SEO Tools', 'keyword research', ''] },
    });
    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.body);
    expect(body.data.imported).toBe(2); // deduplicated "SEO Tools", removed empty
    expect(body.data.duplicatesSkipped).toBe(0);
  });

  it('POST /api/projects/:projectId/keywords — skips already-imported keywords', async () => {
    const res = await app.inject({
      method: 'POST',
      url: `/api/projects/${createdProjectId}/keywords`,
      payload: { keywords: ['seo tools', 'new keyword'] },
    });
    expect(res.statusCode).toBe(201);
    const body = JSON.parse(res.body);
    expect(body.data.imported).toBe(1);
    expect(body.data.duplicatesSkipped).toBe(1);
  });

  it('GET /api/projects/:projectId/keywords — lists keywords', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/api/projects/${createdProjectId}/keywords`,
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.length).toBe(3);
    expect(body.meta.total).toBe(3);
  });
});

describe('Recommendations', () => {
  it('POST /api/projects/:projectId/recommendations/generate — generates recommendations', async () => {
    const res = await app.inject({
      method: 'POST',
      url: `/api/projects/${createdProjectId}/recommendations/generate`,
      payload: {},
    });
    if (res.statusCode !== 200) console.error('Recommendations 500:', res.body);
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.generated).toBeGreaterThan(0);
  });

  it('GET /api/projects/:projectId/recommendations — returns sorted recommendations', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/api/projects/${createdProjectId}/recommendations`,
    });
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.data.length).toBeGreaterThan(0);
    // Verify sorted by priority desc
    for (let i = 1; i < body.data.length; i++) {
      expect(body.data[i - 1].priorityScore).toBeGreaterThanOrEqual(body.data[i].priorityScore);
    }
  });
});

describe('Project Delete', () => {
  let deleteProjectId: string;

  it('DELETE /api/projects/:id — deletes a project', async () => {
    // Create a throwaway project
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/projects',
      payload: { name: 'To Delete', domain: 'delete-me.com' },
    });
    deleteProjectId = JSON.parse(createRes.body).data.id;

    const res = await app.inject({ method: 'DELETE', url: `/api/projects/${deleteProjectId}` });
    expect(res.statusCode).toBe(204);
  });

  it('DELETE /api/projects/:id — returns 404 after deletion', async () => {
    const res = await app.inject({ method: 'GET', url: `/api/projects/${deleteProjectId}` });
    expect(res.statusCode).toBe(404);
  });
});

describe('Metrics', () => {
  it('GET /api/projects/:projectId/metrics — returns computed metrics', async () => {
    const res = await app.inject({
      method: 'GET',
      url: `/api/projects/${createdProjectId}/metrics`,
    });
    if (res.statusCode !== 200) console.error('Metrics 500:', res.body);
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(typeof body.data.healthScore).toBe('number');
    expect(body.data.healthScore).toBeGreaterThanOrEqual(0);
    expect(body.data.healthScore).toBeLessThanOrEqual(100);
    expect(body.data.counts.keywords).toBe(3);
    expect(body.data.rationale).toBeDefined();
    expect(typeof body.data.rationale.healthScore).toBe('string');
  });
});
