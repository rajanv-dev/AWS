import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loginHandler } from '../../backend/functions/auth.js';
import {
  activityLogsHandler,
  organizationAnalyticsHandler,
  platformAnalyticsHandler
} from '../../backend/functions/analytics.js';

async function getToken(email) {
  const res = await loginHandler({
    body: JSON.stringify({ email, password: 'Tenant@123' })
  });
  return JSON.parse(res.body).token;
}

describe('Phase 9: Analytics & Activity Monitoring', () => {
  it('allows SUPER_ADMIN to fetch platform analytics and forbids non-super-admins (403)', async () => {
    const superToken = await getToken('rajiv.owner@tenantcloud.io');
    const orgToken = await getToken('ananya.d@sxit.edu.in');

    const okRes = await platformAnalyticsHandler({
      headers: { Authorization: `Bearer ${superToken}` }
    });
    assert.equal(okRes.statusCode, 200);
    const data = JSON.parse(okRes.body);
    assert.ok(data.summary.totalOrganizations >= 3);
    assert.ok(Array.isArray(data.growthSeries));

    const forbiddenRes = await platformAnalyticsHandler({
      headers: { Authorization: `Bearer ${orgToken}` }
    });
    assert.equal(forbiddenRes.statusCode, 403);
  });

  it('returns tenant-scoped organization analytics', async () => {
    const collegeToken = await getToken('ananya.d@sxit.edu.in');
    const res = await organizationAnalyticsHandler({
      headers: { Authorization: `Bearer ${collegeToken}` }
    });
    assert.equal(res.statusCode, 200);
    const data = JSON.parse(res.body);
    assert.equal(data.organization.tenantId, 'org_college_01');
    assert.ok(data.summary.totalEmployees >= 1);
  });

  it('scopes activity logs strictly to caller tenant for non-SUPER_ADMIN and blocks spoofing', async () => {
    const hospitalToken = await getToken('kavita.m@apollocare.org');
    const res = await activityLogsHandler({
      headers: { Authorization: `Bearer ${hospitalToken}` }
    });
    assert.equal(res.statusCode, 200);
    const { logs } = JSON.parse(res.body);
    assert.ok(logs.every((l) => l.tenantId === 'org_hospital_02'));

    const spoofRes = await activityLogsHandler({
      headers: {
        Authorization: `Bearer ${hospitalToken}`,
        'x-tenant-id': 'org_college_01'
      }
    });
    assert.equal(spoofRes.statusCode, 403);
  });
});
