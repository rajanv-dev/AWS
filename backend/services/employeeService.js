import { v4 as uuidv4 } from 'uuid';
import {
  getEmployeeFromDb,
  getOrganizationById,
  listEmployeesFromDb,
  saveActivityLogToDb,
  saveEmployeeToDb,
  saveOrganizationToDb
} from './tenantRepository.js';

async function recordEmployeeLog(tenantId, actor, action, resource, severity = 'INFO') {
  const org = await getOrganizationById(tenantId);
  await saveActivityLogToDb({
    recordId: `log_${uuidv4().slice(0, 8)}`,
    tenantId,
    tenantName: org?.name || tenantId,
    actor: actor.email,
    role: actor.role,
    action,
    resource,
    severity,
    timestamp: new Date().toISOString()
  });
}

export async function listEmployees(tenantId, { search = '', department = 'ALL' } = {}) {
  const q = search.trim().toLowerCase();
  const emps = await listEmployeesFromDb(tenantId, { department });
  const items = emps.filter((emp) => {
    if (!q) return true;
    return (
      emp.name.toLowerCase().includes(q) ||
      emp.email.toLowerCase().includes(q) ||
      emp.designation.toLowerCase().includes(q)
    );
  });

  items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return items;
}

export async function createEmployee(tenantId, input, actor) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await listEmployeesFromDb(tenantId);
  if (existing.some((emp) => emp.email.toLowerCase() === normalizedEmail)) {
    const err = new Error('An employee with this email already exists in your organization');
    err.statusCode = 409;
    throw err;
  }

  const now = new Date().toISOString();
  const recordId = `emp_${uuidv4().slice(0, 8)}`;

  const employee = {
    recordId,
    tenantId,
    name: input.name.trim(),
    email: normalizedEmail,
    department: input.department.trim(),
    designation: input.designation.trim(),
    role: input.role || 'EMPLOYEE',
    status: 'ACTIVE',
    joinedAt: now.slice(0, 10),
    createdAt: now,
    updatedAt: now
  };

  await saveEmployeeToDb(employee);

  const org = await getOrganizationById(tenantId);
  if (org) {
    await saveOrganizationToDb({ ...org, employeeCount: (org.employeeCount || 0) + 1 });
  }

  await recordEmployeeLog(tenantId, actor, 'EMPLOYEE_ADDED', `${employee.name} (${employee.department})`);
  return employee;
}

export async function updateEmployee(tenantId, employeeId, updates, actor) {
  const existing = await getEmployeeFromDb(tenantId, employeeId);
  if (!existing || existing.tenantId !== tenantId || existing.status === 'DELETED') {
    const err = new Error('Employee not found in your organization');
    err.statusCode = 404;
    throw err;
  }

  let sanitizedUpdates = { ...updates };
  if (actor.role === 'EMPLOYEE') {
    if (existing.email.toLowerCase() !== actor.email.toLowerCase()) {
      const err = new Error('Forbidden: employees can only update their own profile');
      err.statusCode = 403;
      throw err;
    }
    delete sanitizedUpdates.role;
    delete sanitizedUpdates.status;
    delete sanitizedUpdates.email;
  }

  const updated = {
    ...existing,
    ...sanitizedUpdates,
    tenantId,
    updatedAt: new Date().toISOString()
  };

  await saveEmployeeToDb(updated);
  await recordEmployeeLog(tenantId, actor, 'EMPLOYEE_UPDATED', `${updated.name} (${updated.department})`);
  return updated;
}

export async function deleteEmployee(tenantId, employeeId, actor) {
  const existing = await getEmployeeFromDb(tenantId, employeeId);
  if (!existing || existing.tenantId !== tenantId || existing.status === 'DELETED') {
    const err = new Error('Employee not found in your organization');
    err.statusCode = 404;
    throw err;
  }

  const now = new Date().toISOString();
  await saveEmployeeToDb({
    ...existing,
    status: 'DELETED',
    deletedAt: now,
    updatedAt: now
  });

  const org = await getOrganizationById(tenantId);
  if (org && org.employeeCount > 0) {
    await saveOrganizationToDb({ ...org, employeeCount: org.employeeCount - 1 });
  }

  await recordEmployeeLog(tenantId, actor, 'EMPLOYEE_DELETED', `${existing.name}`, 'WARNING');
  return { message: 'Employee removed from organization', recordId: employeeId };
}
