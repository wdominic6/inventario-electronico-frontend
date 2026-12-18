<script setup>
import Icono from '@/components/ui/IconoElectroStock.vue'

import { computed, ref, useSlots, watch } from 'vue'

const props = defineProps({
  loading: Boolean,
  rows: { type: Array, default: () => [] },
  columns: { type: Array, required: true },
  pageSize: { type: Number, default: 10 },
  actions: { type: Boolean, default: true },
})

const emit = defineEmits(['edit', 'remove'])
const slots = useSlots()
const showActionsCol = computed(() => props.actions || Boolean(slots['row-actions']))

const page = ref(1)
const pages = computed(() => Math.max(1, Math.ceil(props.rows.length / props.pageSize)))
const visible = computed(() => {
  const safePage = Math.min(page.value, pages.value)
  return props.rows.slice((safePage - 1) * props.pageSize, safePage * props.pageSize)
})

watch(
  () => props.rows,
  () => {
    page.value = 1
  },
)
</script>

<template>
  <div
    class="table-scroll"
    tabindex="0"
    role="region"
    aria-label="Tabla de registros"
    :aria-busy="loading"
  >
    <table class="stack-table">
      <thead>
        <tr>
          <th v-for="col in columns" :key="col.key">{{ col.label }}</th>
          <th v-if="showActionsCol">Acciones</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(row, index) in visible" :key="row.id ?? index">
          <td :data-label="col.label" v-for="col in columns" :key="col.key">
            <span
              :class="{
                'sku-badge': col.key === 'sku',
                strong: col.key === 'name',
                units: col.key === 'total_stock',
                low: col.key === 'total_stock' && row.total_stock <= row.min_stock,
              }"
            >
              {{ col.format ? col.format(row) : (row[col.key] ?? '—') }}</span
            >
          </td>
          <td v-if="showActionsCol" class="row-tools" data-label="Acciones">
            <slot name="row-actions" :row="row" />
            <button
              v-if="props.actions"
              type="button"
              title="Editar"
              aria-label="Editar"
              @click="emit('edit', row)"
            >
              <Icono name="pencil" :size="16" />
            </button>
            <button
              v-if="props.actions"
              type="button"
              class="danger"
              title="Eliminar"
              aria-label="Eliminar"
              @click="emit('remove', row)"
            >
              <Icono name="trash-2" :size="16" />
            </button>
          </td>
        </tr>
        <tr v-if="!rows.length">
          <td :colspan="showActionsCol ? columns.length + 1 : columns.length" class="empty">
            <Icono name="package-open" :size="32" />
            <div role="status">
              {{ loading ? 'Cargando registros…' : 'No hay registros para mostrar.' }}
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <div v-if="pages > 1" class="pager">
    <button type="button" :disabled="page <= 1" @click="page--">Anterior</button>
    <span>Página {{ Math.min(page, pages) }} de {{ pages }}</span>
    <button type="button" :disabled="page >= pages" @click="page++">Siguiente</button>
  </div>
</template>

<style scoped>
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
  padding: 12px;
}
th {
  background: #f1f5f9;
  color: #334155;
}
button {
  border: 1px solid #cbd5e1;
  background: #fff;
  border-radius: 6px;
  padding: 6px 10px;
  margin-right: 6px;
  cursor: pointer;
}
.danger {
  color: #be123c;
}
.empty {
  text-align: center;
  color: #64748b;
  padding: 24px;
}
.pager {
  display: flex;
  align-items: center;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 12px;
}
.strong {
  font-weight: 630;
  color: var(--ink);
}
.units {
  padding: 4px 10px;
  border-radius: 8px;
  font-weight: 650;
  background: #def8ec;
  color: var(--green);
}
.low {
  background: #ffefda;
  color: var(--amber);
}
.pager {
  flex-wrap: wrap;
}
</style>
