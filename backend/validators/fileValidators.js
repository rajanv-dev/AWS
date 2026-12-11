import { z } from 'zod';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB Free Tier guardrail

export const requestUploadUrlSchema = z.object({
  fileName: z.string().min(1, 'File name is required').max(180),
  mimeType: z.string().min(3, 'MIME type is required').max(100),
  fileSize: z
    .number()
    .int()
    .positive('File size must be positive')
    .max(MAX_FILE_SIZE_BYTES, 'File size exceeds 5 MB limit')
});
