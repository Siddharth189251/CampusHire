import { z } from 'zod';

export const createJobSchema = z.object({
  title: z
    .string({ required_error: 'Job title is required' })
    .trim()
    .min(2, 'Job title must be at least 2 characters')
    .max(150, 'Job title must be at most 150 characters'),
  company: z
    .string({ required_error: 'Company name is required' })
    .trim()
    .min(2, 'Company name must be at least 2 characters')
    .max(120, 'Company name must be at most 120 characters'),
  description: z
    .string({ required_error: 'Job description is required' })
    .trim()
    .min(10, 'Job description must be at least 10 characters')
    .max(5000, 'Job description must be at most 5000 characters'),
  requiredSkills: z
    .array(
      z.string().trim().min(1, 'Skill entries cannot be empty'),
      { required_error: 'Required skills must be an array of strings' }
    )
    .min(1, 'At least one required skill is needed')
    .max(30, 'Maximum 30 skills allowed'),
  isActive: z.boolean().optional(),
});

export const updateJobSchema = createJobSchema
  .partial()
  .refine((payload) => Object.keys(payload).length > 0, {
    message: 'At least one field must be provided to update the job role',
  });

export const jobQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(100).optional().default(''),
  sortBy: z
    .enum([
      'newest',
      'oldest',
      'title_asc',
      'company_asc',
      '-createdAt',
      'createdAt',
      'title',
      'company',
    ])
    .optional()
    .default('newest'),
});
