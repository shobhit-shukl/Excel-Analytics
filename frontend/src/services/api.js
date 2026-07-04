import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// Attach JWT from storage on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('ead-token') || sessionStorage.getItem('ead-token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// On 401, clear credentials and bounce to login
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/')) {
      localStorage.removeItem('ead-token');
      localStorage.removeItem('ead-user');
      sessionStorage.removeItem('ead-token');
      sessionStorage.removeItem('ead-user');
      if (window.location.pathname !== '/login') window.location.assign('/login');
    }
    return Promise.reject(error);
  }
);

/** Extract a friendly message from an axios error. */
export function apiError(error) {
  return error.response?.data?.message || error.message || 'Something went wrong';
}

export default api;
