# TenantCloud AWS Deployment Guide (`ap-south-1` Mumbai)

> **Important:** Do not run `sam deploy` until you have verified your AWS account Free Tier eligibility and configured the ₹0 / $0.01 billing alert below.

## Step 1: Pre-Deployment Cost & Free Tier Checklist
1. Open the **AWS Billing & Cost Management Console** and verify your Free Tier status.
2. Confirm your target region is **Asia Pacific (Mumbai) — `ap-south-1`**.
3. Create the **Zero-Spend Budget Alert** (replace `your-email@example.com` in `budget-alert.json` first):
   ```bash
   aws budgets create-budget \
     --account-id <YOUR_AWS_ACCOUNT_ID> \
     --budget file://infrastructure/configuration/budget-alert.json \
     --notifications-with-subscribers file://infrastructure/configuration/budget-alert.json
   ```
4. Verify no paid resources are in `infrastructure/template.yaml`:
   - DynamoDB: **Provisioned** `15 RCU / 15 WCU` total (≤ 25 Always Free).
   - Cognito: Lite User Pool with Advanced Security **disabled**.
   - Lambda: `256 MB`, `10s` timeout, **no VPC / no NAT Gateway**.
   - CloudWatch Logs: `7 days` retention (≤ 5 GB Always Free).
   - S3: Private bucket (`BlockPublicAccess`), max 5 MB upload enforced by backend.

## Step 2: Build & Deploy Backend with AWS SAM
```bash
cd infrastructure
sam validate --template template.yaml
sam build --template template.yaml
sam deploy --guided --region ap-south-1
```
Save the outputs (`ApiEndpoint`, `CognitoUserPoolId`, `CognitoClientId`, `S3BucketName`).

## Step 3: Deploy Frontend to AWS Amplify Hosting
1. Push your GitHub repository.
2. In **AWS Amplify Console** (`ap-south-1`), connect your repository and set the root directory to `frontend`.
3. Add environment variable:
   - `VITE_API_BASE_URL=<ApiEndpoint>/v1`
   - `VITE_APP_MODE=aws`
4. Trigger build & deploy.

## Step 4: Clean Up (To Guarantee ₹0 After Demo)
```bash
aws cloudformation delete-stack --stack-name <your-sam-stack-name> --region ap-south-1
```
