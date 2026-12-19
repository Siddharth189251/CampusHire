import mongoose from 'mongoose';
import { z } from 'zod';

export const startInterviewSchema = z.object({
  jobRoleId: z
    .string({ required_error: 'jobRoleId is required' })
    .trim()
    .min(1, 'jobRoleId is required')
    .refine((value) => mongoose.isValidObjectId(value), {
      message: 'jobRoleId must be a valid MongoDB ObjectId',
    }),
});

export const submitAnswerSchema = z.object({
  answer: z
    .string({ required_error: 'answer is required' })
    .trim()
    .min(5, 'Answer must be at least 5 characters')
    .max(3000, 'Answer must be at most 3000 characters'),
});

export const llmEvaluationSchema = z.object({
  score: z
    .number({ required_error: 'score must be a number' })
    .min(0)
    .max(10)
    .transform((value) => Math.round(value)),
  feedback: z
    .string({ required_error: 'feedback is required' })
    .trim()
    .min(1, 'feedback cannot be empty'),
});

export const llmQuestionSchema = z.object({
  question: z
    .string({ required_error: 'question is required' })
    .trim()
    .min(10, 'Generated question is too short'),
});
