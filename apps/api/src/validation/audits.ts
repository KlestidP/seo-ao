import { z } from 'zod';

export { projectIdParamSchema } from './shared';

export const issueQuerySchema = z.object({
  auditRunId: z.string().uuid().optional(),
});
