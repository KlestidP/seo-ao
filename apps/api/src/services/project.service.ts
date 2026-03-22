import { eq } from 'drizzle-orm';
import { projects, competitors } from '@seo-ao/db';
import type { Database } from '@seo-ao/db';
import type { CreateProjectBody, UpdateProjectBody } from '../validation/projects';
import { createMetricsService } from './metrics.service';

export function createProjectService(db: Database) {
  const metricsService = createMetricsService(db);

  return {
    async create(userId: string, input: CreateProjectBody) {
      const [project] = await db.insert(projects).values({
        userId,
        name: input.name,
        domain: input.domain,
        targetCountry: input.targetCountry ?? null,
        targetLanguage: input.targetLanguage ?? null,
      }).returning();

      if (input.competitors?.length && project) {
        await db.insert(competitors).values(
          input.competitors.map((domain) => ({
            projectId: project.id,
            domain,
          })),
        );
      }

      return project!;
    },

    async list(userId: string) {
      const projectList = await db.select().from(projects).where(eq(projects.userId, userId));
      const summaries = await metricsService.getProjectListSummaries(projectList.map((p) => p.id));

      return projectList.map((p) => ({
        ...p,
        summary: summaries.get(p.id) ?? {
          pageCount: 0, keywordCount: 0, clusterCount: 0,
          briefCount: 0, openIssueCount: 0, healthScore: 0,
        },
      }));
    },

    async getById(id: string, userId: string) {
      const [project] = await db.select().from(projects).where(eq(projects.id, id));
      if (!project || project.userId !== userId) return null;
      return project;
    },

    async update(id: string, userId: string, input: UpdateProjectBody) {
      const existing = await this.getById(id, userId);
      if (!existing) return null;

      const values: Record<string, unknown> = {};
      if (input.name !== undefined) values['name'] = input.name;
      if (input.targetCountry !== undefined) values['targetCountry'] = input.targetCountry ?? null;
      if (input.targetLanguage !== undefined) values['targetLanguage'] = input.targetLanguage ?? null;

      if (Object.keys(values).length === 0) return existing;

      const [updated] = await db.update(projects).set(values).where(eq(projects.id, id)).returning();
      return updated ?? existing;
    },

    async remove(id: string, userId: string) {
      const existing = await this.getById(id, userId);
      if (!existing) return false;
      await db.delete(projects).where(eq(projects.id, id));
      return true;
    },

    async getCompetitors(projectId: string) {
      return db.select().from(competitors).where(eq(competitors.projectId, projectId));
    },
  };
}

export type ProjectService = ReturnType<typeof createProjectService>;
