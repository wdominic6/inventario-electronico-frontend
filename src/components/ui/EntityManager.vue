<script setup>
import EspecificacionesProducto from '@/components/catalogo/EspecificacionesProducto.vue'
import Icono from '@/components/ui/IconoElectroStock.vue'
import ConfirmarAccion from '@/components/ui/ConfirmarAccion.vue'

import { ref, computed, onMounted, watch } from 'vue'
import BaseTable from '@/components/ui/BaseTable.vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import EtiquetaProductoModal from '@/components/catalogo/EtiquetaProductoModal.vue'
import EtiquetasLoteModal from '@/components/catalogo/EtiquetasLoteModal.vue'
import { catalogoService } from '@/services/catalogo.service'
import { useAuthStore } from '@/stores/auth.store'

const props = defineProps({
  kind: { type: String, required: true },
  title: { type: String, required: true },
  fields: { type: Array, required: true },
  columns: { type: Array, required: true },
  adminOnly: Boolean,
  listParams: { type: Object, default: () => ({}) },
})

const confirmar = ref(null)
const singular = {
  products: 'producto',
  categories: 'categoría',
  suppliers: 'proveedor',
  locations: 'ubicación',
  branches: 'sucursal',
}
const descripcion = {
  products: 'Busca por nombre, marca, SKU o código de barras.',
  categories: 'Organiza los productos por familia y prefijo.',
  suppliers: 'Consulta los datos de contacto de cada proveedor.',
  locations: 'Identifica el estante, nivel y casillero de cada ubicación.',
  branches: 'Consulta los datos de cada sede.',
}
const auth = useAuthStore()
const canWrite = computed(() =>
  props.adminOnly ? auth.user?.role === 'admin' : ['admin', 'almacen'].includes(auth.user?.role),
)

const rows = ref([])
const serverMeta = ref(null)
const serverPage = ref(1)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const search = ref('')
const open = ref(false)
const editing = ref(null)
const labelProduct = ref(null)
const batchLabelsOpen = ref(false)
const model = ref({})
const optionSets = ref({})

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  if (!term) return rows.value
  return rows.value.filter(
    (r) =>
      props.columns.some((col) => {
        const displayVal = col.format ? col.format(r) : r[col.key]
        return String(displayVal ?? '')
          .toLowerCase()
          .includes(term)
      }) ||
      String(r.barcode ?? '')
        .toLowerCase()
        .includes(term),
  )
})

const normalize = (value) => (Array.isArray(value) ? value : (value?.data ?? []))

async function loadOptions() {
  const fieldsWithSource = props.fields.filter((f) => f.optionsFrom)
  if (!fieldsWithSource.length) {
    optionSets.value = {}
    return
  }
  const entries = await Promise.all(
    fieldsWithSource.map(async (f) => {
      try {
        const res = await catalogoService.list(f.optionsFrom)
        const opts = normalize(res).map((o) => ({
          value: o.id,
          label: o.code ? `${o.name} (${o.code})` : o.name,
        }))
        return [f.key, opts]
      } catch {
        return [f.key, []]
      }
    }),
  )
  optionSets.value = Object.fromEntries(entries)
}

async function refresh(targetPage = serverPage.value) {
  loading.value = true
  error.value = ''

  try {
    const params = { ...props.listParams }
    if (params.per_page) {
      params.page = targetPage
    }
    const response = await catalogoService.list(props.kind, params)
    rows.value = normalize(response)
    serverMeta.value = response?.meta ?? null
    serverPage.value = response?.meta?.current_page ?? 1
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}

function closeModal() {
  if (saving.value) return
  open.value = false
}

function begin(row = null) {
  editing.value = row
  model.value = {}
  for (const f of props.fields) {
    model.value[f.key] =
      f.type === 'json'
        ? JSON.stringify(row?.[f.key] ?? {}, null, 2)
        : (row?.[f.key] ?? (f.type === 'checkbox' ? true : ''))
  }
  open.value = true
  error.value = ''
  notice.value = ''
}

function payload() {
  const result = {}
  for (const f of props.fields) {
    if (editing.value && f.key === 'password' && !model.value[f.key]) continue
    const val = model.value[f.key]
    if (f.type === 'number' || f.type === 'select-number') {
      result[f.key] = val === '' ? null : Number(val)
    } else if (f.type === 'checkbox') {
      result[f.key] = Boolean(val)
    } else if (f.type === 'json') {
      let parsed
      try {
        parsed = JSON.parse(val || '{}')
      } catch {
        throw new Error(
          `El campo "${f.label}" debe ser un JSON válido. Ejemplo: {"voltage": "5V", "package_type": "DIP-8"}`,
        )
      }
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        throw new Error(
          `El campo "${f.label}" debe ser un objeto JSON clave-valor (por ejemplo: {"voltage": "5V"}).`,
        )
      }
      result[f.key] = parsed
    } else {
      result[f.key] = val
    }
  }
  return result
}

async function submit() {
  saving.value = true
  error.value = ''

  try {
    const body = payload()

    if (editing.value) {
      await catalogoService.update(props.kind, editing.value.id, body)
    } else {
      await catalogoService.create(props.kind, body)
    }

    open.value = false
    notice.value = 'Registro guardado correctamente'

    await refresh(serverPage.value)
  } catch (e) {
    error.value = e.data?.message || e.message

    if (e.data?.errors) {
      error.value += ': ' + Object.values(e.data.errors).flat().join('; ')
    }
  } finally {
    saving.value = false
  }
}

async function remove(row) {
  const ok = await confirmar.value.ask(
    'Eliminar registro',
    `¿Quieres eliminar «${row.name || row.code || row.id}»? Esta acción no se puede deshacer.`,
    'Eliminar',
    true,
  )
  if (!ok) return
  error.value = ''
  try {
    await catalogoService.remove(props.kind, row.id)
    await refresh(serverPage.value)
    notice.value = 'Registro eliminado'
  } catch (e) {
    error.value = e.message
  }
}

watch(
  () => props.kind,
  () => {
    search.value = ''
    serverPage.value = 1
    refresh(1)
    loadOptions()
  },
)

onMounted(() => {
  refresh(1)
  loadOptions()
})
</script>

<template>
  <section class="page catalog">
    <ConfirmarAccion ref="confirmar" />
    <div class="top">
      <div>
        <h2>{{ title }}</h2>
        <p>
          {{ descripcion[kind] }}
          <span v-if="serverMeta?.total !== undefined">
            · <strong>{{ serverMeta.total }}</strong> en total
          </span>
        </p>
      </div>
      <div class="top-actions">
        <BaseButton
          v-if="kind === 'products'"
          variant="secondary"
          :disabled="filtered.length === 0"
          @click="batchLabelsOpen = true"
        >
          <Icono name="printer" :size="17" /> Etiquetas en lote
        </BaseButton>
        <BaseButton v-if="canWrite" @click="begin()"
          ><Icono name="plus" />
          {{ ['categories', 'locations', 'branches'].includes(kind) ? 'Nueva' : 'Nuevo' }}
          {{ singular[kind] }}</BaseButton
        >
      </div>
    </div>
    <p v-if="error && !open" class="error" role="alert">{{ error }}</p>
    <p v-if="notice" class="success" role="status">{{ notice }}</p>
    <div class="panel">
      <div class="toolbar">
        <input
          v-model="search"
          type="search"
          :placeholder="
            serverMeta?.last_page > 1 ? 'Buscar en este lote…' : 'Buscar en los registros…'
          "
          aria-label="Buscar"
        />
        <button type="button" :disabled="loading" @click="refresh(serverPage)">
          <Icono name="refresh-cw" :size="16" /> {{ loading ? 'Cargando…' : 'Actualizar' }}
        </button>
      </div>
      <BaseTable
        :loading="loading"
        :rows="filtered"
        :columns="columns"
        :actions="canWrite"
        @edit="begin"
        @remove="remove"
      >
        <template v-if="kind === 'products'" #row-actions="{ row }">
          <button
            type="button"
            class="btn-label"
            aria-label="Etiqueta"
            title="Etiqueta"
            @click="labelProduct = row"
          >
            <Icono name="barcode" :size="18" />
          </button>
        </template>
      </BaseTable>
      <div v-if="serverMeta && serverMeta.last_page > 1" class="server-pager">
        <button
          type="button"
          :disabled="loading || serverMeta.current_page <= 1"
          @click="refresh(serverMeta.current_page - 1)"
        >
          &larr; Lote anterior
        </button>
        <span>
          Lote {{ serverMeta.current_page }} de {{ serverMeta.last_page }} ({{ serverMeta.total }}
          totales)
        </span>
        <button
          type="button"
          :disabled="loading || serverMeta.current_page >= serverMeta.last_page"
          @click="refresh(serverMeta.current_page + 1)"
        >
          Siguiente lote &rarr;
        </button>
      </div>
    </div>
    <BaseModal
      :open="open"
      :title="(editing ? 'Editar ' : 'Crear ') + singular[kind]"
      @close="closeModal"
    >
      <form class="form" @submit.prevent="submit">
        <small class="span"><b>*</b> Campos obligatorios</small>
        <template v-for="f in fields" :key="f.key">
          <EspecificacionesProducto
            v-if="f.type === 'json'"
            v-model="model[f.key]"
            class="span"
            :disabled="saving" />
          <label v-else :class="{ toggle: f.type === 'checkbox' }">
            <span>{{ f.label }}<b v-if="f.required" aria-hidden="true"> *</b></span>
            <input
              v-if="!f.type || ['text', 'email', 'password', 'number'].includes(f.type)"
              v-model="model[f.key]"
              :type="f.type || 'text'"
              :required="!!f.required && !(editing && f.key === 'password')"
              :min="f.min"
              :max="f.max"
              :step="f.step"
              :maxlength="f.maxlength"
              :disabled="saving"
            />
            <select
              v-else-if="f.type === 'select' || f.type === 'select-number'"
              v-model="model[f.key]"
              :required="!!f.required"
              :disabled="saving"
            >
              <option value="">Seleccionar</option>
              <option
                v-for="opt in f.options || optionSets[f.key] || []"
                :key="opt.value"
                :value="opt.value"
              >
                {{ opt.label }}
              </option>
            </select>

            <input
              v-if="f.type === 'checkbox'"
              v-model="model[f.key]"
              type="checkbox"
              :disabled="saving"
            /> </label
        ></template>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div class="actions">
          <BaseButton variant="secondary" :disabled="saving" @click="closeModal">
            Cancelar
          </BaseButton>
          <BaseButton type="submit" :busy="saving">
            {{ saving ? 'Guardando...' : 'Guardar' }}
          </BaseButton>
        </div>
      </form>
    </BaseModal>
    <EtiquetaProductoModal
      :open="Boolean(labelProduct)"
      :product="labelProduct"
      @close="labelProduct = null"
    />
    <EtiquetasLoteModal
      :open="batchLabelsOpen"
      :products="filtered"
      @close="batchLabelsOpen = false"
    />
  </section>
</template>

<style scoped>
.page {
  width: 100%;
}
.top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}
.top h2 {
  margin: 0;
  color: #14243a;
}
.top-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.top p {
  color: #64748b;
  margin: 8px 0;
}
.panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 18px;
  overflow: hidden;
}
.toolbar {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;
}
.toolbar input {
  padding: 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  flex: 1;
  max-width: 400px;
}
.toolbar button {
  padding: 10px 14px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #fff;
  cursor: pointer;
}
.server-pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #e2e8f0;
  font-size: 13px;
  color: #475569;
}
.server-pager button {
  padding: 7px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #fff;
  cursor: pointer;
}
.server-pager button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.form {
  display: grid;
  gap: 14px;
}
.form label {
  display: grid;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
}
.form input,
.form select,
.form textarea {
  padding: 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  width: 100%;
  font: inherit;
}
.form input[type='checkbox'] {
  width: 20px;
}
.actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
.error {
  color: #b91c1c;
}
.success {
  color: #047857;
}
.btn-label {
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #1e293b;
  border-radius: 6px;
  padding: 6px 10px;
  margin-right: 6px;
  cursor: pointer;
}
.btn-label:hover {
  background: #e2e8f0;
}
.form {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 17px;
}
.form :is(.span, .actions, .error) {
  grid-column: 1/-1;
}
.form .toggle {
  display: flex;
  flex-direction: row-reverse;
  justify-content: start;
  align-items: center;
}
.form small {
  font-weight: 450;
  color: var(--muted);
  overflow-wrap: anywhere;
}
.form b {
  color: var(--red);
}
.actions {
  border-top: 1px solid var(--line);
  padding-top: 16px;
}
.toolbar,
.server-pager {
  flex-wrap: wrap;
}
.toolbar button {
  margin-left: auto;
}
@media (max-width: 600px) {
  .form {
    grid-template-columns: minmax(0, 1fr);
  }
  .top-actions {
    width: 100%;
  }
  .toolbar input {
    flex-basis: 100%;
  }
}
</style>
