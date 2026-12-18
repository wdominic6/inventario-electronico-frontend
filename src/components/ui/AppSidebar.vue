<script setup>
import { watch, ref } from 'vue'
import { useComunicacionStore } from '@/stores/comunicacion.store'
import { useNavegacion } from '@/components/ui/navegacion'
import Icono from '@/components/ui/IconoElectroStock.vue'
import Marca from '@/components/ui/MarcaElectroStock.vue'
const emit = defineEmits(['cerrar'])
const { grupos, activo } = useNavegacion()
const mensajes = useComunicacionStore()
const abierto = ref('')
watch(
  activo,
  () => {
    abierto.value = activo.value?.group
  },
  { immediate: true },
)
</script>
<template>
  <aside id="lateral" aria-label="Barra lateral">
    <div class="brand-row">
      <RouterLink to="/" aria-label="ElectroStock, inicio" @click="emit('cerrar')"
        ><Marca /></RouterLink
      ><button class="close" aria-label="Cerrar menú" @click="emit('cerrar')">
        <Icono name="x" />
      </button>
    </div>
    <nav aria-label="Navegación principal">
      <div class="eyebrow">Espacio de trabajo</div>
      <RouterLink class="nav-item" to="/" @click="emit('cerrar')"
        ><Icono name="house" />Inicio</RouterLink
      >
      <div v-for="g in grupos" :key="g.id">
        <button
          class="nav-item"
          :class="{ selected: g.label === activo?.group }"
          :aria-expanded="abierto === g.label"
          :aria-controls="g.id + '-links'"
          @click="abierto = abierto === g.label ? '' : g.label"
        >
          <Icono :name="g.icon" />{{ g.label
          }}<Icono name="chevron-down" :size="16" class="chevron" />
        </button>
        <div v-show="abierto === g.label" class="nested" :id="g.id + '-links'">
          <RouterLink
            v-for="l in g.links"
            :key="l.to"
            :to="l.to"
            :class="{ current: activo?.to === l.to }"
            @click="emit('cerrar')"
            >{{ l.label }}</RouterLink
          >
        </div>
      </div>
      <div class="eyebrow team">Equipo</div>
      <RouterLink to="/comunicaciones" class="nav-item" @click="emit('cerrar')"
        ><Icono name="messages-square" />Comunicación<span
          v-if="mensajes.summary.pending"
          class="count"
          >{{ mensajes.summary.pending }}</span
        ></RouterLink
      >
    </nav>
  </aside>
</template>
<style scoped>
aside {
  display: flex;
  flex-direction: column;
  position: sticky;
  top: 0;
  flex: 0 0 254px;
  height: 100dvh;
  background: linear-gradient(164deg, #112749, #0b1833 72%);
  color: #fff;
  padding: 0 15px;
  overflow: auto;
  scrollbar-width: thin;
  scrollbar-color: #3a526f transparent;
}
.brand-row {
  --brand-accent: #62e7d9;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #ffffff1a;
  padding: 26px 8px 24px;
}
a {
  text-decoration: none;
  color: inherit;
}
button {
  border: 0;
  background: none;
  text-align: left;
}
.close {
  display: none;
  padding: 9px;
}
nav {
  display: grid;
  gap: 5px;
  padding-bottom: 23px;
}
.eyebrow {
  color: #9bafcf;
  text-transform: uppercase;
  font-size: 10.5px;
  letter-spacing: 1.35px;
  font-weight: 660;
  margin: 26px 12px 8px;
}
.team {
  margin-top: 19px;
  border-top: 1px solid #ffffff1a;
  padding-top: 22px;
}
.nav-item {
  display: flex;
  align-items: center;
  gap: 13px;
  width: 100%;
  padding: 12px 14px;
  border-radius: 11px;
  color: #d8e3f7;
  font-size: 14px;
  font-weight: 530;
  min-height: 46px;
}
.nav-item svg {
  color: #a8bee0;
}
.nav-item:hover,
.nested a:hover,
.nav-item[aria-expanded='true'] {
  background: #ffffff10;
  color: white;
}
.nav-item.router-link-exact-active,
.nav-item.selected {
  background: #2859e7;
  color: white;
  box-shadow: 0 4px 14px #020c2225;
}
.selected svg,
.router-link-exact-active svg {
  color: white;
}
.count,
.chevron {
  margin-left: auto;
  transition: transform 0.18s;
}
[aria-expanded='true'] .chevron {
  transform: rotate(180deg);
}
.count {
  background: var(--mint);
  color: #082036;
  font-weight: 750;
  font-size: 12px;
  border-radius: 8px;
  padding: 1px 7px;
}
.nested {
  margin: 7px 0 5px 23px;
  border-left: 1px solid #385071;
  display: grid;
  padding-left: 10px;
  gap: 2px;
}
.nested a {
  font-size: 13.5px;
  color: #c5d6ee;
  border-radius: 8px;
  padding: 8px 12px;
  position: relative;
}
.nested .current {
  color: #57efda;
  background: #39d6cc12;
  font-weight: 630;
}
.current::before {
  content: '';
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--mint);
  position: absolute;
  left: -13.5px;
  top: calc(50% - 3px);
}
@media (max-width: 960px) {
  aside {
    position: fixed;
    z-index: 50;
    left: 0;
    top: 0;
    width: min(310px, 91vw);
  }
  .close {
    display: block;
    width: 44px;
    height: 44px;
  }
  aside {
    overscroll-behavior: contain;
    padding-top: env(safe-area-inset-top);
    padding-bottom: env(safe-area-inset-bottom);
  }
  .nested a {
    min-height: 44px;
    display: flex;
    align-items: center;
    font-size: 14px;
  }
}
</style>
