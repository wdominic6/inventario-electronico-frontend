import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth.store'
import { useRoute } from 'vue-router'
export const nombres = { admin: 'Administración', almacen: 'Almacén', ventas: 'Ventas' }
const todos = Object.keys(nombres)
const almacen = ['admin', 'almacen']
const admin = ['admin']
const link = (label, to, icon, roles = todos) => ({ label, to, icon, roles })
const secciones = [
  {
    id: 'catalogo',
    label: 'Catálogo',
    icon: 'boxes',
    links: [
      link('Productos', '/catalogo', 'package'),
      link('Categorías', '/categorias', 'layers'),
      link('Sucursales', '/sucursales', 'store'),
      link('Ubicaciones', '/ubicaciones', 'map-pin'),
      link('Proveedores', '/proveedores', 'truck'),
    ],
  },
  {
    id: 'almacen',
    label: 'Almacén',
    icon: 'warehouse',
    links: [
      link('Entradas', '/almacen/entradas', 'arrow-down-left', almacen),
      link('Salidas', '/almacen/salidas', 'arrow-up-right', almacen),
      link('Traslados', '/almacen/traslados', 'arrow-left-right', almacen),
      link('Transferencias', '/almacen/transferencias-estado', 'truck', almacen),
      link('Historial de movimientos', '/almacen/historial', 'history', almacen),
    ],
  },
  {
    id: 'consultas',
    label: 'Consultas',
    icon: 'scan-barcode',
    links: [
      link('Consulta de stock', '/consultas/stock', 'scan-barcode'),
      link('Disponibilidad por sucursal', '/consultas/disponibilidad', 'map-pin'),
    ],
  },
  {
    id: 'reportes',
    label: 'Reportes',
    icon: 'chart-column-big',
    links: [
      link('Dashboard gerencial', '/reportes/dashboard', 'chart-pie', admin),
      link('Alertas de stock', '/reportes/alertas', 'triangle-alert'),
      link('Rotación ABC', '/reportes/rotacion', 'chart-no-axes-combined', admin),
      link('Kardex', '/reportes/kardex', 'book-open-text', almacen),
    ],
  },
  {
    id: 'admin',
    label: 'Administración',
    icon: 'users-round',
    links: [
      link('Usuarios', '/usuarios', 'users-round', admin),
      link('Auditoría', '/usuarios/auditoria', 'shield-check', admin),
    ],
  },
]
export function useNavegacion() {
  const auth = useAuthStore(),
    route = useRoute()
  const grupos = computed(() =>
    secciones
      .map((g) => ({ ...g, links: g.links.filter((l) => l.roles.includes(auth.user?.role)) }))
      .filter((g) => g.links.length),
  )
  const destinos = computed(() =>
    [
      link('Inicio', '/', 'house'),
      ...grupos.value.flatMap((g) => g.links.map((l) => ({ ...l, group: g.label }))),
      link('Comunicación', '/comunicaciones', 'messages-square'),
    ].filter((l) => l.roles.includes(auth.user?.role)),
  )
  const activo = computed(
    () =>
      destinos.value.find(
        (l) =>
          l.to === route.path.replace(/\/$/, '') ||
          (['/reportes/kardex', '/consultas/disponibilidad'].includes(l.to) &&
            route.path.startsWith(l.to + '/')),
      ) || destinos.value[0],
  )
  return { grupos, destinos, activo }
}
