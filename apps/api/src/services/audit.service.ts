import { eq, desc } from 'drizzle-orm';
import { auditRuns, auditIssues, projects, jobRuns } from '@seo-ao/db';
import type { Database } from '@seo-ao/db';
import { getQueue, QUEUE_NAMES } from '../lib/queue';

export function createAuditService(db: Database) {
  return {
    async triggerAudit(projectId: string, userId: string) {
      const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
      if (!project || project.userId !== userId) {
        return { error: 'project_not_found' as const };
      }

      // Create AuditRun
      const [auditRun] = await db.insert(auditRuns).values({
        projectId,
        status: 'pending',
      }).returning();

      // Create JobRun
      const [jobRun] = await db.insert(jobRuns).values({
        projectId,
        type: 'audit_run',
        status: 'pending',
        payload: { auditRunId: auditRun!.id },
      }).returning();

      // Enqueue
      try {
        const queue = getQueue(QUEUE_NAMES.AUDIT_RUN);
        await queue.add('process', {
          jobRunId: jobRun!.id,
          auditRunId: auditRun!.id,
          projectId,
        }, { jobId: jobRun!.id });
      } catch {
        // Queue unavailable
      }

      return { auditRun: auditRun!, jobRun: jobRun! };
    },

    async listRuns(projectId: string) {
      return db.select()
        .from(auditRuns)
        .where(eq(auditRuns.projectId, projectId))
        .orderBy(desc(auditRuns.createdAt));
    },

    async listIssues(projectId: string, auditRunId?: string) {
      // If no specific run, use the latest completed run
      let targetRunId = auditRunId;
      if (!targetRunId) {
        const [latestRun] = await db.select({ id: auditRuns.id })
          .from(auditRuns)
          .where(eq(auditRuns.projectId, projectId))
          .orderBy(desc(auditRuns.createdAt))
          .limit(1);
        targetRunId = latestRun?.id;
      }

      if (!targetRunId) return [];

      return db.select()
        .from(auditIssues)
        .where(eq(auditIssues.auditRunId, targetRunId))
        .orderBy(auditIssues.severity, auditIssues.category);
    },
  };
}

export type AuditService = ReturnType<typeof createAuditService>;
