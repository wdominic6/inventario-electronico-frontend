import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authService } from '@/services/auth.service'
import { useConsultasStore } from '@/stores/consultas.store'
import { useReportesStore } from '@/stores/reportes.store'
import { useUsuariosStore } from '@/stores/usuarios.store'
import { useComunicacionStore } from '@/stores/comunicacion.store'

const unpack = (body) => body?.data ?? body

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const busy = ref(false)
  const hasToken = ref(Boolean(authService.tokenStorage.get()))
  let restorePromise = null

  const authenticated = computed(() => Boolean(user.value?.role && hasToken.value))

  function clearSession() {
    authService.tokenStorage.clear()
    hasToken.value = false
    user.value = null
    useConsultasStore().resetState()
    useReportesStore().resetState()
    useUsuariosStore().resetState()
    useComunicacionStore().resetState()
  }

  async function restore() {
    if (!authService.tokenStorage.get()) {
      hasToken.value = false
      user.value = null
      return false
    }
    hasToken.value = true
    if (restorePromise) return restorePromise

    restorePromise = (async () => {
      try {
        const result = unpack(await authService.me())
        user.value = result?.user ?? result
        return Boolean(user.value?.role)
      } catch {
        clearSession()
        return false
      } finally {
        restorePromise = null
      }
    })()

    return restorePromise
  }

  async function login(email, password) {
    busy.value = true
    try {
      const response = unpack(await authService.login({ email, password }))
      const token = response?.token ?? response?.access_token ?? response?.plainTextToken
      if (!token) throw new Error('La API no devolvió un token de acceso')
      authService.tokenStorage.set(token)
      hasToken.value = true
      if (response?.user?.role) {
        user.value = response.user
        return user.value
      }
      if (!(await restore())) throw new Error('No se pudo verificar la sesión')
      return user.value
    } catch (error) {
      clearSession()
      throw error
    } finally {
      busy.value = false
    }
  }

  async function logout() {
    try {
      if (authService.tokenStorage.get()) {
        await authService.logout()
      }
    } catch {
      // Si el token ya expiró o fue revocado, limpiamos igualmente el estado local
    } finally {
      clearSession()
    }
  }

  return { user, busy, authenticated, restore, login, logout, clearSession }
})
