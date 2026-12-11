import crypto from 'node:crypto';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const keyBuf = Buffer.from(key, 'hex');
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derivedBuf.length) return false;
  return crypto.timingSafeEqual(keyBuf, derivedBuf);
}

const DEFAULT_PASSWORD_HASH = hashPassword('Tenant@123');

/**
 * Shared local store used when APP_MODE=local (Phases 3-5).
 * In Phase 6, repository calls swap to Amazon DynamoDB.
 */
export const localStore = {
  organizations: new Map([
    [
      'platform',
      {
        tenantId: 'platform',
        name: 'TenantCloud Platform',
        type: 'Platform',
        status: 'ACTIVE',
        plan: 'System',
        createdAt: '2026-07-01T00:00:00Z'
      }
    ],
    [
      'org_college_01',
      {
        tenantId: 'org_college_01',
        name: 'St. Xavier Institute of Technology',
        type: 'College',
        domain: 'sxit.edu.in',
        adminEmail: 'ananya.d@sxit.edu.in',
        status: 'ACTIVE',
        plan: 'Enterprise',
        employeeCount: 142,
        storageUsedMb: 420,
        createdAt: '2026-08-14T09:30:00Z',
        updatedAt: '2026-08-14T09:30:00Z'
      }
    ],
    [
      'org_hospital_02',
      {
        tenantId: 'org_hospital_02',
        name: 'Apollo Care Multi-Specialty Hospital',
        type: 'Hospital',
        domain: 'apollocare.org',
        adminEmail: 'kavita.m@apollocare.org',
        status: 'ACTIVE',
        plan: 'Enterprise',
        employeeCount: 218,
        storageUsedMb: 785,
        createdAt: '2026-09-02T11:15:00Z',
        updatedAt: '2026-09-02T11:15:00Z'
      }
    ],
    [
      'org_softco_03',
      {
        tenantId: 'org_softco_03',
        name: 'NexaStack Software Pvt. Ltd.',
        type: 'Software Company',
        domain: 'nexastack.io',
        adminEmail: 'hr@nexastack.io',
        status: 'ACTIVE',
        plan: 'Growth',
        employeeCount: 86,
        storageUsedMb: 310,
        createdAt: '2026-10-19T14:45:00Z',
        updatedAt: '2026-10-19T14:45:00Z'
      }
    ],
    [
      'org_fintech_04',
      {
        tenantId: 'org_fintech_04',
        name: 'Vanguard Ledger Systems',
        type: 'Software Company',
        domain: 'vanguardledger.in',
        adminEmail: 'admin@vanguardledger.in',
        status: 'SUSPENDED',
        plan: 'Starter',
        employeeCount: 24,
        storageUsedMb: 92,
        createdAt: '2026-11-05T08:20:00Z',
        updatedAt: '2026-11-05T08:20:00Z'
      }
    ]
  ]),

  activityLogs: [],

  employees: new Map([
    [
      'emp_101',
      {
        recordId: 'emp_101',
        tenantId: 'org_college_01',
        name: 'Dr. Ananya Deshmukh',
        email: 'ananya.d@sxit.edu.in',
        department: 'Computer Science',
        designation: 'Professor & HOD',
        role: 'ORG_ADMIN',
        status: 'ACTIVE',
        joinedAt: '2024-07-01',
        createdAt: '2024-07-01T09:00:00Z',
        updatedAt: '2024-07-01T09:00:00Z'
      }
    ],
    [
      'emp_102',
      {
        recordId: 'emp_102',
        tenantId: 'org_college_01',
        name: 'Prof. Vikram Kulkarni',
        email: 'vikram.k@sxit.edu.in',
        department: 'Electronics',
        designation: 'Associate Professor',
        role: 'EMPLOYEE',
        status: 'ACTIVE',
        joinedAt: '2025-01-15',
        createdAt: '2025-01-15T09:00:00Z',
        updatedAt: '2025-01-15T09:00:00Z'
      }
    ],
    [
      'emp_103',
      {
        recordId: 'emp_103',
        tenantId: 'org_college_01',
        name: 'Meera Nair',
        email: 'meera.n@sxit.edu.in',
        department: 'Administration',
        designation: 'Academic Coordinator',
        role: 'EMPLOYEE',
        status: 'ACTIVE',
        joinedAt: '2025-03-10',
        createdAt: '2025-03-10T09:00:00Z',
        updatedAt: '2025-03-10T09:00:00Z'
      }
    ],
    [
      'emp_201',
      {
        recordId: 'emp_201',
        tenantId: 'org_hospital_02',
        name: 'Dr. Kavita Menon',
        email: 'kavita.m@apollocare.org',
        department: 'Cardiology',
        designation: 'Chief Cardiologist',
        role: 'ORG_ADMIN',
        status: 'ACTIVE',
        joinedAt: '2024-05-12',
        createdAt: '2024-05-12T09:00:00Z',
        updatedAt: '2024-05-12T09:00:00Z'
      }
    ],
    [
      'emp_202',
      {
        recordId: 'emp_202',
        tenantId: 'org_hospital_02',
        name: 'Nurse Priya Sharma',
        email: 'priya.s@apollocare.org',
        department: 'ICU & Critical Care',
        designation: 'Senior Nursing Lead',
        role: 'EMPLOYEE',
        status: 'ACTIVE',
        joinedAt: '2025-02-01',
        createdAt: '2025-02-01T09:00:00Z',
        updatedAt: '2025-02-01T09:00:00Z'
      }
    ],
    [
      'emp_301',
      {
        recordId: 'emp_301',
        tenantId: 'org_softco_03',
        name: 'Siddharth Rao',
        email: 'siddharth@nexastack.io',
        department: 'Engineering',
        designation: 'VP of Engineering',
        role: 'ORG_ADMIN',
        status: 'ACTIVE',
        joinedAt: '2024-08-19',
        createdAt: '2024-08-19T09:00:00Z',
        updatedAt: '2024-08-19T09:00:00Z'
      }
    ]
  ]),

  files: new Map([
    [
      'file_101',
      {
        recordId: 'file_101',
        tenantId: 'org_college_01',
        fileName: 'Academic_Calendar_2026.pdf',
        mimeType: 'application/pdf',
        fileSize: 482300,
        s3Key: 'tenants/org_college_01/file_101-Academic_Calendar_2026.pdf',
        uploadedBy: 'ananya.d@sxit.edu.in',
        status: 'ACTIVE',
        createdAt: '2026-12-01T10:00:00Z',
        updatedAt: '2026-12-01T10:00:00Z'
      }
    ],
    [
      'file_201',
      {
        recordId: 'file_201',
        tenantId: 'org_hospital_02',
        fileName: 'ICU_Protocol_Manual.pdf',
        mimeType: 'application/pdf',
        fileSize: 1254000,
        s3Key: 'tenants/org_hospital_02/file_201-ICU_Protocol_Manual.pdf',
        uploadedBy: 'kavita.m@apollocare.org',
        status: 'ACTIVE',
        createdAt: '2026-12-03T14:20:00Z',
        updatedAt: '2026-12-03T14:20:00Z'
      }
    ]
  ]),

  users: new Map([
    [
      'rajiv.owner@tenantcloud.io',
      {
        userId: 'usr_super_01',
        cognitoSub: 'sub_super_01',
        name: 'Rajiv Sharma',
        email: 'rajiv.owner@tenantcloud.io',
        tenantId: 'platform',
        role: 'SUPER_ADMIN',
        department: 'Platform Operations',
        designation: 'Platform Owner',
        status: 'ACTIVE',
        passwordHash: DEFAULT_PASSWORD_HASH
      }
    ],
    [
      'ananya.d@sxit.edu.in',
      {
        userId: 'usr_orgadmin_01',
        cognitoSub: 'sub_orgadmin_01',
        name: 'Dr. Ananya Deshmukh',
        email: 'ananya.d@sxit.edu.in',
        tenantId: 'org_college_01',
        role: 'ORG_ADMIN',
        department: 'Computer Science',
        designation: 'Professor & HOD',
        status: 'ACTIVE',
        passwordHash: DEFAULT_PASSWORD_HASH
      }
    ],
    [
      'vikram.k@sxit.edu.in',
      {
        userId: 'usr_emp_01',
        cognitoSub: 'sub_emp_01',
        name: 'Prof. Vikram Kulkarni',
        email: 'vikram.k@sxit.edu.in',
        tenantId: 'org_college_01',
        role: 'EMPLOYEE',
        department: 'Electronics',
        designation: 'Associate Professor',
        status: 'ACTIVE',
        passwordHash: DEFAULT_PASSWORD_HASH
      }
    ],
    [
      'kavita.m@apollocare.org',
      {
        userId: 'usr_orgadmin_02',
        cognitoSub: 'sub_orgadmin_02',
        name: 'Dr. Kavita Menon',
        email: 'kavita.m@apollocare.org',
        tenantId: 'org_hospital_02',
        role: 'ORG_ADMIN',
        department: 'Cardiology',
        designation: 'Chief Cardiologist',
        status: 'ACTIVE',
        passwordHash: DEFAULT_PASSWORD_HASH
      }
    ],
    [
      'admin@vanguardledger.in',
      {
        userId: 'usr_suspended_01',
        cognitoSub: 'sub_suspended_01',
        name: 'Arjun Mehta',
        email: 'admin@vanguardledger.in',
        tenantId: 'org_fintech_04',
        role: 'ORG_ADMIN',
        department: 'Operations',
        designation: 'Operations Lead',
        status: 'ACTIVE',
        passwordHash: DEFAULT_PASSWORD_HASH
      }
    ]
  ]),

  resetCodes: new Map()
};
