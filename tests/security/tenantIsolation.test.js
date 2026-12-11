import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { loginHandler } from '../../backend/functions/auth.js';
import {
  createEmployeeHandler,
  deleteEmployeeHandler,
  listEmployeesHandler,
  updateEmployeeHandler
} from '../../backend/functions/employees.js';
import { deleteFileHandler, getDownloadUrlHandler } from '../../backend/functions/files.js';
import { organizationAnalyticsHandler } from '../../backend/functions/analytics.js';
import { createOrganizationHandler } from '../../backend/functions/organizations.js';
import { localStore } from '../../backend/services/localStore.js';

const SECRET = process.env.JWT_LOCAL_SECRET || 'dev-only-change-before-use';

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

  it('blocks mixed valid x-tenant-id header + spoofed body tenantId (403)', async () => {
    const collegeToken = await getToken('ananya.d@sxit.edu.in');
    const res = await createEmployeeHandler({
      headers: {
        Authorization: `Bearer ${collegeToken}`,
        'x-tenant-id': 'org_college_01'
      },
      body: JSON.stringify({
        tenantId: 'org_hospital_02',
        name: 'Mixed Spoof',
        email: 'mixed@apollocare.org',
        department: 'Cardiology',
        designation: 'Doctor'
      })
    });
    assert.equal(res.statusCode, 403);
  });

  it('blocks employee from ORG_ADMIN and SUPER_ADMIN operations and SUPER_ADMIN escalation', async () => {
    const empToken = await getToken('vikram.k@sxit.edu.in');
    const authHeader = { Authorization: `Bearer ${empToken}` };

    const createOrgRes = await createOrganizationHandler({
      headers: authHeader,
      body: JSON.stringify({
        name: 'Illegal Org',
        type: 'College',
        adminEmail: 'a@b.com',
        plan: 'Starter'
      })
    });
    assert.equal(createOrgRes.statusCode, 403);

    const createEmpRes = await createEmployeeHandler({
      headers: authHeader,
      body: JSON.stringify({
        name: 'Escalate',
        email: 'esc@sxit.edu.in',
        department: 'CS',
        designation: 'Admin',
        role: 'SUPER_ADMIN'
      })
    });
    assert.equal(createEmpRes.statusCode, 403);
  });

  it('blocks cross-tenant analytics and S3 file delete/download access', async () => {
    const collegeToken = await getToken('ananya.d@sxit.edu.in');
    const spoofAnalytics = await organizationAnalyticsHandler({
      headers: {
        Authorization: `Bearer ${collegeToken}`,
        'x-tenant-id': 'org_hospital_02'
      }
    });
    assert.equal(spoofAnalytics.statusCode, 403);

    const dlOtherFile = await getDownloadUrlHandler({
      headers: { Authorization: `Bearer ${collegeToken}` },
      pathParameters: { fileId: 'file_201' }
    });
    assert.equal(dlOtherFile.statusCode, 404);

    const delOtherFile = await deleteFileHandler({
      headers: { Authorization: `Bearer ${collegeToken}` },
      pathParameters: { fileId: 'file_201' }
    });
    assert.equal(delOtherFile.statusCode, 404);
  });

  it('rejects JWT with missing tenant context or invalid role claim (403)', async () => {
    const makeSigned = (payloadObj) => {
      const h = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
      const p = Buffer.from(JSON.stringify(payloadObj)).toString('base64url');
      const s = crypto.createHmac('sha256', SECRET).update(`${h}.${p}`).digest('base64url');
      return `${h}.${p}.${s}`;
    };

    const missingTenantToken = makeSigned({
      sub: 'sub_1',
      email: 'a@b.com',
      'custom:role': 'ORG_ADMIN',
      exp: Math.floor(Date.now() / 1000) + 300
    });
    const res1 = await listEmployeesHandler({
      headers: { Authorization: `Bearer ${missingTenantToken}` }
    });
    assert.equal(res1.statusCode, 403);

    const invalidRoleToken = makeSigned({
      sub: 'sub_1',
      email: 'a@b.com',
      'custom:tenantId': 'org_college_01',
      'custom:role': 'ROOT_GOD',
      exp: Math.floor(Date.now() / 1000) + 300
    });
    const res2 = await listEmployeesHandler({
      headers: { Authorization: `Bearer ${invalidRoleToken}` }
    });
    assert.equal(res2.statusCode, 403);
  });
});
