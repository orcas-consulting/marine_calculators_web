<script setup lang="ts">
import type { Workbook } from 'exceljs'
import { nextTick, onBeforeUnmount, ref, shallowRef } from 'vue'

const props = defineProps<{
  prepare: () => Promise<{ workbook: Workbook; filename: string }>
  disabled?: boolean
}>()

const preparing = ref(false)
const failed = ref(false)
const file = shallowRef<{ url: string; filename: string }>()
const link = ref<HTMLAnchorElement>()
let disposed = false

function retireFile() {
  if (!file.value) return
  const { url } = file.value
  file.value = undefined
  // A browser can start reading the URL after the click handler has returned.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

async function prepareDownload() {
  if (props.disabled || preparing.value) return
  preparing.value = true
  failed.value = false
  retireFile()
  try {
    const { workbook, filename } = await props.prepare()
    if (disposed) return
    const bytes = await workbook.xlsx.writeBuffer()
    if (disposed) return
    const blob = new Blob([bytes as BlobPart], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    file.value = { url: URL.createObjectURL(blob), filename }
    await nextTick()
    // If async work outlasts the gesture (or activation cannot be detected),
    // the visible link lets the user save with a fresh, trusted click.
    if (navigator.userActivation?.isActive) link.value?.click()
  } catch {
    if (!disposed) failed.value = true
  } finally {
    preparing.value = false
  }
}

onBeforeUnmount(() => {
  disposed = true
  retireFile()
})
</script>

<template>
  <div class="excel-actions">
    <button class="excel-download" type="button" :disabled="disabled || preparing" @click="prepareDownload">
      {{ preparing ? 'Preparing Excel…' : 'Download Excel template' }}
    </button>
    <div aria-live="polite">
      <a v-if="file" ref="link" :href="file.url" :download="file.filename">Save generated XLSX</a>
    </div>
    <p v-if="failed" class="excel-error" role="alert">Could not prepare the Excel template. Please try again.</p>
  </div>
</template>
