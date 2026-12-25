import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api',
  timeout: 75000, // Free hosting can take up to a minute to wake.
});

api.interceptors.request.use((config) => {
  // Allow three 18s generation attempts, backoff and a free-host cold start.
  if (config.method === 'post' && [
    '/interview/generate', '/interview/evaluate', '/interview/save', '/resume/analyze', '/study/generate',
  ].includes(config.url)) config.timeout = 120000;

  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(response => response, error => {
  const token = localStorage.getItem('token');
  if (error.response?.status === 401 && token &&
      error.config?.headers?.Authorization === 'Bearer ' + token) {
    localStorage.removeItem('token');
    window.location.replace('/login');
  }
  return Promise.reject(error);
});

export default api;
