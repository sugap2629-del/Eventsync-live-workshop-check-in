import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('eventsync_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/register') {
        localStorage.removeItem('eventsync_token');
        localStorage.removeItem('eventsync_user');
      }
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  getMe: () => api.get('/auth/me'),
  getUsers: (role) => api.get('/auth/users', { params: role ? { role } : {} }),
};

export const workshopAPI = {
  getAll: (params) => api.get('/workshops', { params }),
  getById: (id) => api.get(`/workshops/${id}`),
  create: (payload) => api.post('/workshops', payload),
  update: (id, payload) => api.put(`/workshops/${id}`, payload),
  remove: (id) => api.delete(`/workshops/${id}`),
};

export const registrationAPI = {
  register: (payload) => api.post('/registrations', payload),
  getMy: () => api.get('/registrations/my'),
  getAll: (params) => api.get('/registrations', { params }),
  approve: (id) => api.patch(`/registrations/${id}/approve`),
  reject: (id, reason) => api.patch(`/registrations/${id}/reject`, { reason }),
};

export const attendanceAPI = {
  checkIn: (payload) => api.post('/attendance/checkin', payload),
  manualMark: (payload) => api.post('/attendance/manual', payload),
  getLiveStats: (workshopId) =>
    api.get('/attendance/stats', { params: workshopId ? { workshopId } : {} }),
  getList: (workshopId) =>
    api.get('/attendance', { params: workshopId ? { workshopId } : {} }),
  getMy: () => api.get('/attendance/my'),
};

export const reportAPI = {
  getReport: (params) => api.get('/reports/attendance', { params }),
  downloadCsv: (params) =>
    api.get('/reports/attendance/csv', {
      params,
      responseType: 'blob',
    }),
};

export const mentorAPI = {
  getAll: () => api.get('/mentors'),
  getDashboard: (mentorId) =>
    api.get('/mentors/dashboard', { params: mentorId ? { mentorId } : {} }),
  saveReview: (payload) => api.post('/mentors/reviews', payload),
};

export default api;
