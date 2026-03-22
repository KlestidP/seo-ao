import { eq, desc } from 'drizzle-orm';
import { contentBriefs, keywordClusters, projects, jobRuns } from '@seo-ao/db';
import type { Database } from '@seo-ao/db';
import { getQueue, QUEUE_NAMES } from '../lib/queue';
import type { GenerateBriefBody } from '../validation/briefs';

export function createBriefService(db: Database) {
  return {
    async triggerGeneration(projectId: string, userId: string, input: GenerateBriefBody) {
      // Verify project
      const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
      if (!project || project.userId !== userId) {
        return { error: 'project_not_found' as const };
      }

      // Verify cluster belongs to project
      const [cluster] = await db.select().from(keywordClusters).where(eq(keywordClusters.id, input.clusterId));
      if (!cluster || cluster.projectId !== projectId) {
        return { error: 'cluster_not_found' as const };
      }

      // Create JobRun
      const [jobRun] = await db.insert(jobRuns).values({
        projectId,
        type: 'brief_generation',
        status: 'pending',
        payload: { clusterId: input.clusterId, clusterName: cluster.name },
      }).returning();

      // Enqueue
      try {
        const queue = getQueue(QUEUE_NAMES.BRIEF_GENERATION);
        await queue.add('process', {
          jobRunId: jobRun!.id,
          projectId,
          clusterId: input.clusterId,
        }, { jobId: jobRun!.id });
      } catch {
        // Queue unavailable
      }

      return { jobRun: jobRun! };
    },

    async listByProject(projectId: string) {
      const briefs = await db.select()
        .from(contentBriefs)
        .where(eq(contentBriefs.projectId, projectId))
        .orderBy(desc(contentBriefs.createdAt));

      // Resolve cluster names
      const result = [];
      for (const brief of briefs) {
        let clusterName: string | null = null;
        if (brief.clusterId) {
          const [c] = await db.select({ name: keywordClusters.name }).from(keywordClusters).where(eq(keywordClusters.id, brief.clusterId));
          clusterName = c?.name ?? null;
        }
        result.push({ ...brief, clusterName });
      }

      return result;
    },
  };
}

export type BriefService = ReturnType<typeof createBriefService>;
