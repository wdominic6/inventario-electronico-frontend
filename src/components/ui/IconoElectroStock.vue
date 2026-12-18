<script setup>
import sprite from '@/assets/icons/electrostock.svg?no-inline'
defineProps({ name: { type: String, required: true }, size: { type: Number, default: 19 } })
</script>
<template>
  <svg
    class="nx-icon"
    aria-hidden="true"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.85"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <use :href="sprite + '#' + name" />
  </svg>
</template>
