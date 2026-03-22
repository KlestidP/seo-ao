import { config } from 'dotenv';
import { resolve } from 'path';
config({ path: resolve(__dirname, '../../../.env') });

import Fastify from 'fastify';
import cors from '@fastify/cors';
import { projectRoutes } from './routes/projects';
import { sitemapRoutes } from './routes/sitemaps';
import { pageRoutes } from './routes/pages';
import { keywordRoutes } from './routes/keywords';
import { clusterRoutes } from './routes/clusters';
import { briefRoutes } from './routes/briefs';
import { auditRoutes } from './routes/audits';
import { recommendationRoutes } from './routes/recommendations';
import { metricsRoutes } from './routes/metrics';

const app = Fastify({ logger: true });

app.register(cors, { origin: true });

// Health check
app.get('/health', async () => ({ status: 'ok' }));

// API routes
app.register(projectRoutes, { prefix: '/api/projects' });
app.register(sitemapRoutes, { prefix: '/api/projects/:projectId/sitemaps' });
app.register(pageRoutes, { prefix: '/api/projects/:projectId/pages' });
app.register(keywordRoutes, { prefix: '/api/projects/:projectId/keywords' });
app.register(clusterRoutes, { prefix: '/api/projects/:projectId/clusters' });
app.register(briefRoutes, { prefix: '/api/projects/:projectId/briefs' });
app.register(auditRoutes, { prefix: '/api/projects/:projectId/audits' });
app.register(recommendationRoutes, { prefix: '/api/projects/:projectId/recommendations' });
app.register(metricsRoutes, { prefix: '/api/projects/:projectId/metrics' });

const start = async () => {
  const port = Number(process.env['PORT'] ?? 3001);
  await app.listen({ port, host: '0.0.0.0' });
};

start().catch((err) => {
  app.log.error(err);
  process.exit(1);
});

export { app };
