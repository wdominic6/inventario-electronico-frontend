import { API_BASE_URL, tokenStorage } from '@/services/api'
import { buildQueryString } from '@/services/consultas.service'

/**
 * Descarga un archivo CSV oficial desde Laravel enviando Bearer Token.
 *
 * @param {string} path
 * @param {Record<string, unknown>} params
 * @param {string} fallbackFilename
 */
export async function downloadAuthenticatedCsv(path, params = {}, fallbackFilename = 'reporte.csv') {
  const qs = buildQueryString(params)
  const headers = { Accept: 'text/csv, application/json' }
  const token = tokenStorage.get()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${path}${qs}`, {
    method: 'GET',
    headers,
  })

  if (!response.ok) {
    const errPayload = await response.json().catch(() => null)
    throw new Error(errPayload?.message || `No se pudo exportar el archivo (HTTP ${response.status}).`)
  }

  const disposition = response.headers.get('content-disposition') || ''
  const match = disposition.match(/filename="?([^";]+)"?/i)
  const filename = match?.[1] || fallbackFilename

  const blob = await response.blob()
  const objectUrl = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = objectUrl
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(objectUrl)
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

/**
 * Genera una vista profesional imprimible / exportable a PDF desde el navegador.
 */
export function openPrintableReport({
  title,
  subtitle = '',
  metaItems = [],
  summaryCards = [],
  columns = [],
  rows = [],
}) {
  const win = window.open('', '_blank', 'width=1024,height=740')
  if (!win) {
    throw new Error('El navegador bloqueó la ventana emergente para generar el PDF.')
  }

  const generatedAt = new Date().toLocaleString('es-PE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  const metaHtml = metaItems.length
    ? `<div class="meta-bar">${metaItems
        .map(
          (item) =>
            `<span class="meta-chip"><strong>${escapeHtml(item.label)}:</strong> ${escapeHtml(item.value)}</span>`,
        )
        .join('')}</div>`
    : ''

  const cardsHtml = summaryCards.length
    ? `<div class="summary-grid">${summaryCards
        .map(
          (c) =>
            `<div class="summary-card"><span>${escapeHtml(c.label)}</span><strong>${escapeHtml(c.value)}</strong></div>`,
        )
        .join('')}</div>`
    : ''

  const theadHtml = `<tr>${columns
    .map(
      (col) =>
        `<th class="${col.align === 'right' ? 'num' : ''}">${escapeHtml(col.label)}</th>`,
    )
    .join('')}</tr>`

  const tbodyHtml = rows.length
    ? rows
        .map(
          (row) =>
            `<tr>${columns
              .map((col) => {
                const raw = typeof col.value === 'function' ? col.value(row) : row[col.key]
                return `<td class="${col.align === 'right' ? 'num' : ''}">${escapeHtml(raw ?? '—')}</td>`
              })
              .join('')}</tr>`,
        )
        .join('')
    : `<tr><td colspan="${Math.max(columns.length, 1)}" class="empty">No existen registros para los filtros seleccionados.</td></tr>`

  win.document.write(`<!doctype html>
  <html lang="es">
    <head>
      <meta charset="utf-8" />
      <title>${escapeHtml(title)}</title>
      <style>
        * { box-sizing: border-box; }
        body { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; margin: 24px; color: #0f172a; }
        .doc-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 2px solid #1e293b; padding-bottom: 12px; margin-bottom: 14px; }
        .doc-brand { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #475569; font-weight: 700; }
        h1 { margin: 4px 0 4px; font-size: 19px; color: #0f172a; }
        .subtitle { margin: 0; font-size: 12.5px; color: #475569; }
        .doc-date { font-size: 11.5px; color: #334155; text-align: right; white-space: nowrap; }
        .meta-bar { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 14px; }
        .meta-chip { font-size: 11.5px; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 6px; padding: 4px 9px; }
        .summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-bottom: 16px; }
        .summary-card { border: 1px solid #cbd5e1; border-left: 4px solid #2563eb; border-radius: 6px; padding: 8px 10px; background: #f8fafc; }
        .summary-card span { display: block; font-size: 10.5px; text-transform: uppercase; color: #64748b; font-weight: 600; }
        .summary-card strong { display: block; font-size: 15px; margin-top: 2px; color: #0f172a; }
        table { width: 100%; border-collapse: collapse; font-size: 11.5px; }
        th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; vertical-align: top; }
        th { background: #1e293b; color: #ffffff; font-size: 10.5px; text-transform: uppercase; letter-spacing: 0.03em; }
        tr:nth-child(even) td { background: #f8fafc; }
        .num { text-align: right; font-variant-numeric: tabular-nums; }
        .empty { text-align: center; padding: 20px; color: #64748b; }
        .doc-foot { margin-top: 14px; font-size: 10.5px; color: #64748b; display: flex; justify-content: space-between; }
        @media print {
          body { margin: 10mm; }
          tr { page-break-inside: avoid; }
        }
      </style>
    </head>
    <body>
      <header class="doc-head">
        <div>
          <div class="doc-brand">Sistema Web de Gestión Logística e Inventario de Productos Electrónicos</div>
          <h1>${escapeHtml(title)}</h1>
          ${subtitle ? `<p class="subtitle">${escapeHtml(subtitle)}</p>` : ''}
        </div>
        <div class="doc-date">
          <div><strong>Emitido:</strong> ${escapeHtml(generatedAt)}</div>
          <div><strong>Registros:</strong> ${rows.length}</div>
        </div>
      </header>
      ${metaHtml}
      ${cardsHtml}
      <table>
        <thead>${theadHtml}</thead>
        <tbody>${tbodyHtml}</tbody>
      </table>
      <footer class="doc-foot">
        <span>Grupo 6 · UNA Puno — Ingeniería de Software</span>
        <span>Documento generado desde el módulo de reportes</span>
      </footer>
    </body>
  </html>`)
  win.document.close()
  win.focus()
  win.print()
}
