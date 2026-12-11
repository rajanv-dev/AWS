import { apiRequest } from './apiClient';

export function fetchOrganizations({ search = '', status = 'ALL' } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (status && status !== 'ALL') params.set('status', status);
  const qs = params.toString();
  return apiRequest(`/organizations${qs ? `?${qs}` : ''}`);
}

export function createOrganizationApi(payload) {
  return apiRequest('/organizations', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function updateOrganizationApi(tenantId, payload) {
  return apiRequest(`/organizations/${tenantId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export function updateOrganizationStatusApi(tenantId, status) {
  return apiRequest(`/organizations/${tenantId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status })
  });
}

export function deleteOrganizationApi(tenantId) {
  return apiRequest(`/organizations/${tenantId}`, {
    method: 'DELETE'
  });
}
