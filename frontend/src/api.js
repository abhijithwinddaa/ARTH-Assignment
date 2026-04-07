import axios from 'axios';

const API_BASE = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Tickets ──────────────────────────────────────────
export const createTicket = (data) => api.post('/tickets/', data);

export const getTickets = (params = {}) => api.get('/tickets/', { params });

export const getTicket = (id) => api.get(`/tickets/${id}`);

export const updateTicketStatus = (id, data) => api.patch(`/tickets/${id}/status`, data);

export const submitFeedback = (id, helpful) => api.post(`/tickets/${id}/feedback`, { helpful });

export const addNote = (id, data) => api.post(`/tickets/${id}/notes`, data);

// ─── Employees ────────────────────────────────────────
export const getEmployees = (params = {}) => api.get('/employees/', { params });

export const getEmployee = (id) => api.get(`/employees/${id}`);

export const createEmployee = (data) => api.post('/employees/', data);

export const updateEmployee = (id, data) => api.put(`/employees/${id}`, data);

export const deactivateEmployee = (id) => api.delete(`/employees/${id}`);

// ─── Analytics ────────────────────────────────────────
export const getAnalyticsOverview = () => api.get('/analytics/overview');

export const getDepartmentLoad = () => api.get('/analytics/department-load');

export const getTopCategories = () => api.get('/analytics/categories');

export const getResolutionTimeByDept = () => api.get('/analytics/resolution-time-by-dept');

export default api;
