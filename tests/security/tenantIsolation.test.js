import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loginHandler } from '../../backend/functions/auth.js';
import {
  createEmployeeHandler,
  deleteEmployeeHandler,
  listEmployeesHandler,
  updateEmployeeHandler
} from '../../backend/functions/employees.js';
import { localStore } from '../../backend/services/localStore.js';

async function getToken(email) {
  const res = await loginHandler({
    body: JSON.stringify({ email, password: 'Tenant@123' })
  });
  return JSON.parse(res.body).token;
}

describe('Phase 7: Multi-Tenant Data Isolation Security Suite', () => {
  it('allows Organization A (College) to access only its own records', async () => {
    const collegeToken = await getToken('ananya.d@sxit.edu.in');
    const res = await listEmployeesHandler({
      headers: { Authorization: `Bearer ${collegeToken}` }
    });
    assert.equal(res.statusCode, 200);
    const { employees } = JSON.parse(res.body);
    assert.ok(employees.length > 0);
    assert.ok(employees.every((e) => e.tenantId === 'org_college_01'));
  });

  it('blocks Organization A from accessing Organization B via spoofed x-tenant-id header and logs event', async () => {
    const collegeToken = await getToken('ananya.d@sxit.edu.in');
    const res = await listEmployeesHandler({
      headers: {
        Authorization: `Bearer ${collegeToken}`,
        'x-tenant-id': 'org_hospital_02'
      }
    });
    assert.equal(res.statusCode, 403);
    assert.ok(
      localStore.activityLogs.some(
        (log) =>
          log.action === 'CROSS_TENANT_BLOCKED' &&
          log.tenantId === 'org_college_01' &&
          log.resource.includes('org_hospital_02')
      )
    );
  });

  it('blocks Organization A from accessing Organization B via spoofed query parameter', async () => {
    const collegeToken = await getToken('ananya.d@sxit.edu.in');
    const res = await listEmployeesHandler({
      headers: { Authorization: `Bearer ${collegeToken}` },
      queryStringParameters: { tenantId: 'org_hospital_02' }
    });
    assert.equal(res.statusCode, 403);
  });

  it('blocks Organization A from creating records in Organization B via spoofed body tenantId', async () => {
    const collegeToken = await getToken('ananya.d@sxit.edu.in');
    const res = await createEmployeeHandler({
      headers: { Authorization: `Bearer ${collegeToken}` },
      body: JSON.stringify({
        tenantId: 'org_hospital_02',
        name: 'Spoofed User',
        email: 'spoof@apollocare.org',
        department: 'Cardiology',
        designation: 'Doctor'
      })
    });
    assert.equal(res.statusCode, 403);
  });

  it('blocks Organization B (Hospital) from reading, updating, or deleting Organization A records', async () => {
    const hospitalToken = await getToken('kavita.m@apollocare.org');
    const authHeader = { Authorization: `Bearer ${hospitalToken}` };

    const spoofRes = await listEmployeesHandler({
      headers: { ...authHeader, 'X-Tenant-Id': 'org_college_01' }
    });
    assert.equal(spoofRes.statusCode, 403);

    const updateRes = await updateEmployeeHandler({
      headers: authHeader,
      pathParameters: { employeeId: 'emp_101' },
      body: JSON.stringify({ designation: 'Tampered' })
    });
    assert.equal(updateRes.statusCode, 404);

    const delRes = await deleteEmployeeHandler({
      headers: authHeader,
      pathParameters: { employeeId: 'emp_101' }
    });
    assert.equal(delRes.statusCode, 404);
  });

  it('rejects tampered JWT tokens with 401 Unauthorized', async () => {
    const collegeToken = await getToken('ananya.d@sxit.edu.in');
    const tampered = `${collegeToken.slice(0, -4)}XXXX`;
    const res = await listEmployeesHandler({
      headers: { Authorization: `Bearer ${tampered}` }
    });
    assert.equal(res.statusCode, 401);
  });
});
