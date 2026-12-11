import { authenticateEventAsync, jsonResponse, requireRole } from '../middleware/authMiddleware.js';
import { assertTenantIsolation } from '../middleware/tenantGuard.js';
import {
  getActivityLogs,
  getOrganizationAnalytics,
  getPlatformAnalytics
} from '../services/analyticsService.js';
import { logger } from '../services/logger.js';

function handleError(err, route) {
  const status = err.statusCode || 500;
  if (status >= 500) {
    logger.error('LAMBDA_UNHANDLED_ERROR', { route, message: err.message });
  }
  return jsonResponse(status, {
    error: status >= 500 ? 'Internal Server Error' : err.message
  });
}

export const platformAnalyticsHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['SUPER_ADMIN']);
    const data = await getPlatformAnalytics();
    return jsonResponse(200, data);
  } catch (err) {
    return handleError(err, '/analytics/platform');
  }
};

export const organizationAnalyticsHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['ORG_ADMIN', 'EMPLOYEE']);
    const tenantId = await assertTenantIsolation(event, auth);
    const data = await getOrganizationAnalytics(tenantId);
    return jsonResponse(200, data);
  } catch (err) {
    return handleError(err, '/analytics/organization');
  }
};

export const activityLogsHandler = async (event) => {
  try {
    const auth = await authenticateEventAsync(event);
    requireRole(auth, ['SUPER_ADMIN', 'ORG_ADMIN', 'EMPLOYEE']);
    await assertTenantIsolation(event, auth);
    const query = event.queryStringParameters || {};
    const logs = await getActivityLogs(auth, {
      search: query.search || '',
      severity: query.severity || 'ALL'
    });
    return jsonResponse(200, { logs });
  } catch (err) {
    return handleError(err, '/activity');
  }
};
