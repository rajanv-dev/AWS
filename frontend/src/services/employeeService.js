import { apiRequest } from './apiClient';

export function fetchEmployees({ search = '', department = 'ALL' } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (department && department !== 'ALL') params.set('department', department);
  const qs = params.toString();
  return apiRequest(`/employees${qs ? `?${qs}` : ''}`);
}

export function createEmployeeApi(payload) {
  return apiRequest('/employees', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function updateEmployeeApi(employeeId, payload) {
  return apiRequest(`/employees/${employeeId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
}

export function deleteEmployeeApi(employeeId) {
  return apiRequest(`/employees/${employeeId}`, {
    method: 'DELETE'
  });
}
