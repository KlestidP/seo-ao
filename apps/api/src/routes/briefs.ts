import type { FastifyInstance } from 'fastify';
import { createBriefService } from '../services/brief.service';
import { generateBriefSchema, projectIdParamSchema } from '../validation/briefs';
import { notFound, badRequest } from '../lib/errors';
import { getDb } from '../lib/db';
import { getAuthUser } from '../lib/auth';

export async function briefRoutes(app: FastifyInstance) {
  const service = createBriefService(getDb());

  // POST /api/projects/:projectId/briefs/generate
  app.post('/generate', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid project ID');

    const body = generateBriefSchema.safeParse(request.body);
    if (!body.success) return badRequest(reply, body.error.issues.map((i) => i.message).join('; '));

    const result = await service.triggerGeneration(params.data.projectId, (await getAuthUser(request)).id, body.data);

    if ('error' in result) {
      if (result.error === 'project_not_found') return notFound(reply, 'Project not found');
      return notFound(reply, 'Cluster not found or does not belong to this project');
    }

    return reply.status(202).send({
      data: { jobRunId: result.jobRun.id, status: result.jobRun.status },
    });
  });

  // GET /api/projects/:projectId/briefs
  app.get('/', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid project ID');

    const briefs = await service.listByProject(params.data.projectId);
    return reply.send({ data: briefs });
  });
}
