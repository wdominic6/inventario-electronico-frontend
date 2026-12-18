<script setup>
import { computed, ref, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { useNavegacion, nombres } from '@/components/ui/navegacion'
import Icono from '@/components/ui/IconoElectroStock.vue'
defineProps({ expanded: Boolean })
defineEmits(['toggle'])
const auth = useAuthStore(),
  router = useRouter()
const { activo, destinos } = useNavegacion()
const initials = computed(() =>
  (auth.user?.name || 'Usuario')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase(),
)
const dialog = ref(null),
  term = ref(''),
  index = ref(0)
const clean = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
const results = computed(() =>
  destinos.value.filter((d) =>
    clean((d.group || '') + ' ' + d.label).includes(clean(term.value.trim())),
  ),
)
watch(term, () => move(0, true))
function move(step, reset = false) {
  const n = results.value.length
  index.value = reset || !n ? 0 : (index.value + step + n) % n
  nextTick(() => dialog.value?.querySelector('.chosen')?.scrollIntoView({ block: 'nearest' }))
}
function open() {
  term.value = ''
  index.value = 0
  dialog.value.showModal()
  dialog.value.querySelector('input').focus()
  dialog.value.querySelector('.results').scrollTop = 0
}
function go(item) {
  if (item) {
    dialog.value.close()
    router.push(item.to)
  }
}
function shortcut(event) {
  if (
    (event.metaKey || event.ctrlKey) &&
    event.key.toLowerCase() === 'k' &&
    !document.querySelector('dialog[open],.modal-backdrop,.veil')
  ) {
    event.preventDefault()
    open()
  }
}
onMounted(() => window.addEventListener('keydown', shortcut))
onBeforeUnmount(() => window.removeEventListener('keydown', shortcut))
async function salir() {
  try {
    await auth.logout()
  } finally {
    router.push('/login')
  }
}
</script>
<template>
  <header class="bar">
    <button
      id="menu-toggle"
      class="nx-btn square"
      :aria-label="expanded ? 'Ocultar menú' : 'Abrir menú'"
      :aria-expanded="expanded"
      aria-controls="lateral"
      @click="$emit('toggle')"
    >
      <Icono name="panel-left" class="desktop" /><Icono name="menu" class="mobile" />
    </button>
    <div class="crumb">
      <template v-if="activo?.group"
        ><span>{{ activo.group }}</span
        ><Icono name="chevron-right" :size="15" /></template
      ><strong>{{ activo?.label }}</strong>
    </div>
    <button
      class="find"
      aria-label="Buscar módulo"
      aria-keyshortcuts="Control+k Meta+k"
      @click="open"
    >
      <Icono name="search" :size="18" /><span>Buscar módulo</span><kbd>Ctrl K</kbd>
    </button>
    <div class="identity">
      <span class="avatar" aria-hidden="true">{{ initials }}</span>
      <div class="person">
        <strong>{{ auth.user?.name }}</strong
        ><small>{{ nombres[auth.user?.role] }}</small>
      </div>
    </div>
    <button class="nx-btn square" aria-label="Cerrar sesión" title="Cerrar sesión" @click="salir">
      <Icono name="log-out" />
    </button>
  </header>
  <dialog ref="dialog" class="nx-dialog" aria-label="Buscar módulo" @click.self="dialog.close()">
    <div class="query">
      <Icono name="search" /><input
        v-model="term"
        role="combobox"
        :aria-activedescendant="results.length ? 'item-' + index : undefined"
        aria-controls="destinos"
        aria-expanded="true"
        aria-label="Buscar módulo"
        placeholder="Buscar módulo…"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
        @keydown.enter.prevent="go(results[index])"
      /><button class="nx-btn square" aria-label="Cerrar" @click="dialog.close()">
        <Icono name="x" />
      </button>
    </div>
    <div id="destinos" class="results" role="listbox" aria-label="Módulos disponibles">
      <div
        v-for="(item, i) in results"
        :id="'item-' + i"
        :key="item.to"
        role="option"
        :aria-selected="i === index"
        :class="{ chosen: i === index }"
        @pointermove="index = i"
        @click="go(item)"
      >
        <Icono :name="item.icon" />{{ item.label }}<small>{{ item.group }}</small>
      </div>
      <p v-if="!results.length" role="status">Sin coincidencias. Prueba otro nombre.</p>
    </div>
  </dialog>
</template>
<style scoped>
.bar,
.crumb,
.identity,
.find,
.query,
[role='option'] {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.bar {
  background: #fff;
  border-bottom: 1px solid var(--line);
  padding: 12px var(--gutter);
  min-height: 76px;
}
.bar button {
  flex: none;
}
.mobile {
  display: none;
}
.crumb {
  font-size: 14px;
  color: var(--muted);
}
.crumb strong,
.person strong {
  display: block;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 650;
  color: var(--ink);
}
.find {
  margin-left: auto;
  width: clamp(235px, 21vw, 350px);
  font-size: 13px;
  min-height: 40px;
  padding: 7px 10px 7px 13px;
  background: #f5f7fc;
  color: var(--muted);
  border: 1px solid var(--line);
  border-radius: 11px;
}
.find:hover {
  border-color: #a9bffb;
  background: var(--pale);
}
kbd {
  margin-left: auto;
  background: white;
  border: 1px solid var(--line);
  padding: 1px 6px;
  font:
    500 11px/1.6 Inter,
    sans-serif;
  border-radius: 5px;
}
.identity {
  padding-left: 20px;
  border-left: 1px solid var(--line);
  margin-left: 10px;
  flex: none;
}
.avatar {
  background: #daf5ef;
  color: #006759;
  font-size: 14px;
  font-weight: 700;
  border-radius: 50%;
  display: grid;
  place-items: center;
  width: 39px;
  height: 39px;
}
.person {
  font-size: 13px;
  max-width: 160px;
}
small {
  display: block;
  color: var(--muted);
  font-size: 12px;
}
dialog {
  width: min(94vw, 540px);
}
.query {
  padding: 14px 16px;
  border-bottom: 1px solid var(--line);
}
input {
  outline: 0;
  min-width: 0;
  flex: 1;
  border: none;
}
.results {
  overflow: auto;
  max-height: 55dvh;
  padding: 10px;
}
[role='option'] {
  font-size: 14px;
  padding: 12px;
  border-radius: 10px;
  cursor: pointer;
}
[role='option'] small {
  margin-left: auto;
}
.chosen {
  background: var(--pale);
  color: var(--deep);
}
p {
  padding: 0 10px;
}
@media (max-width: 1180px) {
  .person {
    display: none;
  }
  .crumb span,
  .crumb svg {
    display: none;
  }
}
@media (max-width: 960px) {
  .mobile {
    display: block;
  }
  .desktop {
    display: none;
  }
}
@media (max-width: 680px) {
  .bar {
    min-height: 62px;
    padding: 10px;
    gap: 5px;
  }
  .identity {
    border: 0;
    margin: 0;
    padding: 0;
  }
  .avatar {
    width: 34px;
    height: 34px;
    font-size: 12px;
  }
  .find {
    width: 44px;
    background: transparent;
    border: 0;
    justify-content: center;
    padding: 0;
  }
  .find span,
  kbd {
    display: none;
  }
  .crumb {
    font-size: 13px;
  }
}
@media (max-width: 960px) {
  .bar {
    position: sticky;
    top: 0;
    z-index: 15;
    padding-top: max(env(safe-area-inset-top), 9px);
    box-shadow: 0 3px 10px #10234307;
  }
  .bar .square,
  .bar .find {
    min-width: 44px;
    min-height: 44px;
  }
  .query input {
    font-size: 16px;
  }
  .results {
    overscroll-behavior: contain;
  }
  [role='option'] {
    min-height: 46px;
  }
}
@media (max-width: 520px) {
  .bar {
    padding-inline: 8px;
    gap: 3px;
  }
  .query {
    padding: 9px 12px;
  }
  .results small {
    display: none;
  }
  dialog {
    margin: max(10px, env(safe-area-inset-top)) auto auto;
  }
  .results {
    max-height: min(52dvh, 360px);
  }
}
@media (max-width: 359px) {
  .identity {
    display: none;
  }
}
</style>
