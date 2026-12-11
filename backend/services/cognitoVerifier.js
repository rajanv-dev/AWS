import { CognitoJwtVerifier } from 'aws-jwt-verify';

let cachedVerifier = null;

export function getCognitoVerifier() {
  if (cachedVerifier) return cachedVerifier;

  const userPoolId = process.env.COGNITO_USER_POOL_ID;
  const clientId = process.env.COGNITO_CLIENT_ID;

  if (!userPoolId || !clientId || userPoolId.includes('XXXX')) {
    throw new Error('COGNITO_USER_POOL_ID and COGNITO_CLIENT_ID must be configured in AWS mode');
  }

  // aws-jwt-verify validates issuer, audience (clientId), expiration, signature,
  // and automatically handles JWKS fetching and key rotation.
  cachedVerifier = CognitoJwtVerifier.create({
    userPoolId,
    tokenUse: 'id',
    clientId
  });

  return cachedVerifier;
}

export async function verifyCognitoToken(token, verifierOverride = null) {
  const verifier = verifierOverride || getCognitoVerifier();
  return verifier.verify(token);
}
