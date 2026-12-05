<script setup>
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

const auth = useAuthStore()
const router = useRouter()

async function salir() {
  try {
    await auth.logout()
  } finally {
    router.push('/login')
  }
}
</script>

<template>
  <main class="denied">
    <section class="card" role="alert">
      <h1>Acceso denegado</h1>
      <p>
        No tienes permiso para acceder a esta sección<span v-if="auth.user?.role">
          con el rol <strong>{{ auth.user.role }}</strong></span
        >.
      </p>
      <div class="actions">
        <RouterLink class="primary" to="/">Volver al inicio</RouterLink>
        <button type="button" class="secondary" @click="salir">Cerrar sesión</button>
      </div>
    </section>
  </main>
</template>

<style scoped>
.denied {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: #f8fafc;
}
.card {
  width: 100%;
  max-width: 460px;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 32px;
  text-align: center;
}
h1 {
  margin: 0 0 12px;
  color: #14243a;
  font-size: 24px;
}
p {
  margin: 0 0 24px;
  color: #64748b;
  line-height: 1.5;
}
.actions {
  display: flex;
  justify-content: center;
  gap: 12px;
  flex-wrap: wrap;
}
.primary,
.secondary {
  padding: 10px 18px;
  border-radius: 8px;
  font: inherit;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}
.primary {
  background: #2563eb;
  color: #fff;
  border: 1px solid #2563eb;
}
.secondary {
  background: #fff;
  color: #334155;
  border: 1px solid #cbd5e1;
}
</style>
