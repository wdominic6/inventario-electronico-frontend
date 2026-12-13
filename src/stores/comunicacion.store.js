import { defineStore } from 'pinia'
import { ref } from 'vue'
import { comunicacionService } from '@/services/comunicacion.service'

const emptySummary = () => ({
  open: 0,
  in_process: 0,
  resolved: 0,
  pending: 0,
  urgent_pending: 0,
})

export const useComunicacionStore = defineStore('comunicacion', () => {
  const items = ref([])
  const meta = ref(null)
  const summary = ref(emptySummary())
  const loading = ref(false)
  const error = ref('')

  async function refreshSummary() {
    try {
      const response = await comunicacionService.summary()
      summary.value = { ...emptySummary(), ...response?.data }
    } catch {
      // No interrumpir la navegación si falla el conteo secundario del sidebar
    }
  }

  async function fetchThreads(params = {}) {
    loading.value = true
    error.value = ''
    try {
      const response = await comunicacionService.list(params)
      items.value = response?.data ?? []
      meta.value = response?.meta ?? null
      await refreshSummary()
      return items.value
    } catch (e) {
      error.value = e.message || 'No se pudieron cargar los hilos de comunicación.'
      throw e
    } finally {
      loading.value = false
    }
  }

  function resetState() {
    items.value = []
    meta.value = null
    summary.value = emptySummary()
    loading.value = false
    error.value = ''
  }

  return {
    items,
    meta,
    summary,
    loading,
    error,
    refreshSummary,
    fetchThreads,
    resetState,
  }
})
