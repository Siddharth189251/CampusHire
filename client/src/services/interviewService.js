import api from './api';

/**
 * Starts a new 5-turn AI mock interview session for a selected JobRole.
 */
export async function startInterview(jobRoleId) {
  const { data } = await api.post('/interviews', { jobRoleId });
  return data.session;
}

/**
 * Submits the candidate's answer for the active turn in an interview session.
 */
export async function submitAnswer(sessionId, answer) {
  const { data } = await api.post(`/interviews/${sessionId}/answer`, {
    answer,
  });
  return data.session;
}

/**
 * Fetches the authenticated user's past and in-progress mock interviews.
 */
export async function getMyInterviews() {
  const { data } = await api.get('/interviews/my');
  return data.sessions || [];
}

/**
 * Fetches a single interview session by ID with full turn-by-turn breakdown.
 */
export async function getInterviewById(sessionId) {
  const { data } = await api.get(`/interviews/${sessionId}`);
  return data.session;
}
