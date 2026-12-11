import { verifyAuthToken } from '../services/authService.js';
import { localStore } from '../services/localStore.js';

export function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  };
}

function getAuthHeader(headers = {}) {
  const entry = Object.entries(headers).find(
    ([key]) => key.toLowerCase() === 'authorization'
  );
  return entry ? entry[1] : null;
}

/**
 * Verifies the JWT from the Authorization header, derives tenantId & role
 * exclusively from verified claims, and validates tenant status.
 */
export function authenticateEvent(event) {
  const authHeader = getAuthHeader(event.headers || {});
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const err = new Error('Missing or invalid Authorization header');
    err.statusCode = 401;
    throw err;
  }

  const token = authHeader.slice(7).trim();
  let claims;
  try {
    claims = verifyAuthToken(token);
  } catch {
    const err = new Error('Invalid or expired authentication token');
    err.statusCode = 401;
    throw err;
  }

  const tenantId = claims['custom:tenantId'];
  const role = claims['custom:role'];

  if (!tenantId || !role) {
    const err = new Error('Token is missing required tenant or role claims');
    err.statusCode = 403;
    throw err;
  }

  if (role !== 'SUPER_ADMIN') {
    const org = localStore.organizations.get(tenantId);
    if (!org || org.status !== 'ACTIVE') {
      const err = new Error('Organization is suspended or inactive');
      err.statusCode = 403;
      throw err;
    }
  }

  return {
    sub: claims.sub,
    userId: claims.userId,
    email: claims.email,
    name: claims.name,
    tenantId,
    role
  };
}

/**
 * Enforces Role-Based Access Control on the backend.
 */
export function requireRole(authContext, allowedRoles) {
  if (!authContext || !allowedRoles.includes(authContext.role)) {
    const err = new Error('Forbidden: insufficient role permissions');
    err.statusCode = 403;
    throw err;
  }
}
