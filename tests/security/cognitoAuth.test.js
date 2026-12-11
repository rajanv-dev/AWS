import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { authenticateEventAsync } from '../../backend/middleware/authMiddleware.js';

const mockOrgLookup = async (tenantId) => {
  if (tenantId === 'org_college_01') return { tenantId, status: 'ACTIVE' };
  if (tenantId === 'org_fintech_04') return { tenantId, status: 'SUSPENDED' };
  return null;
};

describe('Cognito AWS-Mode Authentication (authenticateEventAsync)', () => {
  it('accepts pre-verified API Gateway Cognito JWT claims in APP_MODE=aws', async () => {
    const prevMode = process.env.APP_MODE;
    process.env.APP_MODE = 'aws';
    try {
      const auth = await authenticateEventAsync(
        {
          requestContext: {
            authorizer: {
              jwt: {
                claims: {
                  sub: 'cognito_sub_1',
                  email: 'ananya.d@sxit.edu.in',
                  name: 'Dr. Ananya Deshmukh',
                  'custom:tenantId': 'org_college_01',
                  'custom:role': 'ORG_ADMIN'
                }
              }
            }
          }
        },
        { orgLookup: mockOrgLookup }
      );
      assert.equal(auth.tenantId, 'org_college_01');
      assert.equal(auth.role, 'ORG_ADMIN');
    } finally {
      process.env.APP_MODE = prevMode;
    }
  });

  it('rejects suspended organization in APP_MODE=aws with 403', async () => {
    const prevMode = process.env.APP_MODE;
    process.env.APP_MODE = 'aws';
    try {
      await assert.rejects(
        () =>
          authenticateEventAsync(
            {
              requestContext: {
                authorizer: {
                  jwt: {
                    claims: {
                      sub: 'cognito_sub_suspended',
                      email: 'admin@vanguardledger.in',
                      'custom:tenantId': 'org_fintech_04',
                      'custom:role': 'ORG_ADMIN'
                    }
                  }
                }
              }
            },
            { orgLookup: mockOrgLookup }
          ),
        (err) => err.statusCode === 403
      );
    } finally {
      process.env.APP_MODE = prevMode;
    }
  });

  it('verifies Bearer token via Cognito JWKS verifier in APP_MODE=aws and rejects invalid tokens with 401', async () => {
    const prevMode = process.env.APP_MODE;
    process.env.APP_MODE = 'aws';
    const mockVerifier = {
      verify: async (tok) => {
        if (tok === 'valid-cognito-token') {
          return {
            sub: 'cognito_sub_2',
            email: 'rajiv.owner@tenantcloud.io',
            'custom:tenantId': 'platform',
            'custom:role': 'SUPER_ADMIN'
          };
        }
        throw new Error('Token expired');
      }
    };

    try {
      const auth = await authenticateEventAsync(
        { headers: { Authorization: 'Bearer valid-cognito-token' } },
        { verifierOverride: mockVerifier, orgLookup: mockOrgLookup }
      );
      assert.equal(auth.role, 'SUPER_ADMIN');
      assert.equal(auth.tenantId, 'platform');

      await assert.rejects(
        () =>
          authenticateEventAsync(
            { headers: { Authorization: 'Bearer expired-or-bad-token' } },
            { verifierOverride: mockVerifier, orgLookup: mockOrgLookup }
          ),
        (err) => err.statusCode === 401
      );
    } finally {
      process.env.APP_MODE = prevMode;
    }
  });
});
