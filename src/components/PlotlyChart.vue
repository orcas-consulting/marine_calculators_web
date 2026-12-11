<script setup lang="ts">
import type Plotly from 'plotly.js-dist-min'
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

const props = defineProps<{
  data: Plotly.Data[]
  layout: Partial<Plotly.Layout>
}>()

const element = ref<HTMLDivElement>()
const failure = ref<'load' | 'render' | null>(null)
let plotly: typeof Plotly | undefined
let rendering = false
let dirty = false
let disposed = false

async function draw(library: typeof Plotly, target: HTMLDivElement) {
  await library.react(target, props.data, {
    ...props.layout,
    autosize: true,
    margin: { l: 86, r: 22, t: 28, b: 66, ...props.layout.margin },
    paper_bgcolor: '#ffffff',
    plot_bgcolor: '#ffffff',
    font: { family: 'Arial, sans-serif', color: '#111111' },
    xaxis: { showline: true, showgrid: true, automargin: true, tickmode: 'auto', nticks: 7, ticks: 'outside', mirror: true, linecolor: '#111111', linewidth: 1, gridcolor: '#dedede', gridwidth: 1, zerolinecolor: '#777777', minor: { showgrid: true, gridcolor: '#f0f0f0', ticks: 'outside' }, ...props.layout.xaxis },
    yaxis: { showline: true, showgrid: true, automargin: true, tickformat: '.4~g', ...({ minorloglabels: 'none' } as any), tickmode: 'auto', nticks: 7, ticks: 'outside', mirror: true, linecolor: '#111111', linewidth: 1, gridcolor: '#dedede', gridwidth: 1, zerolinecolor: '#777777', minor: { showgrid: true, gridcolor: '#f0f0f0', ticks: 'outside' }, ...props.layout.yaxis },
  }, {
    responsive: true,
    displaylogo: false,
    modeBarButtonsToRemove: ['lasso2d', 'select2d'],
  })
}

async function render() {
  const target = element.value
  if (!target || disposed || failure.value === 'load') return
  dirty = true
  if (rendering) return
  rendering = true

  try {
    if (!plotly) {
      try {
        plotly = (await import('plotly.js-dist-min')).default
      } catch {
        if (!disposed) failure.value = 'load'
        return
      }
    }

    while (dirty && !disposed) {
      dirty = false
      try {
        if (failure.value === 'render') {
          plotly.purge(target)
          failure.value = null
          await nextTick()
          if (disposed) break
        }
        await draw(plotly, target)
      } catch {
        if (!disposed) failure.value = 'render'
      }
    }
  } finally {
    rendering = false
    // A chart can be removed while its lazy import or draw is still pending.
    if (disposed) plotly?.purge(target)
  }
}

onMounted(render)
watch(() => [props.data, props.layout], render, { deep: true })
onBeforeUnmount(() => {
  disposed = true
  if (!rendering && element.value) plotly?.purge(element.value)
})
</script>

<template>
  <div v-show="!failure" ref="element" class="plot" />
  <div v-if="failure" class="chart-error" role="alert">
    <template v-if="failure === 'load'">Could not load the chart. Refresh the page to try again.</template>
    <template v-else>
      <span>Could not draw the chart.</span>
      <button type="button" class="inline-link" @click="render">Retry chart</button>
    </template>
  </div>
</template>
