<script setup>
import Icono from '@/components/ui/IconoElectroStock.vue'

import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { catalogoService } from '@/services/catalogo.service'
import { movimientosService } from '@/services/movimientos.service'

const route = useRoute()
const router = useRouter()
const type = computed(() => route.meta.movementType)

const titles = {
  entry: 'Entrada de inventario',
  exit: 'Salida de inventario',
  transfer: 'Traslado entre sucursales',
}

let itemUid = 0
function createEmptyItem() {
  itemUid += 1
  return {
    _uid: itemUid,
    product_id: '',
    location_id: '',
    source_location_id: '',
    target_location_id: '',
    quantity: 1,
    unit_cost: '',
  }
}

function createInitialForm() {
  return {
    branch_id: '',
    source_branch_id: '',
    target_branch_id: '',
    supplier_name: '',
    reference_code: '',
    customer_reference: '',
    reason: 'sale',
    notes: '',
    items: [createEmptyItem()],
  }
}

const branches = ref([])
const products = ref([])
const locations = ref([])
const suppliers = ref([])
const scanCode = ref('')
const scanFeedback = ref('')
const error = ref('')
const notice = ref('')
const busy = ref(false)
const data = ref(createInitialForm())

const originBranch = computed(() =>
  type.value === 'transfer' ? data.value.source_branch_id : data.value.branch_id,
)
const sourceLocations = computed(() =>
  locations.value.filter((l) => String(l.branch_id) === String(originBranch.value)),
)
const targetLocations = computed(() =>
  locations.value.filter((l) => String(l.branch_id) === String(data.value.target_branch_id)),
)

function addItem() {
  data.value.items.push(createEmptyItem())
}

function removeItem(index) {
  if (data.value.items.length > 1) {
    data.value.items.splice(index, 1)
  }
}

// Reiniciar estado completo al cambiar entre /almacen/entradas, /salidas y /traslados (C5)
watch(type, () => {
  data.value = createInitialForm()
  scanCode.value = ''
  scanFeedback.value = ''
  error.value = ''
  notice.value = ''
})

// Limpiar ubicaciones seleccionadas si cambia la sucursal correspondiente (C5)
watch(
  () => data.value.branch_id,
  () => {
    for (const item of data.value.items) {
      item.location_id = ''
    }
  },
)
watch(
  () => data.value.source_branch_id,
  () => {
    for (const item of data.value.items) {
      item.source_location_id = ''
    }
  },
)
watch(
  () => data.value.target_branch_id,
  () => {
    for (const item of data.value.items) {
      item.target_location_id = ''
    }
  },
)

const unwrap = (res) => res?.data ?? []

const locationLabel = (l) => {
  const pos = `Est. ${l.shelf} · Niv. ${l.level} · Cas. ${l.bin}`
  return l.code ? `${l.code} · ${pos}` : pos
}

onMounted(async () => {
  try {
    const results = await Promise.all([
      catalogoService.list('branches', { is_active: 1 }),
      catalogoService.list('products', { per_page: 100, is_active: 1 }),
      catalogoService.list('locations', { is_active: 1 }),
      catalogoService.list('suppliers', { is_active: 1 }).catch(() => ({ data: [] })),
    ])
    ;[branches.value, products.value, locations.value, suppliers.value] = results.map(unwrap)
  } catch (e) {
    error.value = 'No se pudieron cargar los catálogos: ' + e.message
  }
})

function handleMovementScan() {
  const code = scanCode.value.trim().toLowerCase()
  if (!code) return

  const matched = products.value.find(
    (p) =>
      String(p.barcode || '').toLowerCase() === code || String(p.sku || '').toLowerCase() === code,
  )

  if (!matched) {
    scanFeedback.value = `No se encontró ningún producto activo con código "${scanCode.value.trim()}".`
    return
  }

  const existing = data.value.items.find((item) => Number(item.product_id) === Number(matched.id))
  if (existing) {
    existing.quantity = Number(existing.quantity || 0) + 1
    scanFeedback.value = `Cantidad incrementada (+1) para [${matched.sku}] ${matched.name}.`
  } else {
    const emptySlot = data.value.items.find((item) => !item.product_id)
    if (emptySlot) {
      emptySlot.product_id = matched.id
      emptySlot.quantity = 1
      if (type.value === 'entry' && matched.unit_cost !== undefined && matched.unit_cost !== null) {
        emptySlot.unit_cost = matched.unit_cost
      }
    } else {
      const nextItem = createEmptyItem()
      nextItem.product_id = matched.id
      nextItem.quantity = 1
      if (type.value === 'entry' && matched.unit_cost !== undefined && matched.unit_cost !== null) {
        nextItem.unit_cost = matched.unit_cost
      }
      data.value.items.push(nextItem)
    }
    scanFeedback.value = `Componente agregado: [${matched.sku}] ${matched.name}.`
  }

  scanCode.value = ''
}

function validate() {
  if (type.value === 'entry' && !data.value.supplier_name.trim()) {
    return 'El nombre del proveedor es obligatorio.'
  }
  if (
    type.value === 'transfer' &&
    String(data.value.source_branch_id) === String(data.value.target_branch_id)
  ) {
    return 'Las sucursales de origen y destino deben ser diferentes.'
  }
  const seen = new Set()
  for (const item of data.value.items) {
    const key =
      type.value === 'transfer'
        ? `${item.product_id}:${item.source_location_id}`
        : `${item.product_id}:${item.location_id}`
    if (seen.has(key)) {
      return 'No se puede repetir el mismo producto y ubicación de origen en varias líneas.'
    }
    seen.add(key)
  }
  return ''
}

async function submit() {
  error.value = ''
  notice.value = ''
  const issue = validate()
  if (issue) {
    error.value = issue
    return
  }
  busy.value = true
  try {
    const items = data.value.items.map((i) => {
      const item = {
        product_id: Number(i.product_id),
        quantity: Number(i.quantity),
      }
      if (type.value === 'transfer') {
        item.source_location_id = Number(i.source_location_id)
        item.target_location_id = Number(i.target_location_id)
      } else {
        item.location_id = Number(i.location_id)
        if (type.value === 'entry' && i.unit_cost !== '' && i.unit_cost !== null) {
          item.unit_cost = Number(i.unit_cost)
        }
      }
      return item
    })

    const payload = {
      items,
      notes: data.value.notes?.trim() || null,
      reference_code: data.value.reference_code?.trim() || null,
    }

    if (type.value === 'transfer') {
      payload.source_branch_id = Number(data.value.source_branch_id)
      payload.target_branch_id = Number(data.value.target_branch_id)
    } else {
      payload.branch_id = Number(data.value.branch_id)
      if (type.value === 'entry') {
        const cleanSupplierName = data.value.supplier_name.trim()
        payload.supplier_name = cleanSupplierName
        const matchedSupplier = suppliers.value.find(
          (s) =>
            String(s.name || '')
              .trim()
              .toLowerCase() === cleanSupplierName.toLowerCase(),
        )
        if (matchedSupplier) {
          payload.supplier_id = matchedSupplier.id
        }
      } else {
        payload.reason = data.value.reason
        payload.customer_reference = data.value.customer_reference?.trim() || null
      }
    }

    await movimientosService.submit(type.value, payload)
    notice.value = 'Movimiento registrado correctamente.'
    data.value.supplier_name = ''
    data.value.reference_code = ''
    data.value.customer_reference = ''
    data.value.notes = ''
    data.value.items = [createEmptyItem()]
  } catch (e) {
    error.value = e.data?.message || e.message
    if (e.data?.errors) {
      error.value += ': ' + Object.values(e.data.errors).flat().join('; ')
    }
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="movement" :class="type">
    <h2>
      <Icono
        :name="
          type === 'entry'
            ? 'arrow-down-left'
            : type === 'exit'
              ? 'arrow-up-right'
              : 'arrow-left-right'
        "
        :size="27"
      />{{ titles[type] }}
    </h2>
    <p>
      {{
        type === 'entry'
          ? 'Las unidades se sumarán a la sucursal seleccionada.'
          : type === 'exit'
            ? 'Las unidades se descontarán de la sucursal seleccionada.'
            : 'Las unidades se moverán de la sucursal de origen a la de destino.'
      }}
    </p>
    <form class="panel" @submit.prevent="submit">
      <div class="grid">
        <label v-if="type !== 'transfer'">
          Sucursal
          <select v-model="data.branch_id" required>
            <option value="">Seleccionar</option>
            <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
          </select>
        </label>
        <template v-else>
          <label>
            Sucursal origen
            <select v-model="data.source_branch_id" required>
              <option value="">Seleccionar</option>
              <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
            </select>
          </label>
          <label>
            Sucursal destino
            <select v-model="data.target_branch_id" required>
              <option value="">Seleccionar</option>
              <option v-for="b in branches" :key="b.id" :value="b.id">{{ b.name }}</option>
            </select>
          </label>
        </template>
        <label v-if="type === 'entry'">
          Proveedor
          <input
            v-model.trim="data.supplier_name"
            list="suppliers-datalist"
            placeholder="Seleccione o escriba razón social"
            required
            maxlength="150"
          />
          <datalist id="suppliers-datalist">
            <option v-for="s in suppliers" :key="s.id" :value="s.name" />
          </datalist>
        </label>
        <label v-if="type === 'exit'">
          Motivo
          <select v-model="data.reason" required>
            <option value="sale">Venta</option>
            <option value="damaged">Dañado</option>
            <option value="internal_use">Uso interno</option>
          </select>
        </label>
        <label v-if="type === 'exit'">
          Referencia de cliente
          <input v-model.trim="data.customer_reference" maxlength="150" />
        </label>
        <label>
          Referencia
          <input v-model.trim="data.reference_code" maxlength="50" />
        </label>
      </div>

      <h3>Productos del movimiento · {{ data.items.length }}</h3>
      <div v-if="type !== 'transfer'" class="scanner-box">
        <label class="scanner-label">
          <span><Icono name="scan-barcode" /> Escáner de código de barras o SKU</span>
          <div class="scanner-row">
            <input
              v-model="scanCode"
              type="search"
              placeholder="Escanea o escribe un código y pulsa Enter"
              autocomplete="off"
              @keydown.enter.prevent="handleMovementScan"
            />
            <button type="button" class="subtle" @click="handleMovementScan">
              Agregar por código
            </button>
          </div>
        </label>
        <small v-if="scanFeedback" class="scan-feedback">{{ scanFeedback }}</small>
      </div>
      <div v-for="(item, index) in data.items" :key="item._uid" class="item">
        <label>
          Producto
          <select v-model="item.product_id" required>
            <option value="">Seleccionar</option>
            <option v-for="p in products" :key="p.id" :value="p.id">
              {{ p.sku }} — {{ p.name }}
            </option>
          </select>
        </label>
        <label v-if="type !== 'transfer'">
          Ubicación
          <select v-model="item.location_id" required>
            <option value="">Seleccionar</option>
            <option v-for="l in sourceLocations" :key="l.id" :value="l.id">
              {{ locationLabel(l) }}
            </option>
          </select>
        </label>
        <template v-else>
          <label>
            Ubicación origen
            <select v-model="item.source_location_id" required>
              <option value="">Seleccionar</option>
              <option v-for="l in sourceLocations" :key="l.id" :value="l.id">
                {{ locationLabel(l) }}
              </option>
            </select>
          </label>
          <label>
            Ubicación destino
            <select v-model="item.target_location_id" required>
              <option value="">Seleccionar</option>
              <option v-for="l in targetLocations" :key="l.id" :value="l.id">
                {{ locationLabel(l) }}
              </option>
            </select>
          </label>
        </template>
        <label>
          Cantidad
          <input v-model.number="item.quantity" required type="number" min="1" step="1" />
        </label>
        <label v-if="type === 'entry'">
          Costo unitario (opcional)
          <input v-model="item.unit_cost" type="number" min="0" step="0.01" />
        </label>
        <div class="item-action">
          <button
            type="button"
            class="remove"
            :disabled="data.items.length === 1"
            @click="removeItem(index)"
          >
            <Icono name="trash-2" :size="16" /> Quitar
          </button>
        </div>
      </div>

      <div>
        <button type="button" class="subtle" @click="addItem">
          <Icono name="plus" :size="17" /> Agregar producto
        </button>
      </div>

      <label>
        Observaciones
        <textarea v-model="data.notes" maxlength="1000" rows="3"></textarea>
      </label>

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <p v-if="notice" class="success" role="status">{{ notice }}</p>

      <div class="actions">
        <button type="button" class="subtle" @click="router.push('/almacen/historial')">
          Ver historial
        </button>
        <button type="submit" class="primary" :disabled="busy">
          {{ busy ? 'Guardando...' : 'Registrar movimiento' }}
        </button>
      </div>
    </form>
  </section>
</template>

<style scoped>
h2 {
  color: #14243a;
  margin-top: 0;
}
h3 {
  margin: 4px 0 0;
  color: #1e293b;
}
p {
  color: #64748b;
}
.panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  padding: 24px;
  border-radius: 12px;
  display: grid;
  gap: 16px;
}
.grid,
.item {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
  gap: 14px;
  align-items: end;
}
.item {
  padding: 16px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #f8fafc;
}
.item-action {
  display: flex;
  align-items: flex-end;
}
label {
  display: grid;
  gap: 7px;
  font-weight: 600;
  color: #334155;
  font-size: 14px;
  min-width: 0;
}
input,
select,
textarea {
  width: 100%;
  padding: 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font: inherit;
}
button {
  padding: 10px 15px;
  border-radius: 8px;
  cursor: pointer;
  border: 1px solid #cbd5e1;
  font: inherit;
  font-weight: 600;
}
button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.primary {
  background: #2563eb;
  color: white;
  border-color: #2563eb;
}
.subtle {
  background: #fff;
  color: #334155;
}
.remove {
  color: #be123c;
  background: #fff;
  width: 100%;
}
.actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
}
.error {
  color: #b91c1c;
  margin: 0;
}
.success {
  color: #047857;
  margin: 0;
}
.scanner-box {
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 10px;
  padding: 12px 14px;
  display: grid;
  gap: 6px;
}
.scanner-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.scanner-row input {
  flex: 1 1 260px;
  background: #fff;
}
.scan-feedback {
  color: #1e40af;
  font-size: 12.5px;
  font-weight: 600;
}
.movement h2 {
  display: flex;
  align-items: center;
  gap: 10px;
}
.movement h2 svg {
  color: var(--blue);
}
.entry h2 svg {
  color: var(--green);
}
.exit h2 svg {
  color: var(--amber);
}
.scanner-label span {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--deep);
}
.panel h3 {
  border-top: 1px solid var(--line);
  padding-top: 17px;
  font-size: 16px;
}
@media (min-width: 1200px) {
  .item {
    grid-template-columns: 1.5fr 1.15fr 0.65fr 1fr auto;
  }
  .exit .item {
    grid-template-columns: 1.6fr 1fr 0.6fr auto;
  }
  .transfer .item {
    grid-template-columns: 1.35fr 1fr 1fr 0.7fr auto;
  }
}
</style>
