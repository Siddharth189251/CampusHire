import api from './api';

/**
 * Fetches paginated, searchable, and sortable JobRole listings from /api/jobs
 * (or /api/jobs/admin when includeInactive is true).
 */
export async function getJobs({
  page = 1,
  limit = 10,
  search = '',
  sortBy = 'newest',
  includeInactive = false,
} = {}) {
  const endpoint = includeInactive ? '/jobs/admin' : '/jobs';
  const { data } = await api.get(endpoint, {
    params: { page, limit, search, sortBy },
  });

  return {
    items: data.items || [],
    pagination: data.pagination || {
      total: 0,
      page,
      limit,
      totalPages: 1,
    },
  };
}

/**
 * Creates a new JobRole listing via POST /api/jobs (Admin only).
 */
export async function createJob({
  title,
  company,
  description,
  requiredSkills,
}) {
  const cleanedSkills = Array.isArray(requiredSkills)
    ? requiredSkills.map((s) => s.trim()).filter(Boolean)
    : String(requiredSkills || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const { data } = await api.post('/jobs', {
    title: title?.trim(),
    company: company?.trim(),
    description: description?.trim(),
    requiredSkills: cleanedSkills,
  });

  return data.job;
}

/**
 * Updates or deactivates a JobRole listing (Admin only).
 */
export async function toggleJobStatus(jobId, nextIsActive) {
  if (nextIsActive === false) {
    const { data } = await api.delete(`/jobs/${jobId}`);
    return data.job;
  }

  const { data } = await api.patch(`/jobs/${jobId}`, { isActive: true });
  return data.job;
}
