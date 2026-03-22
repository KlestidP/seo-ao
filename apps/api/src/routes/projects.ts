import type { FastifyInstance } from 'fastify';
import { createProjectService } from '../services/project.service';
import { createProjectSchema, updateProjectSchema, projectIdSchema } from '../validation/projects';
import { notFound, badRequest } from '../lib/errors';
import { getDb } from '../lib/db';
import { DEV_USER_ID } from '../lib/dev-user';

export async function projectRoutes(app: FastifyInstance) {
  const service = createProjectService(getDb());

  // POST / — create project
  app.post('/', async (request, reply) => {
    const parsed = createProjectSchema.safeParse(request.body);
    if (!parsed.success) {
      return badRequest(reply, parsed.error.issues.map((i) => i.message).join('; '));
    }

    const project = await service.create(DEV_USER_ID, parsed.data);
    return reply.status(201).send({ data: project });
  });

  // GET / — list projects
  app.get('/', async (_request, reply) => {
    const list = await service.list(DEV_USER_ID);
    return reply.send({ data: list });
  });

  // GET /:id — get project
  app.get('/:id', async (request, reply) => {
    const params = projectIdSchema.safeParse(request.params);
    if (!params.success) {
      return badRequest(reply, 'Invalid project ID');
    }

    const project = await service.getById(params.data.id, DEV_USER_ID);
    if (!project) {
      return notFound(reply, 'Project not found');
    }

    const projectCompetitors = await service.getCompetitors(project.id);
    return reply.send({ data: { ...project, competitors: projectCompetitors } });
  });

  // PATCH /:id — update project
  app.patch('/:id', async (request, reply) => {
    const params = projectIdSchema.safeParse(request.params);
    if (!params.success) {
      return badRequest(reply, 'Invalid project ID');
    }

    const parsed = updateProjectSchema.safeParse(request.body);
    if (!parsed.success) {
      return badRequest(reply, parsed.error.issues.map((i) => i.message).join('; '));
    }

    const updated = await service.update(params.data.id, DEV_USER_ID, parsed.data);
    if (!updated) {
      return notFound(reply, 'Project not found');
    }

    return reply.send({ data: updated });
  });

  // DELETE /:id — delete project (cascades to all child records)
  app.delete('/:id', async (request, reply) => {
    const params = projectIdSchema.safeParse(request.params);
    if (!params.success) {
      return badRequest(reply, 'Invalid project ID');
    }

    const deleted = await service.remove(params.data.id, DEV_USER_ID);
    if (!deleted) {
      return notFound(reply, 'Project not found');
    }

    return reply.status(204).send();
  });
}
