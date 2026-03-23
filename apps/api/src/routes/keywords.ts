import type { FastifyInstance } from 'fastify';
import { createKeywordService } from '../services/keyword.service';
import { importKeywordsSchema, keywordListQuerySchema } from '../validation/keywords';
import { projectIdParamSchema } from '../validation/sitemaps';
import { notFound, badRequest } from '../lib/errors';
import { getDb } from '../lib/db';
import { getAuthUser } from '../lib/auth';

export async function keywordRoutes(app: FastifyInstance) {
  const service = createKeywordService(getDb());

  // POST /api/projects/:projectId/keywords — bulk import
  app.post('/', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) {
      return badRequest(reply, 'Invalid project ID');
    }

    const body = importKeywordsSchema.safeParse(request.body);
    if (!body.success) {
      return badRequest(reply, body.error.issues.map((i) => i.message).join('; '));
    }

    const result = await service.importKeywords(params.data.projectId, (await getAuthUser(request)).id, body.data);

    if ('error' in result) {
      return notFound(reply, 'Project not found');
    }

    return reply.status(201).send({ data: result });
  });

  // GET /api/projects/:projectId/keywords — list keywords
  app.get('/', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) {
      return badRequest(reply, 'Invalid project ID');
    }

    const query = keywordListQuerySchema.safeParse(request.query);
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
