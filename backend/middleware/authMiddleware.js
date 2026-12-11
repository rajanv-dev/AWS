import { verifyAuthToken } from '../services/authService.js';
import { verifyCognitoToken } from '../services/cognitoVerifier.js';
import { localStore } from '../services/localStore.js';
import { getOrganizationById } from '../services/tenantRepository.js';

export function jsonResponse(statusCode, payload, cookies = []) {
  const res = {
    statusCode,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  };
  if (cookies.length > 0) {
    res.cookies = cookies;
  }
  return res;
}

function getHeaderCaseInsensitive(headers = {}, target) {
  const entry = Object.entries(headers).find(
    ([key]) => key.toLowerCase() === target.toLowerCase()
  );
  return entry ? entry[1] : null;
}

export function parseCookies(event) {
  const map = {};
  const cookieSources = [];

  if (Array.isArray(event.cookies)) {
    cookieSources.push(...event.cookies);
  }
  const headerCookie = getHeaderCaseInsensitive(event.headers || {}, 'cookie');
  if (headerCookie) {
    cookieSources.push(...headerCookie.split(';'));
  }

  for (const part of cookieSources) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      map[k] = decodeURIComponent(v);
    }
  }
  return map;
}

function extractTokenAndSource(event) {
  const authHeader = getHeaderCaseInsensitive(event.headers || {}, 'authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return { token: authHeader.slice(7).trim(), source: 'bearer' };
  }

  const cookies = parseCookies(event);
  if (cookies.tenantcloud_token) {
    return { token: cookies.tenantcloud_token, source: 'cookie', cookies };
  }

  const err = new Error('Missing or invalid authentication credentials');
  err.statusCode = 401;
  throw err;
}

function enforceCsrfForCookieAuth(event, source, cookies) {
  if (source !== 'cookie') return;
  const method = (event.requestContext?.http?.method || event.httpMethod || 'GET').toUpperCase();
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) return;

  const csrfHeader = getHeaderCaseInsensitive(event.headers || {}, 'x-csrf-token');
  const csrfCookie = cookies?.tenantcloud_csrf;

  if (!csrfHeader || !csrfCookie || csrfHeader !== csrfCookie) {
    const err = new Error('Forbidden: invalid or missing CSRF token');
    err.statusCode = 403;
    throw err;
  }
}

const VALID_ROLES = new Set(['SUPER_ADMIN', 'ORG_ADMIN', 'EMPLOYEE']);

function buildAuthContext(claims) {
  const tenantId = claims['custom:tenantId'];
  const role = claims['custom:role'];

  if (!tenantId || !role || !VALID_ROLES.has(role)) {
    const err = new Error('Token is missing valid tenant or role claims');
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
    userId: claims.userId || claims.sub,
    email: claims.email,
    name: claims.name || claims.email,
    tenantId,
    role
  };
}

/**
 * Synchronous JWT + Cookie + CSRF verification for local mode and unit tests.
 */
export function authenticateEvent(event) {
  const { token, source, cookies } = extractTokenAndSource(event);
  enforceCsrfForCookieAuth(event, source, cookies);

  let claims;
  try {
    claims = verifyAuthToken(token);
  } catch {
    const err = new Error('Invalid or expired authentication token');
    err.statusCode = 401;
    throw err;
  }

  return buildAuthContext(claims);
}

async function buildAuthContextAsync(claims, orgLookup = getOrganizationById) {
  const tenantId = claims['custom:tenantId'];
  const role = claims['custom:role'];

  if (!tenantId || !role || !VALID_ROLES.has(role)) {
    const err = new Error('Token is missing valid tenant or role claims');
    err.statusCode = 403;
    throw err;
  }

  if (role !== 'SUPER_ADMIN') {
    const org = await orgLookup(tenantId);
    if (!org || org.status !== 'ACTIVE') {
      const err = new Error('Organization is suspended or inactive');
      err.statusCode = 403;
      throw err;
    }
  }

  return {
    sub: claims.sub,
    userId: claims.userId || claims.sub,
    email: claims.email,
    name: claims.name || claims.email,
    tenantId,
    role
  };
}

/**
 * Async authenticator supporting Amazon Cognito JWKS verification in APP_MODE=aws
 * as well as API Gateway JWT Authorizer pre-verified claims.
 */
export async function authenticateEventAsync(event, options = {}) {
  const { verifierOverride = null, orgLookup = getOrganizationById } =
    typeof options === 'object' && options !== null && ('verifierOverride' in options || 'orgLookup' in options)
      ? options
      : { verifierOverride: options, orgLookup: getOrganizationById };

  const preVerifiedClaims = event.requestContext?.authorizer?.jwt?.claims;
  if (preVerifiedClaims && process.env.APP_MODE === 'aws') {
    return buildAuthContextAsync(preVerifiedClaims, orgLookup);
  }

  if (process.env.APP_MODE === 'aws') {
    const { token, source, cookies } = extractTokenAndSource(event);
    enforceCsrfForCookieAuth(event, source, cookies);
    let claims;
    try {
      claims = await verifyCognitoToken(token, verifierOverride);
    } catch {
      const err = new Error('Invalid or expired Cognito token');
      err.statusCode = 401;
      throw err;
    }
    return buildAuthContextAsync(claims, orgLookup);
  }

  return authenticateEvent(event);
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
