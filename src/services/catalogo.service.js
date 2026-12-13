import api from '@/services/api'

const endpoint = {
  products: '/products',
  categories: '/categories',
  branches: '/branches',
  locations: '/locations',
  suppliers: '/suppliers',
}

const query = (params = {}) => {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ).toString()
  return qs ? `?${qs}` : ''
}

export const catalogoService = {
  list: (kind, params) => api.get(`${endpoint[kind]}${query(params)}`),
  get: (kind, id) => api.get(`${endpoint[kind]}/${id}`),
  create: (kind, payload) => api.post(endpoint[kind], payload),
  update: (kind, id, payload) => api.put(`${endpoint[kind]}/${id}`, payload),
  remove: (kind, id) => api.delete(`${endpoint[kind]}/${id}`),
}
