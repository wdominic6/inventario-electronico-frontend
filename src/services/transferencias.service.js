import api from '@/services/api'

const query = (params = {}) => {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ).toString()
  return qs ? `?${qs}` : ''
}

export const transferenciasService = {
  list: (params) => api.get(`/transfers${query(params)}`),
  get: (id) => api.get(`/transfers/${id}`),
  create: (payload) => api.post('/transfers', payload),
  dispatch: (id, payload = {}) => api.post(`/transfers/${id}/dispatch`, payload),
  receive: (id, payload = {}) => api.post(`/transfers/${id}/receive`, payload),
  cancel: (id, reason = '') => api.post(`/transfers/${id}/cancel`, reason ? { reason } : {}),
}
