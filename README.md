# TenantCloud — AWS Serverless Multi-Tenant SaaS Platform

TenantCloud is a production-style, multi-tenant SaaS management platform engineered for **AWS Serverless (`ap-south-1` Mumbai)** with strict tenant data isolation, backend-enforced Role-Based Access Control (RBAC), and a **₹0 AWS Free Tier** architecture.

Multiple organizations (e.g., Colleges, Hospitals, Software Companies) share the same application infrastructure while their users, employees, documents, analytics, and audit logs remain strictly isolated.

---

## Key Features
- **Multi-Tenant Data Isolation:** Backend derives `tenantId` and `role` exclusively from verified JWT claims (`custom:tenantId`, `custom:role`). Spoofed `x-tenant-id` headers, query parameters, or body fields are rejected with `403 Forbidden` and logged as `CROSS_TENANT_BLOCKED`.
- **Role-Based Access Control (RBAC):**
  - `SUPER_ADMIN` — Register, edit, activate, suspend, and soft-delete organizations; view platform-wide analytics and audit logs.
  - `ORG_ADMIN` — Manage employees, assign roles, upload/delete tenant-scoped S3 files, and view organization analytics.
  - `EMPLOYEE` — View tenant directory, update personal profile (with role-escalation protection), upload/download permitted files, and view notifications.
- **DynamoDB Single-Table Design:** `TenantCloudTable` (`PK`, `SK`, `GSI1`, `GSI2`) configured at `15 RCU / 15 WCU` provisioned capacity (within the 25 RCU/WCU Always Free limit).
- **Private S3 File Management:** Tenant-prefixed keys (`tenants/<tenantId>/...`), 5 MB upload guardrail, and short-lived (5-minute) pre-signed URLs.
- **Local-First Development:** Runs 100% locally (`APP_MODE=local`) with an Express-to-Lambda adapter, scrypt password hashing, and 36 automated tests—zero AWS spend required during development.

---

## Tech Stack
- **Frontend:** React 19, Vite, Tailwind CSS v4, React Router, Recharts, Lucide React
- **Backend:** Node.js (AWS Lambda handlers + Express.js local development adapter), Zod validation, JSON Web Tokens
- **AWS Services (`ap-south-1`):** Amazon Cognito, API Gateway (HTTP API v2), AWS Lambda, Amazon DynamoDB, Amazon S3, Amazon CloudWatch, AWS Amplify, AWS SAM

---

## Project Structure
```text
TenantCloud/
├── frontend/                  # React + Vite + Tailwind SaaS dashboard
├── backend/                   # Node.js Lambda handlers, middleware, services, validators
│   ├── functions/             # auth.js, organizations.js, employees.js, files.js, analytics.js, health.js
│   ├── middleware/            # authMiddleware.js (JWT + org status), tenantGuard.js (isolation)
│   ├── services/              # dynamoKeys.js, tenantRepository.js, fileService.js, logger.js, etc.
│   └── validators/            # Zod input schemas
├── infrastructure/
│   ├── template.yaml          # AWS SAM template (ap-south-1, Free Tier configured)
│   ├── policies/              # least-privilege-iam.json
│   └── configuration/         # budget-alert.json & deployment-guide.md
├── tests/
│   ├── unit/                  # DynamoDB key builders & Zod input validators
│   ├── integration/           # Auth, Orgs, Employees, Files, Analytics, HTTP E2E
│   └── security/              # Cross-tenant isolation penetration tests
└── docs/
    ├── architecture.md
    ├── database-design.md
    └── api-documentation.md
```

---

## Local Quick Start

1. **Configure Environment:**
   Copy `.env.example` to `.env` (defaults to `APP_MODE=local`, `PORT=4000`, `AWS_REGION=ap-south-1`).

2. **Install & Run Backend:**
   ```bash
   cd backend
   npm install
   npm run dev
   ```
   API listens at `http://localhost:4000/api/v1`.

3. **Install & Run Frontend:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Open the Vite URL (e.g., `http://localhost:5173`).

### Local Demo Accounts (Password: `Tenant@123`)
| Role | Email | Tenant |
| :--- | :--- | :--- |
| `SUPER_ADMIN` | `rajiv.owner@tenantcloud.io` | `platform` |
| `ORG_ADMIN` | `ananya.d@sxit.edu.in` | `org_college_01` (College) |
| `EMPLOYEE` | `vikram.k@sxit.edu.in` | `org_college_01` (College) |
| `ORG_ADMIN` | `kavita.m@apollocare.org` | `org_hospital_02` (Hospital) |
| `ORG_ADMIN` (Suspended) | `admin@vanguardledger.in` | `org_fintech_04` (Blocked `403`) |

---

## Running Tests & Production Build

- **Backend Automated Test Suite (36 tests across 9 suites):**
  ```bash
  cd backend
  npm test
  ```
- **Frontend Production Build:**
  ```bash
  cd frontend
  npm run build
  ```

---

## Documentation & AWS Deployment
- [System Architecture & Cost Analysis](docs/architecture.md)
- [DynamoDB Single-Table Design](docs/database-design.md)
- [REST API Documentation](docs/api-documentation.md)
- [AWS SAM Deployment & ₹0 Budget Guide](infrastructure/configuration/deployment-guide.md)
