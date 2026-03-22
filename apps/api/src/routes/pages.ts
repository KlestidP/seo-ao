import type { FastifyInstance } from 'fastify';
import { createPageService } from '../services/page.service';
import { pageListQuerySchema } from '../validation/pages';
import { projectIdParamSchema } from '../validation/sitemaps';
import { badRequest } from '../lib/errors';
import { getDb } from '../lib/db';

export async function pageRoutes(app: FastifyInstance) {
  const service = createPageService(getDb());

  // GET /api/projects/:projectId/pages — paginated page list
  app.get('/', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) {
      return badRequest(reply, 'Invalid project ID');
    }

    const query = pageListQuerySchema.safeParse(request.query);
    if (!query.success) {
      return badRequest(reply, query.error.issues.map((i) => i.message).join('; '));
    }

    const result = await service.listByProject(params.data.projectId, query.data);

    return reply.send({
      data: result.items,
      meta: {
        total: result.total,
        page: result.page,
        pageSize: result.pageSize,
      },
    });
  });
}
