<script setup>
import { ref, onBeforeUnmount } from 'vue'
import BaseModal from '@/components/ui/BaseModal.vue'
const prompt = ref(null)
let respond
function ask(title, message, action, danger = false) {
  prompt.value = { title, message, action, danger }
  return new Promise((resolve) => {
    respond = resolve
  })
}
function finish(ok) {
  prompt.value = null
  respond?.(ok)
  respond = null
}
onBeforeUnmount(() => finish(false))
defineExpose({ ask })
</script>
<template>
  <BaseModal :open="!!prompt" :title="prompt?.title" @close="finish(false)">
    <template v-if="prompt"
      ><p>{{ prompt.message }}</p>
      <div class="buttons">
        <button type="button" class="nx-btn" @click="finish(false)">Volver</button
        ><button
          type="button"
          class="nx-btn"
          :class="prompt.danger ? 'danger' : 'solid'"
          @click="finish(true)"
        >
          {{ prompt.action }}
        </button>
      </div></template
    >
  </BaseModal>
</template>
<style scoped>
p {
  margin: 0 0 24px;
  overflow-wrap: anywhere;
  color: var(--muted);
}
.buttons {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
}
</style>
