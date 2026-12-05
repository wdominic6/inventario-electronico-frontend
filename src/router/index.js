import { createRouter, createWebHistory } from 'vue-router'
import almacenRoutes from './almacen.routes'
import ventasReportesRoutes from './ventas-reportes.routes'
import { useAuthStore } from '@/stores/auth.store'
import { setUnauthorizedHandler, tokenStorage } from '@/services/api'

// Protección de las rutas de William según los roles autorizados.
async function protegerRutaEquipo(to) {
  const auth = useAuthStore()

  if (!tokenStorage.get()) {
    return '/login'
  }

  if (!auth.authenticated) {
    const sesionValida = await auth.restore()

    if (!sesionValida) {
      return '/login'
    }
  }

  const rolesPermitidos = to.meta.roles

  if (Array.isArray(rolesPermitidos) && !rolesPermitidos.includes(auth.user?.role)) {
    return '/sin-acceso'
  }

  return true
}

// Clonar el arreglo de rutas para no mutar en caliente la definición importada.
const routes = almacenRoutes.map((ruta) => {
  if (ruta.path === '/' && Array.isArray(ruta.children)) {
    return {
      ...ruta,
      children: [
        ...ruta.children,
        ...ventasReportesRoutes.map((subruta) => ({
          ...subruta,
          beforeEnter: protegerRutaEquipo,
        })),
      ],
    }
  }
  return ruta
})

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

setUnauthorizedHandler(() => {
  const auth = useAuthStore()
  auth.clearSession()
  if (router.currentRoute.value.path !== '/login') {
    router.replace('/login')
  }
})

router.afterEach((to) => {
  document.title = to.meta?.title
    ? `${to.meta.title} | Inventario Electrónico`
    : 'Inventario Electrónico | Grupo 6'
})

export default router
