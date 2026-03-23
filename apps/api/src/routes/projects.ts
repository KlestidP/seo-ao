import type { FastifyInstance } from 'fastify';
import { createProjectService } from '../services/project.service';
import { createProjectSchema, updateProjectSchema, projectIdSchema } from '../validation/projects';
import { notFound, badRequest } from '../lib/errors';
import { getDb } from '../lib/db';
import { getAuthUser } from '../lib/auth';

export async function projectRoutes(app: FastifyInstance) {
  const service = createProjectService(getDb());

  app.post('/', async (request, reply) => {
    const user = await getAuthUser(request);
    const parsed = createProjectSchema.safeParse(request.body);
    if (!parsed.success) return badRequest(reply, parsed.error.issues.map((i) => i.message).join('; '));
    const project = await service.create(user.id, parsed.data);
    return reply.status(201).send({ data: project });
  });

  app.get('/', async (request, reply) => {
    const user = await getAuthUser(request);
    const list = await service.list(user.id);
    return reply.send({ data: list });
  });

  app.get('/:id', async (request, reply) => {
    const user = await getAuthUser(request);
    const params = projectIdSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid project ID');
    const project = await service.getById(params.data.id, user.id);
    if (!project) return notFound(reply, 'Project not found');
    const projectCompetitors = await service.getCompetitors(project.id);
    return reply.send({ data: { ...project, competitors: projectCompetitors } });
  });

  app.patch('/:id', async (request, reply) => {
    const user = await getAuthUser(request);
    const params = projectIdSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid project ID');
    const parsed = updateProjectSchema.safeParse(request.body);
    if (!parsed.success) return badRequest(reply, parsed.error.issues.map((i) => i.message).join('; '));
    const updated = await service.update(params.data.id, user.id, parsed.data);
    if (!updated) return notFound(reply, 'Project not found');
    return reply.send({ data: updated });
  });

  app.delete('/:id', async (request, reply) => {
    const user = await getAuthUser(request);
    const params = projectIdSchema.safeParse(request.params);
    if (!params.success) return badRequest(reply, 'Invalid project ID');
    const deleted = await service.remove(params.data.id, user.id);
    if (!deleted) return notFound(reply, 'Project not found');
    return reply.status(204).send();
  });
}
