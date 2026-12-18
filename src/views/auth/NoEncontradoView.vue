<script setup>
import Marca from '@/components/ui/MarcaElectroStock.vue'

import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { tokenStorage } from '@/services/api'

const auth = useAuthStore()
const hasSession = computed(() => auth.authenticated || Boolean(tokenStorage.get()))
</script>

<template>
  <main class="not-found">
    <section class="card" role="alert">
      <div class="err-brand"><Marca /></div>
      <span class="code">404</span>
      <h1>Página no encontrada</h1>
      <p>
        La dirección solicitada no existe o fue movida dentro del sistema de gestión logística e
        inventario.
      </p>
      <div class="actions">
        <RouterLink v-if="hasSession" class="nx-btn solid" to="/">Ir al panel principal</RouterLink>
        <RouterLink v-else class="nx-btn solid" to="/login">Ir a iniciar sesión</RouterLink>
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
