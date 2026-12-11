import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import http from 'node:http';
import app from '../../backend/localServer.js';
import { loginHandler, logoutHandler, meHandler } from '../../backend/functions/auth.js';
import { createEmployeeHandler } from '../../backend/functions/employees.js';
import { getDownloadUrlHandler, requestUploadUrlHandler } from '../../backend/functions/files.js';
import { verifyCognitoToken } from '../../backend/services/cognitoVerifier.js';

const SECRET = process.env.JWT_LOCAL_SECRET || 'dev-only-change-before-use';

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}/api/v1`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

describe('Phase 5: Comprehensive Security Penetration Tests', () => {
  it('sets HttpOnly + SameSite=Strict cookies on login and clears them on logout', async () => {
    const loginRes = await loginHandler({
      body: JSON.stringify({ email: 'ananya.d@sxit.edu.in', password: 'Tenant@123' })
    });
    assert.equal(loginRes.statusCode, 200);
    assert.ok(Array.isArray(loginRes.cookies));
    assert.ok(loginRes.cookies.some((c) => c.includes('HttpOnly') && c.includes('SameSite=Strict')));

    const logoutRes = await logoutHandler();
    assert.equal(logoutRes.statusCode, 200);
    assert.ok(logoutRes.cookies.some((c) => c.includes('Max-Age=0')));
  });

  it('enforces CSRF double-submit protection on cookie-authenticated mutations', async () => {
    const loginRes = await loginHandler({
      body: JSON.stringify({ email: 'ananya.d@sxit.edu.in', password: 'Tenant@123' })
    });
    const cookieHeader = loginRes.cookies.map((c) => c.split(';')[0]).join('; ');
    const csrfToken = loginRes.cookies
      .find((c) => c.startsWith('tenantcloud_csrf='))
      .split(';')[0]
      .split('=')[1];

    // GET /auth/me with HttpOnly cookie works without CSRF header
    const meRes = await meHandler({ headers: { cookie: cookieHeader } });
    assert.equal(meRes.statusCode, 200);

    // POST /employees with cookie but NO X-CSRF-Token -> 403
    const noCsrfRes = await createEmployeeHandler({
      headers: { cookie: cookieHeader },
      requestContext: { http: { method: 'POST' } },
      body: JSON.stringify({
        name: 'CSRF Test',
        email: 'csrf@sxit.edu.in',
        department: 'CS',
        designation: 'Lecturer'
      })
    });
    assert.equal(noCsrfRes.statusCode, 403);

    // POST /employees with cookie AND matching X-CSRF-Token -> 201
    const okCsrfRes = await createEmployeeHandler({
      headers: { cookie: cookieHeader, 'x-csrf-token': csrfToken },
      requestContext: { http: { method: 'POST' } },
      body: JSON.stringify({
        name: 'CSRF Valid',
        email: 'csrf.ok@sxit.edu.in',
        department: 'CS',
        designation: 'Lecturer'
      })
    });
    assert.equal(okCsrfRes.statusCode, 201);
  });

  it('rejects expired JWT tokens with 401 Unauthorized', async () => {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        sub: 'sub_expired',
        email: 'ananya.d@sxit.edu.in',
        'custom:tenantId': 'org_college_01',
        'custom:role': 'ORG_ADMIN',
        exp: Math.floor(Date.now() / 1000) - 60
      })
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', SECRET).update(`${header}.${payload}`).digest('base64url');
    const expiredToken = `${header}.${payload}.${sig}`;

    const res = await meHandler({ headers: { Authorization: `Bearer ${expiredToken}` } });
    assert.equal(res.statusCode, 401);
  });

  it('sanitizes path traversal filenames in S3 keys and blocks IDOR file access', async () => {
    const collegeLogin = await loginHandler({
      body: JSON.stringify({ email: 'ananya.d@sxit.edu.in', password: 'Tenant@123' })
    });
    const collegeToken = JSON.parse(collegeLogin.body).token;

    const uploadRes = await requestUploadUrlHandler({
      headers: { Authorization: `Bearer ${collegeToken}` },
      body: JSON.stringify({
        fileName: '../../etc/passwd',
        mimeType: 'text/plain',
        fileSize: 256
      })
    });
    assert.equal(uploadRes.statusCode, 201);
    const { file } = JSON.parse(uploadRes.body);
    assert.equal(file.s3Key.includes('..'), false);
    assert.ok(file.s3Key.startsWith('tenants/org_college_01/'));

    // Hospital admin trying IDOR download on College's file -> 404
    const hospitalLogin = await loginHandler({
      body: JSON.stringify({ email: 'kavita.m@apollocare.org', password: 'Tenant@123' })
    });
    const hospitalToken = JSON.parse(hospitalLogin.body).token;
    const idorRes = await getDownloadUrlHandler({
      headers: { Authorization: `Bearer ${hospitalToken}` },
      pathParameters: { fileId: file.recordId }
    });
    assert.equal(idorRes.statusCode, 404);
  });

  it('rejects NoSQL injection object payloads via strict Zod schema validation', async () => {
    const loginRes = await loginHandler({
      body: JSON.stringify({ email: { $ne: '' }, password: { $gt: '' } })
    });
    assert.equal(loginRes.statusCode, 400);
  });

  it('validates Cognito JWKS verifier integration and rejects invalid tokens', async () => {
    const mockVerifier = {
      verify: async (tok) => {
        if (tok === 'valid-cognito-jwt') return { sub: 'cognito_1', 'custom:tenantId': 'org_college_01' };
        throw new Error('Token expired or invalid signature');
      }
    };
    const ok = await verifyCognitoToken('valid-cognito-jwt', mockVerifier);
    assert.equal(ok.sub, 'cognito_1');
    await assert.rejects(() => verifyCognitoToken('bad-token', mockVerifier), /expired or invalid/i);
  });

  it('enforces HTTP rate limiting (429) on repeated auth endpoint abuse', async () => {
    let saw429 = false;
    for (let i = 0; i < 35; i += 1) {
      const res = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'bad@example.com', password: 'WrongPassword1' })
      });
      if (res.status === 429) {
        saw429 = true;
        break;
      }
    }
    assert.equal(saw429, true);
  });
});
