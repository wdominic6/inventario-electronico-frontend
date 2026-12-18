<script setup>
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import AppSidebar from '@/components/ui/AppSidebar.vue'
import AppHeader from '@/components/ui/AppHeader.vue'
import { useComunicacionStore } from '@/stores/comunicacion.store'
import '@/assets/styles/workspace.css'
import { useTablasMoviles } from '@/components/ui/tablasMoviles'
const main = ref(null)
useTablasMoviles(main)
const mensajes = useComunicacionStore()
const query = window.matchMedia('(max-width:960px)')
const mobile = ref(query.matches),
  drawer = ref(false),
  hidden = ref(false)
const route = useRoute()
function resize() {
  mobile.value = query.matches
  drawer.value = false
}
function toggle() {
  if (mobile.value) drawer.value = !drawer.value
  else hidden.value = !hidden.value
}
watch(drawer, async (val) => {
  await nextTick()
  document.querySelector(val ? '#lateral .close' : '#menu-toggle')?.focus()
})
watch(
  () => route.path,
  () => {
    drawer.value = false
    window.scrollTo(0, 0)
  },
)
onMounted(() => {
  query.addEventListener('change', resize)
  mensajes.refreshSummary()
})
onBeforeUnmount(() => query.removeEventListener('change', resize))
</script>
<template>
  <div class="layout" @keydown.esc="drawer = false">
    <div v-if="drawer" class="veil" @click="drawer = false"></div>
    <AppSidebar v-show="mobile ? drawer : !hidden" @cerrar="drawer = false" />
    <div class="body" :inert="drawer">
      <a class="skip nx-btn solid" href="#contenido" @click.prevent="main.focus()"
        >Ir al contenido</a
      >
      <AppHeader :expanded="mobile ? drawer : !hidden" @toggle="toggle" />
      <main id="contenido" ref="main" tabindex="-1" class="nx-work"><RouterView /></main>
    </div>
  </div>
</template>
<style scoped>
.layout {
  display: flex;
  min-height: 100dvh;
}
.body {
  flex: 1;
  min-width: 0;
}
.veil {
  position: fixed;
  inset: 0;
  background: #06143188;
  z-index: 49;
  backdrop-filter: blur(3px);
}
:global(body:has(.veil)) {
  overflow: hidden;
}
main {
  padding: var(--gutter);
  margin: auto;
  max-width: 1780px;
  outline: none;
}
.skip {
  position: fixed;
  top: -100px;
  left: 8px;
  z-index: 51;
}
.skip:focus {
  top: 8px;
}
@media (max-width: 960px) {
  .layout {
    padding-inline: env(safe-area-inset-left) env(safe-area-inset-right);
  }
  main {
    padding-bottom: calc(var(--gutter) + env(safe-area-inset-bottom));
  }
}
</style>
