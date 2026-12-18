import { onBeforeUnmount, onMounted } from 'vue'

// Conserva los encabezados reales, incluso si una vista muestra columnas opcionales.
const selector = 'table:not(.stack-table)'
function etiquetar(tabla) {
  const cabecera = tabla.tHead?.rows[0]
  if (
    !cabecera ||
    tabla.tHead.rows.length !== 1 ||
    (cabecera.cells.length < 5 && !tabla.matches('.locations-table'))
  )
    return
  const titulos = Array.from(cabecera.cells, (celda) => celda.textContent.trim())
  if (titulos.some((t) => !t)) return
  tabla.classList.add('mobile-records')
  for (const cuerpo of tabla.tBodies) {
    for (const fila of cuerpo.rows) {
      if (fila.cells.length !== titulos.length) continue
      for (const celda of fila.cells) {
        celda.dataset.label = titulos[celda.cellIndex]
      }
    }
  }
}
export function useTablasMoviles(contenedor) {
  const media = window.matchMedia('(max-width:740px)')
  const observer = new MutationObserver((cambios) => {
    const tablas = new Set()
    for (const cambio of cambios) {
      const padre = cambio.target.closest?.(selector)
      if (padre) tablas.add(padre)
      for (const nodo of cambio.addedNodes) {
        if (nodo.matches?.(selector)) tablas.add(nodo)
        nodo.querySelectorAll?.(selector).forEach((t) => tablas.add(t))
      }
    }
    tablas.forEach(etiquetar)
  })
  function activar() {
    observer.disconnect()
    if (!media.matches || !contenedor.value) return
    contenedor.value.querySelectorAll(selector).forEach(etiquetar)
    observer.observe(contenedor.value, { childList: true, subtree: true })
  }
  onMounted(() => {
    activar()
    media.addEventListener('change', activar)
  })
  onBeforeUnmount(() => {
    observer.disconnect()
    media.removeEventListener('change', activar)
  })
}
