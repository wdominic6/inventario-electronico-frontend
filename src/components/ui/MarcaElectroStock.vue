<script setup>
import logo from '@/assets/electrostock.svg'
import '@/assets/styles/base.css'
import { watch } from 'vue'
import { useRoute } from 'vue-router'
const route = useRoute()
watch(
  () => route.fullPath,
  () => {
    document.title = (route.meta.title || 'Inventario electrónico') + ' | ElectroStock'
  },
  { immediate: true, flush: 'post' },
)
</script>
<template>
  <span class="nx-brand"
    ><img :src="logo" width="40" height="40" alt="" /><span
      >Electro<span class="accent">Stock</span><small>Inventario electrónico</small></span
    ></span
  >
</template>
<style scoped>
.nx-brand {
  display: inline-flex;
  align-items: center;
  gap: 11px;
  font-size: 23px;
  font-weight: 790;
  letter-spacing: -0.85px;
  line-height: 1.1;
  color: inherit;
}
small {
  display: block;
  font-weight: 500;
  font-size: 11.8px;
  letter-spacing: 0.04px;
  opacity: 0.8;
  margin-top: 3px;
}
.accent {
  color: var(--brand-accent, var(--blue));
}
@media (max-width: 380px) {
  .nx-brand {
    font-size: 20px;
    gap: 7px;
  }
  .nx-brand img {
    width: 31px;
    height: 31px;
  }
  small {
    font-size: 10px;
  }
}
</style>
