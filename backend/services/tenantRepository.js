import { GetCommand, PutCommand, QueryCommand } from '@aws-sdk/lib-dynamodb';
import { getDocClient, TABLE_NAME } from './dynamoClient.js';
import { Keys } from './dynamoKeys.js';
import { localStore } from './localStore.js';

export function useDynamoDb() {
  return process.env.APP_MODE === 'aws' || process.env.USE_DYNAMODB === 'true';
}

export async function getOrganizationById(tenantId, docClient = null) {
  if (!useDynamoDb() && !docClient) {
    return localStore.organizations.get(tenantId) || null;
  }

  const client = docClient || getDocClient();
  const res = await client.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: Keys.org(tenantId)
    })
  );
  return res.Item || null;
}

export async function listOrganizationsFromDb({ status = 'ALL' } = {}, docClient = null) {
  if (!useDynamoDb() && !docClient) {
    return Array.from(localStore.organizations.values()).filter((org) => {
      if (org.tenantId === 'platform' || org.status === 'DELETED') return false;
      if (status && status !== 'ALL' && org.status !== status) return false;
      return true;
    });
  }

  const client = docClient || getDocClient();
  const params = {
    TableName: TABLE_NAME,
    IndexName: 'GSI1',
    KeyConditionExpression:
      status && status !== 'ALL'
        ? 'GSI1PK = :pk AND begins_with(GSI1SK, :statusPrefix)'
        : 'GSI1PK = :pk',
    ExpressionAttributeValues: {
      ':pk': 'ENTITY#ORG',
      ...(status && status !== 'ALL' ? { ':statusPrefix': `${status}#` } : {})
    }
  };

  const res = await client.send(new QueryCommand(params));
  return (res.Items || []).filter((org) => org.status !== 'DELETED' && org.tenantId !== 'platform');
}

export async function saveOrganizationToDb(org, docClient = null) {
  if (!useDynamoDb() && !docClient) {
    localStore.organizations.set(org.tenantId, org);
    return org;
  }

  const client = docClient || getDocClient();
  const item = {
    ...Keys.org(org.tenantId),
    ...Keys.orgGsi1(org.status, org.tenantId),
    entityType: 'Organization',
    recordId: org.tenantId,
    ...org
  };

  await client.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: item
    })
  );
  return org;
}

export async function listEmployeesFromDb(tenantId, { department = 'ALL' } = {}, docClient = null) {
  if (!useDynamoDb() && !docClient) {
    return Array.from(localStore.employees.values()).filter((emp) => {
      if (emp.tenantId !== tenantId || emp.status === 'DELETED') return false;
      if (department && department !== 'ALL' && emp.department !== department) return false;
      return true;
    });
  }

  const client = docClient || getDocClient();
  const useDeptIndex = department && department !== 'ALL';

  const params = useDeptIndex
    ? {
        TableName: TABLE_NAME,
        IndexName: 'GSI2',
        KeyConditionExpression: 'GSI2PK = :gsi2pk AND begins_with(GSI2SK, :empPrefix)',
        ExpressionAttributeValues: {
          ':gsi2pk': `TENANT#${tenantId}#DEPT#${department}`,
          ':empPrefix': 'EMP#'
        }
      }
    : {
        TableName: TABLE_NAME,
        KeyConditionExpression: 'PK = :pk AND begins_with(SK, :empPrefix)',
        ExpressionAttributeValues: {
          ':pk': `TENANT#${tenantId}`,
          ':empPrefix': 'EMP#'
        }
      };

  const res = await client.send(new QueryCommand(params));
  return (res.Items || []).filter((emp) => emp.status !== 'DELETED');
}

export async function getEmployeeFromDb(tenantId, employeeId, docClient = null) {
  if (!useDynamoDb() && !docClient) {
    const emp = localStore.employees.get(employeeId);
    if (!emp || emp.tenantId !== tenantId) return null;
    return emp;
  }

  const client = docClient || getDocClient();
  const res = await client.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: Keys.employee(tenantId, employeeId)
    })
  );
  return res.Item || null;
}

export async function saveEmployeeToDb(employee, docClient = null) {
  if (!useDynamoDb() && !docClient) {
    localStore.employees.set(employee.recordId, employee);
    return employee;
  }

  const client = docClient || getDocClient();
  const item = {
    ...Keys.employee(employee.tenantId, employee.recordId),
    ...Keys.employeeGsi2(employee.tenantId, employee.department, employee.recordId),
    entityType: 'Employee',
    ...employee
  };

  await client.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: item
    })
  );
  return employee;
}

export async function saveActivityLogToDb(log, docClient = null) {
  if (!useDynamoDb() && !docClient) {
    localStore.activityLogs.unshift(log);
    return log;
  }

  const client = docClient || getDocClient();
  const item = {
    ...Keys.activityLog(log.tenantId, log.timestamp, log.recordId),
    entityType: 'ActivityLog',
    ...log
  };

  await client.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: item
    })
  );
  return log;
}

export async function listFilesFromDb(tenantId, docClient = null) {
  if (!useDynamoDb() && !docClient) {
    return Array.from(localStore.files.values()).filter(
      (f) => f.tenantId === tenantId && f.status !== 'DELETED'
    );
  }

  const client = docClient || getDocClient();
  const res = await client.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :filePrefix)',
      ExpressionAttributeValues: {
        ':pk': `TENANT#${tenantId}`,
        ':filePrefix': 'FILE#'
      }
    })
  );
  return (res.Items || []).filter((f) => f.status !== 'DELETED');
}

export async function getFileFromDb(tenantId, fileId, docClient = null) {
  if (!useDynamoDb() && !docClient) {
    const file = localStore.files.get(fileId);
    if (!file || file.tenantId !== tenantId) return null;
    return file;
  }

  const client = docClient || getDocClient();
  const res = await client.send(
    new GetCommand({
      TableName: TABLE_NAME,
      Key: Keys.file(tenantId, fileId)
    })
  );
  return res.Item || null;
}

export async function saveFileToDb(file, docClient = null) {
  if (!useDynamoDb() && !docClient) {
    localStore.files.set(file.recordId, file);
    return file;
  }

  const client = docClient || getDocClient();
  const item = {
    ...Keys.file(file.tenantId, file.recordId),
    entityType: 'OrganizationFile',
    ...file
  };

  await client.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: item
    })
  );
  return file;
}

export async function listActivityLogsFromDb(tenantId, { includeAllTenants = false } = {}, docClient = null) {
  if (!useDynamoDb() && !docClient) {
    return localStore.activityLogs.filter((log) => {
      if (includeAllTenants) return true;
      return log.tenantId === tenantId;
    });
  }

  const client = docClient || getDocClient();
  const targetPk = includeAllTenants ? 'TENANT#platform' : `TENANT#${tenantId}`;
  const res = await client.send(
    new QueryCommand({
      TableName: TABLE_NAME,
      KeyConditionExpression: 'PK = :pk AND begins_with(SK, :logPrefix)',
      ExpressionAttributeValues: {
        ':pk': targetPk,
        ':logPrefix': 'LOG#'
      },
      ScanIndexForward: false
    })
  );
  return res.Items || [];
}
