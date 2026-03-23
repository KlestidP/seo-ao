import type { FastifyInstance } from 'fastify';
import { createSitemapService } from '../services/sitemap.service';
import { importSitemapSchema, projectIdParamSchema } from '../validation/sitemaps';
import { notFound, badRequest } from '../lib/errors';
import { getDb } from '../lib/db';
import { getAuthUser } from '../lib/auth';

export async function sitemapRoutes(app: FastifyInstance) {
  const service = createSitemapService(getDb());

  // POST /api/projects/:projectId/sitemaps — start sitemap import
  app.post('/', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) {
      return badRequest(reply, 'Invalid project ID');
    }

    const body = importSitemapSchema.safeParse(request.body);
    if (!body.success) {
      return badRequest(reply, body.error.issues.map((i) => i.message).join('; '));
    }

    const user = await getAuthUser(request);
    const result = await service.startImport(params.data.projectId, user.id, body.data);

    if ('error' in result) {
      return notFound(reply, 'Project not found');
    }

    return reply.status(202).send({
      data: {
        sitemapImportId: result.sitemapImport.id,
        jobRunId: result.jobRun.id,
        status: result.sitemapImport.status,
        sourceUrl: result.sitemapImport.sourceUrl,
      },
    });
  });

  // GET /api/projects/:projectId/sitemaps — list imports for a project
  app.get('/', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) {
      return badRequest(reply, 'Invalid project ID');
    }

    const imports = await service.listByProject(params.data.projectId);
    return reply.send({ data: imports });
  });
}
