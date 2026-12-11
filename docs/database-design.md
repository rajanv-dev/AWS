# TenantCloud Database Design (Amazon DynamoDB)

## 1. Single-Table Design Overview
- **Table Name:** `TenantCloudTable`
- **Billing Mode:** Provisioned (`5 RCU / 5 WCU` base table, `5 RCU / 5 WCU` per GSI = `15 RCU / 15 WCU` total, within the 25 RCU / 25 WCU Always Free Tier).
- **Primary Key:**
  - `PK` (Partition Key, String)
  - `SK` (Sort Key, String)

## 2. Entity Schema

Every item includes: `tenantId`, `recordId`, `entityType`, `status`, `createdAt`, `updatedAt`.

| Entity | `PK` | `SK` | Purpose |
| :--- | :--- | :--- | :--- |
| **Organizations** | `ORG#<tenantId>` | `METADATA` | Organization profile, type, status (`ACTIVE`/`SUSPENDED`) |
| **Users** | `TENANT#<tenantId>` | `USER#<userId>` | Cognito-linked user profile & role |
| **Employees** | `TENANT#<tenantId>` | `EMP#<employeeId>` | Employee directory records |
| **Roles** | `TENANT#<tenantId>` | `ROLE#<roleName>` | Tenant role definitions & permissions |
| **ActivityLogs** | `TENANT#<tenantId>` | `LOG#<isoTimestamp>#<logId>` | Audit trail of actions & security events |
| **OrganizationFiles** | `TENANT#<tenantId>` | `FILE#<fileId>` | S3 file metadata (`s3Key`, `mimeType`, `fileSize`) |

## 3. Global Secondary Indexes (GSIs)

### `GSI1` (Platform & Identity Lookups)
- `GSI1PK`:
  - `ENTITY#ORG` (for Organizations)
  - `USER_SUB#<cognitoSub>` (for Users)
- `GSI1SK`:
  - `<status>#<tenantId>` (for filtering Orgs by `ACTIVE`/`SUSPENDED`)
  - `USER#<userId>` (for Users)

### `GSI2` (Department Filtering)
- `GSI2PK`: `TENANT#<tenantId>#DEPT#<department>`
- `GSI2SK`: `EMP#<employeeId>`

## 4. Access Patterns

| Access Pattern | Index | Key Condition |
| :--- | :--- | :--- |
| List all organizations (Super Admin) | `GSI1` | `GSI1PK = ENTITY#ORG` (optional `begins_with(GSI1SK, "ACTIVE#")`) |
| Get single organization | Base | `PK = ORG#<tenantId>`, `SK = METADATA` |
| Find user by Cognito `sub` | `GSI1` | `GSI1PK = USER_SUB#<cognitoSub>` |
| List employees in a tenant | Base | `PK = TENANT#<tenantId>`, `begins_with(SK, "EMP#")` |
| Filter employees by department | `GSI2` | `GSI2PK = TENANT#<tenantId>#DEPT#<department>` |
| List recent tenant activity logs | Base | `PK = TENANT#<tenantId>`, `begins_with(SK, "LOG#")`, `ScanIndexForward: false` |
| List tenant files | Base | `PK = TENANT#<tenantId>`, `begins_with(SK, "FILE#")` |
