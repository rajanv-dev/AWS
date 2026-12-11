import { clearCognitoSession, getValidCognitoIdToken } from './cognitoAuth';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';
export const IS_AWS_MODE = import.meta.env.VITE_APP_MODE === 'aws';

function getCookie(name) {
  const match = document.cookie.split('; ').find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=')[1]) : null;
}

export async function apiRequest(path, options = {}) {
  if (typeof path !== 'string' || !path.startsWith('/') || path.startsWith('//')) {
    throw new Error('Invalid API path');
  }

  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  if (IS_AWS_MODE) {
    const idToken = getValidCognitoIdToken();
    if (idToken) {
      headers.Authorization = `Bearer ${idToken}`;
    }
  } else {
    const method = (options.method || 'GET').toUpperCase();
    const csrfToken = !['GET', 'HEAD', 'OPTIONS'].includes(method)
      ? getCookie('tenantcloud_csrf')
      : null;
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken;
    }
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    ...(!IS_AWS_MODE ? { credentials: 'include' } : {}),
    headers
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && IS_AWS_MODE) {
      clearCognitoSession();
    }
    const message =
      (Array.isArray(data.details) && data.details[0]) ||
      data.error ||
      `Request failed (${response.status})`;
    const err = new Error(message);
    err.status = response.status;
    throw err;
  }

  return data;
}
