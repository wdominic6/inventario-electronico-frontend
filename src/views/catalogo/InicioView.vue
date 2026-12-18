<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import { useComunicacionStore } from '@/stores/comunicacion.store'
import { useNavegacion } from '@/components/ui/navegacion'
import Icono from '@/components/ui/IconoElectroStock.vue'
const auth = useAuthStore()
const mensajes = useComunicacionStore()
const { destinos } = useNavegacion()
const nombre = computed(() => auth.user?.name?.trim()?.split(/\s/)[0])
const date = new Intl.DateTimeFormat('es-PE', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
}).format(new Date())
const accesos = computed(() => {
  const paths =
    auth.user?.role === 'ventas'
      ? ['/catalogo', '/consultas/disponibilidad', '/reportes/alertas', '/sucursales']
      : ['/catalogo', '/almacen/entradas', '/almacen/salidas', '/almacen/traslados']
  return paths.map((p) => destinos.value.find((l) => l.to === p)).filter(Boolean)
})
const opciones = [
  ['/reportes/dashboard', 'Revisa los indicadores de inventario y el valor por sede.'],
  ['/reportes/alertas', 'Identifica productos que necesitan reposición.'],
  ['/almacen/transferencias-estado', 'Consulta solicitudes, despachos y recepciones.'],
  ['/almacen/historial', 'Busca movimientos por fecha y sucursal.'],
  ['/consultas/disponibilidad', 'Encuentra productos por sucursal y estante.'],
  ['/categorias', 'Explora cómo se organiza el catálogo.'],
  ['/proveedores', 'Consulta el directorio y los datos de contacto.'],
  ['/ubicaciones', 'Localiza estantes, niveles y casilleros.'],
]
const more = computed(() =>
  opciones
    .map(([path, description]) => ({ ...destinos.value.find((d) => d.to === path), description }))
    .filter((d) => d.to && !accesos.value.some((a) => a.to === d.to))
    .slice(0, 3),
)
</script>
<template>
  <section class="home">
    <div class="hero">
      <div class="hero-copy">
        <div class="nx-row date"><Icono name="calendar-days" :size="16" />{{ date }}</div>
        <h1>Hola{{ nombre ? ', ' + nombre : '' }}<span>.</span></h1>
        <p>Encuentra productos y revisa el stock de cada sucursal.</p>
        <RouterLink to="/consultas/stock" class="nx-btn"
          ><Icono name="scan-barcode" />Consultar stock</RouterLink
        >
      </div>
      <img src="@/assets/componentes.webp" alt="" />
    </div>
    <h2>Accesos rápidos</h2>
    <div class="shortcuts">
      <RouterLink v-for="l in accesos" :key="l.to" :to="l.to"
        ><span class="tile"><Icono :name="l.icon" :size="24" /></span><strong>{{ l.label }}</strong
        ><Icono class="arrow" name="arrow-right" :size="17"
      /></RouterLink>
    </div>
    <div class="below">
      <div>
        <h2>Más herramientas</h2>
        <div class="links">
          <RouterLink v-for="l in more" :key="l.to" :to="l.to"
            ><Icono :name="l.icon" :size="21" />
            <div>
              <strong>{{ l.label }}</strong
              ><small>{{ l.description }}</small>
            </div>
            <Icono class="arrow" name="chevron-right" :size="18"
          /></RouterLink>
        </div>
      </div>
      <div>
        <h2>Comunicación</h2>
        <RouterLink class="team-card" to="/comunicaciones"
          ><div class="nx-row">
            <span class="tile"><Icono name="messages-square" :size="22" /></span
            ><strong>Mensajes del equipo</strong>
          </div>
          <p v-if="mensajes.summary.pending">
            <b>{{ mensajes.summary.pending }}</b>
            {{ mensajes.summary.pending === 1 ? 'mensaje pendiente' : 'mensajes pendientes'
            }}<small v-if="mensajes.summary.urgent_pending"
              >Urgentes sin resolver · {{ mensajes.summary.urgent_pending }}</small
            >
          </p>
          <p v-else>Coordina reposiciones y traslados con el equipo de ventas y almacén.</p>
          <span class="nx-row go">Abrir mensajes <Icono name="arrow-right" :size="17" /></span
        ></RouterLink>
      </div>
    </div>
  </section>
</template>
<style scoped>
.hero {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  display: flex;
  align-items: center;
  padding: clamp(24px, 2.6vw, 46px);
  background: linear-gradient(112deg, #102647 3%, #16457a 61%, #148796);
  border-radius: 22px;
  color: white;
}
.hero::before,
.hero::after {
  content: '';
  position: absolute;
  z-index: -1;
}
.hero::before {
  inset: 0;
  background: radial-gradient(#ffffff45 1px, transparent 1px);
  background-size: 18px 18px;
  mask-image: linear-gradient(90deg, transparent 20%, black);
}
.hero::after {
  width: 36%;
  right: 1%;
  border-radius: 50%;
  aspect-ratio: 1;
  box-shadow:
    0 0 0 1px #ffffff30,
    0 0 0 45px #ffffff06,
    0 0 0 46px #ffffff08,
    0 0 0 95px #ffffff05,
    0 0 0 96px #ffffff06;
}
.hero-copy {
  width: 64%;
}
.date {
  color: #d6e7ff;
  font-size: 13px;
  font-weight: 510;
  display: flex;
}
.date svg {
  color: #5de9d7;
}
h1 {
  font-size: clamp(30px, 3vw, 52px);
  letter-spacing: -0.045em;
  line-height: 1.15;
  margin: 14px 0 6px;
  overflow-wrap: anywhere;
}
h1 span {
  color: var(--mint);
}
.hero p {
  color: #d9e6ff;
  margin: 0 0 22px;
  font-size: 15px;
}
.hero img {
  position: absolute;
  right: 4%;
  width: 30%;
  height: 88%;
  object-fit: contain;
  filter: drop-shadow(0 15px 12px #0b153950);
}
.hero a {
  color: #163789;
}
h2 {
  font-size: 19px;
  letter-spacing: -0.025em;
  margin: 26px 0 14px;
}
.shortcuts,
.below {
  display: grid;
  gap: 16px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
.shortcuts a,
.links,
.team-card {
  background: white;
  border: 1px solid var(--line);
  box-shadow: var(--shadow);
  border-radius: var(--radius);
}
.shortcuts a,
.links a,
.team-card {
  display: flex;
  align-items: center;
  gap: 13px;
  text-decoration: none;
  color: inherit;
  padding: 20px;
  min-width: 0;
  font-size: 15px;
}
.tile {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  background: var(--pale);
  color: var(--blue);
  border-radius: 13px;
  flex: none;
}
.shortcuts a:nth-child(2) .tile {
  background: #daf8f0;
  color: var(--green);
}
.shortcuts a:nth-child(3) .tile {
  background: #fff0dd;
  color: #b65100;
}
.shortcuts a:nth-child(4) .tile {
  background: #eee8ff;
  color: #7146cb;
}
.arrow {
  margin-left: auto;
  color: #7689a3;
}
.shortcuts a:hover,
.team-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 14px #2a53ad10;
  border-color: #b1c7fa;
}
a:hover .arrow {
  color: var(--blue);
}
.below {
  grid-template-columns: 1.65fr 1fr;
  gap: 22px;
}
.below > div {
  display: flex;
  flex-direction: column;
}
.links,
.team-card {
  flex: 1;
  overflow: hidden;
}
.links a {
  padding: 15px 21px;
  font-size: 14px;
  gap: 16px;
}
.links a > svg:first-child {
  color: var(--blue);
}
.links a:hover {
  background: #f6f9ff;
}
.links a + a {
  border-top: 1px solid var(--line);
}
small,
.team-card p {
  color: var(--muted);
  display: block;
  font-size: 13px;
  line-height: 1.5;
  margin-top: 3px;
}
.team-card {
  flex-direction: column;
  align-items: start;
  gap: 12px;
  padding: 22px;
}
.team-card p {
  font-size: 14px;
}
.team-card b {
  display: block;
  font-size: 28px;
  color: var(--ink);
}
.team-card small {
  color: var(--red);
}
.go {
  margin-top: auto;
  font-size: 14px;
  font-weight: 640;
  color: var(--blue);
}
@media (max-width: 1250px) {
  .shortcuts a {
    padding: 15px;
    gap: 9px;
    font-size: 14px;
  }
  .shortcuts {
    gap: 10px;
  }
  .shortcuts .arrow {
    display: none;
  }
  .tile {
    width: 36px;
    height: 36px;
  }
}
@media (max-width: 760px), (min-width: 961px) and (max-width: 1070px) {
  .shortcuts {
    grid-template-columns: 1fr 1fr;
  }
  .below {
    grid-template-columns: 1fr;
    gap: 0;
  }
}
@media (max-width: 590px) {
  .hero-copy {
    width: 100%;
  }
  .hero img {
    width: clamp(76px, 24vw, 115px);
    height: 90px;
    right: 13px;
    top: 12px;
  }
  .hero p {
    font-size: 14px;
    width: 100%;
    margin-top: 24px;
  }
  .date,
  h1 {
    max-width: calc(100% - clamp(76px, 24vw, 115px));
  }
  h1 {
    font-size: 27px;
  }
  .hero {
    padding: 20px;
  }
  .shortcuts a {
    flex-direction: column;
    align-items: start;
    padding: 14px;
  }
  .links a {
    padding: 15px;
  }
}
@media (max-width: 590px) {
  .hero::after {
    top: 3%;
    right: -2%;
  }
  .date {
    min-height: 20px;
  }
  .hero-copy p {
    font-size: 14px;
  }
  .shortcuts a {
    overflow-wrap: anywhere;
  }
  .shortcuts strong {
    font-size: 13.5px;
  }
  .hero a {
    min-height: 46px;
  }
}
</style>
