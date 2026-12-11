import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import app from '../../backend/localServer.js';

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

describe('Phase 11: HTTP End-to-End API Verification', () => {
  it('GET /health returns 200 OK', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.status, 'ok');
  });

  it('POST /auth/login returns 400 on missing fields and 200 on valid credentials', async () => {
    const badRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'rajiv.owner@tenantcloud.io' })
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'ananya.d@sxit.edu.in', password: 'Tenant@123' })
    });
    assert.equal(okRes.status, 200);
    const { token } = await okRes.json();
    assert.ok(token);

    // Unauthenticated request -> 401
    const unauthRes = await fetch(`${baseUrl}/employees`);
    assert.equal(unauthRes.status, 401);

    // Cross-tenant spoofed header -> 403
    const spoofRes = await fetch(`${baseUrl}/employees`, {
      headers: {
        Authorization: `Bearer ${token}`,
        'x-tenant-id': 'org_hospital_02'
      }
    });
    assert.equal(spoofRes.status, 403);

    // Valid tenant-scoped request -> 200
    const empRes = await fetch(`${baseUrl}/employees`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert.equal(empRes.status, 200);
    const { employees } = await empRes.json();
    assert.ok(employees.every((e) => e.tenantId === 'org_college_01'));
  });
});
