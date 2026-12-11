import crypto from 'node:crypto';
import {
  AdminCreateUserCommand,
  AdminUpdateUserAttributesCommand,
  CognitoIdentityProviderClient
} from '@aws-sdk/client-cognito-identity-provider';
import { v4 as uuidv4 } from 'uuid';
import { createEmployee } from './employeeService.js';
import { hashPassword, localStore } from './localStore.js';
import { createOrganization, deleteOrganization } from './organizationService.js';
import { listEmployeesFromDb, saveActivityLogToDb } from './tenantRepository.js';

let cachedCognitoClient = null;
function getCognitoClient() {
  if (!cachedCognitoClient) {
    cachedCognitoClient = new CognitoIdentityProviderClient({
      region: process.env.AWS_REGION || 'ap-southeast-2'
    });
  }
  return cachedCognitoClient;
}

function useAwsCognito(cognitoClientOverride) {
  return Boolean(cognitoClientOverride) || process.env.APP_MODE === 'aws';
}

export async function provisionCognitoUser(
  { email, name, tenantId, role, password, department = 'General', designation = 'Member' },
  cognitoClientOverride = null
) {
  const normalizedEmail = email.trim().toLowerCase();

  if (useAwsCognito(cognitoClientOverride)) {
    const userPoolId = process.env.COGNITO_USER_POOL_ID;
    if (!userPoolId || userPoolId.includes('XXXX')) {
      const err = new Error('COGNITO_USER_POOL_ID is not configured');
      err.statusCode = 500;
      throw err;
    }

    const client = cognitoClientOverride || getCognitoClient();
    let createRes;
    try {
      createRes = await client.send(
        new AdminCreateUserCommand({
          UserPoolId: userPoolId,
          Username: normalizedEmail,
          ...(password ? { TemporaryPassword: password } : {}),
          UserAttributes: [
            { Name: 'email', Value: normalizedEmail },
            { Name: 'email_verified', Value: 'true' },
            { Name: 'name', Value: name.trim() }
          ]
        })
      );

      await client.send(
        new AdminUpdateUserAttributesCommand({
          UserPoolId: userPoolId,
          Username: normalizedEmail,
          UserAttributes: [
            { Name: 'custom:tenantId', Value: tenantId },
            { Name: 'custom:role', Value: role }
          ]
        })
      );
    } catch (err) {
      if (err?.name === 'UsernameExistsException') {
        const conflict = new Error('A user with this email already exists');
        conflict.statusCode = 409;
        throw conflict;
      }
      throw err;
    }

    return {
      userId: createRes?.User?.Username || normalizedEmail,
      email: normalizedEmail,
      tenantId,
      role
    };
  }

  if (localStore.users.has(normalizedEmail)) {
    const err = new Error('A user with this email already exists');
    err.statusCode = 409;
    throw err;
  }

  const userId = `usr_${uuidv4().slice(0, 8)}`;
  const tempPassword = password || `Temp#${crypto.randomBytes(6).toString('hex')}1A`;
  const user = {
    userId,
    cognitoSub: `sub_${uuidv4().slice(0, 8)}`,
    name: name.trim(),
    email: normalizedEmail,
    tenantId,
    role,
    department,
    designation,
    status: 'ACTIVE',
    passwordHash: hashPassword(tempPassword)
  };
  localStore.users.set(normalizedEmail, user);

  return {
    userId,
    email: normalizedEmail,
    tenantId,
    role
  };
}

export async function registerOrganizationWithAdmin(input, cognitoClientOverride = null) {
  const normalizedEmail = input.adminEmail.trim().toLowerCase();

  if (!useAwsCognito(cognitoClientOverride) && localStore.users.has(normalizedEmail)) {
    const err = new Error('An account with this administrator email already exists');
    err.statusCode = 409;
    throw err;
  }

  const actor = { email: normalizedEmail, role: 'ORG_ADMIN' };
  const organization = await createOrganization(
    {
      name: input.organizationName,
      type: input.type,
      domain: input.domain,
      adminEmail: normalizedEmail,
      plan: input.plan
    },
    actor
  );

  try {
    const adminUser = await provisionCognitoUser(
      {
        email: normalizedEmail,
        name: input.adminName,
        tenantId: organization.tenantId,
        role: 'ORG_ADMIN',
        password: input.adminPassword,
        department: 'Administration',
        designation: 'Organization Administrator'
      },
      cognitoClientOverride
    );

    await createEmployee(
      organization.tenantId,
      {
        name: input.adminName,
        email: normalizedEmail,
        department: 'Administration',
        designation: 'Organization Administrator',
        role: 'ORG_ADMIN'
      },
      actor
    );

    return { organization, admin: adminUser };
  } catch (err) {
    // Compensating rollback so failed Cognito/employee provisioning never leaves an orphaned ACTIVE org.
    await deleteOrganization(organization.tenantId, actor).catch(() => {});
    throw err;
  }
}

export async function inviteEmployeeToTenant(tenantId, input, actor, cognitoClientOverride = null) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existingEmployees = await listEmployeesFromDb(tenantId);

  if (
    existingEmployees.some((e) => e.email.toLowerCase() === normalizedEmail) ||
    (!useAwsCognito(cognitoClientOverride) && localStore.users.has(normalizedEmail))
  ) {
    const err = new Error('User or employee with this email already exists');
    err.statusCode = 409;
    throw err;
  }

  // Only EMPLOYEE or ORG_ADMIN allowed; tenantId comes strictly from verified JWT.
  const assignedRole = input.role === 'ORG_ADMIN' ? 'ORG_ADMIN' : 'EMPLOYEE';

  const user = await provisionCognitoUser(
    {
      email: normalizedEmail,
      name: input.name,
      tenantId,
      role: assignedRole,
      department: input.department,
      designation: input.designation
    },
    cognitoClientOverride
  );

  const employee = await createEmployee(
    tenantId,
    {
      ...input,
      role: assignedRole
    },
    actor
  );

  await saveActivityLogToDb({
    recordId: `log_${uuidv4().slice(0, 8)}`,
    tenantId,
    tenantName: tenantId,
    actor: actor.email,
    role: actor.role,
    action: 'EMPLOYEE_INVITED',
    resource: `${normalizedEmail} (${assignedRole})`,
    severity: 'INFO',
    timestamp: new Date().toISOString()
  });

  return { employee, user };
}
