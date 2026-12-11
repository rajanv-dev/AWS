import { authenticateEventAsync, jsonResponse, requireRole } from '../middleware/authMiddleware.js';
import { assertTenantIsolation } from '../middleware/tenantGuard.js';
import {
  inviteEmployeeToTenant,
  registerOrganizationWithAdmin
} from '../services/provisioningService.js';
import {
  inviteEmployeeSchema,
  registerOrganizationWithAdminSchema
} from '../validators/provisioningValidators.js';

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

export const registerOrganizationWithAdminHandler = async (event) => {
  try {
    const body = parseBody(event);
    if (body.tenantId || body.role) {
      return jsonResponse(403, {
        error: 'Forbidden: tenantId and role are server-assigned during onboarding'
      });
    }
    const input = registerOrganizationWithAdminSchema.parse(body);
    const result = await registerOrganizationWithAdmin(input);
    return jsonResponse(201, result);
  } catch (err) {
    return handleError(err);
  }
};

export const inviteEmployeeHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['ORG_ADMIN']);
    const tenantId = await assertTenantIsolation(event, auth);
    const input = inviteEmployeeSchema.parse(parseBody(event));
    const result = await inviteEmployeeToTenant(tenantId, input, auth);
    return jsonResponse(201, result);
  } catch (err) {
    return handleError(err);
  }
};
