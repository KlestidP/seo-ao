import type { FastifyInstance } from 'fastify';
import { createAuditService } from '../services/audit.service';
import { projectIdParamSchema, issueQuerySchema } from '../validation/audits';
import { notFound, badRequest } from '../lib/errors';
import { getDb } from '../lib/db';
import { getAuthUser } from '../lib/auth';

export async function auditRoutes(app: FastifyInstance) {
  const service = createAuditService(getDb());

  // POST /api/projects/:projectId/audits/run
  app.post('/run', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid project ID');

    const result = await service.triggerAudit(params.data.projectId, (await getAuthUser(request)).id);
    if ('error' in result) return notFound(reply, 'Project not found');

    return reply.status(202).send({
      data: {
        auditRunId: result.auditRun.id,
        jobRunId: result.jobRun.id,
        status: result.auditRun.status,
      },
    });
  });

  // GET /api/projects/:projectId/audits
  app.get('/', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid project ID');

    const runs = await service.listRuns(params.data.projectId);
    return reply.send({ data: runs });
  });

  // GET /api/projects/:projectId/audits/issues
  app.get('/issues', async (request, reply) => {
    const params = projectIdParamSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid project ID');

    const query = issueQuerySchema.safeParse(request.query);
    const auditRunId = query.success ? query.data.auditRunId : undefined;

    const issues = await service.listIssues(params.data.projectId, auditRunId);
    return reply.send({ data: issues });
  });
}
