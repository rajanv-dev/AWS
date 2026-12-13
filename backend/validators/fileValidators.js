import { z } from 'zod';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB Free Tier guardrail

export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'text/plain',
  'text/csv',
  'image/png',
  'image/jpeg',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
]);

const BLOCKED_EXTENSIONS = /\.(exe|bat|cmd|sh|ps1|js|mjs|html|htm|svg|php|py|dll)$/i;

export const requestUploadUrlSchema = z.object({
  fileName: z
    .string()
    .min(1, 'File name is required')
    .max(180)
    .refine((name) => !BLOCKED_EXTENSIONS.test(name.trim()), {
      message: 'Unsupported or potentially unsafe file extension'
    }),
  mimeType: z
    .string()
    .min(3, 'MIME type is required')
    .max(100)
    .refine((mime) => ALLOWED_MIME_TYPES.has(mime.toLowerCase()), {
      message: 'Unsupported file type. Allowed: PDF, TXT, CSV, PNG, JPEG, DOC, DOCX, XLSX'
    }),
  fileSize: z
    .number()
    .int()
    .positive('File size must be positive')
    .max(MAX_FILE_SIZE_BYTES, 'File size exceeds 5 MB limit')
});
