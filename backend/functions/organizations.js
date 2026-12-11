import { authenticateEventAsync, jsonResponse, requireRole } from '../middleware/authMiddleware.js';
import {
  createOrganization,
  deleteOrganization,
  getOrganization,
  listOrganizations,
  updateOrganization,
  updateOrganizationStatus
} from '../services/organizationService.js';
import {
  createOrganizationSchema,
  updateOrganizationSchema,
  updateOrganizationStatusSchema
} from '../validators/organizationValidators.js';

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

export const listOrganizationsHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['SUPER_ADMIN']);
    const query = event.queryStringParameters || {};
    const organizations = await listOrganizations({
      search: query.search || '',
      status: query.status || 'ALL'
    });
    return jsonResponse(200, { organizations });
  } catch (err) {
    return handleError(err);
  }
};

export const getOrganizationHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['SUPER_ADMIN']);
    const tenantId = event.pathParameters?.tenantId;
    const organization = await getOrganization(tenantId);
    return jsonResponse(200, { organization });
  } catch (err) {
    return handleError(err);
  }
};

export const createOrganizationHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['SUPER_ADMIN']);
    const input = createOrganizationSchema.parse(parseBody(event));
    const organization = await createOrganization(input, auth);
    return jsonResponse(201, { organization });
  } catch (err) {
    return handleError(err);
  }
};

export const updateOrganizationHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['SUPER_ADMIN']);
    const tenantId = event.pathParameters?.tenantId;
    const input = updateOrganizationSchema.parse(parseBody(event));
    const organization = await updateOrganization(tenantId, input, auth);
    return jsonResponse(200, { organization });
  } catch (err) {
    return handleError(err);
  }
};

export const updateOrganizationStatusHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['SUPER_ADMIN']);
    const tenantId = event.pathParameters?.tenantId;
    const { status } = updateOrganizationStatusSchema.parse(parseBody(event));
    const organization = await updateOrganizationStatus(tenantId, status, auth);
    return jsonResponse(200, { organization });
  } catch (err) {
    return handleError(err);
  }
};

export const deleteOrganizationHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['SUPER_ADMIN']);
    const tenantId = event.pathParameters?.tenantId;
    const result = await deleteOrganization(tenantId, auth);
    return jsonResponse(200, result);
  } catch (err) {
    return handleError(err);
  }
};
