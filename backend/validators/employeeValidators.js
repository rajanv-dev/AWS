import { z } from 'zod';

export const createEmployeeSchema = z.object({
  name: z.string().min(2, 'Employee name is required').max(100),
  email: z.string().email('Valid email is required'),
  department: z.string().min(2, 'Department is required').max(80),
  designation: z.string().min(2, 'Designation is required').max(80),
  role: z.enum(['ORG_ADMIN', 'EMPLOYEE']).default('EMPLOYEE')
});

export const updateEmployeeSchema = z.object({
  name: z.string().min(2, 'Employee name is required').max(100).optional(),
  email: z.string().email('Valid email is required').optional(),
  department: z.string().min(2, 'Department is required').max(80).optional(),
  designation: z.string().min(2, 'Designation is required').max(80).optional(),
  role: z.enum(['ORG_ADMIN', 'EMPLOYEE']).optional(),
  status: z.enum(['ACTIVE', 'INACTIVE']).optional()
});
