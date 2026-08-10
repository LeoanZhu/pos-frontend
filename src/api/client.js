import axios from 'axios';
import { useAuthStore } from '../store/authStore';
import { queueAction } from '../offline/db.js';
import { useConnectionStore } from '../store/connectionStore.js';

const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || 'http://localhost:4000'}/api`,
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const isOnline = useConnectionStore.getState().isOnline;
    const isWriteRequest = ['post', 'patch', 'delete'].includes(error.config?.method);

    if (!isOnline && isWriteRequest) {
      await queueAction({
        method: error.config.method,
        url: error.config.url,
        data: error.config.data ? JSON.parse(error.config.data) : null,
        baselineUpdatedAt: error.config.headers?.['X-Baseline-Updated-At'] || null,
    });

      return Promise.resolve({
        data: { queued: true },
        isOfflineQueued: true,
      });
    }

    return Promise.reject(error);
  }
);

export default api;