import { eq, sql } from 'drizzle-orm';
import { keywords, keywordClusters, jobRuns, projects } from '@seo-ao/db';
import { buildKeywordClusteringPrompt, type ClusteringOutputCluster } from '@seo-ao/prompts';
import { getDb } from '../lib/db';
import { getAiProvider } from '../lib/ai-provider';

export interface ClusterJobData {
  jobRunId: string;
  projectId: string;
}

export async function processKeywordClustering(data: ClusterJobData): Promise<void> {
  const db = getDb();
  const { jobRunId, projectId } = data;
  const now = new Date();

  // Mark as running
  await db.update(jobRuns)
    .set({ status: 'running', startedAt: now })
    .where(eq(jobRuns.id, jobRunId));

  try {
    // Load project domain
    const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
    if (!project) throw new Error('Project not found');

    // Load all keywords for this project
    const kwRows = await db.select().from(keywords).where(eq(keywords.projectId, projectId));
    if (kwRows.length === 0) throw new Error('No keywords to cluster');

    console.log(`Clustering ${kwRows.length} keywords for project ${project.name}`);

    // Build term-to-id lookup
    const termToId = new Map<string, string>();
    const allTerms: string[] = [];
    for (const kw of kwRows) {
      termToId.set(kw.normalizedTerm, kw.id);
      allTerms.push(kw.term);
    }

    // Build prompt and call AI
    const prompt = buildKeywordClusteringPrompt({
      keywords: allTerms,
      projectDomain: project.domain,
    });

    const provider = getAiProvider();
    const rawResponse = await provider.complete(prompt);

    // Parse response
    const parsed = parseClusteringResponse(rawResponse);
    if (parsed.length === 0) throw new Error('AI returned no clusters');

    console.log(`AI returned ${parsed.length} clusters`);

    // Clear old clusters for this project (FK SET NULL clears keyword.clusterId)
    await db.delete(keywordClusters).where(eq(keywordClusters.projectId, projectId));

    // Create new clusters and assign keywords
    let assignedCount = 0;

    for (const cluster of parsed) {
      // Find matching keyword IDs
      const matchedIds: string[] = [];
      for (const kwTerm of cluster.keywords) {
        const normalized = kwTerm.trim().toLowerCase().replace(/\s+/g, ' ');
        const id = termToId.get(normalized);
        if (id) matchedIds.push(id);
      }

      if (matchedIds.length === 0) continue;

      // Find primary keyword ID
      const primaryNormalized = cluster.primaryKeyword.trim().toLowerCase().replace(/\s+/g, ' ');
      const primaryId = termToId.get(primaryNormalized) ?? matchedIds[0]!;

      // Insert cluster
      const [newCluster] = await db.insert(keywordClusters).values({
        projectId,
        name: cluster.name,
        primaryKeywordId: primaryId,
        keywordCount: matchedIds.length,
        status: 'active',
      }).returning();

      // Assign keywords to this cluster
      for (const kwId of matchedIds) {
        await db.update(keywords)
          .set({ clusterId: newCluster!.id })
          .where(eq(keywords.id, kwId));
      }

      assignedCount += matchedIds.length;
    }

    console.log(`Created ${parsed.length} clusters, assigned ${assignedCount}/${kwRows.length} keywords`);

    // Mark completed
    await db.update(jobRuns).set({
      status: 'completed',
      result: sql`${JSON.stringify({
        clustersCreated: parsed.length,
        keywordsAssigned: assignedCount,
        totalKeywords: kwRows.length,
      })}::jsonb`,
      finishedAt: new Date(),
    }).where(eq(jobRuns.id, jobRunId));

  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error(`Clustering failed: ${errorMessage}`);

    await db.update(jobRuns).set({
      status: 'failed',
      error: errorMessage,
      finishedAt: new Date(),
    }).where(eq(jobRuns.id, jobRunId));

    throw err;
  }
}

function parseClusteringResponse(raw: string): ClusteringOutputCluster[] {
  try {
    const cleaned = raw.trim();
    const parsed = JSON.parse(cleaned);

    // Handle both { clusters: [...] } and direct [...]
    const arr: unknown[] = Array.isArray(parsed) ? parsed : parsed?.clusters;
    if (!Array.isArray(arr)) return [];

    const results: ClusteringOutputCluster[] = [];
    for (const item of arr) {
      if (
        typeof item === 'object' && item !== null &&
        'name' in item && typeof item.name === 'string' &&
        'primaryKeyword' in item && typeof item.primaryKeyword === 'string' &&
        'keywords' in item && Array.isArray(item.keywords)
      ) {
        results.push({
          name: item.name,
          primaryKeyword: item.primaryKeyword,
          keywords: (item.keywords as unknown[]).filter((k): k is string => typeof k === 'string'),
        });
      }
    }
    return results;
  } catch {
    console.error('Failed to parse clustering response:', raw.slice(0, 500));
    return [];
  }
}
