import { authenticateEvent, jsonResponse } from '../middleware/authMiddleware.js';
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

function handleError(err) {
  if (err.name === 'ZodError') {
    return jsonResponse(400, {
      error: 'Validation Error',
      details: err.errors.map((e) => e.message)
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
    return jsonResponse(200, result);
  } catch (err) {
    return handleError(err);
  }
};

export const registerHandler = async (event) => {
  try {
    const input = registerSchema.parse(parseBody(event));
    const result = await registerUser(input);
    return jsonResponse(201, result);
  } catch (err) {
    return handleError(err);
  }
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
    const auth = authenticateEvent(event);
    const profile = await getUserProfile(auth.email);
    return jsonResponse(200, { user: profile });
  } catch (err) {
    return handleError(err);
  }
};
