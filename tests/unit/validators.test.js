import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loginSchema, registerSchema } from '../../backend/validators/authValidators.js';
import {
  createOrganizationSchema,
  updateOrganizationStatusSchema
} from '../../backend/validators/organizationValidators.js';
import { createEmployeeSchema } from '../../backend/validators/employeeValidators.js';
import { requestUploadUrlSchema } from '../../backend/validators/fileValidators.js';

describe('Phase 11: API Input Validators (Missing Fields & Invalid Payloads)', () => {
  it('rejects missing email or short password on loginSchema', () => {
    assert.equal(loginSchema.safeParse({ email: 'bad-email', password: '123' }).success, false);
    assert.equal(loginSchema.safeParse({}).success, false);
  });

  it('rejects weak password or missing tenantId on registerSchema', () => {
    const res = registerSchema.safeParse({
      name: 'Test',
      email: 'test@sxit.edu.in',
      password: 'weak',
      tenantId: ''
    });
    assert.equal(res.success, false);
  });

  it('rejects invalid organization type or missing adminEmail', () => {
    const res = createOrganizationSchema.safeParse({
      name: 'Bad Org',
      type: 'UnknownType',
      adminEmail: 'not-an-email'
    });
    assert.equal(res.success, false);
    assert.equal(updateOrganizationStatusSchema.safeParse({ status: 'INVALID' }).success, false);
  });

  it('rejects missing department or invalid role on createEmployeeSchema', () => {
    const res = createEmployeeSchema.safeParse({
      name: 'Alice',
      email: 'alice@sxit.edu.in',
      role: 'SUPER_ADMIN'
    });
    assert.equal(res.success, false);
  });

  it('rejects negative or >5MB fileSize on requestUploadUrlSchema', () => {
    assert.equal(
      requestUploadUrlSchema.safeParse({
        fileName: 'a.pdf',
        mimeType: 'application/pdf',
        fileSize: -10
      }).success,
      false
    );
    assert.equal(
      requestUploadUrlSchema.safeParse({
        fileName: 'big.pdf',
        mimeType: 'application/pdf',
        fileSize: 6 * 1024 * 1024
      }).success,
      false
    );
  });
});
