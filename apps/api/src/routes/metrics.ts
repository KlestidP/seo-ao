import type { FastifyInstance } from 'fastify';
import { createMetricsService } from '../services/metrics.service';
import { projectIdParamSchema } from '../validation/shared';
import { notFound, badRequest } from '../lib/errors';
import { getDb } from '../lib/db';

export async function metricsRoutes(app: FastifyInstance) {
  const service = createMetricsService(getDb());

  // GET /api/projects/:projectId/metrics
  app.get('/', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid project ID');

    const metrics = await service.getProjectMetrics(params.data.projectId);
    if (!metrics) return notFound(reply, 'Project not found');

    return reply.send({ data: metrics });
  });
}
