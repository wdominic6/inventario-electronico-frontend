<script setup>
import { computed, ref } from 'vue'
const model = defineModel({ type: String, required: true })
defineProps({ disabled: Boolean })
const fields = [
  ['voltage', 'Voltaje', '5 V'],
  ['package_type', 'Encapsulado', 'DIP-8'],
  ['resistance', 'Resistencia', '10 kΩ'],
  ['tolerance', 'Tolerancia', '±1 %'],
  ['power', 'Potencia', '0.25 W'],
  ['current', 'Corriente', '2 A'],
]
const parsed = computed(() => {
  try {
    const value = JSON.parse(model.value || '{}')
    return value && typeof value === 'object' && !Array.isArray(value) ? value : null
  } catch {
    return null
  }
})
const advanced = ref(!parsed.value)
const extra = computed(() =>
  Object.keys(parsed.value || {}).filter((k) => !fields.some(([key]) => key === k)),
)
function change(key, value) {
  if (!parsed.value) return
  const next = { ...parsed.value }
  if (value === '') delete next[key]
  else next[key] = value
  model.value = JSON.stringify(next, null, 2)
}
</script>
<template>
  <fieldset :disabled="disabled">
    <legend>Especificaciones técnicas</legend>
    <div v-if="!advanced && parsed" class="fields">
      <label v-for="[key, title, example] in fields" :key="key"
        >{{ title }}
        <input
          type="text"
          :placeholder="'Ej. ' + example"
          :value="parsed[key] ?? ''"
          :disabled="typeof parsed[key] === 'object' && parsed[key] !== null"
          @input="change(key, $event.target.value)"
        />
      </label>
    </div>
    <p v-if="extra.length && !advanced">
      Se conservan otros campos en el editor avanzado ({{ extra.join(', ') }}).
    </p>
    <label v-if="advanced"
      >Objeto JSON
      <textarea
        v-model="model"
        rows="5"
        spellcheck="false"
        placeholder='{"voltage":"5V"}'
      ></textarea>
      <small v-if="!parsed" role="alert">Revisa las comillas y llaves del objeto JSON.</small>
    </label>
    <button type="button" :disabled="!parsed" @click="advanced = !advanced">
      {{ advanced ? 'Volver al formulario' : 'Editar JSON avanzado' }}
    </button>
  </fieldset>
</template>
<style scoped>
fieldset {
  margin: 0;
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 13px 15px;
  min-width: 0;
  background: #f7faff;
}
legend {
  font-weight: 650;
  color: var(--ink);
  padding: 0 5px;
}
.fields {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 11px;
}
label {
  display: grid;
  gap: 5px;
  min-width: 0;
}
button {
  color: var(--deep);
  font-weight: 600;
  font-size: 13px;
  margin-top: 10px;
  background: none;
  border: 0;
  padding: 4px 0;
}
p {
  color: var(--muted);
  font-size: 13px;
  margin: 10px 0 0;
  overflow-wrap: anywhere;
}
small {
  color: var(--red);
}
@media (max-width: 600px) {
  .fields {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
