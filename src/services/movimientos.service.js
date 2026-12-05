import api from '@/services/api'

const query = (params = {}) => {
  const qs = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ).toString()
  return qs ? `?${qs}` : ''
}

export const movimientosService = {
  list: (params) => api.get(`/movements${query(params)}`),
  get: (id) => api.get(`/movements/${id}`),
  submit: (type, payload) => {
    if (!['entry', 'exit', 'transfer'].includes(type)) {
      throw new Error('Tipo de movimiento no válido')
    }
    return api.post(`/movements/${type}`, payload)
  },
}
