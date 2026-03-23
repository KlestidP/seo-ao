import type { FastifyInstance } from 'fastify';
import { createRecommendationService } from '../services/recommendation.service';
import { projectIdParamSchema, updateStatusSchema, recIdParamSchema } from '../validation/recommendations';
import { notFound, badRequest } from '../lib/errors';
import { getDb } from '../lib/db';
import { getAuthUser } from '../lib/auth';

export async function recommendationRoutes(app: FastifyInstance) {
  const service = createRecommendationService(getDb());

  // POST /api/projects/:projectId/recommendations/generate
  app.post('/generate', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid project ID');

    const result = await service.generate(params.data.projectId, (await getAuthUser(request)).id);
    if ('error' in result) return notFound(reply, 'Project not found');

    return reply.send({ data: result });
  });

  // GET /api/projects/:projectId/recommendations
  app.get('/', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid project ID');

    const recs = await service.listByProject(params.data.projectId);
    return reply.send({ data: recs });
  });

  // PATCH /api/projects/:projectId/recommendations/:recId
  app.patch('/:recId', async (request, reply) => {
    const params = recIdParamSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid IDs');

    const body = updateStatusSchema.safeParse(request.body);
    if (!body.success) return badRequest(reply, body.error.issues.map((i) => i.message).join('; '));

    const updated = await service.updateStatus(params.data.recId, body.data.status);
    if (!updated) return notFound(reply, 'Recommendation not found');

    return reply.send({ data: updated });
  });
}
