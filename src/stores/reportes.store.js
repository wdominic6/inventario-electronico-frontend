import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import reportesService from '@/services/reportes.service'

const DEFAULT_META = () => ({
  current_page: 1,
  last_page: 1,
  per_page: 15,
  total: 0,
})

const DEFAULT_SUMMARY = () => ({
  active_skus: 0,
  inventory_value: 0,
  low_stock_alerts: 0,
  movements_today: 0,
  movements_this_week: 0,
  operational_branches: 0,
  critical_stockout_alerts: 0,
  monitored_stock_pairs: 0,
  stock_health_rate: 100,
  value_by_branch: [],
  value_by_category: [],
})

export const useReportesStore = defineStore('reportes', () => {
  const summary = ref(DEFAULT_SUMMARY())

  const items = ref([])
  const meta = ref(DEFAULT_META())

  const alerts = ref([])
  const dashboardAlerts = ref([])
  const alertsMeta = ref(DEFAULT_META())
  const alertFilters = ref({
    branch_id: '',
    severity: '',
    page: 1,
    per_page: 15,
  })

  const rotationItems = ref([])
  const rotationAbcSummary = ref(null)
  const dashboardRotationRaw = ref([])
  const rotationMeta = ref(DEFAULT_META())
  const rotationFilters = ref({
    branch_id: '',
    date_from: '',
    date_to: '',
    criterion: 'value',
    page: 1,
    per_page: 20,
  })

  const kardexItems = ref([])
  const kardexMeta = ref(DEFAULT_META())
  const kardexProduct = ref(null)
  const kardexFilters = ref({
    product_id: '',
    branch_id: '',
    date_from: '',
    date_to: '',
    page: 1,
    per_page: 20,
  })

  const branches = ref([])
  const productsCatalog = ref([])

  const loading = ref(false)
  const loadingSummary = ref(false)
  const loadingAlerts = ref(false)
  const loadingRotation = ref(false)
  const loadingKardex = ref(false)

  const error = ref(null)
  const validationErrors = ref({})
  const lastUpdatedAt = ref(null)

  const criticalAlertsCount = computed(
    () => alerts.value.filter((item) => item.severity === 'critical').length,
  )

  const warningAlertsCount = computed(
    () => alerts.value.filter((item) => item.severity === 'warning').length,
  )

  function computeAbcRows(list, pageOffset = 0, criterion = 'value') {
    const useValue = criterion === 'value'
    const metricOf = (row) =>
      useValue ? Number(row.total_value ?? row.quantity_moved ?? 0) : Number(row.quantity_moved || 0)
    const maxMetric = list.reduce((max, row) => Math.max(max, metricOf(row)), 1)
    const totalMetric = list.reduce((sum, row) => sum + metricOf(row), 0)

    let cumulative = 0

    return list.map((row, index) => {
      const qty = Number(row.quantity_moved || 0)
      const totalValue = Number(row.total_value ?? 0)
      const metric = metricOf(row)
      const fallbackShare = totalMetric > 0 ? (metric / totalMetric) * 100 : 0
      cumulative += fallbackShare

      let fallbackClass = 'C'
      if (metric > 0 && totalMetric > 0) {
        if (cumulative - fallbackShare < 80) {
          fallbackClass = 'A'
        } else if (cumulative - fallbackShare < 95) {
          fallbackClass = 'B'
        }
      }

      const resolvedClass = row.abc_class || fallbackClass

      return {
        ...row,
        rank: Number(row.rank || pageOffset + index + 1),
        unit_cost: Number(row.unit_cost ?? 0),
        total_value: totalValue,
        quantity_moved: qty,
        movement_count: Number(row.movement_count || 0),
        share_percent: Number(row.share_percent ?? fallbackShare.toFixed(1)),
        cumulative_percent: Number(row.cumulative_percent ?? Math.min(cumulative, 100).toFixed(1)),
        bar_width_percent: metric > 0 ? Math.max(Math.round((metric / maxMetric) * 100), 4) : 0,
        abc_class: resolvedClass,
        control_policy:
          row.control_policy ||
          (resolvedClass === 'A'
            ? 'Control estricto y revisión continua'
            : resolvedClass === 'B'
              ? 'Control moderado y revisión periódica'
              : 'Control simplificado y reposición por lotes'),
      }
    })
  }

  /**
   * Clasificación ABC calculada globalmente en el servidor (Modelo ABC de Pareto).
   */
  const rotationWithAbc = computed(() => {
    const offset =
      (Math.max(1, Number(rotationMeta.value.current_page || 1)) - 1) *
      Number(rotationMeta.value.per_page || 20)
    return computeAbcRows(rotationItems.value, offset, rotationFilters.value.criterion)
  })

  const dashboardRotationWithAbc = computed(() =>
    computeAbcRows(dashboardRotationRaw.value, 0, 'value').slice(0, 5),
  )

  async function loadCatalogs(force = false) {
    if (!force && branches.value.length > 0 && productsCatalog.value.length > 0) {
      return
    }
    try {
      const [branchesRes, productsRes] = await Promise.all([
        reportesService.getBranches({ is_active: true }).catch(() => ({ data: [] })),
        reportesService.getProducts({ per_page: 100, is_active: true }).catch(() => ({ data: [] })),
      ])
      branches.value = Array.isArray(branchesRes?.data) ? branchesRes.data : []
      productsCatalog.value = Array.isArray(productsRes?.data) ? productsRes.data : []
    } catch {
      // Catálogos auxiliares opcionales para selectores
    }
  }

  async function fetchDashboardSummary() {
    loadingSummary.value = true
    loading.value = true
    error.value = null

    try {
      const response = await reportesService.getDashboardSummary()
      summary.value = {
        ...DEFAULT_SUMMARY(),
        ...response?.data,
      }
      lastUpdatedAt.value = new Date().toLocaleTimeString('es-PE')
      return summary.value
    } catch (err) {
      error.value = err?.message || 'No se pudo cargar el resumen ejecutivo del dashboard.'
      return null
    } finally {
      loadingSummary.value = false
      loading.value = false
    }
  }

  async function fetchLowStockAlerts(overrideFilters = {}) {
    alertFilters.value = {
      ...alertFilters.value,
      ...overrideFilters,
    }

    loadingAlerts.value = true
    loading.value = true
    error.value = null
    validationErrors.value = {}

    try {
      const response = await reportesService.getLowStockAlerts(alertFilters.value)
      alerts.value = Array.isArray(response?.data) ? response.data : []
      alertsMeta.value = {
        ...DEFAULT_META(),
        ...response?.meta,
      }
      items.value = alerts.value
      meta.value = alertsMeta.value
      lastUpdatedAt.value = new Date().toLocaleTimeString('es-PE')
    } catch (err) {
      error.value = err?.message || 'No se pudieron obtener las alertas de bajo stock.'
      validationErrors.value = err?.data?.errors || {}
    } finally {
      loadingAlerts.value = false
      loading.value = false
    }
  }

  async function fetchInventoryRotation(overrideFilters = {}) {
    rotationFilters.value = {
      ...rotationFilters.value,
      ...overrideFilters,
    }

    loadingRotation.value = true
    loading.value = true
    error.value = null
    validationErrors.value = {}

    try {
      const response = await reportesService.getInventoryRotation(rotationFilters.value)
      rotationItems.value = Array.isArray(response?.data) ? response.data : []
      rotationMeta.value = {
        ...DEFAULT_META(),
        ...response?.meta,
      }
      rotationAbcSummary.value = response?.meta?.abc_summary ?? null
      items.value = rotationItems.value
      meta.value = rotationMeta.value
      lastUpdatedAt.value = new Date().toLocaleTimeString('es-PE')
    } catch (err) {
      error.value = err?.message || 'No se pudo generar el reporte de rotación de inventario.'
      validationErrors.value = err?.data?.errors || {}
    } finally {
      loadingRotation.value = false
      loading.value = false
    }
  }

  async function fetchProductKardex(productId, overrideFilters = {}) {
    const resolvedProductId = productId || kardexFilters.value.product_id
    if (!resolvedProductId) {
      error.value = 'Seleccione un componente electrónico para consultar su Kardex.'
      return
    }

    kardexFilters.value = {
      ...kardexFilters.value,
      ...overrideFilters,
      product_id: resolvedProductId,
    }

    loadingKardex.value = true
    loading.value = true
    error.value = null
    validationErrors.value = {}

    try {
      const queryParams = {
        branch_id: kardexFilters.value.branch_id,
        date_from: kardexFilters.value.date_from,
        date_to: kardexFilters.value.date_to,
        page: kardexFilters.value.page,
        per_page: kardexFilters.value.per_page,
      }
      const [kardexRes, productRes] = await Promise.all([
        reportesService.getProductKardex(resolvedProductId, queryParams),
        reportesService.getProductById(resolvedProductId).catch(() => null),
      ])

      kardexItems.value = Array.isArray(kardexRes?.data) ? kardexRes.data : []
      kardexMeta.value = {
        ...DEFAULT_META(),
        ...kardexRes?.meta,
      }
      if (productRes?.data) {
        kardexProduct.value = productRes.data
      } else {
        kardexProduct.value =
          productsCatalog.value.find((prod) => Number(prod.id) === Number(resolvedProductId)) ||
          null
      }

      items.value = kardexItems.value
      meta.value = kardexMeta.value
      lastUpdatedAt.value = new Date().toLocaleTimeString('es-PE')
    } catch (err) {
      error.value = err?.message || 'No se pudo consultar el historial de Kardex del producto.'
      validationErrors.value = err?.data?.errors || {}
    } finally {
      loadingKardex.value = false
      loading.value = false
    }
  }

  async function fetchDashboardWidgets() {
    loadingSummary.value = true
    loadingAlerts.value = true
    loadingRotation.value = true
    error.value = null

    try {
      const [summaryRes, alertsRes, rotationRes] = await Promise.all([
        reportesService.getDashboardSummary(),
        reportesService.getLowStockAlerts({ per_page: 5, page: 1 }),
        reportesService.getInventoryRotation({ per_page: 100, page: 1 }),
      ])
      summary.value = {
        ...DEFAULT_SUMMARY(),
        ...summaryRes?.data,
      }
      dashboardAlerts.value = Array.isArray(alertsRes?.data) ? alertsRes.data.slice(0, 5) : []
      dashboardRotationRaw.value = Array.isArray(rotationRes?.data) ? rotationRes.data : []
      lastUpdatedAt.value = new Date().toLocaleTimeString('es-PE')
    } catch (err) {
      error.value = err?.message || 'No se pudo sincronizar el resumen ejecutivo del dashboard.'
    } finally {
      loadingSummary.value = false
      loadingAlerts.value = false
      loadingRotation.value = false
    }
  }

  function resetState() {
    summary.value = DEFAULT_SUMMARY()
    items.value = []
    meta.value = DEFAULT_META()
    alerts.value = []
    dashboardAlerts.value = []
    alertsMeta.value = DEFAULT_META()
    alertFilters.value = {
      branch_id: '',
      severity: '',
      page: 1,
      per_page: 15,
    }
    rotationItems.value = []
    rotationAbcSummary.value = null
    dashboardRotationRaw.value = []
    rotationMeta.value = DEFAULT_META()
    rotationFilters.value = {
      branch_id: '',
      date_from: '',
      date_to: '',
      criterion: 'value',
      page: 1,
      per_page: 20,
    }
    kardexItems.value = []
    kardexMeta.value = DEFAULT_META()
    kardexProduct.value = null
    kardexFilters.value = {
      product_id: '',
      branch_id: '',
      date_from: '',
      date_to: '',
      page: 1,
      per_page: 20,
    }
    branches.value = []
    productsCatalog.value = []
    loading.value = false
    loadingSummary.value = false
    loadingAlerts.value = false
    loadingRotation.value = false
    loadingKardex.value = false
    error.value = null
    validationErrors.value = {}
    lastUpdatedAt.value = null
  }

  return {
    summary,
    items,
    meta,
    alerts,
    dashboardAlerts,
    alertsMeta,
    alertFilters,
    rotationItems,
    rotationAbcSummary,
    rotationMeta,
    rotationFilters,
    rotationWithAbc,
    dashboardRotationWithAbc,
    kardexItems,
    kardexMeta,
    kardexProduct,
    kardexFilters,
    branches,
    productsCatalog,
    loading,
    loadingSummary,
    loadingAlerts,
    loadingRotation,
    loadingKardex,
    error,
    validationErrors,
    lastUpdatedAt,
    criticalAlertsCount,
    warningAlertsCount,
    loadCatalogs,
    fetchDashboardSummary,
    fetchDashboardWidgets,
    fetchLowStockAlerts,
    fetchInventoryRotation,
    fetchProductKardex,
    resetState,
  }
})

export default useReportesStore
