import { v4 as uuidv4 } from 'uuid';
import {
  getOrganizationById,
  listOrganizationsFromDb,
  saveActivityLogToDb,
  saveOrganizationToDb
} from './tenantRepository.js';

async function recordOrgLog(actor, action, resource, severity = 'INFO') {
  await saveActivityLogToDb({
    recordId: `log_${uuidv4().slice(0, 8)}`,
    tenantId: 'platform',
    tenantName: 'Platform',
    actor: actor.email,
    role: actor.role,
    action,
    resource,
    severity,
    timestamp: new Date().toISOString()
  });
}

function generateTenantId(name) {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 12);
  const suffix = uuidv4().slice(0, 4);
  return `org_${slug || 'tenant'}_${suffix}`;
}

export async function listOrganizations({ search = '', status = 'ALL' } = {}) {
  const q = search.trim().toLowerCase();
  const orgs = await listOrganizationsFromDb({ status });
  const items = orgs.filter((org) => {
    if (!q) return true;
    return (
      org.name.toLowerCase().includes(q) ||
      org.tenantId.toLowerCase().includes(q) ||
      org.type.toLowerCase().includes(q)
    );
  });

  items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return items;
}

export async function getOrganization(tenantId) {
  const org = await getOrganizationById(tenantId);
  if (!org || org.tenantId === 'platform' || org.status === 'DELETED') {
    const err = new Error('Organization not found');
    err.statusCode = 404;
    throw err;
  }
  return org;
}

export async function createOrganization(input, actor) {
  const tenantId = generateTenantId(input.name);
  const now = new Date().toISOString();

  const org = {
    tenantId,
    name: input.name.trim(),
    type: input.type,
    domain: input.domain?.trim() || '',
    adminEmail: input.adminEmail.trim().toLowerCase(),
    plan: input.plan,
    status: 'ACTIVE',
    employeeCount: 0,
    storageUsedMb: 0,
    createdAt: now,
    updatedAt: now
  };

  await saveOrganizationToDb(org);
  await recordOrgLog(actor, 'ORG_CREATED', `${org.name} (${tenantId})`);
  return org;
}

export async function updateOrganization(tenantId, updates, actor) {
  const existing = await getOrganization(tenantId);
  const updated = {
    ...existing,
    ...updates,
    name: updates.name ? updates.name.trim() : existing.name,
    adminEmail: updates.adminEmail ? updates.adminEmail.trim().toLowerCase() : existing.adminEmail,
    updatedAt: new Date().toISOString()
  };

  await saveOrganizationToDb(updated);
  await recordOrgLog(actor, 'ORG_UPDATED', `${updated.name} (${tenantId})`);
  return updated;
}

export async function updateOrganizationStatus(tenantId, status, actor) {
  const existing = await getOrganization(tenantId);
  const updated = {
    ...existing,
    status,
    updatedAt: new Date().toISOString()
  };

  await saveOrganizationToDb(updated);
  await recordOrgLog(
    actor,
    status === 'SUSPENDED' ? 'ORG_SUSPENDED' : 'ORG_ACTIVATED',
    `${updated.name} (${tenantId})`,
    status === 'SUSPENDED' ? 'WARNING' : 'INFO'
  );
  return updated;
}

export async function deleteOrganization(tenantId, actor) {
  const existing = await getOrganization(tenantId);
  const now = new Date().toISOString();
  const softDeleted = {
    ...existing,
    status: 'DELETED',
    deletedAt: now,
    updatedAt: now
  };

  await saveOrganizationToDb(softDeleted);
  await recordOrgLog(actor, 'ORG_DELETED', `${existing.name} (${tenantId})`, 'WARNING');
  return { message: 'Organization safely soft-deleted', tenantId };
}
