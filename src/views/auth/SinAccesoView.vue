<script setup>
import Marca from '@/components/ui/MarcaElectroStock.vue'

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
      <div class="err-brand"><Marca /></div>
      <span class="code">403</span>
      <h1>Acceso denegado</h1>
      <p>
        No tienes permiso para acceder a esta sección<span v-if="auth.user?.role">
          con el rol <strong>{{ auth.user.role }}</strong></span
        >.
      </p>
      <div class="actions">
        <RouterLink class="nx-btn solid" to="/">Volver al inicio</RouterLink>
        <button type="button" class="nx-btn" @click="salir">Cerrar sesión</button>
      </div>
    </section>
  </main>
</template>

<style scoped>
main {
  display: grid;
  place-items: center;
  min-height: 100dvh;
  background: radial-gradient(ellipse at top, #214f9e, #0c1c3a);
  padding: 20px;
}
.card {
  background: white;
  text-align: center;
  border-radius: 22px;
  width: min(490px, 100%);
  padding: 36px;
  box-shadow: 0 26px 80px #06173d47;
}
.err-brand {
  display: flex;
  justify-content: center;
  text-align: left;
}
.code {
  display: block;
  font-size: 70px;
  color: var(--blue);
  font-weight: 810;
  letter-spacing: -0.055em;
  margin-top: 20px;
}
h1 {
  margin: 0;
  font-size: 24px;
  letter-spacing: -0.04em;
}
p {
  color: var(--muted);
}
.actions {
  display: flex;
  gap: 10px;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 24px;
}
</style>
