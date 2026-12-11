import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pathToFileURL } from 'node:url';
import { handler as healthHandler } from './functions/health.js';
import {
  forgotPasswordHandler,
  loginHandler,
  meHandler,
  registerHandler,
  resetPasswordHandler
} from './functions/auth.js';
import {
  createOrganizationHandler,
  deleteOrganizationHandler,
  getOrganizationHandler,
  listOrganizationsHandler,
  updateOrganizationHandler,
  updateOrganizationStatusHandler
} from './functions/organizations.js';
import {
  createEmployeeHandler,
  deleteEmployeeHandler,
  listEmployeesHandler,
  updateEmployeeHandler
} from './functions/employees.js';
import {
  deleteFileHandler,
  getDownloadUrlHandler,
  listFilesHandler,
  requestUploadUrlHandler
} from './functions/files.js';
import {
  activityLogsHandler,
  organizationAnalyticsHandler,
  platformAnalyticsHandler
} from './functions/analytics.js';

dotenv.config({ path: '../.env' });

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

/**
 * Converts an Express request to an AWS API Gateway v2 Lambda event
 * and sends the Lambda response back through Express.
 */
function lambdaRoute(handler) {
  return async (req, res, next) => {
    try {
      const event = {
        headers: req.headers,
        pathParameters: req.params,
        queryStringParameters: req.query,
        body: req.body,
        requestContext: {
          http: {
            method: req.method,
            path: req.path
          }
        }
      };

      const lambdaResult = await handler(event);
      if (lambdaResult.headers) {
        Object.entries(lambdaResult.headers).forEach(([key, value]) => {
          res.setHeader(key, value);
        });
      }
      const body = typeof lambdaResult.body === 'string'
        ? JSON.parse(lambdaResult.body)
        : lambdaResult.body;
      return res.status(lambdaResult.statusCode || 200).json(body);
    } catch (err) {
      return next(err);
    }
  };
}

app.get('/api/v1/health', lambdaRoute(healthHandler));
app.post('/api/v1/auth/login', lambdaRoute(loginHandler));
app.post('/api/v1/auth/register', lambdaRoute(registerHandler));
app.post('/api/v1/auth/forgot-password', lambdaRoute(forgotPasswordHandler));
app.post('/api/v1/auth/reset-password', lambdaRoute(resetPasswordHandler));
app.get('/api/v1/auth/me', lambdaRoute(meHandler));

app.get('/api/v1/organizations', lambdaRoute(listOrganizationsHandler));
app.post('/api/v1/organizations', lambdaRoute(createOrganizationHandler));
app.get('/api/v1/organizations/:tenantId', lambdaRoute(getOrganizationHandler));
app.patch('/api/v1/organizations/:tenantId', lambdaRoute(updateOrganizationHandler));
app.patch('/api/v1/organizations/:tenantId/status', lambdaRoute(updateOrganizationStatusHandler));
app.delete('/api/v1/organizations/:tenantId', lambdaRoute(deleteOrganizationHandler));

app.get('/api/v1/employees', lambdaRoute(listEmployeesHandler));
app.post('/api/v1/employees', lambdaRoute(createEmployeeHandler));
app.patch('/api/v1/employees/:employeeId', lambdaRoute(updateEmployeeHandler));
app.delete('/api/v1/employees/:employeeId', lambdaRoute(deleteEmployeeHandler));

app.get('/api/v1/files', lambdaRoute(listFilesHandler));
app.post('/api/v1/files/upload-url', lambdaRoute(requestUploadUrlHandler));
app.get('/api/v1/files/:fileId/download-url', lambdaRoute(getDownloadUrlHandler));
app.delete('/api/v1/files/:fileId', lambdaRoute(deleteFileHandler));

app.get('/api/v1/analytics/platform', lambdaRoute(platformAnalyticsHandler));
app.get('/api/v1/analytics/organization', lambdaRoute(organizationAnalyticsHandler));
app.get('/api/v1/activity', lambdaRoute(activityLogsHandler));

app.use((err, _req, res, _next) => {
  console.error('[LocalServer Error]', err);
  res.status(500).json({
    error: 'Internal Server Error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  app.listen(PORT, () => {
    console.log(`TenantCloud local API listening on http://localhost:${PORT}/api/v1`);
  });
}

export default app;
