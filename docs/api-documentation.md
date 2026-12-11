# TenantCloud REST API Design

Base URL (Local): `http://localhost:4000/api/v1`  
Base URL (AWS): `https://<api-id>.execute-api.ap-south-1.amazonaws.com/api/v1`

All protected endpoints require `Authorization: Bearer <JWT>`.  
**Security Rule:** `tenantId` is **never** accepted from request payloads for authorization; it is always derived from the verified JWT.

## 1. Health & Auth
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Service health and runtime mode check |
| `POST` | `/auth/login` | Public | Local/Cognito sign-in |
| `POST` | `/auth/register` | Public / Admin | Register user |
| `POST` | `/auth/forgot-password` | Public | Initiate password reset |
| `POST` | `/auth/reset-password` | Public | Complete password reset with 6-digit code |
| `GET` | `/auth/me` | All Authenticated | Get current user profile & tenant context |

## 2. Organization Management (Super Admin)
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/organizations` | `SUPER_ADMIN` | List/search/filter all organizations |
| `POST` | `/organizations` | `SUPER_ADMIN` | Create organization & generate `tenantId` |
| `GET` | `/organizations/:tenantId` | `SUPER_ADMIN` | Get organization details |
| `PATCH` | `/organizations/:tenantId` | `SUPER_ADMIN` | Edit organization details |
| `PATCH` | `/organizations/:tenantId/status` | `SUPER_ADMIN` | Activate or suspend organization |
| `DELETE` | `/organizations/:tenantId` | `SUPER_ADMIN` | Soft-delete organization safely |

## 3. Employee Management (Tenant-Scoped)
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/employees` | `ORG_ADMIN`, `EMPLOYEE` | List/search/filter employees in caller's tenant |
| `POST` | `/employees` | `ORG_ADMIN` | Add employee to caller's tenant |
| `PATCH` | `/employees/:employeeId` | `ORG_ADMIN`, `EMPLOYEE` (self only) | Update employee details |
| `DELETE` | `/employees/:employeeId` | `ORG_ADMIN` | Delete employee from caller's tenant |

## 4. File Management (Tenant-Scoped S3)
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/files` | `ORG_ADMIN`, `EMPLOYEE` | List files belonging to caller's tenant |
| `POST` | `/files/upload-url` | `ORG_ADMIN`, `EMPLOYEE` | Get short-lived pre-signed S3 upload URL |
| `GET` | `/files/:fileId/download-url` | `ORG_ADMIN`, `EMPLOYEE` | Get short-lived pre-signed S3 download URL |
| `DELETE` | `/files/:fileId` | `ORG_ADMIN` | Delete file metadata & S3 object |

## 5. Analytics & Activity Logs
| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/analytics/platform` | `SUPER_ADMIN` | Platform-wide org & user stats |
| `GET` | `/analytics/organization` | `ORG_ADMIN`, `EMPLOYEE` | Caller's tenant employee & department stats |
| `GET` | `/activity` | `SUPER_ADMIN`, `ORG_ADMIN`, `EMPLOYEE` | Recent activity logs (scoped by role & tenant) |
