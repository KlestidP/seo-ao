import { eq, sql } from 'drizzle-orm';
import { contentBriefs, keywordClusters, keywords, projects, pages, jobRuns } from '@seo-ao/db';
import { buildBriefGenerationPrompt, type BriefOutput } from '@seo-ao/prompts';
import { getDb } from '../lib/db';
import { getAiProvider } from '../lib/ai-provider';

export interface BriefJobData {
  jobRunId: string;
  projectId: string;
  clusterId: string;
}

export async function processBriefGeneration(data: BriefJobData): Promise<void> {
  const db = getDb();
  const { jobRunId, projectId, clusterId } = data;

  await db.update(jobRuns)
    .set({ status: 'running', startedAt: new Date() })
    .where(eq(jobRuns.id, jobRunId));

  try {
    // Load project
    const [project] = await db.select().from(projects).where(eq(projects.id, projectId));
    if (!project) throw new Error('Project not found');

    // Load cluster
    const [cluster] = await db.select().from(keywordClusters).where(eq(keywordClusters.id, clusterId));
    if (!cluster) throw new Error('Cluster not found');

    // Load cluster keywords
    const kwRows = await db.select().from(keywords).where(eq(keywords.clusterId, clusterId));
    const clusterKeywords = kwRows.map((kw) => kw.term);

    // Resolve primary keyword term
    let primaryKeyword = clusterKeywords[0] ?? cluster.name;
    if (cluster.primaryKeywordId) {
      const [pk] = await db.select({ term: keywords.term }).from(keywords).where(eq(keywords.id, cluster.primaryKeywordId));
      if (pk) primaryKeyword = pk.term;
    }

    // Load existing page paths for internal link suggestions
    const pageRows = await db.select({ path: pages.path }).from(pages).where(eq(pages.projectId, projectId));
    const existingPaths = pageRows.map((p) => p.path);

    console.log(`Generating brief for cluster "${cluster.name}" (${clusterKeywords.length} keywords)`);

    // Build prompt and call AI
    const prompt = buildBriefGenerationPrompt({
      clusterName: cluster.name,
      primaryKeyword,
      keywords: clusterKeywords,
      projectDomain: project.domain,
      existingPagePaths: existingPaths,
    });

    const provider = getAiProvider();
    const rawResponse = await provider.complete(prompt);
    const brief = parseBriefResponse(rawResponse);

    if (!brief) throw new Error('AI returned invalid brief structure');

    // Upsert brief (unique on project_id + cluster_id)
    await db.delete(contentBriefs)
      .where(eq(contentBriefs.clusterId, clusterId));

    await db.insert(contentBriefs).values({
      projectId,
      clusterId,
      targetKeyword: brief.targetKeyword,
      searchIntent: brief.searchIntent ?? null,
      title: brief.title,
      h1: brief.h1,
      summary: brief.summary,
      outline: brief.outline,
      faqItems: brief.faqItems,
      internalLinks: brief.internalLinks,
      notes: brief.notes ?? null,
      status: 'generated',
    });

    console.log(`Brief generated for cluster "${cluster.name}"`);

    await db.update(jobRuns).set({
      status: 'completed',
      result: sql`${JSON.stringify({
        clusterId,
        clusterName: cluster.name,
        briefTitle: brief.title,
      })}::jsonb`,
      finishedAt: new Date(),
    }).where(eq(jobRuns.id, jobRunId));

  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.error(`Brief generation failed: ${errorMessage}`);

    await db.update(jobRuns).set({
      status: 'failed',
      error: errorMessage,
      finishedAt: new Date(),
    }).where(eq(jobRuns.id, jobRunId));

    throw err;
  }
}

function parseBriefResponse(raw: string): BriefOutput | null {
  try {
    const parsed = JSON.parse(raw.trim());
    if (
      typeof parsed === 'object' && parsed !== null &&
      typeof parsed.title === 'string' &&
      typeof parsed.h1 === 'string' &&
      typeof parsed.targetKeyword === 'string' &&
      typeof parsed.summary === 'string' &&
      Array.isArray(parsed.outline)
    ) {
      return {
        title: parsed.title,
        h1: parsed.h1,
        targetKeyword: parsed.targetKeyword,
        searchIntent: typeof parsed.searchIntent === 'string' ? parsed.searchIntent : 'informational',
        summary: parsed.summary,
        outline: (parsed.outline as unknown[]).filter(
          (o): o is { heading: string; notes?: string } =>
            typeof o === 'object' && o !== null && 'heading' in o && typeof (o as Record<string, unknown>).heading === 'string',
        ),
        faqItems: Array.isArray(parsed.faqItems)
          ? (parsed.faqItems as unknown[]).filter(
              (f): f is { question: string; answer: string } =>
                typeof f === 'object' && f !== null && 'question' in f && 'answer' in f,
            )
          : [],
        internalLinks: Array.isArray(parsed.internalLinks)
          ? (parsed.internalLinks as unknown[]).filter((l): l is string => typeof l === 'string')
          : [],
        notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      };
    }
    return null;
  } catch {
    console.error('Failed to parse brief response:', raw.slice(0, 500));
    return null;
  }
}
