import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  forgotPasswordHandler,
  loginHandler,
  meHandler,
  registerHandler,
  resetPasswordHandler
} from '../../backend/functions/auth.js';
import { authenticateEvent, requireRole } from '../../backend/middleware/authMiddleware.js';

describe('Phase 3: Authentication & RBAC Lambda Handlers', () => {
  it('allows valid login for SUPER_ADMIN and returns JWT + user', async () => {
    const res = await loginHandler({
      body: JSON.stringify({
        email: 'rajiv.owner@tenantcloud.io',
        password: 'Tenant@123'
      })
    });
    assert.equal(res.statusCode, 200);
    const data = JSON.parse(res.body);
    assert.ok(data.token);
    assert.equal(data.user.name, 'Rajan');
    assert.equal(data.user.email, 'rajiv.owner@tenantcloud.io');
    assert.equal(data.user.role, 'SUPER_ADMIN');
    assert.equal(data.user.tenantId, 'platform');
  });

  it('rejects invalid password with 401', async () => {
    const res = await loginHandler({
      body: JSON.stringify({
        email: 'rajiv.owner@tenantcloud.io',
        password: 'WrongPassword1'
      })
    });
    assert.equal(res.statusCode, 401);
  });

  it('blocks login for users belonging to a SUSPENDED organization with 403', async () => {
    const res = await loginHandler({
      body: JSON.stringify({
        email: 'admin@vanguardledger.in',
        password: 'Tenant@123'
      })
    });
    assert.equal(res.statusCode, 403);
  });

  it('rejects /auth/me without Authorization header (401)', async () => {
    const res = await meHandler({ headers: {} });
    assert.equal(res.statusCode, 401);
  });

  it('derives tenantId and role from verified JWT on /auth/me', async () => {
    const loginRes = await loginHandler({
      body: JSON.stringify({
        email: 'ananya.d@sxit.edu.in',
        password: 'Tenant@123'
      })
    });
    const { token } = JSON.parse(loginRes.body);

    const meRes = await meHandler({
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(meRes.statusCode, 200);
    const meData = JSON.parse(meRes.body);
    assert.equal(meData.user.tenantId, 'org_college_01');
    assert.equal(meData.user.role, 'ORG_ADMIN');
  });

  it('enforces backend RBAC with requireRole', async () => {
    const loginRes = await loginHandler({
      body: JSON.stringify({
        email: 'vikram.k@sxit.edu.in',
        password: 'Tenant@123'
      })
    });
    const { token } = JSON.parse(loginRes.body);
    const auth = authenticateEvent({ headers: { Authorization: `Bearer ${token}` } });

    assert.throws(() => requireRole(auth, ['SUPER_ADMIN']), /Forbidden/);
    assert.doesNotThrow(() => requireRole(auth, ['EMPLOYEE', 'ORG_ADMIN']));
  });

  it('registers a new EMPLOYEE under an active organization and supports password reset', async () => {
    const uniqueEmail = `test_${Date.now()}@sxit.edu.in`;
    const regRes = await registerHandler({
      body: JSON.stringify({
        name: 'Test Faculty',
        email: uniqueEmail,
        password: 'Password1',
        tenantId: 'org_college_01'
      })
    });
    assert.equal(regRes.statusCode, 201);
    const regData = JSON.parse(regRes.body);
    assert.equal(regData.user.role, 'EMPLOYEE');
    assert.equal(regData.user.tenantId, 'org_college_01');

    const forgotRes = await forgotPasswordHandler({
      body: JSON.stringify({ email: uniqueEmail })
    });
    assert.equal(forgotRes.statusCode, 200);
    const { devResetCode } = JSON.parse(forgotRes.body);
    assert.ok(devResetCode);

    const resetRes = await resetPasswordHandler({
      body: JSON.stringify({
        email: uniqueEmail,
        code: devResetCode,
        newPassword: 'NewPassword2'
      })
    });
    assert.equal(resetRes.statusCode, 200);

    const reloginRes = await loginHandler({
      body: JSON.stringify({ email: uniqueEmail, password: 'NewPassword2' })
    });
    assert.equal(reloginRes.statusCode, 200);
  });
});
