import type { FastifyInstance } from 'fastify';
import { createPageService } from '../services/page.service';
import { pageListQuerySchema } from '../validation/pages';
import { projectIdParamSchema } from '../validation/sitemaps';
import { badRequest, notFound } from '../lib/errors';
import { getDb } from '../lib/db';
import { getAuthUser } from '../lib/auth';

export async function pageRoutes(app: FastifyInstance) {
  const service = createPageService(getDb());

  // GET /api/projects/:projectId/pages — paginated page list
  app.get('/', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid project ID');

    const query = pageListQuerySchema.safeParse(request.query);
    if (!query.success) return badRequest(reply, query.error.issues.map((i) => i.message).join('; '));

    const result = await service.listByProject(params.data.projectId, query.data);

    return reply.send({
      data: result.items,
      meta: { total: result.total, page: result.page, pageSize: result.pageSize },
    });
  });

  // GET /api/projects/:projectId/pages/:pageId — single page detail
  app.get('/:pageId', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid project ID');

    const { pageId } = request.params as { pageId?: string };
    if (!pageId || pageId === 'crawl') return badRequest(reply, 'Invalid page ID');

    const page = await service.getPageDetail(params.data.projectId, pageId);
    if (!page) return notFound(reply, 'Page not found');

    return reply.send({ data: page });
  });

  // POST /api/projects/:projectId/pages/crawl — trigger page crawl
  app.post('/crawl', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid project ID');

    const user = await getAuthUser(request);
    const result = await service.triggerCrawl(params.data.projectId, user.id);

    if ('error' in result) {
      if (result.error === 'project_not_found') return notFound(reply, 'Project not found');
      return badRequest(reply, 'No pages to crawl. Import a sitemap first.');
    }

    return reply.status(202).send({
      data: { jobRunId: result.jobRun.id, status: result.jobRun.status },
    });
  });
}
