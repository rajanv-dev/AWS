/**
 * AWS Lambda handler for GET /api/v1/health
 * Works both on AWS Lambda (API Gateway v2) and via the local Express wrapper.
 */
export const handler = async () => {
  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      status: 'ok',
      service: 'tenantcloud-backend',
      mode: process.env.APP_MODE || 'local',
      region: process.env.AWS_REGION || 'ap-south-1',
      timestamp: new Date().toISOString()
    })
  };
};
