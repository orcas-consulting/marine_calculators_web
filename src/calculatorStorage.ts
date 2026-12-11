import { reactive, ref, watch } from 'vue'

function readStoredValue(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? undefined : JSON.parse(raw)
  } catch {
    // Storage may be unavailable, or an older saved value may be invalid JSON.
    return undefined
  }
}

function writeStoredValue(key: string, value: unknown) {
  const raw = JSON.stringify(value)
  try {
    window.localStorage.setItem(key, raw)
  } catch {
    // Storage is optional; the live calculator inputs still work.
  }
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function useSavedInputs<T extends { [K in keyof T]: number }>(key: string, defaults: T, validate?: (value: T) => void) {
  const saved = readStoredValue(key)
  let initial = defaults
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    const fields = saved as Record<string, unknown>
    const candidate = { ...defaults }
    for (const field of Object.keys(defaults) as (keyof T & string)[]) {
      const value = fields[field]
      if (isFiniteNumber(value)) candidate[field] = value as T[typeof field]
    }
    try {
      validate?.(candidate)
      initial = candidate
    } catch {
      // Saved inputs can fall outside the calculator's valid range.
    }
  }
  const input = reactive(initial)
  watch(input, value => writeStoredValue(key, value), { deep: true })
  return input
}

export function useSavedNumber(key: string, fallback: number) {
  const saved = readStoredValue(key)
  const input = ref(isFiniteNumber(saved) ? saved : fallback)
  watch(input, value => writeStoredValue(key, value))
  return input
}
