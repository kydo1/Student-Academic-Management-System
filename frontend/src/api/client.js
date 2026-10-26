import axios from 'axios';

export const TOKEN_KEY = 'sams_token';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  timeout: 15000,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isLoginRequest = error.config?.url?.includes('/auth/login');
    if (status === 401 && !isLoginRequest) {
      localStorage.removeItem(TOKEN_KEY);
      if (window.location.pathname !== '/login') window.location.href = '/login';
    }
    return Promise.reject(error);
  },
);

export const getErrorMessage = (error, fallback = 'Đã xảy ra lỗi, vui lòng thử lại') =>
  error?.response?.data?.error?.message || (error?.code === 'ERR_NETWORK' ? 'Không kết nối được máy chủ' : fallback);

export const getFieldErrors = (error) => {
  const details = error?.response?.data?.error?.details || [];
  return details.reduce((acc, item) => ({ ...acc, [item.field]: item.message }), {});
};

export const unwrap = (response) => response.data.data;

export const unwrapList = (response) => ({
  items: response.data.data,
  pagination: response.data.pagination,
});

export default client;
