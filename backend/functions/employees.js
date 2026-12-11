import { authenticateEventAsync, jsonResponse, requireRole } from '../middleware/authMiddleware.js';
import { assertTenantIsolation } from '../middleware/tenantGuard.js';
import {
  createEmployee,
  deleteEmployee,
  listEmployees,
  updateEmployee
} from '../services/employeeService.js';
import { createEmployeeSchema, updateEmployeeSchema } from '../validators/employeeValidators.js';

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

export const listEmployeesHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['ORG_ADMIN', 'EMPLOYEE']);
    const tenantId = await assertTenantIsolation(event, auth);
    const query = event.queryStringParameters || {};
    const employees = await listEmployees(tenantId, {
      search: query.search || '',
      department: query.department || 'ALL'
    });
    return jsonResponse(200, { employees });
  } catch (err) {
    return handleError(err);
  }
};

export const createEmployeeHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['ORG_ADMIN']);
    const tenantId = await assertTenantIsolation(event, auth);
    const input = createEmployeeSchema.parse(parseBody(event));
    const employee = await createEmployee(tenantId, input, auth);
    return jsonResponse(201, { employee });
  } catch (err) {
    return handleError(err);
  }
};

export const updateEmployeeHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['ORG_ADMIN', 'EMPLOYEE']);
    const tenantId = await assertTenantIsolation(event, auth);
    const employeeId = event.pathParameters?.employeeId;
    const input = updateEmployeeSchema.parse(parseBody(event));
    const employee = await updateEmployee(tenantId, employeeId, input, auth);
    return jsonResponse(200, { employee });
  } catch (err) {
    return handleError(err);
  }
};

export const deleteEmployeeHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['ORG_ADMIN']);
    const tenantId = await assertTenantIsolation(event, auth);
    const employeeId = event.pathParameters?.employeeId;
    const result = await deleteEmployee(tenantId, employeeId, auth);
    return jsonResponse(200, result);
  } catch (err) {
    return handleError(err);
  }
};
