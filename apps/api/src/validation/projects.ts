import { z } from 'zod';

export const createProjectSchema = z.object({
  name: z.string().min(1).max(255),
  domain: z.string().min(1).max(512),
  targetCountry: z.string().max(10).optional(),
  targetLanguage: z.string().max(10).optional(),
  competitors: z.array(z.string().min(1).max(512)).max(20).optional(),
});

export const updateProjectSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  targetCountry: z.string().max(10).nullish(),
  targetLanguage: z.string().max(10).nullish(),
});

export const projectIdSchema = z.object({
  id: z.string().uuid(),
});

export type CreateProjectBody = z.infer<typeof createProjectSchema>;
export type UpdateProjectBody = z.infer<typeof updateProjectSchema>;
