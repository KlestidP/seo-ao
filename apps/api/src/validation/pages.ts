import { z } from 'zod';

export const pageListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

export type PageListQuery = z.infer<typeof pageListQuerySchema>;
