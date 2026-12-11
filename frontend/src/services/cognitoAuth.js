const SESSION_KEY = 'tenantcloud_cognito_session';

function getCognitoConfig() {
  const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID || '';
  const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID || '';
  const region =
    import.meta.env.VITE_AWS_REGION ||
    (userPoolId.includes('_') ? userPoolId.split('_')[0] : 'ap-southeast-2');

  if (!clientId) {
    throw new Error('VITE_COGNITO_CLIENT_ID is not configured for AWS mode');
  }

  return { userPoolId, clientId, region };
}

async function callCognito(action, payload) {
  const { region } = getCognitoConfig();
  const res = await fetch(`https://cognito-idp.${region}.amazonaws.com/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Target': `AWSCognitoIdentityProviderService.${action}`
    },
    body: JSON.stringify(payload)
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.__type || 'Cognito request failed');
  }
  return data;
}

function decodeJwtPayload(token) {
  const [, payload] = token.split('.');
  if (!payload) return null;
  const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
  return JSON.parse(atob(base64));
}

export function getValidCognitoIdToken() {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    const session = JSON.parse(raw);
    if (!session.idToken || !session.expiresAt || Date.now() >= session.expiresAt) {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return session.idToken;
  } catch {
    sessionStorage.removeItem(SESSION_KEY);
    return null;
  }
}

export function clearCognitoSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

export async function cognitoLogin(email, password) {
  const { clientId } = getCognitoConfig();
  const data = await callCognito('InitiateAuth', {
    AuthFlow: 'USER_PASSWORD_AUTH',
    ClientId: clientId,
    AuthParameters: {
      USERNAME: email.trim().toLowerCase(),
      PASSWORD: password
    }
  });

  const result = data.AuthenticationResult;
  if (!result?.IdToken) {
    throw new Error('Authentication challenge required or token missing');
  }

  const claims = decodeJwtPayload(result.IdToken);
  const expiresAt = claims?.exp ? claims.exp * 1000 : Date.now() + 3600 * 1000;

  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify({
      idToken: result.IdToken,
      accessToken: result.AccessToken,
      expiresAt
    })
  );

  return result;
}

export async function cognitoRegister({ name, email, password }) {
  const { clientId } = getCognitoConfig();
  return callCognito('SignUp', {
    ClientId: clientId,
    Username: email.trim().toLowerCase(),
    Password: password,
    UserAttributes: [
      { Name: 'email', Value: email.trim().toLowerCase() },
      { Name: 'name', Value: name.trim() }
    ]
  });
}

export async function cognitoForgotPassword(email) {
  const { clientId } = getCognitoConfig();
  await callCognito('ForgotPassword', {
    ClientId: clientId,
    Username: email.trim().toLowerCase()
  });
  return { message: 'Password reset code sent via Amazon Cognito.' };
}

export async function cognitoConfirmForgotPassword({ email, code, newPassword }) {
  const { clientId } = getCognitoConfig();
  await callCognito('ConfirmForgotPassword', {
    ClientId: clientId,
    Username: email.trim().toLowerCase(),
    ConfirmationCode: code,
    Password: newPassword
  });
  return { message: 'Password updated successfully. You can now sign in.' };
}

export async function cognitoLogout() {
  const raw = sessionStorage.getItem(SESSION_KEY);
  clearCognitoSession();
  if (!raw) return;
  try {
    const { accessToken } = JSON.parse(raw);
    if (accessToken) {
      await callCognito('GlobalSignOut', { AccessToken: accessToken });
    }
  } catch {
    // Session already cleared locally
  }
}
