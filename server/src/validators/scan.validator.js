import mongoose from 'mongoose';
import { z } from 'zod';

export const createScanSchema = z.object({
  jobRoleId: z
    .string({ required_error: 'jobRoleId is required' })
    .trim()
    .min(1, 'jobRoleId is required')
    .refine((value) => mongoose.isValidObjectId(value), {
      message: 'jobRoleId must be a valid MongoDB ObjectId',
    }),
});

export const llmScanOutputSchema = z.object({
  heuristicScore: z
    .number({ required_error: 'heuristicScore must be a number' })
    .min(0)
    .max(100)
    .transform((value) => Math.round(value)),
  matchedSkills: z.array(z.string().trim().min(1)).default([]),
  missingSkills: z.array(z.string().trim().min(1)).default([]),
  feedback: z
    .string({ required_error: 'feedback is required' })
    .trim()
    .min(1, 'feedback cannot be empty'),
});
