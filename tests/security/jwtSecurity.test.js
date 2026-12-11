import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { signAuthToken, verifyAuthToken } from '../../backend/services/authService.js';

const SECRET = process.env.JWT_LOCAL_SECRET || 'dev-only-change-before-use';

describe('Security Audit: JWT Algorithm Restriction (CWE-347)', () => {
  it('accepts valid HS256 token issued by signAuthToken', () => {
    const token = signAuthToken({
      cognitoSub: 'sub_test',
      userId: 'usr_test',
      email: 'test@sxit.edu.in',
      name: 'Test User',
      tenantId: 'org_college_01',
      role: 'EMPLOYEE'
    });
    const decoded = verifyAuthToken(token);
    assert.equal(decoded['custom:tenantId'], 'org_college_01');
  });

  it('rejects unsigned alg=none JWT tokens', () => {
    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        sub: 'sub_attacker',
        'custom:tenantId': 'platform',
        'custom:role': 'SUPER_ADMIN'
      })
    ).toString('base64url');
    const unsignedToken = `${header}.${payload}.`;

    assert.throws(() => verifyAuthToken(unsignedToken), /jwt|algorithm|signature/i);
  });

  it('rejects tokens signed with non-allowlisted HS512 algorithm', () => {
    const header = Buffer.from(JSON.stringify({ alg: 'HS512', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        sub: 'sub_attacker',
        'custom:tenantId': 'platform',
        'custom:role': 'SUPER_ADMIN',
        exp: Math.floor(Date.now() / 1000) + 3600
      })
    ).toString('base64url');
    const sig = crypto.createHmac('sha512', SECRET).update(`${header}.${payload}`).digest('base64url');
    const hs512Token = `${header}.${payload}.${sig}`;

    assert.throws(() => verifyAuthToken(hs512Token), /invalid algorithm/i);
  });
});
