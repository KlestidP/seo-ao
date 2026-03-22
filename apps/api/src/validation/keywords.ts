import { z } from 'zod';

export const importKeywordsSchema = z.object({
  keywords: z.array(z.string()).min(1, 'At least one keyword is required').max(1000),
});

export const keywordListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(100),
});

export type ImportKeywordsBody = z.infer<typeof importKeywordsSchema>;
export type KeywordListQuery = z.infer<typeof keywordListQuerySchema>;
