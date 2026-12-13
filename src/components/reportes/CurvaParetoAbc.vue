<script setup>
import { computed } from 'vue'

const props = defineProps({
  items: {
    type: Array,
    default: () => [],
  },
  criterion: {
    type: String,
    default: 'value',
  },
})

const CHART_W = 860
const CHART_H = 300
const PAD = { top: 28, right: 56, bottom: 56, left: 74 }
const PLOT_W = CHART_W - PAD.left - PAD.right
const PLOT_H = CHART_H - PAD.top - PAD.bottom

const visibleItems = computed(() => (props.items || []).slice(0, 12))

const maxMetric = computed(() => {
  if (!visibleItems.value.length) return 1
  const peak = Math.max(
    ...visibleItems.value.map((item) =>
      props.criterion === 'value'
        ? Number(item.total_value || 0)
        : Number(item.quantity_moved || 0),
    ),
  )
  return peak > 0 ? peak : 1
})

function yForPercent(pct) {
  const clamped = Math.max(0, Math.min(100, Number(pct || 0)))
  return PAD.top + PLOT_H * (1 - clamped / 100)
}

function barFill(abcClass) {
  if (abcClass === 'A') return '#10b981'
  if (abcClass === 'B') return '#3b82f6'
  return '#94a3b8'
}

const plottedBars = computed(() => {
  const list = visibleItems.value
  const count = Math.max(list.length, 1)
  const slotW = PLOT_W / count
  const barW = Math.min(44, Math.max(16, slotW * 0.56))

  return list.map((item, idx) => {
    const val =
      props.criterion === 'value'
        ? Number(item.total_value || 0)
        : Number(item.quantity_moved || 0)
    const ratio = maxMetric.value > 0 ? val / maxMetric.value : 0
    const height = Math.max(2, ratio * PLOT_H)
    const cx = PAD.left + idx * slotW + slotW / 2
    const x = cx - barW / 2
    const y = PAD.top + PLOT_H - height
    const cumPct = Number(item.cumulative_percent || 0)
    const cumY = yForPercent(cumPct)

    return {
      ...item,
      metricValue: val,
      cx,
      x,
      y,
      barW,
      height,
      cumPct,
      cumY,
      fill: barFill(item.abc_class),
      shortSku: String(item.sku || '').slice(0, 12),
    }
  })
})

const polylinePoints = computed(() =>
  plottedBars.value.map((b) => `${b.cx.toFixed(1)},${b.cumY.toFixed(1)}`).join(' '),
)

function formatAxisMetric(value) {
  if (props.criterion === 'value') {
    return `S/ ${Math.round(value).toLocaleString('es-PE')}`
  }
  return Math.round(value).toLocaleString('es-PE')
}
</script>

<template>
  <section class="pareto-card" aria-label="Curva de Pareto ABC">
    <header class="pareto-header">
      <div>
        <h2 class="pareto-title">
          Curva de Pareto — Clasificación ABC ({{
            criterion === 'value' ? 'Valorización Monetaria S/' : 'Volumen de Unidades'
          }})
        </h2>
        <p class="pareto-subtitle">
          Priorización de inventario según el Modelo ABC: Clase A (0 %–80 % acumulado), Clase B (80
          %–95 %) y Clase C (95 %–100 %).
        </p>
      </div>
      <div class="pareto-legend">
        <span class="legend-item"><i class="dot dot-a"></i> Clase A (&le; 80 %)</span>
        <span class="legend-item"><i class="dot dot-b"></i> Clase B (80 %–95 %)</span>
        <span class="legend-item"><i class="dot dot-c"></i> Clase C (&gt; 95 %)</span>
        <span class="legend-item"><i class="line-cum"></i> % Acumulado</span>
      </div>
    </header>

    <div v-if="plottedBars.length === 0" class="empty-chart">
      No hay movimientos suficientes en el rango seleccionado para trazar la Curva de Pareto.
    </div>

    <div v-else class="svg-container">
      <svg
        class="pareto-svg"
        :viewBox="`0 0 ${CHART_W} ${CHART_H}`"
        role="img"
        aria-label="Gráfico de barras y curva acumulada ABC de Pareto"
      >
        <!-- Rejilla base y ejes -->
        <line
          :x1="PAD.left"
          :y1="PAD.top + PLOT_H"
          :x2="PAD.left + PLOT_W"
          :y2="PAD.top + PLOT_H"
          stroke="#cbd5e1"
          stroke-width="1"
        />
        <line
          :x1="PAD.left"
          :y1="PAD.top"
          :x2="PAD.left"
          :y2="PAD.top + PLOT_H"
          stroke="#cbd5e1"
          stroke-width="1"
        />
        <line
          :x1="PAD.left + PLOT_W"
          :y1="PAD.top"
          :x2="PAD.left + PLOT_W"
          :y2="PAD.top + PLOT_H"
          stroke="#cbd5e1"
          stroke-width="1"
        />

        <!-- Umbral 80% (Límite A/B) -->
        <line
          :x1="PAD.left"
          :y1="yForPercent(80)"
          :x2="PAD.left + PLOT_W"
          :y2="yForPercent(80)"
          stroke="#059669"
          stroke-width="1.2"
          stroke-dasharray="5 4"
        />
        <text
          :x="PAD.left + PLOT_W + 6"
          :y="yForPercent(80) + 4"
          font-size="10.5"
          font-weight="700"
          fill="#059669"
        >
          80% (A)
        </text>

        <!-- Umbral 95% (Límite B/C) -->
        <line
          :x1="PAD.left"
          :y1="yForPercent(95)"
          :x2="PAD.left + PLOT_W"
          :y2="yForPercent(95)"
          stroke="#2563eb"
          stroke-width="1.2"
          stroke-dasharray="4 4"
        />
        <text
          :x="PAD.left + PLOT_W + 6"
          :y="yForPercent(95) + 4"
          font-size="10.5"
          font-weight="700"
          fill="#2563eb"
        >
          95% (B)
        </text>

        <!-- Etiquetas eje izquierdo -->
        <text :x="PAD.left - 8" :y="PAD.top + 6" text-anchor="end" font-size="10.5" fill="#475569">
          {{ formatAxisMetric(maxMetric) }}
        </text>
        <text
          :x="PAD.left - 8"
          :y="PAD.top + PLOT_H / 2 + 4"
          text-anchor="end"
          font-size="10.5"
          fill="#475569"
        >
          {{ formatAxisMetric(maxMetric / 2) }}
        </text>
        <text
          :x="PAD.left - 8"
          :y="PAD.top + PLOT_H + 4"
          text-anchor="end"
          font-size="10.5"
          fill="#475569"
        >
          0
        </text>

        <!-- Barras verticales -->
        <g v-for="bar in plottedBars" :key="bar.product_id">
          <rect
            :x="bar.x"
            :y="bar.y"
            :width="bar.barW"
            :height="bar.height"
            :fill="bar.fill"
            rx="4"
            opacity="0.88"
          >
            <title>{{ bar.sku }} — {{ bar.name }} (Clase {{ bar.abc_class }}: {{ bar.cumPct }}% acum.)</title>
          </rect>
          <text
            :x="bar.cx"
            :y="PAD.top + PLOT_H + 16"
            text-anchor="middle"
            font-size="9.5"
            font-family="monospace"
            fill="#334155"
          >
            {{ bar.shortSku }}
          </text>
          <text
            :x="bar.cx"
            :y="PAD.top + PLOT_H + 30"
            text-anchor="middle"
            font-size="9.5"
            font-weight="700"
            :fill="bar.fill"
          >
            {{ bar.abc_class }} · {{ bar.share_percent }}%
          </text>
        </g>

        <!-- Polilínea de % Acumulado -->
        <polyline
          v-if="plottedBars.length > 1"
          :points="polylinePoints"
          fill="none"
          stroke="#ea580c"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <!-- Puntos acumulados -->
        <g v-for="bar in plottedBars" :key="`pt-${bar.product_id}`">
          <circle :cx="bar.cx" :cy="bar.cumY" r="4" fill="#ea580c" stroke="#fff" stroke-width="1.5" />
          <text
            :x="bar.cx"
            :y="Math.max(14, bar.cumY - 9)"
            text-anchor="middle"
            font-size="9.5"
            font-weight="700"
            fill="#9a3412"
          >
            {{ bar.cumPct }}%
          </text>
        </g>
      </svg>
    </div>
  </section>
</template>

<style scoped>
.pareto-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  padding: 1rem 1.25rem;
  display: grid;
  gap: 0.85rem;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.pareto-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.75rem;
}

.pareto-title {
  margin: 0;
  font-size: 1rem;
  color: #0f172a;
}

.pareto-subtitle {
  margin: 0.2rem 0 0;
  font-size: 0.8rem;
  color: #64748b;
}

.pareto-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.85rem;
  font-size: 0.78rem;
  color: #334155;
  align-items: center;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-weight: 600;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  display: inline-block;
}

.dot-a {
  background: #10b981;
}

.dot-b {
  background: #3b82f6;
}

.dot-c {
  background: #94a3b8;
}

.line-cum {
  width: 14px;
  height: 3px;
  background: #ea580c;
  display: inline-block;
  border-radius: 2px;
}

.svg-container {
  width: 100%;
  overflow-x: auto;
}

.pareto-svg {
  width: 100%;
  min-width: 620px;
  height: auto;
  display: block;
}

.empty-chart {
  padding: 1.5rem;
  text-align: center;
  color: #64748b;
  font-size: 0.875rem;
}
</style>
