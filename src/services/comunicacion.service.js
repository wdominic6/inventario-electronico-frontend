import api from '@/services/api'

const query = (params = {}) => {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ).toString()
  return qs ? `?${qs}` : ''
}

export const comunicacionService = {
  list: (params) => api.get(`/communications${query(params)}`),
  summary: () => api.get('/communications/summary'),
  get: (id) => api.get(`/communications/${id}`),
  create: (payload) => api.post('/communications', payload),
  reply: (id, payload) => api.post(`/communications/${id}/replies`, payload),
  updateStatus: (id, status) => api.patch(`/communications/${id}/status`, { status }),
}
