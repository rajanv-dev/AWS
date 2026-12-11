import { z } from 'zod';

export const registerOrganizationWithAdminSchema = z.object({
  organizationName: z.string().min(2, 'Organization name is required').max(120),
  type: z.enum(['College', 'Hospital', 'Software Company']),
  domain: z.string().max(100).optional().default(''),
  plan: z.enum(['Starter', 'Growth', 'Enterprise']).default('Starter'),
  adminName: z.string().min(2, 'Administrator name is required').max(100),
  adminEmail: z.string().email('Valid administrator email is required'),
  adminPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain an uppercase letter')
    .regex(/[0-9]/, 'Password must contain a number')
});

export const inviteEmployeeSchema = z.object({
  name: z.string().min(2, 'Employee name is required').max(100),
  email: z.string().email('Valid employee email is required'),
  department: z.string().min(2, 'Department is required').max(80),
  designation: z.string().min(2, 'Designation is required').max(80),
  role: z.enum(['EMPLOYEE', 'ORG_ADMIN']).default('EMPLOYEE')
});
