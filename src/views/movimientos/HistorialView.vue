<script setup>
import { ref, onMounted } from 'vue'
import { movimientosService } from '@/services/movimientos.service'
import { catalogoService } from '@/services/catalogo.service'
import BaseModal from '@/components/ui/BaseModal.vue'

const rows = ref([])
const branches = ref([])
const meta = ref({ current_page: 1, last_page: 1, per_page: 15, total: 0 })
const filters = ref({
  type: '',
  branch_id: '',
  date_from: '',
  date_to: '',
  per_page: 15,
})
const error = ref('')
const busy = ref(false)

const detailOpen = ref(false)
const detailLoading = ref(false)
const selectedMovement = ref(null)

function formatDateTime(raw) {
  if (!raw) return '—'
  const parsed = new Date(raw)
  if (Number.isNaN(parsed.getTime())) return String(raw)
  return parsed.toLocaleString('es-PE', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatLocation(loc) {
  if (!loc || (!loc.shelf && !loc.level && !loc.bin)) return '—'
  return `Est. ${loc.shelf ?? '-'} · Niv. ${loc.level ?? '-'} · Cas. ${loc.bin ?? '-'}`
}

function badgeClass(row) {
  const name = String(row.movement_type_name || row.type || '').toLowerCase()
  const factor = Number(row.factor ?? (row.type === 'exit' ? -1 : 1))
  if (name.includes('traslado') || row.type === 'transfer') {
    return factor < 0 ? 'badge-transfer-out' : 'badge-transfer-in'
  }
  return factor < 0 ? 'badge-exit' : 'badge-entry'
}

function signedQuantity(row) {
  const factor = Number(row.factor ?? (row.type === 'exit' ? -1 : 1))
  const qty = Number(row.quantity ?? 0)
  return factor < 0 ? `-${qty}` : `+${qty}`
}

async function loadBranches() {
  try {
    const res = await catalogoService.list('branches')
    branches.value = res?.data ?? []
  } catch {
    branches.value = []
  }
}

async function refresh(page = 1) {
  error.value = ''
  if (
    filters.value.date_from &&
    filters.value.date_to &&
    filters.value.date_from > filters.value.date_to
  ) {
    error.value = 'La fecha inicial no puede ser mayor que la fecha final.'
    return
  }

  busy.value = true
  try {
    const result = await movimientosService.list({
      ...filters.value,
      page,
    })
    rows.value = result?.data ?? []
    meta.value = {
      current_page: 1,
      last_page: 1,
      per_page: Number(filters.value.per_page || 15),
      total: rows.value.length,
      ...result?.meta,
    }
  } catch (e) {
    error.value = e.data?.message || e.message
  } finally {
    busy.value = false
  }
}

function resetFilters() {
  filters.value = {
    type: '',
    branch_id: '',
    date_from: '',
    date_to: '',
    per_page: 15,
  }
  refresh(1)
}

async function openDetail(row) {
  selectedMovement.value = row
  detailOpen.value = true
  detailLoading.value = true
  try {
    const res = await movimientosService.get(row.id)
    if (res?.data) {
      selectedMovement.value = res.data
    }
  } catch {
    // Se conserva la fila cargada en tabla como respaldo
  } finally {
    detailLoading.value = false
  }
}

onMounted(() => {
  loadBranches()
  refresh(1)
})
</script>

<template>
  <section class="page">
    <div class="header-row">
      <div>
        <h2>Historial de movimientos</h2>
        <p class="subtitle">
          Registro auditable de entradas, salidas y traslados por sucursal y ubicación física.
        </p>
      </div>
      <button
        type="button"
        class="btn-secondary"
        :disabled="busy"
        @click="refresh(meta.current_page)"
      >
        {{ busy ? 'Cargando...' : 'Actualizar' }}
      </button>
    </div>

    <form class="filters-panel" @submit.prevent="refresh(1)">
      <label>
        Tipo de operación
        <select v-model="filters.type">
          <option value="">Todos los tipos</option>
          <option value="entry">Entradas</option>
          <option value="exit">Salidas</option>
          <option value="transfer">Traslados</option>
        </select>
      </label>

      <label>
        Sucursal
        <select v-model="filters.branch_id">
          <option value="">Todas las sucursales</option>
          <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
        </select>
      </label>

      <label>
        Desde
        <input v-model="filters.date_from" type="date" />
      </label>

      <label>
        Hasta
        <input v-model="filters.date_to" type="date" />
      </label>

      <label>
        Por página
        <select v-model.number="filters.per_page" @change="refresh(1)">
          <option :value="15">15</option>
          <option :value="30">30</option>
          <option :value="50">50</option>
        </select>
      </label>

      <div class="filter-actions">
        <button type="submit" class="btn-primary" :disabled="busy">Filtrar</button>
        <button type="button" class="btn-secondary" :disabled="busy" @click="resetFilters">
          Limpiar
        </button>
      </div>
    </form>

    <p v-if="error" class="error" role="alert">{{ error }}</p>

    <div class="panel">
      <div class="table-scroll">
        <table class="stack-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Fecha y hora</th>
              <th>Tipo</th>
              <th>Componente electrónico</th>
              <th>Sucursal</th>
              <th>Ubicación</th>
              <th class="text-right">Variación</th>
              <th class="text-right">Saldo (Prev. &rarr; Act.)</th>
              <th>Responsable</th>
              <th class="text-right">Detalle</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="busy && !rows.length">
              <td colspan="10" class="empty">Consultando movimientos registrados...</td>
            </tr>
            <tr v-else-if="!rows.length">
              <td colspan="10" class="empty">
                No se encontraron movimientos con los criterios seleccionados.
              </td>
            </tr>
            <tr v-for="row in rows" v-else :key="row.id">
              <td data-label="ID" class="mono">#{{ row.id }}</td>
              <td data-label="Fecha">{{ formatDateTime(row.created_at) }}</td>
              <td data-label="Tipo">
                <span class="badge" :class="badgeClass(row)">
                  {{ row.movement_type_name || row.type }}
                </span>
              </td>
              <td data-label="Producto">
                <div class="product-cell">
                  <strong>{{ row.product?.name || row.nombre || '—' }}</strong>
                  <small class="mono">{{ row.product?.sku || row.codigo || '' }}</small>
                </div>
              </td>
              <td data-label="Sucursal">{{ row.branch?.name || '—' }}</td>
              <td data-label="Ubicación">{{ formatLocation(row.location) }}</td>
              <td data-label="Variación" class="text-right">
                <strong :class="Number(row.factor ?? 1) < 0 ? 'delta-neg' : 'delta-pos'">
                  {{ signedQuantity(row) }}
                </strong>
              </td>
              <td data-label="Saldo" class="text-right">
                {{ row.previous_stock }} &rarr; <strong>{{ row.new_stock }}</strong>
              </td>
              <td data-label="Responsable">{{ row.user?.name || '—' }}</td>
              <td data-label="Detalle" class="text-right">
                <button type="button" class="btn-detail" @click="openDetail(row)">Ver</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="meta.last_page > 1 || meta.total > 0" class="pager">
        <span class="pager-summary">
          Mostrando página <strong>{{ meta.current_page }}</strong> de
          <strong>{{ meta.last_page }}</strong> ({{ meta.total }} movimientos)
        </span>
        <div class="pager-buttons">
          <button
            type="button"
            class="btn-secondary"
            :disabled="busy || meta.current_page <= 1"
            @click="refresh(meta.current_page - 1)"
          >
            Anterior
          </button>
          <button
            type="button"
            class="btn-secondary"
            :disabled="busy || meta.current_page >= meta.last_page"
            @click="refresh(meta.current_page + 1)"
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>

    <BaseModal
      :open="detailOpen"
      :title="selectedMovement ? `Detalle del movimiento #${selectedMovement.id}` : 'Detalle'"
      @close="detailOpen = false"
    >
      <div v-if="detailLoading" class="empty">Cargando detalle...</div>
      <dl v-else-if="selectedMovement" class="detail-grid">
        <div>
          <dt>Tipo de operación</dt>
          <dd>{{ selectedMovement.movement_type_name || selectedMovement.type }}</dd>
        </div>
        <div>
          <dt>Fecha y hora</dt>
          <dd>{{ formatDateTime(selectedMovement.created_at) }}</dd>
        </div>
        <div>
          <dt>Componente</dt>
          <dd>
            {{ selectedMovement.product?.name || selectedMovement.nombre }} ({{
              selectedMovement.product?.sku || selectedMovement.codigo
            }})
          </dd>
        </div>
        <div>
          <dt>Sucursal y ubicación</dt>
          <dd>
            {{ selectedMovement.branch?.name || '—' }} ·
            {{ formatLocation(selectedMovement.location) }}
          </dd>
        </div>
        <div>
          <dt>Variación y saldos</dt>
          <dd>
            {{ signedQuantity(selectedMovement) }} uds. (Saldo anterior:
            {{ selectedMovement.previous_stock }} &rarr; Saldo resultante:
            {{ selectedMovement.new_stock }})
          </dd>
        </div>
        <div>
          <dt>Usuario responsable</dt>
          <dd>
            {{ selectedMovement.user?.name || '—' }}
            <span v-if="selectedMovement.user?.email">({{ selectedMovement.user.email }})</span>
          </dd>
        </div>
        <div class="full-span">
          <dt>Observaciones / Motivo</dt>
          <dd>{{ selectedMovement.notes || 'Sin observaciones registradas.' }}</dd>
        </div>
      </dl>
    </BaseModal>
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: 16px;
}
.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}
h2 {
  margin: 0;
  color: #14243a;
}
.subtitle {
  margin: 6px 0 0;
  color: #64748b;
  font-size: 14px;
}
.filters-panel {
  background: #fff;
  padding: 16px 20px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
  align-items: end;
}
.filters-panel label {
  display: grid;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #334155;
}
.filters-panel select,
.filters-panel input {
  width: 100%;
  padding: 9px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font: inherit;
  font-size: 13.5px;
}
.filter-actions {
  display: flex;
  gap: 8px;
}
.panel {
  background: #fff;
  padding: 18px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
}
.table-scroll {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13.5px;
  white-space: nowrap;
}
th,
td {
  text-align: left;
  border-bottom: 1px solid #e2e8f0;
  padding: 11px 12px;
  vertical-align: middle;
}
th {
  background: #f8fafc;
  color: #475569;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.text-right {
  text-align: right;
}
.mono {
  font-family: monospace;
  color: #475569;
}
.product-cell {
  display: grid;
  gap: 2px;
}
.badge {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
}
.badge-entry {
  background: #ecfdf5;
  color: #065f46;
  border: 1px solid #a7f3d0;
}
.badge-exit {
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fecaca;
}
.badge-transfer-in {
  background: #eff6ff;
  color: #1e40af;
  border: 1px solid #bfdbfe;
}
.badge-transfer-out {
  background: #fffbeb;
  color: #92400e;
  border: 1px solid #fde68a;
}
.delta-pos {
  color: #059669;
}
.delta-neg {
  color: #dc2626;
}
.btn-primary,
.btn-secondary,
.btn-detail {
  padding: 9px 14px;
  border-radius: 8px;
  font: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.btn-primary {
  background: #2563eb;
  color: #fff;
  border: 1px solid #2563eb;
}
.btn-secondary {
  background: #fff;
  color: #334155;
  border: 1px solid #cbd5e1;
}
.btn-detail {
  padding: 5px 10px;
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
}
button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.pager {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
  flex-wrap: wrap;
}
.pager-summary {
  font-size: 13px;
  color: #64748b;
}
.pager-buttons {
  display: flex;
  gap: 8px;
}
.empty {
  text-align: center;
  color: #64748b;
  padding: 24px;
}
.error {
  color: #b91c1c;
  margin: 0;
}
.detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
  margin: 0;
}
.detail-grid dt {
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  color: #64748b;
  margin-bottom: 4px;
}
.detail-grid dd {
  margin: 0;
  color: #0f172a;
  font-size: 14px;
}
.full-span {
  grid-column: 1 / -1;
}
</style>
