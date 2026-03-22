import { z } from 'zod';

export { projectIdParamSchema } from './shared';

export const generateBriefSchema = z.object({
  clusterId: z.string().uuid(),
});

export type GenerateBriefBody = z.infer<typeof generateBriefSchema>;
