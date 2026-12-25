import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api',
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  // Allow three 18s generation attempts, backoff and a free-host cold start.
  if (config.method === 'post' && [
    '/interview/generate', '/interview/evaluate', '/interview/save', '/resume/analyze',
  ].includes(config.url)) config.timeout = 120000;

  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
