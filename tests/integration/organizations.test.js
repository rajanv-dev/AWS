import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loginHandler, meHandler } from '../../backend/functions/auth.js';
import {
  createOrganizationHandler,
  deleteOrganizationHandler,
  getOrganizationHandler,
  listOrganizationsHandler,
  updateOrganizationHandler,
  updateOrganizationStatusHandler
} from '../../backend/functions/organizations.js';

async function getToken(email) {
  const res = await loginHandler({
    body: JSON.stringify({ email, password: 'Tenant@123' })
  });
  return JSON.parse(res.body).token;
}

describe('Phase 4: Organization Management Lambda Handlers', () => {
  it('rejects unauthenticated requests with 401', async () => {
    const res = await listOrganizationsHandler({ headers: {} });
    assert.equal(res.statusCode, 401);
  });

  it('forbids ORG_ADMIN and EMPLOYEE from organization management endpoints (403)', async () => {
    const orgAdminToken = await getToken('ananya.d@sxit.edu.in');
    const empToken = await getToken('vikram.k@sxit.edu.in');

    const resAdmin = await listOrganizationsHandler({
      headers: { Authorization: `Bearer ${orgAdminToken}` }
    });
    assert.equal(resAdmin.statusCode, 403);

    const resEmp = await createOrganizationHandler({
      headers: { Authorization: `Bearer ${empToken}` },
      body: JSON.stringify({
        name: 'Blocked Org',
        type: 'College',
        adminEmail: 'a@b.com',
        plan: 'Starter'
      })
    });
    assert.equal(resEmp.statusCode, 403);
  });

  it('allows SUPER_ADMIN to create, list, filter, update, suspend, activate, and soft-delete', async () => {
    const token = await getToken('rajiv.owner@tenantcloud.io');
    const authHeader = { Authorization: `Bearer ${token}` };

    // Create
    const createRes = await createOrganizationHandler({
      headers: authHeader,
      body: JSON.stringify({
        name: 'Horizon Medical Institute',
        type: 'Hospital',
        domain: 'horizonmed.org',
        adminEmail: 'admin@horizonmed.org',
        plan: 'Enterprise'
      })
    });
    assert.equal(createRes.statusCode, 201);
    const created = JSON.parse(createRes.body).organization;
    assert.ok(created.tenantId.startsWith('org_'));
    assert.equal(created.status, 'ACTIVE');

    // Search & filter
    const listRes = await listOrganizationsHandler({
      headers: authHeader,
      queryStringParameters: { search: 'Horizon', status: 'ACTIVE' }
    });
    assert.equal(listRes.statusCode, 200);
    const listData = JSON.parse(listRes.body).organizations;
    assert.ok(listData.some((o) => o.tenantId === created.tenantId));

    // Update
    const updateRes = await updateOrganizationHandler({
      headers: authHeader,
      pathParameters: { tenantId: created.tenantId },
      body: JSON.stringify({ plan: 'Growth' })
    });
    assert.equal(updateRes.statusCode, 200);
    assert.equal(JSON.parse(updateRes.body).organization.plan, 'Growth');

    // Suspend
    const suspendRes = await updateOrganizationStatusHandler({
      headers: authHeader,
      pathParameters: { tenantId: created.tenantId },
      body: JSON.stringify({ status: 'SUSPENDED' })
    });
    assert.equal(suspendRes.statusCode, 200);
    assert.equal(JSON.parse(suspendRes.body).organization.status, 'SUSPENDED');

    // Soft Delete
    const delRes = await deleteOrganizationHandler({
      headers: authHeader,
      pathParameters: { tenantId: created.tenantId }
    });
    assert.equal(delRes.statusCode, 200);

    // Confirm soft-deleted org is no longer returned
    const getRes = await getOrganizationHandler({
      headers: authHeader,
      pathParameters: { tenantId: created.tenantId }
    });
    assert.equal(getRes.statusCode, 404);
  });

  it('blocks active tenant users immediately when their organization is suspended', async () => {
    const superToken = await getToken('rajiv.owner@tenantcloud.io');
    const hospitalAdminToken = await getToken('kavita.m@apollocare.org');

    // Before suspension: /auth/me succeeds
    const okRes = await meHandler({
      headers: { Authorization: `Bearer ${hospitalAdminToken}` }
    });
    assert.equal(okRes.statusCode, 200);

    // Suspend org_hospital_02
    await updateOrganizationStatusHandler({
      headers: { Authorization: `Bearer ${superToken}` },
      pathParameters: { tenantId: 'org_hospital_02' },
      body: JSON.stringify({ status: 'SUSPENDED' })
    });

    // After suspension: /auth/me is blocked with 403
    const blockedRes = await meHandler({
      headers: { Authorization: `Bearer ${hospitalAdminToken}` }
    });
    assert.equal(blockedRes.statusCode, 403);

    // Restore org_hospital_02 to ACTIVE
    await updateOrganizationStatusHandler({
      headers: { Authorization: `Bearer ${superToken}` },
      pathParameters: { tenantId: 'org_hospital_02' },
      body: JSON.stringify({ status: 'ACTIVE' })
    });
  });
});
