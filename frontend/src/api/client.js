import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = window.localStorage.getItem("spendwiseToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function getErrorMessage(error) {
  return error.response?.data?.message || error.message || "Something went wrong. Please try again.";
}

export const transactionsApi = {
  list: (params) => api.get("/transactions", { params }),
  get: (id) => api.get(`/transactions/${id}`),
  create: (data) => api.post("/transactions", data),
  update: (id, data) => api.put(`/transactions/${id}`, data),
  remove: (id) => api.delete(`/transactions/${id}`),
  exportCsv: () => api.get("/transactions/export", { responseType: "blob" }),
};

export const dashboardApi = {
  summary: () => api.get("/dashboard"),
  analytics: (year) => api.get("/dashboard/analytics", { params: { year } }),
};

export const budgetApi = {
  get: (month, year) => api.get("/budgets", { params: { month, year } }),
  save: (data) => api.put("/budgets", data),
  create: (data) => api.post("/budgets", data),
  update: (id, data) => api.put(`/budgets/${id}`, data),
  remove: (id) => api.delete(`/budgets/${id}`),
  history: () => api.get("/budgets/history"),
};

export const authApi = {
  login: (data) => api.post("/auth/login", data),
  register: (data) => api.post("/auth/register", data),
  current: () => api.get("/auth/me"),
};

export const schemesApi = {
  list: (params) => api.get("/schemes", { params }),
  saved: () => api.get("/schemes/saved"),
  save: (id) => api.post(`/schemes/${id}/save`),
  unsave: (id) => api.delete(`/schemes/${id}/save`),
  create: (data) => api.post("/schemes", data),
  update: (id, data) => api.put(`/schemes/${id}`, data),
  remove: (id) => api.delete(`/schemes/${id}`),
};

export const goalsApi = {
  list: () => api.get("/goals"),
  get: (id) => api.get(`/goals/${id}`),
  create: (data) => api.post("/goals", data),
  update: (id, data) => api.put(`/goals/${id}`, data),
  remove: (id) => api.delete(`/goals/${id}`),
  contribute: (id, data) => api.post(`/goals/${id}/contributions`, data),
};

export const reportsApi = {
  monthly: (month, year) => api.get("/reports", { params: { month, year } }),
};
