export function getApiErrorMessage(error, fallback) {
  if (error.response?.data?.msg) return error.response.data.msg;
  if (error.code === 'ECONNABORTED') return 'The request took too long. Please try again.';
  if (error.request) return 'The service is unavailable. Check your connection and try again.';
  return fallback;
}
