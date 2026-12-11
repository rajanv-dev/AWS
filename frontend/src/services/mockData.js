export const INITIAL_ORGANIZATIONS = [
  {
    tenantId: 'org_college_01',
    name: 'St. Xavier Institute of Technology',
    type: 'College',
    domain: 'sxit.edu.in',
    adminEmail: 'registrar@sxit.edu.in',
    plan: 'Enterprise',
    status: 'ACTIVE',
    employeeCount: 142,
    storageUsedMb: 420,
    createdAt: '2026-08-14T09:30:00Z'
  },
  {
    tenantId: 'org_hospital_02',
    name: 'Apollo Care Multi-Specialty Hospital',
    type: 'Hospital',
    domain: 'apollocare.org',
    adminEmail: 'ops.admin@apollocare.org',
    plan: 'Enterprise',
    status: 'ACTIVE',
    employeeCount: 218,
    storageUsedMb: 785,
    createdAt: '2026-09-02T11:15:00Z'
  },
  {
    tenantId: 'org_softco_03',
    name: 'NexaStack Software Pvt. Ltd.',
    type: 'Software Company',
    domain: 'nexastack.io',
    adminEmail: 'hr@nexastack.io',
    plan: 'Growth',
    status: 'ACTIVE',
    employeeCount: 86,
    storageUsedMb: 310,
    createdAt: '2026-10-19T14:45:00Z'
  },
  {
    tenantId: 'org_fintech_04',
    name: 'Vanguard Ledger Systems',
    type: 'Software Company',
    domain: 'vanguardledger.in',
    adminEmail: 'admin@vanguardledger.in',
    plan: 'Starter',
    status: 'SUSPENDED',
    employeeCount: 24,
    storageUsedMb: 92,
    createdAt: '2026-11-05T08:20:00Z'
  },
  {
    tenantId: 'org_medlab_05',
    name: 'LifeLine Diagnostics Center',
    type: 'Hospital',
    domain: 'lifelinedx.com',
    adminEmail: 'director@lifelinedx.com',
    plan: 'Growth',
    status: 'ACTIVE',
    employeeCount: 64,
    storageUsedMb: 215,
    createdAt: '2026-11-22T16:10:00Z'
  },
  {
    tenantId: 'org_univ_06',
    name: 'Deccan Engineering College',
    type: 'College',
    domain: 'deccaneng.ac.in',
    adminEmail: 'dean@deccaneng.ac.in',
    plan: 'Growth',
    status: 'ACTIVE',
    employeeCount: 110,
    storageUsedMb: 360,
    createdAt: '2026-12-01T10:00:00Z'
  }
];

export const INITIAL_EMPLOYEES = [
  {
    recordId: 'emp_101',
    tenantId: 'org_college_01',
    name: 'Dr. Ananya Deshmukh',
    email: 'ananya.d@sxit.edu.in',
    department: 'Computer Science',
    designation: 'Professor & HOD',
    role: 'ORG_ADMIN',
    status: 'ACTIVE',
    joinedAt: '2024-07-01'
  },
  {
    recordId: 'emp_102',
    tenantId: 'org_college_01',
    name: 'Prof. Vikram Kulkarni',
    email: 'vikram.k@sxit.edu.in',
    department: 'Electronics',
    designation: 'Associate Professor',
    role: 'EMPLOYEE',
    status: 'ACTIVE',
    joinedAt: '2025-01-15'
  },
  {
    recordId: 'emp_103',
    tenantId: 'org_college_01',
    name: 'Meera Nair',
    email: 'meera.n@sxit.edu.in',
    department: 'Administration',
    designation: 'Academic Coordinator',
    role: 'EMPLOYEE',
    status: 'ACTIVE',
    joinedAt: '2025-03-10'
  },
  {
    recordId: 'emp_104',
    tenantId: 'org_college_01',
    name: 'Rohan Joshi',
    email: 'rohan.j@sxit.edu.in',
    department: 'Computer Science',
    designation: 'Lab Instructor',
    role: 'EMPLOYEE',
    status: 'INACTIVE',
    joinedAt: '2024-11-20'
  },
  {
    recordId: 'emp_201',
    tenantId: 'org_hospital_02',
    name: 'Dr. Kavita Menon',
    email: 'kavita.m@apollocare.org',
    department: 'Cardiology',
    designation: 'Chief Cardiologist',
    role: 'ORG_ADMIN',
    status: 'ACTIVE',
    joinedAt: '2024-05-12'
  },
  {
    recordId: 'emp_202',
    tenantId: 'org_hospital_02',
    name: 'Nurse Priya Sharma',
    email: 'priya.s@apollocare.org',
    department: 'ICU & Critical Care',
    designation: 'Senior Nursing Lead',
    role: 'EMPLOYEE',
    status: 'ACTIVE',
    joinedAt: '2025-02-01'
  },
  {
    recordId: 'emp_301',
    tenantId: 'org_softco_03',
    name: 'Siddharth Rao',
    email: 'siddharth@nexastack.io',
    department: 'Engineering',
    designation: 'VP of Engineering',
    role: 'ORG_ADMIN',
    status: 'ACTIVE',
    joinedAt: '2024-08-19'
  },
  {
    recordId: 'emp_302',
    tenantId: 'org_softco_03',
    name: 'Ishita Verma',
    email: 'ishita@nexastack.io',
    department: 'Product',
    designation: 'Senior Product Designer',
    role: 'EMPLOYEE',
    status: 'ACTIVE',
    joinedAt: '2025-06-04'
  }
];

export const INITIAL_ACTIVITY_LOGS = [
  {
    recordId: 'log_01',
    tenantId: 'platform',
    tenantName: 'Platform',
    actor: 'rajiv.owner@tenantcloud.io',
    role: 'SUPER_ADMIN',
    action: 'ORG_CREATED',
    resource: 'Deccan Engineering College (org_univ_06)',
    severity: 'INFO',
    timestamp: '2026-12-11T09:45:00Z'
  },
  {
    recordId: 'log_02',
    tenantId: 'platform',
    tenantName: 'Platform',
    actor: 'rajiv.owner@tenantcloud.io',
    role: 'SUPER_ADMIN',
    action: 'ORG_SUSPENDED',
    resource: 'Vanguard Ledger Systems (org_fintech_04)',
    severity: 'WARNING',
    timestamp: '2026-12-11T08:20:00Z'
  },
  {
    recordId: 'log_03',
    tenantId: 'org_college_01',
    tenantName: 'St. Xavier Institute of Technology',
    actor: 'ananya.d@sxit.edu.in',
    role: 'ORG_ADMIN',
    action: 'EMPLOYEE_ADDED',
    resource: 'Meera Nair (Administration)',
    severity: 'INFO',
    timestamp: '2026-12-10T17:12:00Z'
  },
  {
    recordId: 'log_04',
    tenantId: 'org_college_01',
    tenantName: 'St. Xavier Institute of Technology',
    actor: 'vikram.k@sxit.edu.in',
    role: 'EMPLOYEE',
    action: 'PROFILE_UPDATED',
    resource: 'Contact & Department Info',
    severity: 'INFO',
    timestamp: '2026-12-10T15:30:00Z'
  },
  {
    recordId: 'log_05',
    tenantId: 'org_hospital_02',
    tenantName: 'Apollo Care Multi-Specialty Hospital',
    actor: 'kavita.m@apollocare.org',
    role: 'ORG_ADMIN',
    action: 'ROLE_ASSIGNED',
    resource: 'Nurse Priya Sharma → EMPLOYEE',
    severity: 'INFO',
    timestamp: '2026-12-10T12:05:00Z'
  },
  {
    recordId: 'log_06',
    tenantId: 'org_college_01',
    tenantName: 'St. Xavier Institute of Technology',
    actor: 'unknown@external.net',
    role: 'EMPLOYEE',
    action: 'CROSS_TENANT_BLOCKED',
    resource: 'Attempted access to org_hospital_02',
    severity: 'ERROR',
    timestamp: '2026-12-09T21:40:00Z'
  }
];

export const PLATFORM_GROWTH_SERIES = [
  { month: 'Jul', organizations: 2, activeUsers: 180, apiCalls: 12400 },
  { month: 'Aug', organizations: 3, activeUsers: 295, apiCalls: 21800 },
  { month: 'Sep', organizations: 4, activeUsers: 410, apiCalls: 34200 },
  { month: 'Oct', organizations: 4, activeUsers: 485, apiCalls: 41900 },
  { month: 'Nov', organizations: 5, activeUsers: 570, apiCalls: 53400 },
  { month: 'Dec', organizations: 6, activeUsers: 644, apiCalls: 64800 }
];

export const ORG_ACTIVITY_SERIES = [
  { day: 'Mon', logins: 38, updates: 14 },
  { day: 'Tue', logins: 45, updates: 22 },
  { day: 'Wed', logins: 52, updates: 19 },
  { day: 'Thu', logins: 41, updates: 27 },
  { day: 'Fri', logins: 49, updates: 24 },
  { day: 'Sat', logins: 21, updates: 8 },
  { day: 'Sun', logins: 15, updates: 5 }
];

export const ROLE_PRESETS = {
  SUPER_ADMIN: {
    userId: 'usr_super_01',
    name: 'Rajiv Sharma',
    email: 'rajiv.owner@tenantcloud.io',
    role: 'SUPER_ADMIN',
    tenantId: 'platform',
    tenantName: 'TenantCloud Platform',
    department: 'Platform Operations',
    designation: 'Platform Owner'
  },
  ORG_ADMIN: {
    userId: 'usr_orgadmin_01',
    name: 'Dr. Ananya Deshmukh',
    email: 'ananya.d@sxit.edu.in',
    role: 'ORG_ADMIN',
    tenantId: 'org_college_01',
    tenantName: 'St. Xavier Institute of Technology',
    department: 'Computer Science',
    designation: 'Professor & HOD'
  },
  EMPLOYEE: {
    userId: 'usr_emp_01',
    name: 'Prof. Vikram Kulkarni',
    email: 'vikram.k@sxit.edu.in',
    role: 'EMPLOYEE',
    tenantId: 'org_college_01',
    tenantName: 'St. Xavier Institute of Technology',
    department: 'Electronics',
    designation: 'Associate Professor'
  }
};
