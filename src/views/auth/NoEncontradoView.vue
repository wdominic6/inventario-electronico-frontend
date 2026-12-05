<script setup>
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
      <span class="code">404</span>
      <h1>Página no encontrada</h1>
      <p>
        La dirección solicitada no existe o fue movida dentro del sistema de gestión logística e
        inventario.
      </p>
      <div class="actions">
        <RouterLink v-if="hasSession" class="primary" to="/">Ir al panel principal</RouterLink>
        <RouterLink v-else class="primary" to="/login">Ir a iniciar sesión</RouterLink>
      </div>
    </section>
  </main>
</template>

<style scoped>
.not-found {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background: #f8fafc;
  font-family: Inter, system-ui, Arial, sans-serif;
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
.code {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background: #eff6ff;
  color: #1d4ed8;
  font-weight: 700;
  font-size: 14px;
  margin-bottom: 12px;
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
}
.primary {
  padding: 10px 18px;
  border-radius: 8px;
  font-weight: 600;
  text-decoration: none;
  background: #2563eb;
  color: #fff;
  border: 1px solid #2563eb;
}
</style>
