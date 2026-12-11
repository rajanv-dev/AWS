import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { hashPassword, localStore, verifyPassword } from './localStore.js';

const JWT_SECRET = process.env.JWT_LOCAL_SECRET || 'dev-only-change-before-use';
if (process.env.NODE_ENV === 'production' && JWT_SECRET === 'dev-only-change-before-use') {
  throw new Error('FATAL: JWT_LOCAL_SECRET must be configured in production');
}
const TOKEN_TTL = '8h';

function sanitizeUser(user) {
  const org = localStore.organizations.get(user.tenantId);
  return {
    userId: user.userId,
    name: user.name,
    email: user.email,
    tenantId: user.tenantId,
    tenantName: org?.name || user.tenantId,
    role: user.role,
    department: user.department,
    designation: user.designation,
    status: user.status
  };
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.cognitoSub,
      userId: user.userId,
      email: user.email,
      name: user.name,
      'custom:tenantId': user.tenantId,
      'custom:role': user.role
    },
    JWT_SECRET,
    { algorithm: 'HS256', expiresIn: TOKEN_TTL }
  );
}

export function verifyAuthToken(token) {
  return jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
}

export async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = localStore.users.get(normalizedEmail);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    const err = new Error('Invalid email or password');
    err.statusCode = 401;
    throw err;
  }

  if (user.role !== 'SUPER_ADMIN') {
    const org = localStore.organizations.get(user.tenantId);
    if (!org || org.status !== 'ACTIVE') {
      const err = new Error('Organization is suspended or inactive. Contact platform support.');
      err.statusCode = 403;
      throw err;
    }
  }

  const token = signAuthToken(user);
  return {
    token,
    user: sanitizeUser(user)
  };
}

export async function registerUser({ name, email, password, tenantId, department, designation }) {
  const normalizedEmail = email.trim().toLowerCase();
  if (localStore.users.has(normalizedEmail)) {
    const err = new Error('An account with this email already exists');
    err.statusCode = 409;
    throw err;
  }

  const org = localStore.organizations.get(tenantId);
  if (!org || org.status !== 'ACTIVE') {
    const err = new Error('Invalid or inactive organization tenant ID');
    err.statusCode = 400;
    throw err;
  }

  // Self-registration always defaults to EMPLOYEE; elevated roles are assigned by admins.
  const user = {
    userId: `usr_${uuidv4().slice(0, 8)}`,
    cognitoSub: `sub_${uuidv4().slice(0, 8)}`,
    name: name.trim(),
    email: normalizedEmail,
    tenantId,
    role: 'EMPLOYEE',
    department: department?.trim() || 'General',
    designation: designation?.trim() || 'Member',
    status: 'ACTIVE',
    passwordHash: hashPassword(password)
  };

  localStore.users.set(normalizedEmail, user);
  const token = signAuthToken(user);
  return {
    token,
    user: sanitizeUser(user)
  };
}

export async function initiateForgotPassword(email) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = localStore.users.get(normalizedEmail);

  // Never reveal whether an email exists in production; in local dev return code for testing.
  if (user) {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    localStore.resetCodes.set(normalizedEmail, {
      code,
      expiresAt: Date.now() + 15 * 60 * 1000
    });
    return {
      message: 'If an account exists for that email, a reset code has been sent.',
      ...(process.env.NODE_ENV !== 'production' ? { devResetCode: code } : {})
    };
  }

  return {
    message: 'If an account exists for that email, a reset code has been sent.'
  };
}

export async function resetPassword({ email, code, newPassword }) {
  const normalizedEmail = email.trim().toLowerCase();
  const entry = localStore.resetCodes.get(normalizedEmail);
  const user = localStore.users.get(normalizedEmail);

  if (!user || !entry || entry.code !== code || entry.expiresAt < Date.now()) {
    const err = new Error('Invalid or expired reset code');
    err.statusCode = 400;
    throw err;
  }

  user.passwordHash = hashPassword(newPassword);
  localStore.resetCodes.delete(normalizedEmail);
  return { message: 'Password updated successfully. You can now sign in.' };
}

export async function getUserProfile(email) {
  const user = localStore.users.get(email.toLowerCase());
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }
  return sanitizeUser(user);
}
