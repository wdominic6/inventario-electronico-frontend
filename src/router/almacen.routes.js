// Rutas de Carlos: UI, autenticación, catálogo, usuarios y movimientos.
// Mantener src/router/index.js intacto. La seguridad real también se aplica en Laravel.
import { useAuthStore } from '@/stores/auth.store'
import { tokenStorage } from '@/services/api'
import MainLayout from '@/layouts/MainLayout.vue'
import AuthLayout from '@/layouts/AuthLayout.vue'
import LoginView from '@/views/auth/LoginView.vue'
import SinAccesoView from '@/views/auth/SinAccesoView.vue'
import NoEncontradoView from '@/views/auth/NoEncontradoView.vue'
import InicioView from '@/views/catalogo/InicioView.vue'
import GestionView from '@/views/catalogo/GestionView.vue'
import AlmacenView from '@/views/movimientos/AlmacenView.vue'
import MovimientoFormView from '@/views/movimientos/MovimientoFormView.vue'
import HistorialView from '@/views/movimientos/HistorialView.vue'
import TransferenciasEstadoView from '@/views/movimientos/TransferenciasEstadoView.vue'

const all = ['admin', 'almacen', 'ventas']
const warehouse = ['admin', 'almacen']

const protect = (roles) => async () => {
  const auth = useAuthStore()
  if (!tokenStorage.get()) return { path: '/login' }
  if (!auth.authenticated && !(await auth.restore())) return { path: '/login' }
  if (!roles.includes(auth.user?.role)) return { path: '/sin-acceso' }
  return true
}

const redirectIfAuthenticated = async () => {
  const auth = useAuthStore()
  if (!tokenStorage.get()) return true
  if (auth.authenticated || (await auth.restore())) return { path: '/' }
  return true
}

export default [
  {
    path: '/login',
    component: AuthLayout,
    beforeEnter: redirectIfAuthenticated,
    children: [
      { path: '', name: 'login', component: LoginView, meta: { title: 'Iniciar sesión' } },
    ],
  },
  {
    path: '/sin-acceso',
    name: 'sin-acceso',
    component: SinAccesoView,
    meta: { title: 'Acceso denegado' },
  },
  {
    path: '/',
    component: MainLayout,
    beforeEnter: protect(all),
    children: [
      { path: '', name: 'inicio', component: InicioView, meta: { title: 'Inicio' } },
      {
        path: 'catalogo',
        name: 'catalogo',
        component: GestionView,
        meta: { resource: 'products', title: 'Catálogo de Productos' },
      },
      {
        path: 'categorias',
        name: 'categorias',
        component: GestionView,
        meta: { resource: 'categories', title: 'Categorías' },
      },
      {
        path: 'sucursales',
        name: 'sucursales',
        component: GestionView,
        meta: { resource: 'branches', title: 'Sucursales' },
        beforeEnter: protect(all),
      },
      {
        path: 'ubicaciones',
        name: 'ubicaciones',
        component: GestionView,
        meta: { resource: 'locations', title: 'Ubicaciones' },
      },
      {
        path: 'proveedores',
        name: 'proveedores',
        component: GestionView,
        meta: { resource: 'suppliers', title: 'Proveedores' },
      },
      {
        path: 'almacen',
        name: 'almacen',
        component: AlmacenView,
        meta: { title: 'Movimientos de Almacén' },
        beforeEnter: protect(warehouse),
      },
      {
        path: 'almacen/entradas',
        name: 'entradas',
        component: MovimientoFormView,
        meta: { movementType: 'entry', title: 'Entrada de Inventario' },
        beforeEnter: protect(warehouse),
      },
      {
        path: 'almacen/salidas',
        name: 'salidas',
        component: MovimientoFormView,
        meta: { movementType: 'exit', title: 'Salida de Inventario' },
        beforeEnter: protect(warehouse),
      },
      {
        path: 'almacen/traslados',
        name: 'traslados',
        component: MovimientoFormView,
        meta: { movementType: 'transfer', title: 'Traslados entre Sucursales' },
        beforeEnter: protect(warehouse),
      },
      {
        path: 'almacen/historial',
        name: 'historial',
        component: HistorialView,
        meta: { title: 'Historial de Movimientos' },
        beforeEnter: protect(warehouse),
      },
      {
        path: 'almacen/transferencias-estado',
        name: 'transferencias-estado',
        component: TransferenciasEstadoView,
        meta: { title: 'Transferencias por Estados' },
        beforeEnter: protect(warehouse),
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'no-encontrado',
    component: NoEncontradoView,
    meta: { title: 'Página no encontrada' },
  },
]
