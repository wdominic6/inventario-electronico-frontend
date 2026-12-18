<script setup>
import Icono from '@/components/ui/IconoElectroStock.vue'

import { computed, ref, watch } from 'vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { generateCode128Svg } from '@/utils/code128'
import { escapeHtml } from '@/utils/exportacion'

const props = defineProps({
  open: Boolean,
  products: { type: Array, default: () => [] },
})

const emit = defineEmits(['close'])

const selectedIds = ref([])
const copiesPerProduct = ref(1)
const columns = ref(3)
const sourceMode = ref('auto')

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      selectedIds.value = props.products.slice(0, 12).map((p) => p.id)
      copiesPerProduct.value = 1
      columns.value = 3
      sourceMode.value = 'auto'
    }
  },
)

const selectedProducts = computed(() =>
  props.products.filter((p) => selectedIds.value.includes(p.id)),
)

const totalLabels = computed(
  () =>
    selectedProducts.value.length * Math.min(Math.max(Number(copiesPerProduct.value) || 1, 1), 10),
)

function toggleAll(checked) {
  selectedIds.value = checked ? props.products.map((p) => p.id) : []
}

function toggleOne(id) {
  if (selectedIds.value.includes(id)) {
    selectedIds.value = selectedIds.value.filter((item) => item !== id)
  } else {
    selectedIds.value = [...selectedIds.value, id]
  }
}

function resolveSpecs(product) {
  const specs = product?.specs
  if (!specs || typeof specs !== 'object') return ''
  return [
    specs.voltage ? `V: ${specs.voltage}` : null,
    specs.resistance ? `R: ${specs.resistance}` : null,
    specs.tolerance ? `Tol: ${specs.tolerance}` : null,
    specs.package_type ? `Enc: ${specs.package_type}` : null,
  ]
    .filter(Boolean)
    .slice(0, 3)
    .join(' · ')
}

function printBatch() {
  if (!selectedProducts.value.length) return

  const copies = Math.min(Math.max(Number(copiesPerProduct.value) || 1, 1), 10)
  const cols = Number(columns.value) === 2 ? 2 : 3
  const cards = []

  for (const product of selectedProducts.value) {
    const codeValue =
      sourceMode.value === 'auto' && product.barcode
        ? product.barcode
        : product.sku || product.barcode || ''
    const svg = generateCode128Svg(codeValue, { height: 54, moduleWidth: 1.6, showText: true })
    const specs = resolveSpecs(product)

    for (let i = 0; i < copies; i++) {
      cards.push(`
        <div class="label-card">
          <div class="label-title">${escapeHtml(product.name)}</div>
          <div class="label-meta">
            <span>SKU: <strong>${escapeHtml(product.sku)}</strong></span>
            ${product.brand ? `<span>${escapeHtml(product.brand)}</span>` : ''}
          </div>
          ${specs ? `<div class="label-specs">${escapeHtml(specs)}</div>` : ''}
          <div class="label-barcode">${svg}</div>
        </div>
      `)
    }
  }

  const win = window.open('', '_blank', 'width=960,height=720')
  if (!win) return

  win.document.write(`<!doctype html>
  <html lang="es">
    <head>
      <meta charset="utf-8" />
      <title>Planilla de Etiquetas Code 128 (${totalLabels.value})</title>
      <style>
        * { box-sizing: border-box; }
        body { font-family: system-ui, -apple-system, sans-serif; margin: 16px; color: #0f172a; }
        .sheet-head { display: flex; justify-content: space-between; font-size: 12px; color: #475569; margin-bottom: 12px; border-bottom: 1px solid #cbd5e1; padding-bottom: 6px; }
        .grid { display: grid; grid-template-columns: repeat(${cols}, minmax(0, 1fr)); gap: 10px; }
        .label-card { border: 1px dashed #64748b; border-radius: 6px; padding: 10px; page-break-inside: avoid; break-inside: avoid; }
        .label-title { font-size: 12px; font-weight: 700; margin-bottom: 3px; line-height: 1.25; }
        .label-meta { display: flex; justify-content: space-between; font-size: 10.5px; color: #334155; margin-bottom: 2px; }
        .label-specs { font-size: 10px; color: #475569; margin-bottom: 4px; }
        .label-barcode { margin-top: 4px; }
        @media print { body { margin: 6mm; } .sheet-head { display: none; } }
      </style>
    </head>
    <body>
      <div class="sheet-head">
        <span>Planilla Code 128 — Catálogo Electrónico</span>
        <span>${selectedProducts.value.length} productos · ${totalLabels.value} etiquetas</span>
      </div>
      <div class="grid">${cards.join('')}</div>
    </body>
  </html>`)
  win.document.close()
  win.focus()
  win.print()
}
</script>

<template>
  <BaseModal :open="open" title="Etiquetas en lote · Code 128" @close="emit('close')">
    <div class="batch-modal">
      <div class="controls-row">
        <label>
          Código a imprimir
          <select v-model="sourceMode">
            <option value="auto">Código de barras (si existe) o SKU</option>
            <option value="sku">Solo código SKU</option>
          </select>
        </label>
        <label>
          Copias por producto
          <input v-model.number="copiesPerProduct" type="number" min="1" max="10" />
        </label>
        <label>
          Columnas en hoja
          <select v-model.number="columns">
            <option :value="2">2 columnas</option>
            <option :value="3">3 columnas</option>
          </select>
        </label>
      </div>

      <div class="selection-bar">
        <span>
          Seleccionados: <strong>{{ selectedProducts.length }}</strong> de
          {{ products.length }} (Total a imprimir: <strong>{{ totalLabels }}</strong> etiquetas)
        </span>
        <div class="selection-btns">
          <button type="button" class="mini-btn" @click="toggleAll(true)">Marcar visibles</button>
          <button type="button" class="mini-btn" @click="toggleAll(false)">Limpiar</button>
        </div>
      </div>

      <div class="products-checklist">
        <label v-for="prod in products" :key="prod.id" class="check-row">
          <input
            type="checkbox"
            :checked="selectedIds.includes(prod.id)"
            @change="toggleOne(prod.id)"
          />
          <code>{{ prod.sku }}</code>
          <span class="check-name">{{ prod.name }}</span>
          <small class="check-bar">{{ prod.barcode || 'Sin EAN/barras (usará SKU)' }}</small>
        </label>
        <p v-if="!products.length" class="empty-msg">No hay productos visibles para etiquetar.</p>
      </div>

      <div class="modal-actions">
        <BaseButton variant="secondary" @click="emit('close')">Cerrar</BaseButton>
        <BaseButton :disabled="totalLabels === 0" @click="printBatch"
          ><Icono name="printer" :size="17" /> Imprimir planilla ({{ totalLabels }})
        </BaseButton>
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.batch-modal {
  display: grid;
  gap: 14px;
}
.controls-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 10px;
}
.controls-row label {
  display: grid;
  gap: 5px;
  font-size: 12.5px;
  font-weight: 600;
  color: #334155;
}
.controls-row select,
.controls-row input {
  padding: 8px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font: inherit;
}
.selection-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12.5px;
  color: #475569;
}
.selection-btns {
  display: flex;
  gap: 6px;
}
.mini-btn {
  padding: 5px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background: #f8fafc;
  cursor: pointer;
  font-size: 12px;
  font-weight: 600;
}
.products-checklist {
  max-height: 260px;
  overflow-y: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 8px;
  display: grid;
  gap: 6px;
}
.check-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}
.check-row:hover {
  background: #f8fafc;
}
.check-row code {
  background: #f1f5f9;
  padding: 2px 6px;
  border-radius: 4px;
  font-weight: 700;
}
.check-name {
  flex: 1;
  color: #0f172a;
}
.check-bar {
  font-size: 11.5px;
  color: #64748b;
}
.empty-msg {
  text-align: center;
  color: #64748b;
  font-size: 13px;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
