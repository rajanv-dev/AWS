/**
 * Single-Table Design Key Builders for TenantCloudTable (Amazon DynamoDB).
 * Ensures strict tenant partitioning via PK = TENANT#<tenantId>.
 */
export const Keys = {
  org: (tenantId) => ({
    PK: `ORG#${tenantId}`,
    SK: 'METADATA'
  }),
  orgGsi1: (status, tenantId) => ({
    GSI1PK: 'ENTITY#ORG',
    GSI1SK: `${status}#${tenantId}`
  }),
  user: (tenantId, userId) => ({
    PK: `TENANT#${tenantId}`,
    SK: `USER#${userId}`
  }),
  userGsi1: (cognitoSub, userId) => ({
    GSI1PK: `USER_SUB#${cognitoSub}`,
    GSI1SK: `USER#${userId}`
  }),
  employee: (tenantId, employeeId) => ({
    PK: `TENANT#${tenantId}`,
    SK: `EMP#${employeeId}`
  }),
  employeeGsi2: (tenantId, department, employeeId) => ({
    GSI2PK: `TENANT#${tenantId}#DEPT#${department}`,
    GSI2SK: `EMP#${employeeId}`
  }),
  role: (tenantId, roleName) => ({
    PK: `TENANT#${tenantId}`,
    SK: `ROLE#${roleName}`
  }),
  activityLog: (tenantId, isoTimestamp, logId) => ({
    PK: `TENANT#${tenantId}`,
    SK: `LOG#${isoTimestamp}#${logId}`
  }),
  file: (tenantId, fileId) => ({
    PK: `TENANT#${tenantId}`,
    SK: `FILE#${fileId}`
  })
};
