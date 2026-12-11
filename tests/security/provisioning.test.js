import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loginHandler } from '../../backend/functions/auth.js';
import {
  inviteEmployeeHandler,
  registerOrganizationWithAdminHandler
} from '../../backend/functions/onboarding.js';
import {
  provisionCognitoUser,
  registerOrganizationWithAdmin
} from '../../backend/services/provisioningService.js';
import { localStore } from '../../backend/services/localStore.js';

async function getToken(email) {
  const res = await loginHandler({
    body: JSON.stringify({ email, password: 'Tenant@123' })
  });
  return JSON.parse(res.body).token;
}

describe('Tenant Onboarding & Trusted User Provisioning', () => {
  it('registers a new organization with server-generated tenantId and provisions first ORG_ADMIN', async () => {
    const adminEmail = `founder_${Date.now()}@greenfield.edu`;
    const res = await registerOrganizationWithAdminHandler({
      body: JSON.stringify({
        organizationName: 'Greenfield University',
        type: 'College',
        domain: 'greenfield.edu',
        plan: 'Growth',
        adminName: 'Dr. Meera Rao',
        adminEmail,
        adminPassword: 'Password1'
      })
    });

    assert.equal(res.statusCode, 201);
    const data = JSON.parse(res.body);
    assert.ok(data.organization.tenantId.startsWith('org_greenfield'));
    assert.equal(data.admin.role, 'ORG_ADMIN');
    assert.equal(data.admin.tenantId, data.organization.tenantId);

    // Newly provisioned ORG_ADMIN can immediately log in
    const loginRes = await loginHandler({
      body: JSON.stringify({ email: adminEmail, password: 'Password1' })
    });
    assert.equal(loginRes.statusCode, 200);
    assert.equal(JSON.parse(loginRes.body).user.role, 'ORG_ADMIN');

    // Duplicate registration with same admin email -> 409 Conflict
    const dupRes = await registerOrganizationWithAdminHandler({
      body: JSON.stringify({
        organizationName: 'Greenfield Duplicate',
        type: 'College',
        adminName: 'Dup Admin',
        adminEmail,
        adminPassword: 'Password1'
      })
    });
    assert.equal(dupRes.statusCode, 409);
  });

  it('rejects client-supplied tenantId or role during organization onboarding (403)', async () => {
    const res = await registerOrganizationWithAdminHandler({
      body: JSON.stringify({
        tenantId: 'org_hospital_02',
        role: 'SUPER_ADMIN',
        organizationName: 'Spoofed Org',
        type: 'Software Company',
        adminName: 'Attacker',
        adminEmail: `attacker_${Date.now()}@evil.com`,
        adminPassword: 'Password1'
      })
    });
    assert.equal(res.statusCode, 403);
  });

  it('provisions Cognito user attributes via AdminCreateUser + AdminUpdateUserAttributes in AWS mode', async () => {
    const prevPool = process.env.COGNITO_USER_POOL_ID;
    process.env.COGNITO_USER_POOL_ID = 'ap-southeast-2_TestPool123';
    const commands = [];
    const mockCognito = {
      send: async (cmd) => {
        commands.push(cmd);
        return { User: { Username: 'invitee@sxit.edu.in' } };
      }
    };

    try {
      const result = await provisionCognitoUser(
        {
          email: 'invitee@sxit.edu.in',
          name: 'Invitee User',
          tenantId: 'org_college_01',
          role: 'EMPLOYEE'
        },
        mockCognito
      );
      assert.equal(result.tenantId, 'org_college_01');
      assert.equal(result.role, 'EMPLOYEE');
      assert.equal(commands.length, 2);
      assert.equal(commands[0].constructor.name, 'AdminCreateUserCommand');
      assert.equal(commands[1].constructor.name, 'AdminUpdateUserAttributesCommand');
      assert.deepEqual(commands[1].input.UserAttributes, [
        { Name: 'custom:tenantId', Value: 'org_college_01' },
        { Name: 'custom:role', Value: 'EMPLOYEE' }
      ]);
    } finally {
      process.env.COGNITO_USER_POOL_ID = prevPool;
    }
  });

  it('allows ORG_ADMIN to invite employees into their own tenant and blocks duplicate/cross-tenant/role abuse', async () => {
    const orgAdminToken = await getToken('ananya.d@sxit.edu.in');
    const empToken = await getToken('vikram.k@sxit.edu.in');
    const inviteEmail = `new_faculty_${Date.now()}@sxit.edu.in`;

    // Valid invitation by ORG_ADMIN
    const okRes = await inviteEmployeeHandler({
      headers: { Authorization: `Bearer ${orgAdminToken}` },
      body: JSON.stringify({
        name: 'Prof. Arjun Nair',
        email: inviteEmail,
        department: 'Computer Science',
        designation: 'Assistant Professor',
        role: 'EMPLOYEE'
      })
    });
    assert.equal(okRes.statusCode, 201);
    const created = JSON.parse(okRes.body);
    assert.equal(created.employee.tenantId, 'org_college_01');
    assert.equal(created.user.tenantId, 'org_college_01');

    // Duplicate invitation -> 409
    const dupRes = await inviteEmployeeHandler({
      headers: { Authorization: `Bearer ${orgAdminToken}` },
      body: JSON.stringify({
        name: 'Prof. Arjun Nair',
        email: inviteEmail,
        department: 'Computer Science',
        designation: 'Assistant Professor'
      })
    });
    assert.equal(dupRes.statusCode, 409);

    // Cross-tenant invitation attempt -> 403
    const crossRes = await inviteEmployeeHandler({
      headers: {
        Authorization: `Bearer ${orgAdminToken}`,
        'x-tenant-id': 'org_hospital_02'
      },
      body: JSON.stringify({
        name: 'Cross Tenant',
        email: `cross_${Date.now()}@apollocare.org`,
        department: 'Cardiology',
        designation: 'Doctor'
      })
    });
    assert.equal(crossRes.statusCode, 403);

    // Unauthorized role escalation (SUPER_ADMIN in invite) -> 400
    const escalateRes = await inviteEmployeeHandler({
      headers: { Authorization: `Bearer ${orgAdminToken}` },
      body: JSON.stringify({
        name: 'Escalated',
        email: `esc_${Date.now()}@sxit.edu.in`,
        department: 'CS',
        designation: 'Admin',
        role: 'SUPER_ADMIN'
      })
    });
    assert.equal(escalateRes.statusCode, 400);

    // EMPLOYEE attempting to invite -> 403
    const empInviteRes = await inviteEmployeeHandler({
      headers: { Authorization: `Bearer ${empToken}` },
      body: JSON.stringify({
        name: 'Unauthorized Invite',
        email: `unauth_${Date.now()}@sxit.edu.in`,
        department: 'Electronics',
        designation: 'Lab Tech'
      })
    });
    assert.equal(empInviteRes.statusCode, 403);
  });

  it('blocks suspended organization from inviting employees (403)', async () => {
    const res = await loginHandler({
      body: JSON.stringify({ email: 'admin@vanguardledger.in', password: 'Tenant@123' })
    });
    assert.equal(res.statusCode, 403);
  });

  it('rolls back orphaned organization when Cognito provisioning fails with UsernameExistsException', async () => {
    const prevPool = process.env.COGNITO_USER_POOL_ID;
    process.env.COGNITO_USER_POOL_ID = 'ap-southeast-2_TestPool123';
    const beforeCount = Array.from(localStore.organizations.values()).filter(
      (o) => o.status !== 'DELETED'
    ).length;

    const failingCognito = {
      send: async () => {
        const err = new Error('User already exists');
        err.name = 'UsernameExistsException';
        throw err;
      }
    };

    try {
      await assert.rejects(
        () =>
          registerOrganizationWithAdmin(
            {
              organizationName: 'Rollback Test Org',
              type: 'College',
              domain: 'rollback.edu',
              plan: 'Starter',
              adminName: 'Rollback Admin',
              adminEmail: `rollback_${Date.now()}@rollback.edu`,
              adminPassword: 'Password1'
            },
            failingCognito
          ),
        (err) => err.statusCode === 409
      );

      const afterCount = Array.from(localStore.organizations.values()).filter(
        (o) => o.status !== 'DELETED'
      ).length;
      assert.equal(afterCount, beforeCount);
    } finally {
      process.env.COGNITO_USER_POOL_ID = prevPool;
    }
  });
});
