import { eq, desc, count } from 'drizzle-orm';
import { keywords, projects } from '@seo-ao/db';
import type { Database } from '@seo-ao/db';
import type { ImportKeywordsBody, KeywordListQuery } from '../validation/keywords';

function normalizeKeyword(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function createKeywordService(db: Database) {
  return {
    async importKeywords(projectId: string, userId: string, input: ImportKeywordsBody) {
      // Verify project ownership
      const [project] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, projectId));

      if (!project || project.userId !== userId) {
        return { error: 'project_not_found' as const };
      }

      // Normalize, deduplicate, filter empties
      const seen = new Set<string>();
      const entries: Array<{ term: string; normalizedTerm: string }> = [];

      for (const raw of input.keywords) {
        const term = raw.trim();
        if (!term) continue;

        const normalized = normalizeKeyword(term);
        if (!normalized || seen.has(normalized)) continue;

        seen.add(normalized);
        entries.push({ term, normalizedTerm: normalized });
      }

      if (entries.length === 0) {
        return { imported: 0, duplicatesSkipped: 0 };
      }

      // Batch insert, skip duplicates via unique index
      const BATCH_SIZE = 100;
      let imported = 0;

      for (let i = 0; i < entries.length; i += BATCH_SIZE) {
        const batch = entries.slice(i, i + BATCH_SIZE);
        const result = await db.insert(keywords)
          .values(batch.map((e) => ({
            projectId,
            term: e.term,
            normalizedTerm: e.normalizedTerm,
            source: 'manual',
          })))
          .onConflictDoNothing({
            target: [keywords.projectId, keywords.normalizedTerm],
          })
          .returning({ id: keywords.id });

        imported += result.length;
      }

      return {
        imported,
        duplicatesSkipped: entries.length - imported,
      };
    },

    async listByProject(projectId: string, query: KeywordListQuery) {
      const offset = (query.page - 1) * query.pageSize;

      const [items, totalResult] = await Promise.all([
        db.select()
          .from(keywords)
          .where(eq(keywords.projectId, projectId))
          .orderBy(desc(keywords.createdAt))
          .limit(query.pageSize)
          .offset(offset),
        db.select({ count: count() })
          .from(keywords)
          .where(eq(keywords.projectId, projectId)),
      ]);

      return {
        items,
        total: totalResult[0]?.count ?? 0,
        page: query.page,
        pageSize: query.pageSize,
      };
    },
  };
}

export type KeywordService = ReturnType<typeof createKeywordService>;
