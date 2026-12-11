import {
  getOrganizationById,
  listActivityLogsFromDb,
  listEmployeesFromDb,
  listFilesFromDb,
  listOrganizationsFromDb
} from './tenantRepository.js';

const GROWTH_BASELINE = [
  { month: 'Jul', organizations: 2, activeUsers: 180, apiCalls: 12400 },
  { month: 'Aug', organizations: 3, activeUsers: 295, apiCalls: 21800 },
  { month: 'Sep', organizations: 4, activeUsers: 410, apiCalls: 34200 },
  { month: 'Oct', organizations: 4, activeUsers: 485, apiCalls: 41900 },
  { month: 'Nov', organizations: 5, activeUsers: 570, apiCalls: 53400 }
];

const ORG_WEEKLY_SERIES = [
  { day: 'Mon', logins: 38, updates: 14 },
  { day: 'Tue', logins: 45, updates: 22 },
  { day: 'Wed', logins: 52, updates: 19 },
  { day: 'Thu', logins: 41, updates: 27 },
  { day: 'Fri', logins: 49, updates: 24 },
  { day: 'Sat', logins: 21, updates: 8 },
  { day: 'Sun', logins: 15, updates: 5 }
];

export async function getPlatformAnalytics() {
  const organizations = await listOrganizationsFromDb({ status: 'ALL' });
  const totalOrganizations = organizations.length;
  const activeOrganizations = organizations.filter((o) => o.status === 'ACTIVE').length;
  const suspendedOrganizations = organizations.filter((o) => o.status === 'SUSPENDED').length;
  const totalUsers = organizations.reduce((sum, o) => sum + (o.employeeCount || 0), 0);

  const recentRegistrations = [...organizations]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  const growthSeries = [
    ...GROWTH_BASELINE,
    { month: 'Dec', organizations: totalOrganizations, activeUsers: totalUsers, apiCalls: 64800 }
  ];

  const orgTypeBreakdown = ['College', 'Hospital', 'Software Company'].map((type) => ({
    name: type,
    value: organizations.filter((o) => o.type === type).length
  }));

  return {
    summary: {
      totalOrganizations,
      activeOrganizations,
      suspendedOrganizations,
      totalUsers
    },
    recentRegistrations,
    growthSeries,
    orgTypeBreakdown
  };
}

export async function getOrganizationAnalytics(tenantId) {
  const [organization, employees, files] = await Promise.all([
    getOrganizationById(tenantId),
    listEmployeesFromDb(tenantId, { department: 'ALL' }),
    listFilesFromDb(tenantId)
  ]);

  const departments = [...new Set(employees.map((e) => e.department))];
  const departmentDistribution = departments.map((dept) => ({
    department: dept,
    name: dept,
    count: employees.filter((e) => e.department === dept).length,
    value: employees.filter((e) => e.department === dept).length
  }));

  return {
    organization,
    summary: {
      totalEmployees: employees.length,
      departmentCount: departments.length,
      fileCount: files.length
    },
    departmentDistribution,
    weeklyActivity: ORG_WEEKLY_SERIES
  };
}

export async function getActivityLogs(auth, { search = '', severity = 'ALL' } = {}) {
  const includeAllTenants = auth.role === 'SUPER_ADMIN';
  const logs = await listActivityLogsFromDb(auth.tenantId, { includeAllTenants });

  const q = search.trim().toLowerCase();
  const filtered = logs.filter((log) => {
    if (severity && severity !== 'ALL' && log.severity !== severity) return false;
    if (q) {
      const matches =
        log.action.toLowerCase().includes(q) ||
        log.resource.toLowerCase().includes(q) ||
        log.actor.toLowerCase().includes(q);
      if (!matches) return false;
    }
    return true;
  });

  filtered.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  return filtered;
}
