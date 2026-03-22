import { z } from 'zod';

export { projectIdParamSchema } from './shared';

export const importSitemapSchema = z.object({
  sourceUrl: z.string().url().max(2048),
});

export type ImportSitemapBody = z.infer<typeof importSitemapSchema>;
