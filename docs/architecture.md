# TenantCloud System Architecture (`ap-south-1` Mumbai)

## 1. High-Level Architecture Diagram

```text
+-------------------------------------------------------------------+
|                        USER / BROWSER                             |
|       React.js + Vite + Tailwind CSS + Recharts + Lucide          |
+-----------------+---------------------------------+---------------+
                  |                                 |
      1. Sign In / Reset Password       2. HTTPS REST Requests
      (Amazon Cognito SDK / Auth)       (Authorization: Bearer <JWT>)
                  |                                 |
                  v                                 v
+---------------------------------+   +-----------------------------+
|        Amazon Cognito           |   |     Amazon API Gateway      |
|  - User Pool (ap-south-1)       |   |  - JWT Authorizer           |
|  - Claims: sub, custom:tenantId |   |  - Rate Limiting / CORS     |
|            custom:role          |   +--------------+--------------+
+---------------------------------+                  |
                                                     v
                                      +-----------------------------+
                                      |    AWS Lambda (Node.js)     |
                                      |  - Verify JWT & Org Status  |
                                      |  - Enforce RBAC             |
                                      |  - Derive tenantId (JWT)    |
                                      +--+-----------+-----------+--+
                                         |           |           |
                         +---------------+           |           +----------------+
                         v                           v                            v
           +---------------------------+   +-------------------+   +---------------------------+
           |     Amazon DynamoDB       |   |     Amazon S3     |   |    Amazon CloudWatch      |
           |  Single-Table Design      |   |  Private Bucket   |   |  - Lambda Logs (7d ret.)  |
           |  PK: TENANT#<tenantId>    |   |  tenants/<id>/... |   |  - Billing & Error Alarms |
           +---------------------------+   +-------------------+   +---------------------------+
```

## 2. Authentication & Authorization Flow

1. **Login:** User submits credentials to Amazon Cognito (or local mock auth in `APP_MODE=local`).
2. **JWT Issuance:** Cognito returns an ID/Access JWT containing:
   - `sub` (Unique user ID)
   - `email`
   - `custom:tenantId` (e.g., `org_college_01`, or `platform` for Super Admin)
   - `custom:role` (`SUPER_ADMIN`, `ORG_ADMIN`, or `EMPLOYEE`)
3. **API Gateway Validation:** API Gateway validates the JWT signature and expiration before invoking Lambda.
4. **Backend Tenant & Status Guard:**
   - Lambda extracts `tenantId` and `role` **strictly from the verified token claims**—never from request body, query params, or custom headers.
   - For non-`SUPER_ADMIN` users, the backend checks the Organization record in DynamoDB to confirm `status === 'ACTIVE'`. Suspended organizations are blocked with `403 Forbidden`.
   - Every database query and S3 key prefix is scoped to `req.auth.tenantId`.

## 3. AWS Services & Estimated Cost (`ap-south-1` Mumbai)

> Target: **₹0/month** using Free Tier & Always Free limits. No resources are deployed without explicit approval.

| Service | Configuration | Free Tier Limit (`ap-south-1`) | Potential Cost Risk & Mitigation |
| :--- | :--- | :--- | :--- |
| **Amazon Cognito** | Lite tier User Pool | 10,000 MAUs/month (Always Free) | Keep Advanced Security Features **disabled**. |
| **AWS Lambda** | Node.js 20/22, 128–256 MB RAM | 1M requests + 400k GB-sec/mo (Always Free) | Keep timeout ≤ 10s; no VPC attachment (avoids NAT Gateway). |
| **Amazon DynamoDB** | Provisioned: 5 RCU / 5 WCU (table + 2 GSIs = 15 total) | 25 GB + 25 RCU + 25 WCU (Always Free) | **Do not** use On-Demand if staying strictly in Always Free RCU/WCU. |
| **Amazon API Gateway** | HTTP API (v2) | 1M calls/mo (12-Month Free Tier) | Low post-12mo cost (~$1/1M calls); throttle abuse. |
| **Amazon S3** | Private bucket, Block Public Access | 5 GB, 20k GET, 2k PUT (12-Month Free) | Enforce 5 MB max file upload; lifecycle rules if needed. |
| **AWS Amplify** | Static SPA Hosting | 1,000 build mins, 15 GB served (12-Mo Free) | Deploy only on release/main commits. |
| **Amazon CloudWatch** | Logs + Billing Alarm | 5 GB logs + 10 alarms (Always Free) | Set log retention to **7 days**. |
