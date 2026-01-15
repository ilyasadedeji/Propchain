// client/src/services/api.ts
import axios, { AxiosError } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

// Define error response interface
interface ErrorResponse {
  message?: string;
  error?: string;
}

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 second timeout
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

// Handle token expiration and errors
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ErrorResponse>) => {
    const originalRequest = error.config as any;

    // Handle network errors
    if (!error.response) {
      console.error('Network error:', error.message);
      return Promise.reject(new Error('Network error. Please check your connection.'));
    }

    // Handle 401 unauthorized - attempt token refresh
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) {
          throw new Error('No refresh token');
        }

        const response = await axios.post(`${API_URL}/auth/refresh-token`, {
          refreshToken,
        });

        const { accessToken } = response.data.data;
        localStorage.setItem('accessToken', accessToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (err) {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
        return Promise.reject(err);
      }
    }

    // Handle other errors
    const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
    return Promise.reject(new Error(errorMessage));
  }
);

// Auth API
export const authAPI = {
  register: (data: any) => api.post('/auth/register', data),
  login: (data: any) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data: any) => api.put('/auth/profile', data),
  changePassword: (data: any) => api.put('/auth/change-password', data),
};

// Properties API
export const propertiesAPI = {
  getAll: (params?: any) => api.get('/properties', { params }),
  getMyProperties: () => api.get('/properties/my-properties'),
  getById: (id: string) => api.get(`/properties/${id}`),
  create: (data: any) => api.post('/properties', data),
  update: (id: string, data: any) => api.put(`/properties/${id}`, data),
  delete: (id: string) => api.delete(`/properties/${id}`),
  updateStatus: (id: string, status: string) => 
    api.patch(`/properties/${id}/status`, { status }),
  search: (query: string) => api.get('/properties/search', { params: { q: query } }),
  getStats: () => api.get('/properties/stats'),
};

// Tenants API
export const tenantsAPI = {
  getAll: (params?: any) => api.get('/tenants', { params }),
  getById: (id: string) => api.get(`/tenants/${id}`),
  getByProperty: (propertyId: string) => api.get(`/tenants/property/${propertyId}`),
  create: (data: any) => api.post('/tenants', data),
  update: (id: string, data: any) => api.put(`/tenants/${id}`, data),
  delete: (id: string) => api.delete(`/tenants/${id}`),
  updateBackgroundCheck: (id: string, status: string) =>
    api.patch(`/tenants/${id}/background-check`, { status }),
  assignToProperty: (id: string, property_id: string) =>
    api.patch(`/tenants/${id}/assign-property`, { property_id }),
  removeFromProperty: (id: string) => api.patch(`/tenants/${id}/remove-property`),
  search: (query: string) => api.get('/tenants/search', { params: { q: query } }),
};

// Leases API
export const leasesAPI = {
  getAll: (params?: any) => api.get('/leases', { params }),
  getById: (id: string) => api.get(`/leases/${id}`),
  getByProperty: (propertyId: string) => api.get(`/leases/property/${propertyId}`),
  getByTenant: (tenantId: string) => api.get(`/leases/tenant/${tenantId}`),
  getActive: () => api.get('/leases/active'),
  getExpiring: (days?: number) => api.get('/leases/expiring', { params: { days } }),
  getStats: () => api.get('/leases/stats'),
  create: (data: any) => api.post('/leases', data),
  update: (id: string, data: any) => api.put(`/leases/${id}`, data),
  delete: (id: string) => api.delete(`/leases/${id}`),
  sign: (id: string) => api.patch(`/leases/${id}/sign`),
  terminate: (id: string) => api.patch(`/leases/${id}/terminate`),
};

export default api;