import { apiRequest } from './apiClient';

export function fetchPlatformAnalytics() {
  return apiRequest('/analytics/platform');
}

export function fetchOrganizationAnalytics() {
  return apiRequest('/analytics/organization');
}

export function fetchActivityLogs({ search = '', severity = 'ALL' } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (severity && severity !== 'ALL') params.set('severity', severity);
  const qs = params.toString();
  return apiRequest(`/activity${qs ? `?${qs}` : ''}`);
}
