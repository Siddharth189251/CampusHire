import api from './api';

/**
 * Uploads a PDF resume against a selected JobRole ID for heuristic analysis.
 */
export async function uploadResumeScan(file, jobRoleId) {
  const formData = new FormData();
  formData.append('resume', file);
  formData.append('jobRoleId', jobRoleId);

  const { data } = await api.post('/scans', formData);
  return data.scan;
}

/**
 * Fetches the authenticated user's ResumeScan history (newest first).
 */
export async function getMyScans() {
  const { data } = await api.get('/scans/my');
  return data.scans || [];
}

/**
 * Fetches live batch-wide placement readiness analytics from /api/admin/analytics.
 */
export async function getBatchAnalytics() {
  const { data } = await api.get('/admin/analytics');
  return data.analytics;
}
