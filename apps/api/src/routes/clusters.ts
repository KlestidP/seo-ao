import type { FastifyInstance } from 'fastify';
import { createClusterService } from '../services/cluster.service';
import { projectIdParamSchema } from '../validation/clusters';
import { notFound, badRequest } from '../lib/errors';
import { getDb } from '../lib/db';
import { getAuthUser } from '../lib/auth';

export async function clusterRoutes(app: FastifyInstance) {
  const service = createClusterService(getDb());

  // POST /api/projects/:projectId/clusters/generate — trigger clustering
  app.post('/generate', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) {
      return badRequest(reply, 'Invalid project ID');
    }

    const result = await service.triggerClustering(params.data.projectId, (await getAuthUser(request)).id);

    if ('error' in result) {
      if (result.error === 'project_not_found') {
        return notFound(reply, 'Project not found');
      }
      return badRequest(reply, 'Project has no keywords to cluster. Import keywords first.');
    }

    return reply.status(202).send({
      data: {
        jobRunId: result.jobRun.id,
        status: result.jobRun.status,
      },
    });
  });

  // GET /api/projects/:projectId/clusters — list clusters
  app.get('/', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) {
      return badRequest(reply, 'Invalid project ID');
    }

    const clusters = await service.listByProject(params.data.projectId);
    return reply.send({ data: clusters });
  });
}
