import { apiRequest } from './apiClient';

export function fetchFiles({ search = '' } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  const qs = params.toString();
  return apiRequest(`/files${qs ? `?${qs}` : ''}`);
}

export function requestUploadUrlApi(payload) {
  return apiRequest('/files/upload-url', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function getDownloadUrlApi(fileId) {
  return apiRequest(`/files/${fileId}/download-url`);
}

export function deleteFileApi(fileId) {
  return apiRequest(`/files/${fileId}`, {
    method: 'DELETE'
  });
}
