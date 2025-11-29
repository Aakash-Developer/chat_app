import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
const STORAGE_URL = import.meta.env.VITE_STORAGE_URL || 'http://localhost:8000/storage';

// Create axios instance
const api = axios.create({
    baseURL: API_BASE_URL,
    timeout: 10000, // 10 seconds timeout
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
    },
});

// Add token to requests
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('auth_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Handle auth errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // Don't redirect in SPA - let the component handle it
            localStorage.removeItem('auth_token');
            localStorage.removeItem('user');
        }
        return Promise.reject(error);
    }
);

export const authService = {
    register: (data) => api.post('/register', data),
    login: (data) => api.post('/login', data),
    logout: () => api.post('/logout'),
    me: () => api.get('/me'),
};

export const messageService = {
  getMessages: (params) => api.get('/messages', { params }),
  sendMessage: (data) => api.post('/messages', data),
  getMessage: (id) => api.get(`/messages/${id}`),
  markDelivered: (id) => api.post(`/messages/${id}/delivered`),
  markRead: (id) => api.post(`/messages/${id}/read`),
  markReadMultiple: (messageIds) => api.post('/messages/read', { message_ids: messageIds }),
};

export const fileService = {
    upload: (formData, onUploadProgress) => {
        const token = localStorage.getItem('auth_token');
        return axios.post(`${API_BASE_URL}/upload`, formData, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'multipart/form-data',
            },
            onUploadProgress: (progressEvent) => {
                if (onUploadProgress) {
                    const percentCompleted = Math.round(
                        (progressEvent.loaded * 100) / progressEvent.total
                    );
                    onUploadProgress(percentCompleted);
                }
            },
        });
    },
    download: (attachmentId) => {
        const token = localStorage.getItem('auth_token');
        return axios.get(`${API_BASE_URL}/download/${attachmentId}`, {
            headers: {
                'Authorization': `Bearer ${token}`,
            },
            responseType: 'blob',
        });
    },
    getFileUrl: (filePath) => {
        return `${STORAGE_URL}/${filePath}`;
    },
};

export default api;

