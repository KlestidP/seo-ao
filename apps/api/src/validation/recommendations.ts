import { z } from 'zod';

export { projectIdParamSchema } from './shared';

export const updateStatusSchema = z.object({
  status: z.enum(['open', 'dismissed', 'done']),
});

export const recIdParamSchema = z.object({
  projectId: z.string().uuid(),
  recId: z.string().uuid(),
});
