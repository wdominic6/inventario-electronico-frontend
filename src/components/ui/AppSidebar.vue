<script setup>
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useComunicacionStore } from '@/stores/comunicacion.store'

defineProps({
  abierto: { type: Boolean, default: false },
})

const emit = defineEmits(['cerrar'])
const auth = useAuthStore()
const comunicacion = useComunicacionStore()
const route = useRoute()

const todos = ['admin', 'almacen', 'ventas']
const almacen = ['admin', 'almacen']
const administrador = ['admin']

const grupos = [
  {
    id: 'catalogo',
    titulo: 'Catálogo',
    icono: 'M3 7h18v14H3z M3 11h18 M8 3h8v4',
    enlaces: [
      { label: 'Productos', to: '/catalogo', roles: todos },
      { label: 'Categorías', to: '/categorias', roles: todos },
      { label: 'Sucursales', to: '/sucursales', roles: todos },
      { label: 'Ubicaciones', to: '/ubicaciones', roles: todos },
      { label: 'Proveedores', to: '/proveedores', roles: todos },
    ],
  },
  {
    id: 'almacen',
    titulo: 'Almacén',
    icono: 'M3 10 12 4l9 6v11H3V10z M9 21v-7h6v7',
    enlaces: [
      { label: 'Movimientos', to: '/almacen', roles: almacen },
      { label: 'Entradas', to: '/almacen/entradas', roles: almacen },
      { label: 'Salidas', to: '/almacen/salidas', roles: almacen },
      { label: 'Traslados', to: '/almacen/traslados', roles: almacen },
      { label: 'Transferencias (Estados)', to: '/almacen/transferencias-estado', roles: almacen },
      { label: 'Historial', to: '/almacen/historial', roles: almacen },
    ],
  },
  {
    id: 'consultas',
    titulo: 'Consultas',
    icono: 'M11 11m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0 M20 20l-4-4',
    enlaces: [
      { label: 'Consulta de Stock', to: '/consultas/stock', roles: todos },
      { label: 'Disponibilidad por Sucursal', to: '/consultas/disponibilidad', roles: todos },
    ],
  },
  {
    id: 'reportes',
    titulo: 'Reportes',
    icono: 'M4 19V9 M10 19V5 M16 19v-8 M2 21h20',
    enlaces: [
      { label: 'Dashboard Gerencial', to: '/reportes/dashboard', roles: administrador },
      { label: 'Alertas de Stock', to: '/reportes/alertas', roles: todos },
      { label: 'Rotación ABC', to: '/reportes/rotacion', roles: administrador },
      { label: 'Kardex', to: '/reportes/kardex', roles: almacen },
    ],
  },
  {
    id: 'administracion',
    titulo: 'Administración',
    icono: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8a4 4 0 1 0 0 8 M17 11a4 4 0 0 1 0-8 M22 21v-2a4 4 0 0 0-3-3.87',
    enlaces: [
      { label: 'Usuarios', to: '/usuarios', roles: administrador },
      { label: 'Auditoría', to: '/usuarios/auditoria', roles: administrador },
    ],
  },
]

const rolActual = computed(() => auth.user?.role)
const gruposVisibles = computed(() =>
  grupos
    .map((grupo) => ({
      ...grupo,
      enlaces: grupo.enlaces.filter((enlace) => enlace.roles.includes(rolActual.value)),
    }))
    .filter((grupo) => grupo.enlaces.length > 0),
)

const grupoAbierto = ref(null)

function coincideRuta(destino) {
  const conParametro = ['/consultas/disponibilidad', '/reportes/kardex']
  return route.path === destino || (conParametro.includes(destino) && route.path.startsWith(`${destino}/`))
}

function grupoActivo(grupo) {
  return grupo.enlaces.some((enlace) => coincideRuta(enlace.to))
}

function alternarGrupo(id) {
  // Un único grupo abierto mantiene la barra lateral compacta.
  grupoAbierto.value = grupoAbierto.value === id ? null : id
}

// Al entrar directamente a una ruta, se abre su sección automáticamente.
watch(
  [() => route.path, rolActual],
  () => {
    const actual = gruposVisibles.value.find(grupoActivo)
    grupoAbierto.value = actual?.id ?? null
  },
  { immediate: true },
)

watch(
  () => auth.authenticated,
  (isAuth) => {
    if (isAuth) {
      comunicacion.refreshSummary()
    }
  },
  { immediate: true },
)
</script>

<template>
  <aside :class="['sidebar', { abierto }]" aria-label="Barra lateral">
    <div class="brand">
      <span class="logo" aria-hidden="true">◈</span>
      <div class="brand-text">
        <strong>Inventario Electrónico</strong>
        <small>Gestión logística y almacén</small>
      </div>
    </div>

    <div class="navigation-heading">NAVEGACIÓN</div>

    <nav aria-label="Navegación principal" class="navigation">
      <RouterLink
        v-if="todos.includes(rolActual)"
        to="/"
        class="home-link"
        :class="{ active: route.path === '/' }"
        @click="emit('cerrar')"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="m3 10 9-7 9 7v11h-6v-7H9v7H3z" />
        </svg>
        <span>Inicio</span>
      </RouterLink>

      <div v-for="grupo in gruposVisibles" :key="grupo.id" class="nav-group">
        <button
          type="button"
          class="group-button"
          :class="{ 'group-current': grupoActivo(grupo) }"
          :aria-expanded="grupoAbierto === grupo.id"
          :aria-controls="`items-${grupo.id}`"
          @click="alternarGrupo(grupo.id)"
        >
          <svg class="group-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path :d="grupo.icono" />
          </svg>
          <span class="group-title">{{ grupo.titulo }}</span>
          <svg class="chevron" :class="{ expanded: grupoAbierto === grupo.id }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        <div v-show="grupoAbierto === grupo.id" :id="`items-${grupo.id}`" class="group-items">
          <RouterLink
            v-for="enlace in grupo.enlaces"
            :key="enlace.to"
            :to="enlace.to"
            class="sub-link"
            :class="{ active: coincideRuta(enlace.to) }"
            @click="emit('cerrar')"
          >
            {{ enlace.label }}
          </RouterLink>
        </div>
      </div>
      <RouterLink
        v-if="todos.includes(rolActual)"
        to="/comunicaciones"
        class="home-link comm-link"
        :class="{ active: route.path === '/comunicaciones' }"
        @click="emit('cerrar')"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
        <span class="comm-label">Comunicación</span>
        <span v-if="comunicacion.summary.pending > 0" class="comm-badge">
          {{ comunicacion.summary.pending }}
        </span>
      </RouterLink>
    </nav>

    <div class="footer">Ingeniería de Software · 2026</div>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 252px;
  min-width: 252px;
  height: 100vh;
  position: sticky;
  top: 0;
  overflow-y: auto;
  background: #14243a;
  color: #e2ecf8;
  padding: 18px 12px;
  display: flex;
  flex-direction: column;
  scrollbar-width: thin;
  scrollbar-color: #486180 transparent;
}
.brand { display: flex; align-items: center; gap: 10px; padding: 7px 8px 20px; border-bottom: 1px solid #2a3c54; }
.brand-text { min-width: 0; }
.brand strong, .brand small { display: block; }
.brand strong { font-size: 14px; line-height: 1.3; white-space: nowrap; }
.brand small { margin-top: 4px; font-size: 11px; color: #a6bfdc; }
.logo { color: #93c5fd; font-size: 29px; line-height: 1; }
.navigation-heading { padding: 22px 10px 8px; font-size: 10px; font-weight: 600; letter-spacing: 1.4px; color: #8fa9c9; }
.navigation { display: flex; flex-direction: column; gap: 3px; }
.home-link, .group-button { width: 100%; min-height: 42px; display: flex; align-items: center; gap: 10px; border-radius: 8px; text-decoration: none; }
.home-link { padding: 9px 11px; color: #d4e1f1; font-size: 13px; font-weight: 500; }
.home-link svg, .group-icon { width: 18px; height: 18px; flex: none; }
.group-button { border: 0; background: transparent; color: #d4e1f1; padding: 9px 11px; font: inherit; text-align: left; cursor: pointer; }
.group-title { flex: 1; font-size: 13px; font-weight: 600; }
.group-icon { color: #9db4cf; }
.group-button:hover, .home-link:hover { background: #203854; }
.group-button.group-current { color: #93c5fd; }
.group-button.group-current .group-icon { color: #93c5fd; }
.home-link.active { background: #29486c; color: #fff; }
.comm-link { margin-top: 4px; }
.comm-label { flex: 1; }
.comm-badge {
  background: #ef4444;
  color: #fff;
  border-radius: 999px;
  padding: 2px 7px;
  font-size: 11px;
  font-weight: 700;
  line-height: 1.2;
}
.chevron { width: 15px; height: 15px; flex: none; color: #9db4cf; transition: transform 0.18s ease; }
.chevron.expanded { transform: rotate(180deg); }
.group-items { display: flex; flex-direction: column; gap: 2px; margin: 1px 0 5px 20px; padding: 2px 0 2px 12px; border-left: 1px solid #344c67; }
.sub-link { display: block; padding: 8px 10px; border-radius: 7px; font-size: 12.5px; line-height: 1.35; text-decoration: none; color: #c4d5e9; }
.sub-link:hover { background: #203854; color: white; }
.sub-link.active { background: #2b4b70; color: #fff; font-weight: 600; }
.home-link:focus-visible, .group-button:focus-visible, .sub-link:focus-visible { outline: 2px solid #93c5fd; outline-offset: 2px; }
.footer { margin-top: auto; padding: 18px 10px 2px; font-size: 11px; color: #8fa9c9; }
@media (max-width: 800px) {
  .sidebar { position: fixed; left: 0; top: 0; bottom: 0; z-index: 30; width: min(280px, 85vw); min-width: 0; transform: translateX(-100%); transition: transform 0.2s; }
  .sidebar.abierto { transform: translateX(0); }
}
@media (prefers-reduced-motion: reduce) {
  .chevron, .sidebar { transition: none; }
}
</style>
