import axios from 'axios';
import { useUserStore } from './store/useUserStore';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'https://api.ovii.it.com/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true, // Important: This allows Axios to send cookies
  xsrfCookieName: 'csrftoken', // The name of the cookie Django sets
  xsrfHeaderName: 'X-CSRFToken', // The name of the header Django expects
});

// Add a request interceptor to attach the token to every request
api.interceptors.request.use(
  (config) => {
    // Get the token directly from the Zustand store
    const { accessToken } = useUserStore.getState();
    // Don't clobber an explicit Authorization header (e.g. a merchant Api-Key request).
    if (accessToken && !config.headers['Authorization']) {
      config.headers['Authorization'] = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// One refresh at a time: when several requests 401 together (e.g. the dashboard
// loading wallet, transactions and notifications after the access token
// expires), they all wait on the same refresh instead of racing. With refresh
// token rotation, racing refreshes invalidate each other and log the user out.
let refreshInFlight: Promise<void> | null = null;

function refreshOnce(): Promise<void> {
  if (!refreshInFlight) {
    refreshInFlight = useUserStore
      .getState()
      .tokenRefresh()
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

// Add a response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const authHeader = String(originalRequest?.headers?.['Authorization'] ?? '');
    const isApiKeyRequest = authHeader.toLowerCase().startsWith('api-key');
    const isRefreshCall = String(originalRequest?.url ?? '').includes('/token/refresh/');

    // A rejected merchant API key or refresh call is not a session problem.
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isApiKeyRequest && !isRefreshCall) {
      originalRequest._retry = true;
      const { refreshToken, logout } = useUserStore.getState();

      if (!refreshToken) {
        logout();
        return Promise.reject(error);
      }
      try {
        await refreshOnce();
        const newAccessToken = useUserStore.getState().accessToken;
        originalRequest.headers['Authorization'] = `Bearer ${newAccessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        // tokenRefresh() already logged the user out.
        return Promise.reject(refreshError);
      }
    }
    return Promise.reject(error);
  }
);

export default api;
/**
 * DRF list endpoints are paginated globally (`{ count, results: [...] }`), but
 * some views may return a bare array. Accept either shape so the UI never
 * crashes calling .map/.find/.filter on a pagination envelope.
 */
export function unwrapList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object' && Array.isArray((data as { results?: unknown }).results)) {
    return (data as { results: T[] }).results;
  }
  return [];
}
