<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BaseButton from '@/components/ui/BaseButton.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import { catalogoService } from '@/services/catalogo.service'
import { comunicacionService } from '@/services/comunicacion.service'
import { useComunicacionStore } from '@/stores/comunicacion.store'

const route = useRoute()
const router = useRouter()
const store = useComunicacionStore()

const CATEGORY_LABELS = {
  solicitud_stock: 'Solicitud de stock',
  consulta_venta: 'Consulta de venta',
  coordinacion_traslado: 'Coordinación de traslado',
  aviso_general: 'Aviso general',
}

const PRIORITY_LABELS = {
  normal: 'Normal',
  alta: 'Alta',
  urgente: 'Urgente',
}

const STATUS_LABELS = {
  abierto: 'Abierto',
  en_proceso: 'En proceso',
  resuelto: 'Resuelto',
}

const ROLE_LABELS = {
  todos: 'Todos los roles',
  admin: 'Administrador',
  almacen: 'Almacén',
  ventas: 'Ventas',
}

const filters = reactive({
  status: '',
  category: '',
  priority: '',
  search: '',
})

const branches = ref([])
const products = ref([])
const selectedThread = ref(null)
const loadingDetail = ref(false)
const updatingStatus = ref(false)
const sendingReply = ref(false)
const replyContent = ref('')
const feedbackError = ref('')
const feedbackNotice = ref('')

const createOpen = ref(false)
const creating = ref(false)
const createError = ref('')
const newThread = reactive({
  target_role: 'almacen',
  category: 'solicitud_stock',
  priority: 'normal',
  branch_id: '',
  product_id: '',
  subject: '',
  content: '',
})

const unwrapList = (res) => (Array.isArray(res) ? res : (res?.data ?? []))

const selectedId = computed(() => selectedThread.value?.id ?? null)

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

async function loadCatalogs() {
  try {
    const [bRes, pRes] = await Promise.all([
      catalogoService.list('branches', { is_active: 1 }),
      catalogoService.list('products', { per_page: 100, is_active: 1 }),
    ])
    branches.value = unwrapList(bRes)
    products.value = unwrapList(pRes)
  } catch {
    // Opcionales al crear hilo; si fallan no bloquean la bandeja
  }
}

async function loadThreads(keepSelection = true) {
  feedbackError.value = ''
  try {
    const list = await store.fetchThreads({
      status: filters.status,
      category: filters.category,
      priority: filters.priority,
      search: filters.search.trim(),
      per_page: 50,
    })

    if (keepSelection && selectedId.value) {
      const stillPresent = list.find((item) => item.id === selectedId.value)
      if (stillPresent) {
        await selectThread(stillPresent.id)
        return
      }
    }

    if (list.length > 0) {
      await selectThread(list[0].id)
    } else {
      selectedThread.value = null
    }
  } catch (e) {
    feedbackError.value = e.message || 'No se pudieron cargar las comunicaciones.'
  }
}

async function selectThread(threadId) {
  loadingDetail.value = true
  feedbackError.value = ''
  try {
    const res = await comunicacionService.get(threadId)
    selectedThread.value = res?.data ?? res
    replyContent.value = ''
  } catch (e) {
    feedbackError.value = e.message || 'No se pudo cargar el detalle del hilo.'
  } finally {
    loadingDetail.value = false
  }
}

function openCreateModal() {
  createError.value = ''
  newThread.target_role = 'almacen'
  newThread.category = 'solicitud_stock'
  newThread.priority = 'normal'
  newThread.branch_id = ''
  newThread.product_id = ''
  newThread.subject = ''
  newThread.content = ''
  createOpen.value = true
}

async function submitNewThread() {
  createError.value = ''
  creating.value = true
  try {
    const payload = {
      target_role: newThread.target_role,
      category: newThread.category,
      priority: newThread.priority,
      branch_id: newThread.branch_id ? Number(newThread.branch_id) : null,
      product_id: newThread.product_id ? Number(newThread.product_id) : null,
      subject: newThread.subject.trim(),
      content: newThread.content.trim(),
    }
    const res = await comunicacionService.create(payload)
    const created = res?.data ?? res
    createOpen.value = false
    feedbackNotice.value = 'Hilo interno creado correctamente.'
    await store.fetchThreads({
      status: filters.status,
      category: filters.category,
      priority: filters.priority,
      search: filters.search.trim(),
      per_page: 50,
    })
    if (created?.id) {
      await selectThread(created.id)
    }
  } catch (e) {
    createError.value = e.data?.message || e.message
    if (e.data?.errors) {
      createError.value += ': ' + Object.values(e.data.errors).flat().join('; ')
    }
  } finally {
    creating.value = false
  }
}

async function submitReply() {
  if (!selectedThread.value || !replyContent.value.trim()) return
  sendingReply.value = true
  feedbackError.value = ''
  feedbackNotice.value = ''
  try {
    await comunicacionService.reply(selectedThread.value.id, {
      content: replyContent.value.trim(),
    })
    replyContent.value = ''
    feedbackNotice.value = 'Respuesta enviada correctamente.'
    await selectThread(selectedThread.value.id)
    await store.fetchThreads({
      status: filters.status,
      category: filters.category,
      priority: filters.priority,
      search: filters.search.trim(),
      per_page: 50,
    })
  } catch (e) {
    feedbackError.value = e.data?.message || e.message
  } finally {
    sendingReply.value = false
  }
}

async function changeStatus(newStatus) {
  if (!selectedThread.value || selectedThread.value.status === newStatus) return
  updatingStatus.value = true
  feedbackError.value = ''
  feedbackNotice.value = ''
  try {
    const res = await comunicacionService.updateStatus(selectedThread.value.id, newStatus)
    selectedThread.value = res?.data ?? res
    feedbackNotice.value = `Estado actualizado a "${STATUS_LABELS[newStatus]}".`
    await store.fetchThreads({
      status: filters.status,
      category: filters.category,
      priority: filters.priority,
      search: filters.search.trim(),
      per_page: 50,
    })
  } catch (e) {
    feedbackError.value = e.data?.message || e.message
  } finally {
    updatingStatus.value = false
  }
}

function resetFilters() {
  filters.status = ''
  filters.category = ''
  filters.priority = ''
  filters.search = ''
  loadThreads(false)
}

function applyComposeQuery() {
  if (route.query.compose !== '1') return

  const validRoles = ['todos', 'admin', 'almacen', 'ventas']
  const validCategories = [
    'solicitud_stock',
    'consulta_venta',
    'coordinacion_traslado',
    'aviso_general',
  ]
  const validPriorities = ['normal', 'alta', 'urgente']

  createError.value = ''
  newThread.target_role = validRoles.includes(String(route.query.target_role))
    ? String(route.query.target_role)
    : 'almacen'
  newThread.category = validCategories.includes(String(route.query.category))
    ? String(route.query.category)
    : 'solicitud_stock'
  newThread.priority = validPriorities.includes(String(route.query.priority))
    ? String(route.query.priority)
    : 'normal'
  newThread.branch_id = route.query.branch_id ? Number(route.query.branch_id) : ''
  newThread.product_id = route.query.product_id ? Number(route.query.product_id) : ''
  newThread.subject = route.query.subject ? String(route.query.subject).slice(0, 150) : ''
  newThread.content = route.query.content ? String(route.query.content).slice(0, 3000) : ''
  createOpen.value = true

  router.replace({ query: {} })
}

onMounted(async () => {
  await Promise.all([loadCatalogs(), loadThreads(false)])
  applyComposeQuery()
})
</script>

<template>
  <section class="comm-page">
    <header class="page-header">
      <div>
        <h2>Comunicación Interna entre Roles</h2>
        <p>
          Canal operativo para coordinar consultas de stock en mostrador, reposiciones y traslados
          entre Ventas, Almacén y Administración.
        </p>
      </div>
      <BaseButton @click="openCreateModal">+ Nuevo mensaje</BaseButton>
    </header>

    <section class="kpi-strip" aria-label="Resumen de hilos">
      <article class="kpi-card kpi-open">
        <span>Abiertos</span>
        <strong>{{ store.summary.open }}</strong>
      </article>
      <article class="kpi-card kpi-process">
        <span>En proceso</span>
        <strong>{{ store.summary.in_process }}</strong>
      </article>
      <article class="kpi-card kpi-urgent">
        <span>Urgentes pendientes</span>
        <strong>{{ store.summary.urgent_pending }}</strong>
      </article>
      <article class="kpi-card kpi-resolved">
        <span>Resueltos</span>
        <strong>{{ store.summary.resolved }}</strong>
      </article>
    </section>

    <form class="filters-bar" @submit.prevent="loadThreads(false)">
      <input
        v-model="filters.search"
        type="search"
        placeholder="Buscar por asunto o detalle..."
        aria-label="Buscar mensajes"
      />
      <select v-model="filters.status" aria-label="Filtrar por estado" @change="loadThreads(false)">
        <option value="">Todos los estados</option>
        <option value="abierto">Abierto</option>
        <option value="en_proceso">En proceso</option>
        <option value="resuelto">Resuelto</option>
      </select>
      <select
        v-model="filters.category"
        aria-label="Filtrar por categoría"
        @change="loadThreads(false)"
      >
        <option value="">Todas las categorías</option>
        <option value="solicitud_stock">Solicitud de stock</option>
        <option value="consulta_venta">Consulta de venta</option>
        <option value="coordinacion_traslado">Coordinación de traslado</option>
        <option value="aviso_general">Aviso general</option>
      </select>
      <select
        v-model="filters.priority"
        aria-label="Filtrar por prioridad"
        @change="loadThreads(false)"
      >
        <option value="">Todas las prioridades</option>
        <option value="urgente">Urgente</option>
        <option value="alta">Alta</option>
        <option value="normal">Normal</option>
      </select>
      <div class="filter-btns">
        <button type="button" class="btn-secondary" @click="resetFilters">Limpiar</button>
        <button type="submit" class="btn-secondary" :disabled="store.loading">
          {{ store.loading ? 'Cargando...' : 'Actualizar' }}
        </button>
      </div>
    </form>

    <p v-if="feedbackError" class="alert-error" role="alert">{{ feedbackError }}</p>
    <p v-if="feedbackNotice" class="alert-success" role="status">{{ feedbackNotice }}</p>

    <div class="workspace-grid">
      <aside class="thread-list-panel" aria-label="Lista de hilos">
        <div v-if="!store.items.length && !store.loading" class="empty-state">
          No hay mensajes que coincidan con los filtros actuales.
        </div>
        <button
          v-for="item in store.items"
          :key="item.id"
          type="button"
          class="thread-card"
          :class="{ selected: item.id === selectedId }"
          @click="selectThread(item.id)"
        >
          <div class="thread-card-top">
            <span class="badge" :class="`prio-${item.priority}`">
              {{ PRIORITY_LABELS[item.priority] || item.priority }}
            </span>
            <span class="badge" :class="`status-${item.status}`">
              {{ STATUS_LABELS[item.status] || item.status }}
            </span>
          </div>
          <strong class="thread-subject">{{ item.subject }}</strong>
          <div class="thread-meta">
            <span>{{ CATEGORY_LABELS[item.category] || item.category }}</span>
            <span>Para: {{ ROLE_LABELS[item.target_role] || item.target_role }}</span>
          </div>
          <div class="thread-footer">
            <span>De: {{ item.sender?.name || 'Usuario' }}</span>
            <span>{{ item.replies_count ?? 0 }} resp.</span>
          </div>
        </button>
      </aside>

      <article class="thread-detail-panel">
        <div v-if="loadingDetail" class="empty-state">Cargando conversación...</div>
        <div v-else-if="!selectedThread" class="empty-state">
          Seleccione un hilo de la izquierda o cree un nuevo mensaje para comenzar.
        </div>
        <template v-else>
          <div class="detail-header">
            <div>
              <div class="detail-badges">
                <span class="badge" :class="`prio-${selectedThread.priority}`">
                  {{ PRIORITY_LABELS[selectedThread.priority] || selectedThread.priority }}
                </span>
                <span class="badge" :class="`status-${selectedThread.status}`">
                  {{ STATUS_LABELS[selectedThread.status] || selectedThread.status }}
                </span>
                <span class="badge badge-neutral">
                  {{ CATEGORY_LABELS[selectedThread.category] || selectedThread.category }}
                </span>
              </div>
              <h3>{{ selectedThread.subject }}</h3>
              <p class="detail-sub">
                De <strong>{{ selectedThread.sender?.name }}</strong> ({{
                  ROLE_LABELS[selectedThread.sender?.role] || selectedThread.sender?.role
                }}) para
                <strong>{{
                  ROLE_LABELS[selectedThread.target_role] || selectedThread.target_role
                }}</strong>
                · {{ formatDate(selectedThread.created_at) }}
              </p>
            </div>

            <div class="status-actions">
              <span>Estado:</span>
              <button
                v-for="(label, key) in STATUS_LABELS"
                :key="key"
                type="button"
                class="status-btn"
                :class="{ active: selectedThread.status === key }"
                :disabled="updatingStatus || selectedThread.status === key"
                @click="changeStatus(key)"
              >
                {{ label }}
              </button>
            </div>
          </div>

          <div v-if="selectedThread.branch || selectedThread.product" class="context-chips">
            <span v-if="selectedThread.branch" class="chip">
              Sucursal: <strong>{{ selectedThread.branch.name }}</strong>
            </span>
            <span v-if="selectedThread.product" class="chip">
              Producto: <strong>{{ selectedThread.product.sku }}</strong> —
              {{ selectedThread.product.name }}
            </span>
          </div>

          <div class="message-bubble root-message">
            <p>{{ selectedThread.content }}</p>
          </div>

          <div v-if="selectedThread.replies?.length" class="replies-list">
            <h4>Respuestas ({{ selectedThread.replies.length }})</h4>
            <div
              v-for="rep in selectedThread.replies"
              :key="rep.id"
              class="message-bubble reply-item"
            >
              <div class="reply-head">
                <strong>{{ rep.sender?.name }}</strong>
                <span class="reply-role">
                  ({{ ROLE_LABELS[rep.sender?.role] || rep.sender?.role }}) ·
                  {{ formatDate(rep.created_at) }}
                </span>
              </div>
              <p>{{ rep.content }}</p>
            </div>
          </div>

          <form class="reply-form" @submit.prevent="submitReply">
            <label for="reply-box">Responder en este hilo</label>
            <textarea
              id="reply-box"
              v-model="replyContent"
              rows="3"
              maxlength="3000"
              placeholder="Escriba confirmación de stock, coordinación de despacho o seguimiento..."
              required
              :disabled="sendingReply"
            ></textarea>
            <div class="reply-actions">
              <BaseButton type="submit" :busy="sendingReply" :disabled="!replyContent.trim()">
                {{ sendingReply ? 'Enviando...' : 'Enviar respuesta' }}
              </BaseButton>
            </div>
          </form>
        </template>
      </article>
    </div>

    <BaseModal :open="createOpen" title="Nuevo mensaje interno" @close="createOpen = false">
      <form class="create-form" @submit.prevent="submitNewThread">
        <div class="form-row-2">
          <label>
            Dirigido a (Rol)
            <select v-model="newThread.target_role" required>
              <option value="almacen">Personal de Almacén</option>
              <option value="ventas">Personal de Ventas</option>
              <option value="admin">Administrador</option>
              <option value="todos">Todos los roles</option>
            </select>
          </label>
          <label>
            Categoría
            <select v-model="newThread.category" required>
              <option value="solicitud_stock">Solicitud de stock</option>
              <option value="consulta_venta">Consulta de venta</option>
              <option value="coordinacion_traslado">Coordinación de traslado</option>
              <option value="aviso_general">Aviso general</option>
            </select>
          </label>
        </div>

        <div class="form-row-2">
          <label>
            Prioridad
            <select v-model="newThread.priority" required>
              <option value="normal">Normal</option>
              <option value="alta">Alta</option>
              <option value="urgente">Urgente</option>
            </select>
          </label>
          <label>
            Sucursal asociada (opcional)
            <select v-model="newThread.branch_id">
              <option value="">Ninguna en específico</option>
              <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
            </select>
          </label>
        </div>

        <label>
          Componente / Producto relacionado (opcional)
          <select v-model="newThread.product_id">
            <option value="">Sin producto vinculado</option>
            <option v-for="p in products" :key="p.id" :value="p.id">
              {{ p.sku }} — {{ p.name }}
            </option>
          </select>
        </label>

        <label>
          Asunto
          <input
            v-model="newThread.subject"
            type="text"
            maxlength="150"
            placeholder="Ej. Confirmación física de ESP32-WROOM en Sede Central"
            required
          />
        </label>

        <label>
          Detalle del mensaje
          <textarea
            v-model="newThread.content"
            rows="4"
            maxlength="3000"
            placeholder="Describa cantidades, cliente o coordinación requerida..."
            required
          ></textarea>
        </label>

        <p v-if="createError" class="alert-error" role="alert">{{ createError }}</p>

        <div class="modal-actions">
          <BaseButton variant="secondary" :disabled="creating" @click="createOpen = false">
            Cancelar
          </BaseButton>
          <BaseButton type="submit" :busy="creating">
            {{ creating ? 'Enviando...' : 'Publicar mensaje' }}
          </BaseButton>
        </div>
      </form>
    </BaseModal>
  </section>
</template>

<style scoped>
.comm-page {
  display: grid;
  gap: 16px;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  flex-wrap: wrap;
}
.page-header h2 {
  margin: 0;
  color: #14243a;
}
.page-header p {
  margin: 6px 0 0;
  color: #64748b;
  max-width: 720px;
}
.kpi-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(140px, 1fr));
  gap: 12px;
}
.kpi-card {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.kpi-card span {
  font-size: 13px;
  color: #475569;
  font-weight: 500;
}
.kpi-card strong {
  font-size: 20px;
  color: #14243a;
}
.kpi-urgent strong {
  color: #b91c1c;
}
.kpi-resolved strong {
  color: #047857;
}
.filters-bar {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 12px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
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
.filter-btns {
  display: flex;
  gap: 8px;
}
.btn-secondary {
  padding: 9px 13px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
  font: inherit;
  font-size: 13.5px;
}
.workspace-grid {
  display: grid;
  grid-template-columns: minmax(290px, 370px) 1fr;
  gap: 16px;
  align-items: start;
}
.thread-list-panel {
  display: grid;
  gap: 10px;
  max-height: 70vh;
  overflow-y: auto;
}
.thread-card {
  width: 100%;
  text-align: left;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px 14px;
  display: grid;
  gap: 6px;
  cursor: pointer;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease;
}
.thread-card:hover {
  border-color: #93c5fd;
  background: #f8fafc;
}
.thread-card.selected {
  border-color: #2b4b70;
  background: #eff6ff;
}
.thread-card-top,
.thread-meta,
.thread-footer {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12px;
  color: #64748b;
}
.thread-subject {
  font-size: 14px;
  color: #0f172a;
  line-height: 1.35;
}
.thread-detail-panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 20px;
  display: grid;
  gap: 16px;
}
.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
  flex-wrap: wrap;
  border-bottom: 1px solid #e2e8f0;
  padding-bottom: 14px;
}
.detail-header h3 {
  margin: 8px 0 4px;
  color: #14243a;
}
.detail-sub {
  margin: 0;
  font-size: 13px;
  color: #475569;
}
.detail-badges {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.badge {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
}
.badge-neutral {
  background: #f1f5f9;
  color: #334155;
}
.prio-normal {
  background: #e2e8f0;
  color: #334155;
}
.prio-alta {
  background: #fef3c7;
  color: #92400e;
}
.prio-urgente {
  background: #fee2e2;
  color: #b91c1c;
}
.status-abierto {
  background: #dbeafe;
  color: #1d4ed8;
}
.status-en_proceso {
  background: #fef3c7;
  color: #b45309;
}
.status-resuelto {
  background: #d1fae5;
  color: #065f46;
}
.status-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  font-size: 12.5px;
  color: #475569;
}
.status-btn {
  padding: 6px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
  font-size: 12.5px;
}
.status-btn.active {
  background: #14243a;
  color: #fff;
  border-color: #14243a;
}
.context-chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
.chip {
  background: #f1f5f9;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 12.5px;
  color: #1e293b;
}
.message-bubble {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 14px;
}
.message-bubble p {
  margin: 0;
  white-space: pre-wrap;
  line-height: 1.5;
  color: #1e293b;
}
.root-message {
  border-left: 4px solid #2b4b70;
}
.replies-list {
  display: grid;
  gap: 10px;
}
.replies-list h4 {
  margin: 0;
  font-size: 13.5px;
  color: #334155;
}
.reply-head {
  margin-bottom: 6px;
  font-size: 13px;
  color: #0f172a;
}
.reply-role {
  color: #64748b;
  font-weight: 400;
  margin-left: 4px;
}
.reply-form {
  display: grid;
  gap: 8px;
  border-top: 1px solid #e2e8f0;
  padding-top: 14px;
}
.reply-form label,
.create-form label {
  display: grid;
  gap: 6px;
  font-size: 13.5px;
  font-weight: 600;
  color: #334155;
}
.reply-form textarea,
.create-form input,
.create-form select,
.create-form textarea {
  padding: 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font: inherit;
  width: 100%;
}
.reply-actions,
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
.create-form {
  display: grid;
  gap: 12px;
}
.form-row-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.empty-state {
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: 10px;
  padding: 24px;
  text-align: center;
  color: #64748b;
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
@media (max-width: 960px) {
  .kpi-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .workspace-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 600px) {
  .form-row-2 {
    grid-template-columns: 1fr;
  }
}
</style>
