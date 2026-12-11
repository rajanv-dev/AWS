import { z } from 'zod';

export const createOrganizationSchema = z.object({
  name: z.string().min(2, 'Organization name is required').max(120),
  type: z.enum(['College', 'Hospital', 'Software Company']),
  domain: z.string().max(100).optional().default(''),
  adminEmail: z.string().email('Valid admin email is required'),
  plan: z.enum(['Starter', 'Growth', 'Enterprise']).default('Growth')
});

export const updateOrganizationSchema = z.object({
  name: z.string().min(2, 'Organization name is required').max(120).optional(),
  type: z.enum(['College', 'Hospital', 'Software Company']).optional(),
  domain: z.string().max(100).optional(),
  adminEmail: z.string().email('Valid admin email is required').optional(),
  plan: z.enum(['Starter', 'Growth', 'Enterprise']).optional()
});

export const updateOrganizationStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED'])
});
