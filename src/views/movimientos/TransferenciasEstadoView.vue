<script setup>
import ConfirmarAccion from '@/components/ui/ConfirmarAccion.vue'
import Icono from '@/components/ui/IconoElectroStock.vue'

import { computed, onMounted, reactive, ref, watch } from 'vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import { catalogoService } from '@/services/catalogo.service'
import { transferenciasService } from '@/services/transferencias.service'

const confirmar = ref(null)
const transfers = ref([])
const meta = ref(null)
const loading = ref(false)
const error = ref('')
const notice = ref('')

const branches = ref([])
const products = ref([])
const locations = ref([])

const filters = reactive({
  logistic_status: '',
  status: '',
  search: '',
  page: 1,
})

// Modal nueva solicitud de transferencia
let itemUid = 0
const newLine = () => {
  itemUid += 1
  return {
    _uid: itemUid,
    product_id: '',
    source_location_id: '',
    target_location_id: '',
    quantity: 1,
  }
}

const createOpen = ref(false)
const creating = ref(false)
const createError = ref('')
const createForm = reactive({
  source_branch_id: '',
  target_branch_id: '',
  reference_code: '',
  notes: '',
  items: [newLine()],
})

const sourceLocations = computed(() =>
  locations.value.filter((l) => String(l.branch_id) === String(createForm.source_branch_id)),
)
const targetLocations = computed(() =>
  locations.value.filter((l) => String(l.branch_id) === String(createForm.target_branch_id)),
)

watch(
  () => createForm.source_branch_id,
  () => {
    for (const line of createForm.items) line.source_location_id = ''
  },
)
watch(
  () => createForm.target_branch_id,
  () => {
    for (const line of createForm.items) line.target_location_id = ''
  },
)

// Modal detalle / recepción
const detailOpen = ref(false)
const activeTransfer = ref(null)
const receiveOpen = ref(false)
const receiving = ref(false)
const receiveError = ref('')
const receiveNotes = ref('')
const receiveItems = ref([])
const actionBusyId = ref(null)

const unwrap = (res) => res?.data ?? []

function locationLabel(l) {
  const pos = `Est. ${l.shelf} · Niv. ${l.level} · Cas. ${l.bin}`
  return l.code ? `${l.code} · ${pos}` : pos
}

function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return Number.isNaN(d.getTime())
    ? String(iso)
    : d.toLocaleString('es-PE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
}

function badgeClass(transfer) {
  if (transfer.status === 'Cancelada' || transfer.status === 'Rechazada') return 'st-cancelada'
  if (transfer.status === 'Pendiente') return 'st-pendiente'
  if (transfer.logistic_status === 'En Transito') return 'st-transito'
  if (transfer.logistic_status === 'Recibida Parcial') return 'st-parcial'
  return 'st-recibida'
}

async function loadCatalogs() {
  try {
    const [bRes, pRes, lRes] = await Promise.all([
      catalogoService.list('branches', { is_active: 1 }),
      catalogoService.list('products', { per_page: 100, is_active: 1 }),
      catalogoService.list('locations', { is_active: 1 }),
    ])
    branches.value = unwrap(bRes)
    products.value = unwrap(pRes)
    locations.value = unwrap(lRes)
  } catch (e) {
    error.value = 'No se pudieron cargar los catálogos: ' + e.message
  }
}

async function fetchTransfers(page = filters.page) {
  loading.value = true
  error.value = ''
  try {
    const res = await transferenciasService.list({
      logistic_status: filters.logistic_status,
      status: filters.status,
      search: filters.search.trim(),
      page,
      per_page: 15,
    })
    transfers.value = res?.data ?? []
    meta.value = res?.meta ?? null
    filters.page = res?.meta?.current_page ?? 1
  } catch (e) {
    error.value = e.message || 'No se pudieron cargar las transferencias.'
  } finally {
    loading.value = false
  }
}

function openCreateModal() {
  createError.value = ''
  createForm.source_branch_id = ''
  createForm.target_branch_id = ''
  createForm.reference_code = ''
  createForm.notes = ''
  createForm.items = [newLine()]
  createOpen.value = true
}

function addLine() {
  createForm.items.push(newLine())
}

function removeLine(idx) {
  if (createForm.items.length > 1) createForm.items.splice(idx, 1)
}

async function submitCreate() {
  createError.value = ''
  if (String(createForm.source_branch_id) === String(createForm.target_branch_id)) {
    createError.value = 'La sucursal de origen y destino deben ser diferentes.'
    return
  }

  creating.value = true
  try {
    await transferenciasService.create({
      source_branch_id: Number(createForm.source_branch_id),
      target_branch_id: Number(createForm.target_branch_id),
      reference_code: createForm.reference_code.trim() || undefined,
      notes: createForm.notes.trim() || undefined,
      items: createForm.items.map((l) => ({
        product_id: Number(l.product_id),
        source_location_id: Number(l.source_location_id),
        target_location_id: Number(l.target_location_id),
        quantity: Number(l.quantity),
      })),
    })
    createOpen.value = false
    notice.value = 'Solicitud de transferencia creada en estado Pendiente.'
    await fetchTransfers(1)
  } catch (e) {
    createError.value = e.data?.message || e.message
    if (e.data?.errors) {
      createError.value += ': ' + Object.values(e.data.errors).flat().join('; ')
    }
  } finally {
    creating.value = false
  }
}

async function openDetail(row) {
  error.value = ''
  try {
    const res = await transferenciasService.get(row.id)
    activeTransfer.value = res?.data ?? res
    detailOpen.value = true
  } catch (e) {
    error.value = e.message
  }
}

async function dispatchTransfer(row) {
  if (
    !(await confirmar.value.ask(
      'Despachar transferencia',
      `¿Despachar la transferencia ${row.reference_code}? Se descontará el stock en ${row.source_branch?.name || 'origen'}.`,
      'Despachar',
    ))
  ) {
    return
  }
  actionBusyId.value = row.id
  error.value = ''
  notice.value = ''
  try {
    await transferenciasService.dispatch(row.id)
    notice.value = `Transferencia ${row.reference_code} despachada (En tránsito).`
    await fetchTransfers(filters.page)
  } catch (e) {
    error.value = e.data?.message || e.message
  } finally {
    actionBusyId.value = null
  }
}

async function cancelTransfer(row) {
  if (
    !(await confirmar.value.ask(
      'Cancelar transferencia',
      `¿Cancelar la solicitud ${row.reference_code}?`,
      'Cancelar solicitud',
      true,
    ))
  )
    return
  actionBusyId.value = row.id
  error.value = ''
  notice.value = ''
  try {
    await transferenciasService.cancel(row.id, 'Cancelada desde módulo de almacén')
    notice.value = `Transferencia ${row.reference_code} cancelada.`
    await fetchTransfers(filters.page)
  } catch (e) {
    error.value = e.data?.message || e.message
  } finally {
    actionBusyId.value = null
  }
}

async function openReceiveModal(row) {
  receiveError.value = ''
  receiveNotes.value = ''
  try {
    const res = await transferenciasService.get(row.id)
    const full = res?.data ?? res
    activeTransfer.value = full
    receiveItems.value = (full.items ?? []).map((item) => ({
      detail_id: item.id,
      sku: item.sku,
      product_name: item.product_name,
      sent_quantity: item.sent_quantity,
      received_quantity: item.sent_quantity,
      difference_reason: '',
    }))
    receiveOpen.value = true
  } catch (e) {
    error.value = e.message
  }
}

async function submitReceive() {
  if (!activeTransfer.value) return
  receiving.value = true
  receiveError.value = ''
  notice.value = ''
  try {
    const res = await transferenciasService.receive(activeTransfer.value.id, {
      notes: receiveNotes.value.trim() || undefined,
      items: receiveItems.value.map((i) => ({
        detail_id: i.detail_id,
        received_quantity: Number(i.received_quantity),
        difference_reason: i.difference_reason.trim() || undefined,
      })),
    })
    const updated = res?.data ?? res
    receiveOpen.value = false
    notice.value = `Recepción confirmada (${updated.workflow_label}) para ${updated.reference_code}.`
    await fetchTransfers(filters.page)
  } catch (e) {
    receiveError.value = e.data?.message || e.message
    if (e.data?.errors) {
      receiveError.value += ': ' + Object.values(e.data.errors).flat().join('; ')
    }
  } finally {
    receiving.value = false
  }
}

onMounted(async () => {
  await Promise.all([loadCatalogs(), fetchTransfers(1)])
})
</script>

<template>
  <section class="page">
    <ConfirmarAccion ref="confirmar" />
    <header class="top">
      <div>
        <h2>Transferencias</h2>
        <p>Sigue cada traslado desde la solicitud hasta la recepción en destino.</p>
      </div>
      <BaseButton @click="openCreateModal"><Icono name="plus" /> Nueva solicitud</BaseButton>
    </header>

    <form class="filters-bar" @submit.prevent="fetchTransfers(1)">
      <input
        v-model="filters.search"
        type="search"
        placeholder="Buscar por código de transferencia..."
        aria-label="Buscar transferencia"
      />
      <select v-model="filters.logistic_status" @change="fetchTransfers(1)">
        <option value="">Todos los estados logísticos</option>
        <option value="Sin Despachar">Sin Despachar (Pendiente)</option>
        <option value="En Transito">En tránsito</option>
        <option value="Recibida Completa">Recibida completa</option>
        <option value="Recibida Parcial">Recibida parcial</option>
      </select>
      <select v-model="filters.status" @change="fetchTransfers(1)">
        <option value="">Todos los estados admin.</option>
        <option value="Pendiente">Pendiente</option>
        <option value="Aprobada">Aprobada</option>
        <option value="Cancelada">Cancelada</option>
      </select>
      <button type="submit" class="btn-secondary" :disabled="loading">
        {{ loading ? 'Cargando...' : 'Actualizar' }}
      </button>
    </form>

    <p v-if="error" class="alert-error" role="alert">{{ error }}</p>
    <p v-if="notice" class="alert-success" role="status">{{ notice }}</p>

    <div class="panel">
      <div class="table-scroll">
        <table class="stack-table">
          <thead>
            <tr>
              <th>Código</th>
              <th>Estado</th>
              <th>Origen → Destino</th>
              <th>Ítems</th>
              <th>Solicitud</th>
              <th>Despacho</th>
              <th>Recepción</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in transfers" :key="row.id">
              <td data-label="Código">
                <strong>{{ row.reference_code }}</strong>
              </td>
              <td data-label="Estado">
                <span class="badge" :class="badgeClass(row)">{{ row.workflow_label }}</span>
              </td>
              <td data-label="Recorrido">
                {{ row.source_branch?.name || '—' }} &rarr; {{ row.target_branch?.name || '—' }}
              </td>
              <td data-label="Ítems">{{ row.items_count ?? row.items?.length ?? 0 }}</td>
              <td data-label="Solicitud">{{ formatDate(row.requested_at) }}</td>
              <td data-label="Despacho">{{ formatDate(row.dispatched_at) }}</td>
              <td data-label="Recepción">{{ formatDate(row.received_at) }}</td>
              <td data-label="Acciones" class="actions-cell">
                <button type="button" class="btn-sm" @click="openDetail(row)">Detalle</button>
                <button
                  v-if="row.status === 'Pendiente'"
                  type="button"
                  class="btn-sm btn-primary-sm"
                  :disabled="actionBusyId === row.id"
                  @click="dispatchTransfer(row)"
                >
                  Despachar
                </button>
                <button
                  v-if="row.status === 'Pendiente'"
                  type="button"
                  class="btn-sm btn-danger-sm"
                  :disabled="actionBusyId === row.id"
                  @click="cancelTransfer(row)"
                >
                  Cancelar
                </button>
                <button
                  v-if="row.logistic_status === 'En Transito'"
                  type="button"
                  class="btn-sm btn-success-sm"
                  :disabled="actionBusyId === row.id"
                  @click="openReceiveModal(row)"
                >
                  Confirmar recepción
                </button>
              </td>
            </tr>
            <tr v-if="!transfers.length">
              <td colspan="8" class="empty">
                No existen transferencias registradas con estos filtros.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="meta && meta.last_page > 1" class="pager">
        <button
          type="button"
          class="btn-secondary"
          :disabled="loading || meta.current_page <= 1"
          @click="fetchTransfers(meta.current_page - 1)"
        >
          &larr; Anterior
        </button>
        <span
          >Página {{ meta.current_page }} de {{ meta.last_page }} ({{ meta.total }} registros)</span
        >
        <button
          type="button"
          class="btn-secondary"
          :disabled="loading || meta.current_page >= meta.last_page"
          @click="fetchTransfers(meta.current_page + 1)"
        >
          Siguiente &rarr;
        </button>
      </div>
    </div>

    <!-- Modal Nueva Solicitud -->
    <BaseModal
      :open="createOpen"
      title="Nueva solicitud de transferencia"
      @close="createOpen = false"
    >
      <form class="form-grid" @submit.prevent="submitCreate">
        <div class="row-2">
          <label>
            Sucursal origen
            <select v-model="createForm.source_branch_id" required>
              <option value="">Seleccionar origen</option>
              <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
            </select>
          </label>
          <label>
            Sucursal destino
            <select v-model="createForm.target_branch_id" required>
              <option value="">Seleccionar destino</option>
              <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
            </select>
          </label>
        </div>

        <div class="row-2">
          <label>
            Código de referencia (opcional)
            <input
              v-model="createForm.reference_code"
              type="text"
              maxlength="50"
              placeholder="Autogenerado si se omite"
            />
          </label>
          <label>
            Observaciones
            <input
              v-model="createForm.notes"
              type="text"
              maxlength="500"
              placeholder="Motivo del traslado..."
            />
          </label>
        </div>

        <div class="items-box">
          <div class="items-head">
            <strong>Ítems a solicitar</strong>
            <button type="button" class="btn-sm" @click="addLine">+ Agregar ítem</button>
          </div>
          <div v-for="(line, idx) in createForm.items" :key="line._uid" class="item-row">
            <select v-model="line.product_id" required aria-label="Producto">
              <option value="">Producto...</option>
              <option v-for="p in products" :key="p.id" :value="p.id">
                {{ p.sku }} — {{ p.name }}
              </option>
            </select>
            <select v-model="line.source_location_id" required aria-label="Ubicación origen">
              <option value="">Ubic. origen...</option>
              <option v-for="l in sourceLocations" :key="l.id" :value="l.id">
                {{ locationLabel(l) }}
              </option>
            </select>
            <select v-model="line.target_location_id" required aria-label="Ubicación destino">
              <option value="">Ubic. destino...</option>
              <option v-for="l in targetLocations" :key="l.id" :value="l.id">
                {{ locationLabel(l) }}
              </option>
            </select>
            <input
              v-model.number="line.quantity"
              type="number"
              min="1"
              required
              aria-label="Cantidad"
            />
            <button
              v-if="createForm.items.length > 1"
              type="button"
              class="btn-sm btn-danger-sm"
              aria-label="Quitar producto"
              @click="removeLine(idx)"
            >
              ✕
            </button>
          </div>
        </div>

        <p v-if="createError" class="alert-error" role="alert">{{ createError }}</p>

        <div class="modal-actions">
          <BaseButton variant="secondary" :disabled="creating" @click="createOpen = false">
            Cancelar
          </BaseButton>
          <BaseButton type="submit" :busy="creating">
            {{ creating ? 'Registrando...' : 'Crear solicitud' }}
          </BaseButton>
        </div>
      </form>
    </BaseModal>

    <!-- Modal Detalle -->
    <BaseModal :open="detailOpen" title="Detalle de transferencia" @close="detailOpen = false">
      <div v-if="activeTransfer" class="detail-body">
        <p>
          <strong>Código:</strong> {{ activeTransfer.reference_code }} · <strong>Estado:</strong>
          {{ activeTransfer.workflow_label }}
        </p>
        <p>
          <strong>Ruta:</strong> {{ activeTransfer.source_branch?.name }} &rarr;
          {{ activeTransfer.target_branch?.name }}
        </p>
        <p class="actors">
          Solicita: {{ activeTransfer.requester?.name || '—' }} · Despacha:
          {{ activeTransfer.approver?.name || '—' }} · Recibe:
          {{ activeTransfer.receiver?.name || '—' }}
        </p>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Origen</th>
                <th>Destino</th>
                <th>Sol.</th>
                <th>Env.</th>
                <th>Rec.</th>
                <th>Dif.</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="it in activeTransfer.items" :key="it.id">
                <td>{{ it.sku }} — {{ it.product_name }}</td>
                <td>{{ it.source_location_label || '—' }}</td>
                <td>{{ it.target_location_label || '—' }}</td>
                <td>{{ it.requested_quantity }}</td>
                <td>{{ it.sent_quantity }}</td>
                <td>{{ it.received_quantity }}</td>
                <td>{{ it.difference_quantity }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </BaseModal>

    <!-- Modal Confirmar Recepción -->
    <BaseModal
      :open="receiveOpen"
      title="Confirmar recepción en destino"
      @close="receiveOpen = false"
    >
      <form v-if="activeTransfer" class="form-grid" @submit.prevent="submitReceive">
        <p class="receive-sub">
          Transferencia <strong>{{ activeTransfer.reference_code }}</strong> hacia
          <strong>{{ activeTransfer.target_branch?.name }}</strong
          >.
        </p>

        <div v-for="it in receiveItems" :key="it.detail_id" class="receive-item">
          <strong>{{ it.sku }} — {{ it.product_name }}</strong>
          <div class="row-3">
            <span
              >Enviado: <strong>{{ it.sent_quantity }}</strong></span
            >
            <label>
              Recibido
              <input
                v-model.number="it.received_quantity"
                type="number"
                min="0"
                :max="it.sent_quantity"
                required
              />
            </label>
            <label>
              Motivo diferencia (si es parcial)
              <input v-model="it.difference_reason" type="text" placeholder="Opcional" />
            </label>
          </div>
        </div>

        <label>
          Notas de recepción (opcional)
          <input
            v-model="receiveNotes"
            type="text"
            maxlength="500"
            placeholder="Observaciones..."
          />
        </label>

        <p v-if="receiveError" class="alert-error" role="alert">{{ receiveError }}</p>

        <div class="modal-actions">
          <BaseButton variant="secondary" :disabled="receiving" @click="receiveOpen = false">
            Cancelar
          </BaseButton>
          <BaseButton type="submit" :busy="receiving">
            {{ receiving ? 'Confirmando...' : 'Confirmar ingreso en destino' }}
          </BaseButton>
        </div>
      </form>
    </BaseModal>
  </section>
</template>

<style scoped>
.page {
  display: grid;
  gap: 16px;
}
.top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
}
.top h2 {
  margin: 0;
  color: #14243a;
}
.top p {
  margin: 6px 0 0;
  color: #64748b;
  max-width: 720px;
}
.filters-bar {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 12px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.filters-bar input,
.filters-bar select {
  padding: 9px 11px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font: inherit;
  font-size: 13.5px;
}
.filters-bar input {
  flex: 1 1 220px;
}
.panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px;
}
.table-scroll {
  overflow-x: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  white-space: nowrap;
}
th,
td {
  text-align: left;
  border-bottom: 1px solid #e2e8f0;
  padding: 10px 12px;
  font-size: 13.5px;
}
th {
  background: #f1f5f9;
  color: #334155;
}
.empty {
  text-align: center;
  color: #64748b;
  padding: 24px;
}
.badge {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}
.st-pendiente {
  background: #fef3c7;
  color: #92400e;
}
.st-transito {
  background: #dbeafe;
  color: #1d4ed8;
}
.st-recibida {
  background: #d1fae5;
  color: #065f46;
}
.st-parcial {
  background: #ffedd5;
  color: #9a3412;
}
.st-cancelada {
  background: #f1f5f9;
  color: #475569;
}
.actions-cell {
  display: flex;
  gap: 6px;
}
.btn-sm {
  padding: 5px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #fff;
  cursor: pointer;
  font-size: 12.5px;
}
.btn-primary-sm {
  background: #1d4ed8;
  color: #fff;
  border-color: #1d4ed8;
}
.btn-success-sm {
  background: #047857;
  color: #fff;
  border-color: #047857;
}
.btn-danger-sm {
  color: #b91c1c;
  border-color: #fecaca;
}
.btn-secondary {
  padding: 8px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
}
.pager {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 12px;
  font-size: 13px;
  color: #475569;
}
.form-grid {
  display: grid;
  gap: 12px;
}
.form-grid label {
  display: grid;
  gap: 5px;
  font-size: 13px;
  font-weight: 600;
  color: #334155;
}
.form-grid input,
.form-grid select {
  padding: 8px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font: inherit;
  width: 100%;
}
.row-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.items-box {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px;
  display: grid;
  gap: 10px;
}
.items-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.item-row {
  display: grid;
  grid-template-columns: 1.4fr 1fr 1fr 78px auto;
  gap: 8px;
  align-items: center;
}
.detail-body {
  display: grid;
  gap: 10px;
}
.detail-body p,
.receive-sub {
  margin: 0;
  font-size: 13.5px;
}
.actors {
  color: #475569;
}
.receive-item {
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 10px;
  display: grid;
  gap: 8px;
}
.row-3 {
  display: grid;
  grid-template-columns: auto 100px 1fr;
  gap: 10px;
  align-items: end;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
.alert-error {
  margin: 0;
  padding: 10px 14px;
  background: #fef2f2;
  color: #b91c1c;
  border: 1px solid #fecaca;
  border-radius: 8px;
}
.alert-success {
  margin: 0;
  padding: 10px 14px;
  background: #ecfdf5;
  color: #047857;
  border: 1px solid #a7f3d0;
  border-radius: 8px;
}
@media (max-width: 720px) {
  .row-2,
  .row-3,
  .item-row {
    grid-template-columns: 1fr;
  }
}
</style>
