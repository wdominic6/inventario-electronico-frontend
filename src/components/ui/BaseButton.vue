<script setup>
defineProps({
  busy: Boolean,
  variant: { type: String, default: 'primary' },
  type: { type: String, default: 'button' },
  disabled: Boolean,
})
</script>
<template>
  <button
    :type="type"
    :disabled="busy || disabled"
    :aria-busy="busy"
    class="nx-btn"
    :class="variant === 'primary' ? 'solid' : variant"
  >
    <slot />
  </button>
</template>
