import crypto from 'node:crypto';
import { authenticateEventAsync, jsonResponse } from '../middleware/authMiddleware.js';
import { getOrganizationById } from '../services/tenantRepository.js';
import {
  getUserProfile,
  initiateForgotPassword,
  loginUser,
  registerUser,
  resetPassword
} from '../services/authService.js';
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema
} from '../validators/authValidators.js';

function parseBody(event) {
  if (!event.body) return {};
  return typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
}

function buildAuthCookies(token) {
  const isProd = process.env.NODE_ENV === 'production';
  const secureFlag = isProd ? '; Secure' : '';
  const csrfToken = crypto.randomBytes(24).toString('hex');

  return [
    `tenantcloud_token=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Strict; Max-Age=28800${secureFlag}`,
    `tenantcloud_csrf=${csrfToken}; Path=/; SameSite=Strict; Max-Age=28800${secureFlag}`
  ];
}

function clearAuthCookies() {
  return [
    'tenantcloud_token=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0',
    'tenantcloud_csrf=; Path=/; SameSite=Strict; Max-Age=0'
  ];
}

function handleError(err) {
  if (err.name === 'ZodError') {
    const issues = err.issues || err.errors || [];
    return jsonResponse(400, {
      error: 'Validation Error',
      details: issues.map((e) => e.message)
    });
  }
  const status = err.statusCode || 500;
  return jsonResponse(status, {
    error: status >= 500 ? 'Internal Server Error' : err.message
  });
}

export const loginHandler = async (event) => {
  try {
    const input = loginSchema.parse(parseBody(event));
    const result = await loginUser(input);
    return jsonResponse(200, result, buildAuthCookies(result.token));
  } catch (err) {
    return handleError(err);
  }
};

export const registerHandler = async (event) => {
  try {
    const input = registerSchema.parse(parseBody(event));
    const result = await registerUser(input);
    return jsonResponse(201, result, buildAuthCookies(result.token));
  } catch (err) {
    return handleError(err);
  }
};

export const logoutHandler = async () => {
  return jsonResponse(200, { message: 'Signed out' }, clearAuthCookies());
};

export const forgotPasswordHandler = async (event) => {
  try {
    const input = forgotPasswordSchema.parse(parseBody(event));
    const result = await initiateForgotPassword(input.email);
    return jsonResponse(200, result);
  } catch (err) {
    return handleError(err);
  }
};

export const resetPasswordHandler = async (event) => {
  try {
    const input = resetPasswordSchema.parse(parseBody(event));
    const result = await resetPassword(input);
    return jsonResponse(200, result);
  } catch (err) {
    return handleError(err);
  }
};

export const meHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    if (process.env.APP_MODE === 'aws') {
      const org = await getOrganizationById(auth.tenantId);
      return jsonResponse(200, {
        user: {
          ...auth,
          tenantName: org?.name || auth.tenantId,
          status: 'ACTIVE'
        }
      });
    }
    const profile = await getUserProfile(auth.email);
    return jsonResponse(200, { user: profile });
  } catch (err) {
    return handleError(err);
  }
};
