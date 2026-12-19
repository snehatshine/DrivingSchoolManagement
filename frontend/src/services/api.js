import axios from 'axios';
import { getAuthToken } from '../utils/auth';

// Uses VITE_API_BASE when set; otherwise follows the host serving the frontend
// so LAN access works automatically on any Wi-Fi IP (e.g. http://172.16.191.11:5173 -> :5000/api)
const DEFAULT_API_BASE =
  typeof window !== 'undefined'
    ? `http://${window.location.hostname}:5000/api`
    : 'http://localhost:5000/api';

const API_BASE = import.meta.env.VITE_API_BASE || DEFAULT_API_BASE;

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token when signed in
api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Surface backend JSON error messages (e.g. 409 conflict / 400 validation / 401 auth) directly on err.message
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const serverMessage = error.response?.data?.error;
    if (serverMessage) {
      error.message = serverMessage;
    }
    return Promise.reject(error);
  }
);

// ===== AUTH API =====
export const authApi = {
  login: (email, password) =>
    api.post('/auth/login', { email, password }).then((r) => r.data),
  demoLogin: (role) => api.post('/auth/demo-login', { role }).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

// ===== ROLE DASHBOARD APIs =====
export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard').then((r) => r.data),
};

export const officeApi = {
  getToday: () => api.get('/office/today').then((r) => r.data),
};

export const parentApi = {
  getChild: (learnerId) => api.get(`/parent/${learnerId}`).then((r) => r.data),
};

// ===== PROGRESS & DRIVESENSE APIs =====
export const progressApi = {
  create: (data) => api.post('/progress', data).then((r) => r.data),
  getByLearner: (learnerId) =>
    api.get(`/progress/learner/${learnerId}`).then((r) => r.data),
  getByBooking: (bookingId) =>
    api.get(`/progress/lesson/${bookingId}`).then((r) => r.data),
};

export const drivesenseApi = {
  submitScore: (data) => api.post('/drivesense/score', data).then((r) => r.data),
};

// ===== QUIZ API =====
export const quizApi = {
  getQuestions: (count = 5) =>
    api.get('/quiz/questions', { params: { count } }).then((r) => r.data),
  submit: (data) => api.post('/quiz/submit', data).then((r) => r.data),
  getHistory: (learnerId) =>
    api.get(`/quiz/history/${learnerId}`).then((r) => r.data),
};

// ===== LEARNER API =====
export const learnerApi = {
  getMe: () => api.get('/learner/me').then((r) => r.data),
  getAll: (params = {}) => api.get('/learners', { params }).then((r) => r.data),
  getById: (id) => api.get(`/learners/${id}`).then((r) => r.data),
  create: (data) => api.post('/learners', data).then((r) => r.data),
  update: (id, data) => api.put(`/learners/${id}`, data).then((r) => r.data),
  delete: (id) => api.delete(`/learners/${id}`).then((r) => r.data),
};

// ===== BOOKING API =====
export const bookingApi = {
  getAll: (params = {}) => api.get('/bookings', { params }).then((r) => r.data),
  getCalendar: (from, to) =>
    api.get('/bookings/calendar', { params: { from, to } }).then((r) => r.data),
  create: (data) => api.post('/bookings', data).then((r) => r.data),
  update: (id, data) => api.put(`/bookings/${id}`, data).then((r) => r.data),
  cancel: (id, data) => api.put(`/bookings/${id}/cancel`, data).then((r) => r.data),
  delete: (id) => api.delete(`/bookings/${id}`).then((r) => r.data),
};

// ===== INSTRUCTOR API =====
export const instructorApi = {
  getToday: (instructorId) =>
    api
      .get('/instructor/today', {
        params: instructorId ? { instructor_id: instructorId } : undefined,
      })
      .then((r) => r.data),
  getAll: () => api.get('/instructors').then((r) => r.data),
  getPayout: (id) => api.get(`/instructors/${id}/payout`).then((r) => r.data),
};

// ===== VEHICLE API =====
export const vehicleApi = {
  getAll: () => api.get('/vehicles').then((r) => r.data),
  breakdown: (id) => api.put(`/vehicles/${id}/breakdown`).then((r) => r.data),
};

// ===== COURSE API =====
export const courseApi = {
  getAll: () => api.get('/courses').then((r) => r.data),
};

// ===== PAYMENT API =====
export const paymentApi = {
  getAll: (params = {}) => api.get('/payments', { params }).then((r) => r.data),
  getByLearner: (learner_id) =>
    api.get(`/payments/learner/${learner_id}`).then((r) => r.data),
  getDues: () => api.get('/payments/dues').then((r) => r.data),
  create: (data) => api.post('/payments', data).then((r) => r.data),
  update: (id, data) => api.put(`/payments/${id}`, data).then((r) => r.data),
};

// ===== DASHBOARD API =====
export const dashboardApi = {
  getSummary: () => api.get('/dashboard/summary').then((r) => r.data),
  getIncome: () => api.get('/dashboard/income').then((r) => r.data),
  getVehicleCosts: () => api.get('/dashboard/vehicle-costs').then((r) => r.data),
};

// ===== HEALTH CHECK =====
export const healthApi = {
  check: () => api.get('/health').then((r) => r.data),
};

// ===== FINES API =====
export const finesApi = {
  getAll: () => api.get('/fines').then((r) => r.data),
  create: (data) => api.post('/fines', data).then((r) => r.data),
  pay: (id) => api.put(`/fines/${id}/pay`).then((r) => r.data),
};

// Re-export constants for convenience
export {
  COURSES,
  STATUS_OPTIONS,
  VEHICLE_TYPES,
  GENDER_OPTIONS,
  SHIFT_OPTIONS,
  PAYMENT_MODES,
  SKILLS_LIST,
  GST_RATE,
} from '../utils/constants';
