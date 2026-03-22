import { z } from 'zod';

export const projectIdParamSchema = z.object({
  projectId: z.string().uuid(),
});
