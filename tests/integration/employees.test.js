import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loginHandler } from '../../backend/functions/auth.js';
import {
  createEmployeeHandler,
  deleteEmployeeHandler,
  listEmployeesHandler,
  updateEmployeeHandler
} from '../../backend/functions/employees.js';

async function getToken(email) {
  const res = await loginHandler({
    body: JSON.stringify({ email, password: 'Tenant@123' })
  });
  return JSON.parse(res.body).token;
}

describe('Phase 5: Employee Management & Tenant Isolation', () => {
  it('allows ORG_ADMIN to add, list, filter by department, update, and delete employees in their tenant', async () => {
    const token = await getToken('ananya.d@sxit.edu.in');
    const authHeader = { Authorization: `Bearer ${token}` };

    // Create employee in caller's verified tenant
    const createRes = await createEmployeeHandler({
      headers: authHeader,
      body: JSON.stringify({
        name: 'Dr. Neha Patil',
        email: 'neha.p@sxit.edu.in',
        department: 'Computer Science',
        designation: 'Assistant Professor',
        role: 'EMPLOYEE'
      })
    });
    assert.equal(createRes.statusCode, 201);
    const created = JSON.parse(createRes.body).employee;
    assert.equal(created.tenantId, 'org_college_01');

    // List & filter by department
    const listRes = await listEmployeesHandler({
      headers: authHeader,
      queryStringParameters: { department: 'Computer Science' }
    });
    assert.equal(listRes.statusCode, 200);
    const list = JSON.parse(listRes.body).employees;
    assert.ok(list.every((e) => e.tenantId === 'org_college_01'));
    assert.ok(list.some((e) => e.recordId === created.recordId));

    // Update
    const updateRes = await updateEmployeeHandler({
      headers: authHeader,
      pathParameters: { employeeId: created.recordId },
      body: JSON.stringify({ designation: 'Associate Professor' })
    });
    assert.equal(updateRes.statusCode, 200);
    assert.equal(JSON.parse(updateRes.body).employee.designation, 'Associate Professor');

    // Delete
    const delRes = await deleteEmployeeHandler({
      headers: authHeader,
      pathParameters: { employeeId: created.recordId }
    });
    assert.equal(delRes.statusCode, 200);
  });

  it('rejects duplicate employee email within the same organization with 409', async () => {
    const token = await getToken('ananya.d@sxit.edu.in');
    const dupRes = await createEmployeeHandler({
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        name: 'Duplicate Faculty',
        email: 'vikram.k@sxit.edu.in',
        department: 'Electronics',
        designation: 'Professor',
        role: 'EMPLOYEE'
      })
    });
    assert.equal(dupRes.statusCode, 409);
  });

  it('prevents EMPLOYEE from creating, deleting, or editing other employees', async () => {
    const empToken = await getToken('vikram.k@sxit.edu.in');
    const authHeader = { Authorization: `Bearer ${empToken}` };

    const createRes = await createEmployeeHandler({
      headers: authHeader,
      body: JSON.stringify({
        name: 'Unauthorized',
        email: 'u@sxit.edu.in',
        department: 'Electronics',
        designation: 'Lecturer'
      })
    });
    assert.equal(createRes.statusCode, 403);

    const delRes = await deleteEmployeeHandler({
      headers: authHeader,
      pathParameters: { employeeId: 'emp_103' }
    });
    assert.equal(delRes.statusCode, 403);

    // Employee editing another employee (emp_103) is forbidden
    const editOtherRes = await updateEmployeeHandler({
      headers: authHeader,
      pathParameters: { employeeId: 'emp_103' },
      body: JSON.stringify({ designation: 'Hacked' })
    });
    assert.equal(editOtherRes.statusCode, 403);

    // Employee editing own record (emp_102) cannot escalate role
    const editSelfRes = await updateEmployeeHandler({
      headers: authHeader,
      pathParameters: { employeeId: 'emp_102' },
      body: JSON.stringify({ role: 'ORG_ADMIN', designation: 'Senior Professor' })
    });
    assert.equal(editSelfRes.statusCode, 200);
    const updatedSelf = JSON.parse(editSelfRes.body).employee;
    assert.equal(updatedSelf.role, 'EMPLOYEE');
    assert.equal(updatedSelf.designation, 'Senior Professor');
  });

  it('blocks cross-tenant access between Hospital (org_hospital_02) and College (org_college_01)', async () => {
    const hospitalToken = await getToken('kavita.m@apollocare.org');
    const authHeader = { Authorization: `Bearer ${hospitalToken}` };

    // Hospital admin listing without spoofed tenantId only receives Hospital records
    const listRes = await listEmployeesHandler({
      headers: authHeader
    });
    assert.equal(listRes.statusCode, 200);
    const list = JSON.parse(listRes.body).employees;
    assert.ok(list.length > 0);
    assert.ok(list.every((e) => e.tenantId === 'org_hospital_02'));

    // Hospital admin trying to update College employee emp_102 -> 404 (not in tenant)
    const updateCrossRes = await updateEmployeeHandler({
      headers: authHeader,
      pathParameters: { employeeId: 'emp_102' },
      body: JSON.stringify({ designation: 'Cross-Tenant Tamper' })
    });
    assert.equal(updateCrossRes.statusCode, 404);

    // Hospital admin trying to delete College employee emp_102 -> 404 (not in tenant)
    const delCrossRes = await deleteEmployeeHandler({
      headers: authHeader,
      pathParameters: { employeeId: 'emp_102' }
    });
    assert.equal(delCrossRes.statusCode, 404);
  });
});
