<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import Marca from '@/components/ui/MarcaElectroStock.vue'
import Icono from '@/components/ui/IconoElectroStock.vue'
const auth = useAuthStore(),
  router = useRouter()
const email = ref(''),
  password = ref(''),
  error = ref(''),
  visible = ref(false),
  caps = ref(false)
function checkCaps(event) {
  caps.value = event.getModifierState('CapsLock')
}
async function submit() {
  if (auth.busy) return
  error.value = ''
  try {
    await auth.login(email.value, password.value)
    await router.replace('/')
  } catch (e) {
    error.value = e.data?.message || e.message || 'No se pudo iniciar sesión. Inténtalo de nuevo.'
  }
}
</script>
<template>
  <div class="login">
    <section class="art">
      <Marca />
      <div class="illustration">
        <img src="@/assets/componentes.webp" alt="" fetchpriority="high" />
      </div>
      <div class="slogan">
        <h2>Tu inventario,<br /><em>bajo control.</em></h2>
        <p>Consulta existencias, registra movimientos y coordina traslados entre sucursales.</p>
      </div>
    </section>
    <div class="side">
      <form @submit.prevent="submit">
        <div class="welcome">
          <h1>Iniciar sesión</h1>
          <p>Ingresa con tu cuenta de trabajo.</p>
        </div>
        <label
          >Correo electrónico
          <span class="field"
            ><Icono name="mail" /><input
              v-model.trim="email"
              type="email"
              placeholder="nombre@empresa.com"
              autocomplete="username"
              required
              maxlength="255"
          /></span>
        </label>
        <div>
          <label for="clave">Contraseña</label>
          <div class="field">
            <Icono name="lock-keyhole" /><input
              id="clave"
              v-model="password"
              :type="visible ? 'text' : 'password'"
              autocomplete="current-password"
              placeholder="Ingresa tu contraseña"
              required
              minlength="4"
              @keyup="checkCaps"
              @keydown="checkCaps"
              @blur="caps = false"
            />
            <button
              class="nx-btn square"
              type="button"
              :aria-label="visible ? 'Ocultar contraseña' : 'Mostrar contraseña'"
              :title="visible ? 'Ocultar contraseña' : 'Mostrar contraseña'"
              @click="visible = !visible"
            >
              <Icono :name="visible ? 'eye-off' : 'eye'" />
            </button>
          </div>
          <small v-if="caps" role="status">Bloqueo de mayúsculas activado</small>
        </div>
        <div v-if="error" class="nx-error" role="alert">{{ error }}</div>
        <button class="nx-btn solid" type="submit" :disabled="auth.busy">
          {{ auth.busy ? 'Ingresando…' : 'Ingresar al sistema' }}
          <Icono v-if="!auth.busy" name="arrow-right" />
        </button>
      </form>
    </div>
  </div>
</template>
<style scoped>
.login {
  min-height: 100vh;
  min-height: 100dvh;
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 18px;
  background: white;
}
.art {
  --brand-accent: #62e7d9;
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background: radial-gradient(ellipse at 72% 33%, #166d8f 0%, #134574 38%, #0d2244 74%, #0b1a34);
  border-radius: 26px;
  padding: clamp(30px, 4vw, 74px);
  display: flex;
  flex-direction: column;
  color: white;
  justify-content: space-between;
  gap: 14px;
}
.art::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: -1;
  background-image: radial-gradient(#e1f6ff42 1px, transparent 1px);
  background-size: 23px 23px;
  mask-image: linear-gradient(225deg, black, transparent 78%);
}
.illustration {
  display: grid;
  place-items: center;
  position: relative;
}
.illustration::before,
.illustration::after {
  content: '';
  position: absolute;
  z-index: -1;
  width: 80%;
  aspect-ratio: 1;
  border-radius: 50%;
  border: 1px solid #cdeaff26;
}
.illustration::after {
  width: 110%;
}
.illustration img {
  width: 85%;
  height: clamp(215px, 41vh, 560px);
  object-fit: contain;
  filter: drop-shadow(0 25px 25px #07143650);
}
h2 {
  font-size: clamp(36px, 3.6vw, 68px);
  letter-spacing: -0.048em;
  line-height: 1.07;
  margin: 0;
}
em {
  color: #50efda;
  font-style: normal;
}
p {
  margin: 12px 0 0;
  line-height: 1.6;
  color: var(--muted);
}
.art p {
  color: #d2e0f8;
  max-width: 470px;
  font-size: clamp(14px, 1.15vw, 18px);
}
.side {
  display: grid;
  grid-template-rows: 1fr auto 1fr;
  padding: 30px;
  justify-items: center;
  align-items: center;
}
form {
  grid-row: 2;
  width: min(400px, 100%);
  display: grid;
  gap: 22px;
}
h1 {
  font-size: clamp(32px, 3vw, 44px);
  line-height: 1.12;
  letter-spacing: -0.05em;
  margin: 0;
}
.welcome {
  margin-bottom: 10px;
}
label {
  display: block;
  font-size: 14px;
  font-weight: 620;
}
.field {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 0 8px 0 15px;
  min-height: 52px;
  border: 1px solid #cad5e6;
  border-radius: 12px;
  color: var(--muted);
  margin-top: 8px;
  box-shadow: 0 2px 4px #15285605;
}
.field:focus-within {
  border-color: var(--blue);
  box-shadow: 0 0 0 4px #2655e81a;
  color: var(--blue);
}
input {
  font:
    400 15px Inter,
    system-ui,
    sans-serif;
  min-width: 0;
  flex: 1;
  color: var(--ink);
  border: none;
  outline: none;
  background: transparent;
  height: 48px;
}
input::placeholder {
  color: #728199;
}
small {
  color: var(--amber);
}
.solid {
  margin-top: 6px;
  min-height: 52px;
  font-size: 15px;
  gap: 13px;
  border-radius: 12px;
}

@media (max-width: 800px) {
  .login {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: clamp(14px, 4vw, 32px);
    padding-top: max(env(safe-area-inset-top), 18px);
    padding-bottom: max(env(safe-area-inset-bottom), 24px);
    gap: clamp(24px, 5vh, 44px);
  }
  .art {
    flex: none;
    width: min(100%, 440px);
    flex-direction: row;
    align-items: center;
    padding: clamp(14px, 4.5vw, 24px);
    gap: 4px;
    border-radius: 18px;
  }
  .slogan {
    display: none;
  }
  .illustration {
    width: 36%;
    min-width: 0;
  }
  .illustration img {
    width: 100%;
    height: auto;
    max-height: 155px;
    aspect-ratio: 1;
  }
  .illustration::after {
    width: 145%;
  }
  .side {
    width: min(100%, 440px);
    display: block;
    padding: 0 4px;
  }
  form {
    width: 100%;
    gap: 18px;
  }
  .welcome {
    margin-bottom: 4px;
  }
  .welcome p {
    margin-top: 7px;
    font-size: 15px;
  }
  input {
    font-size: 16px;
  }
  .field button {
    width: 44px;
    min-height: 44px;
  }
}
@media (max-height: 540px) and (max-width: 960px) {
  .login {
    justify-content: start;
    gap: 18px;
  }
  .art {
    padding: 12px 18px;
  }
  .illustration img {
    height: 64px;
    width: 85px;
  }
  form {
    gap: 12px;
  }
}
.side,
form,
.field,
form > *,
.welcome {
  min-width: 0;
}
form,
.side {
  grid-template-columns: minmax(0, 1fr);
}
.field {
  width: 100%;
  max-width: 100%;
}
.field input {
  width: 0;
  flex: 1 1 0;
}
</style>
