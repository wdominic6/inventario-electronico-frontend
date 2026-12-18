<script setup>
import Icono from '@/components/ui/IconoElectroStock.vue'

import { computed, ref, watch } from 'vue'
import BaseModal from '@/components/ui/BaseModal.vue'
import BaseButton from '@/components/ui/BaseButton.vue'
import { generateCode128Svg } from '@/utils/code128'

const props = defineProps({
  open: Boolean,
  product: { type: Object, default: null },
})

const emit = defineEmits(['close'])

const sourceField = ref('auto')
const copies = ref(1)

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      sourceField.value = props.product?.barcode ? 'barcode' : 'sku'
      copies.value = 1
    }
  },
)

const hasBarcode = computed(() => Boolean(props.product?.barcode))

const codeValue = computed(() => {
  if (!props.product) return ''
  if (sourceField.value === 'barcode' && props.product.barcode) {
    return props.product.barcode
  }
  return props.product.sku || props.product.barcode || ''
})

const specsSummary = computed(() => {
  const specs = props.product?.specs
  if (!specs || typeof specs !== 'object') return ''
  const entries = [
    specs.voltage ? `V: ${specs.voltage}` : null,
    specs.current ? `I: ${specs.current}` : null,
    specs.resistance ? `R: ${specs.resistance}` : null,
    specs.tolerance ? `Tol: ${specs.tolerance}` : null,
    specs.package_type ? `Enc: ${specs.package_type}` : null,
  ].filter(Boolean)
  return entries.slice(0, 4).join(' · ')
})

const barcodeSvg = computed(() =>
  generateCode128Svg(codeValue.value, { height: 68, moduleWidth: 2, showText: true }),
)

function escapeHtml(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function printLabels() {
  if (!props.product) return
  const count = Math.min(Math.max(Number(copies.value) || 1, 1), 12)
  const categoryName = props.product.category?.name || ''
  const brandModel = [props.product.brand, props.product.model].filter(Boolean).join(' · ')
  const svg = barcodeSvg.value

  const cardHtml = `
    <div class="label-card">
      <div class="label-title">${escapeHtml(props.product.name)}</div>
      <div class="label-meta">
        <span>SKU: <strong>${escapeHtml(props.product.sku)}</strong></span>
        ${categoryName ? `<span>${escapeHtml(categoryName)}</span>` : ''}
      </div>
      ${brandModel ? `<div class="label-sub">${escapeHtml(brandModel)}</div>` : ''}
      ${specsSummary.value ? `<div class="label-specs">${escapeHtml(specsSummary.value)}</div>` : ''}
      <div class="label-barcode">${svg}</div>
    </div>
  `

  const win = window.open('', '_blank', 'width=820,height=640')
  if (!win) return

  win.document.write(`<!doctype html>
  <html lang="es">
    <head>
      <meta charset="utf-8" />
      <title>Etiqueta ${escapeHtml(props.product.sku)}</title>
      <style>
        * { box-sizing: border-box; }
        body { font-family: system-ui, -apple-system, sans-serif; margin: 16px; color: #0f172a; }
        .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 14px; }
        .label-card { border: 1px dashed #64748b; border-radius: 8px; padding: 12px; page-break-inside: avoid; }
        .label-title { font-size: 13px; font-weight: 700; margin-bottom: 4px; }
        .label-meta { display: flex; justify-content: space-between; font-size: 11px; color: #334155; margin-bottom: 3px; }
        .label-sub, .label-specs { font-size: 10.5px; color: #475569; margin-bottom: 4px; }
        .label-barcode { margin-top: 6px; }
        @media print { body { margin: 8mm; } }
      </style>
    </head>
    <body>
      <div class="grid">${Array.from({ length: count }, () => cardHtml).join('')}</div>
    </body>
  </html>`)
  win.document.close()
  win.focus()
  win.print()
}
</script>

<template>
  <BaseModal :open="open" title="Etiqueta de producto · Code 128" @close="emit('close')">
    <div v-if="product" class="label-modal">
      <div class="controls">
        <label>
          Valor codificado
          <select v-model="sourceField">
            <option value="sku">SKU ({{ product.sku }})</option>
            <option v-if="hasBarcode" value="barcode">
              Código de barras ({{ product.barcode }})
            </option>
          </select>
        </label>
        <label>
          Copias a imprimir
          <input v-model.number="copies" type="number" min="1" max="12" />
        </label>
      </div>

      <div class="preview-card">
        <div class="preview-head">
          <strong>{{ product.name }}</strong>
          <span class="sku-badge">{{ product.sku }}</span>
        </div>
        <p v-if="product.brand || product.model" class="meta">
          {{ [product.brand, product.model].filter(Boolean).join(' · ') }}
          <span v-if="product.category?.name"> · {{ product.category.name }}</span>
        </p>
        <p v-if="specsSummary" class="specs">{{ specsSummary }}</p>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div class="svg-wrap" v-html="barcodeSvg" />
      </div>

      <div class="modal-actions">
        <BaseButton variant="secondary" @click="emit('close')">Cerrar</BaseButton>
        <BaseButton @click="printLabels"
          ><Icono name="printer" :size="17" /> Imprimir etiqueta{{
            copies > 1 ? 's' : ''
          }}</BaseButton
        >
      </div>
    </div>
  </BaseModal>
</template>

<style scoped>
.label-modal {
  display: grid;
  gap: 16px;
}
.controls {
  display: grid;
  grid-template-columns: 1fr 140px;
  gap: 12px;
}
.controls label {
  display: grid;
  gap: 6px;
  font-size: 13px;
  font-weight: 600;
  color: #334155;
}
.controls select,
.controls input {
  padding: 9px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  font: inherit;
}
.preview-card {
  border: 1px dashed #94a3b8;
  border-radius: 10px;
  padding: 16px;
  background: #f8fafc;
}
.preview-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  color: #0f172a;
}
.sku-badge {
  background: #e2e8f0;
  color: #1e293b;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
}
.meta,
.specs {
  margin: 6px 0 0;
  font-size: 12.5px;
  color: #475569;
}
.svg-wrap {
  margin-top: 12px;
  background: #fff;
  padding: 10px;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  max-width: 420px;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
@media (max-width: 560px) {
  .controls {
    grid-template-columns: 1fr;
  }
}
</style>
