import { eq, desc, count } from 'drizzle-orm';
import { keywordClusters, keywords, projects, jobRuns } from '@seo-ao/db';
import type { Database } from '@seo-ao/db';
import { getQueue, QUEUE_NAMES } from '../lib/queue';

export function createClusterService(db: Database) {
  return {
    async triggerClustering(projectId: string, userId: string) {
      // Verify project ownership
      const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
      if (!project || project.userId !== userId) {
        return { error: 'project_not_found' as const };
      }

      // Verify project has keywords
      const [kwCount] = await db.select({ count: count() }).from(keywords).where(eq(keywords.projectId, projectId));
      if (!kwCount || kwCount.count === 0) {
        return { error: 'no_keywords' as const };
      }

      // Create JobRun
      const [jobRun] = await db.insert(jobRuns).values({
        projectId,
        type: 'keyword_clustering',
        status: 'pending',
        payload: { keywordCount: kwCount.count },
      }).returning();

      // Enqueue
      try {
        const queue = getQueue(QUEUE_NAMES.KEYWORD_CLUSTERING);
        await queue.add('process', {
          jobRunId: jobRun!.id,
          projectId,
        }, { jobId: jobRun!.id });
      } catch {
        // Queue unavailable — record exists for later pickup
      }

      return { jobRun: jobRun! };
    },

    async listByProject(projectId: string) {
      const clusters = await db.select()
        .from(keywordClusters)
        .where(eq(keywordClusters.projectId, projectId))
        .orderBy(desc(keywordClusters.keywordCount));

      // For each cluster, load its keywords
      const result = [];
      for (const cluster of clusters) {
        const kwRows = await db.select({ term: keywords.term })
          .from(keywords)
          .where(eq(keywords.clusterId, cluster.id));

        // Resolve primary keyword term
        let primaryTerm: string | null = null;
        if (cluster.primaryKeywordId) {
          const [pk] = await db.select({ term: keywords.term })
            .from(keywords)
            .where(eq(keywords.id, cluster.primaryKeywordId));
          primaryTerm = pk?.term ?? null;
        }

        result.push({
          ...cluster,
          primaryKeyword: primaryTerm,
          keywords: kwRows.map((r) => r.term),
        });
      }

      return result;
    },
  };
}

export type ClusterService = ReturnType<typeof createClusterService>;
