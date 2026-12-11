import { v4 as uuidv4 } from 'uuid';
import { saveActivityLogToDb } from '../services/tenantRepository.js';

function getHeaderCaseInsensitive(headers = {}, target) {
  const entry = Object.entries(headers).find(
    ([key]) => key.toLowerCase() === target.toLowerCase()
  );
  return entry ? entry[1] : undefined;
}

function parseBodySafe(body) {
  if (!body) return {};
  if (typeof body === 'object') return body;
  try {
    return JSON.parse(body);
  } catch {
    return {};
  }
}

/**
 * Enforces strict multi-tenant isolation:
 * - Never trusts client-supplied tenantId.
 * - Rejects and logs any request where a client attempts to spoof a different tenantId
 *   via headers (x-tenant-id), query parameters, or request body.
 */
export async function assertTenantIsolation(event, auth) {
  if (!auth || !auth.tenantId) {
    const err = new Error('Forbidden: missing verified tenant context');
    err.statusCode = 403;
    throw err;
  }

  if (auth.role === 'SUPER_ADMIN') {
    return auth.tenantId;
  }

  const headerTenant = getHeaderCaseInsensitive(event.headers || {}, 'x-tenant-id');
  const queryTenant = event.queryStringParameters?.tenantId;
  const bodyTenant = parseBodySafe(event.body)?.tenantId;

  const mismatchedTenant = [headerTenant, queryTenant, bodyTenant]
    .filter((v) => v !== undefined && v !== null && v !== '')
    .find((v) => v !== auth.tenantId);

  if (mismatchedTenant) {
    await saveActivityLogToDb({
      recordId: `log_${uuidv4().slice(0, 8)}`,
      tenantId: auth.tenantId,
      tenantName: auth.tenantId,
      actor: auth.email,
      role: auth.role,
      action: 'CROSS_TENANT_BLOCKED',
      resource: `Attempted spoofed access to ${mismatchedTenant}`,
      severity: 'ERROR',
      timestamp: new Date().toISOString()
    });

    const err = new Error('Forbidden: cross-tenant access is not permitted');
    err.statusCode = 403;
    throw err;
  }

  return auth.tenantId;
}

/**
 * Verifies that a fetched database record belongs to the authenticated tenant.
 */
export function assertRecordOwnership(record, verifiedTenantId) {
  if (!record || record.tenantId !== verifiedTenantId) {
    const err = new Error('Record not found in your organization');
    err.statusCode = 404;
    throw err;
  }
}
