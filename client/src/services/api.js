import axios from 'axios';

const envApiUrl = import.meta.env.VITE_API_URL;
const trimmedUrl = envApiUrl ? envApiUrl.replace(/\/+$/, '') : '';
const defaultBaseUrl = import.meta.env.PROD
  ? '/api'
  : 'http://localhost:5000/api';
const baseURL = trimmedUrl
  ? trimmedUrl.endsWith('/api')
    ? trimmedUrl
    : `${trimmedUrl}/api`
  : defaultBaseUrl;

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 8000,
});

let unauthorizedHandler = null;

/**
 * Registers a callback invoked whenever the API responds with HTTP 401.
 * Allows AuthContext to clear session state without circular imports.
 */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null;
}

/**
 * Extracts a consistent, user-safe message from Axios or network errors.
 */
export function normalizeApiError(error) {
  if (!error) {
    return 'An unexpected error occurred.';
  }

  const serverMessage =
    error.response?.data?.message || error.response?.data?.error;

  if (typeof serverMessage === 'string' && serverMessage.trim().length > 0) {
    return serverMessage.trim();
  }

  if (error.code === 'ERR_NETWORK') {
    return 'Unable to reach the server. Please verify the backend is running.';
  }

  return error.message || 'An unexpected error occurred.';
}

api.interceptors.request.use(
  (config) => {
    config.headers = config.headers || {};
    config.headers['X-Requested-With'] = 'XMLHttpRequest';
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && unauthorizedHandler) {
      unauthorizedHandler(error);
    }

    const message = normalizeApiError(error);
    error.normalizedMessage = message;
    return Promise.reject(error);
  }
);

export default api;
