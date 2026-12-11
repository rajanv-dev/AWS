import { authenticateEventAsync, jsonResponse, requireRole } from '../middleware/authMiddleware.js';
import { assertTenantIsolation } from '../middleware/tenantGuard.js';
import {
  createUploadUrl,
  deleteTenantFile,
  getDownloadUrl,
  listTenantFiles
} from '../services/fileService.js';
import { requestUploadUrlSchema } from '../validators/fileValidators.js';

function parseBody(event) {
  if (!event.body) return {};
  return typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
}

function handleError(err) {
  if (err.name === 'ZodError') {
    const issues = err.issues || err.errors || [];
    return jsonResponse(400, {
      error: 'Validation Error',
      details: issues.map((e) => e.message)
    });
  }
  const status = err.statusCode || 500;
  return jsonResponse(status, {
    error: status >= 500 ? 'Internal Server Error' : err.message
  });
}

export const listFilesHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['ORG_ADMIN', 'EMPLOYEE']);
    const tenantId = await assertTenantIsolation(event, auth);
    const query = event.queryStringParameters || {};
    const files = await listTenantFiles(tenantId, { search: query.search || '' });
    return jsonResponse(200, { files });
  } catch (err) {
    return handleError(err);
  }
};

export const requestUploadUrlHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['ORG_ADMIN', 'EMPLOYEE']);
    const tenantId = await assertTenantIsolation(event, auth);
    const input = requestUploadUrlSchema.parse(parseBody(event));
    const result = await createUploadUrl(tenantId, input, auth);
    return jsonResponse(201, result);
  } catch (err) {
    return handleError(err);
  }
};

export const getDownloadUrlHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['ORG_ADMIN', 'EMPLOYEE']);
    const tenantId = await assertTenantIsolation(event, auth);
    const fileId = event.pathParameters?.fileId;
    const result = await getDownloadUrl(tenantId, fileId, auth);
    return jsonResponse(200, result);
  } catch (err) {
    return handleError(err);
  }
};

export const deleteFileHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['ORG_ADMIN']);
    const tenantId = await assertTenantIsolation(event, auth);
    const fileId = event.pathParameters?.fileId;
    const result = await deleteTenantFile(tenantId, fileId, auth);
    return jsonResponse(200, result);
  } catch (err) {
    return handleError(err);
  }
};
