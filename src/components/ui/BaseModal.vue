<script setup>
import { ref, watch } from 'vue'
import Icono from '@/components/ui/IconoElectroStock.vue'
const props = defineProps({ open: Boolean, title: String })
const emit = defineEmits(['close'])
const box = ref(null)
watch(
  [box, () => props.open],
  ([el, open]) => {
    if (!el) return
    if (open && !el.open) {
      el.showModal()
      el.scrollTop = 0
    }
    if (!open && el.open) el.close()
  },
  { flush: 'post' },
)
</script>
<template>
  <dialog
    ref="box"
    class="nx-dialog"
    :aria-label="title"
    @click.self="emit('close')"
    @cancel.prevent="emit('close')"
  >
    <div v-if="open" class="inside">
      <header>
        <h3>{{ title }}</h3>
        <button
          class="nx-btn square"
          type="button"
          aria-label="Cerrar ventana"
          @click="emit('close')"
        >
          <Icono name="x" />
        </button>
      </header>
      <div class="dialog-space"><slot /></div>
    </div>
  </dialog>
</template>
<style scoped>
header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  position: sticky;
  top: 0;
  z-index: 2;
  background: white;
  border-bottom: 1px solid var(--line);
  gap: 10px;
  padding: 16px 22px;
}
h3 {
  font-size: 19px;
  letter-spacing: -0.025em;
  margin: 0;
}
.dialog-space {
  padding: 22px;
}
@media (max-width: 600px) {
  header,
  .dialog-space {
    padding: 15px;
  }
}
</style>
