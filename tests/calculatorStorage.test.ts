import { effectScope, nextTick } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useSavedInputs, useSavedNumber } from '../src/calculatorStorage'

const key = 'marine-calculators:storage-test:v1'
let scope = effectScope()

afterEach(() => {
  scope.stop()
  scope = effectScope()
  vi.restoreAllMocks()
  window.localStorage.removeItem(key)
})

describe('calculator input persistence', () => {
  it.each(['{', 'null', '[1,2]', '"wrong format"'])('uses defaults for an unusable saved record (%s)', raw => {
    window.localStorage.setItem(key, raw)
    const input = scope.run(() => useSavedInputs(key, { height: 2, period: 12 }))!
    expect(input).toEqual({ height: 2, period: 12 })
  })

  it('restores valid fields and persists corrected inputs for the next visit', async () => {
    window.localStorage.setItem(key, '{"height":3,"period":"invalid","unknown":7}')
    const defaults = { height: 2, period: 12 }
    const input = scope.run(() => useSavedInputs(key, defaults))!
    expect(input).toEqual({ height: 3, period: 12 })
    input.period = 8
    await nextTick()
    expect(scope.run(() => useSavedInputs(key, defaults))).toEqual({ height: 3, period: 8 })
  })

  it('retains editable defaults when access to localStorage is denied', async () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError')
    })
    const input = scope.run(() => useSavedInputs(key, { height: 2 }))!
    expect(input.height).toBe(2)
    input.height = 3
    await nextTick()
    expect(input.height).toBe(3)
  })

  it('keeps scalar input editable when reading works but writing exceeds quota', async () => {
    window.localStorage.setItem(key, '25')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage full', 'QuotaExceededError')
    })
    const input = scope.run(() => useSavedNumber(key, 45))!
    expect(input.value).toBe(25)
    input.value = 35
    await nextTick()
    expect(input.value).toBe(35)
    expect(window.localStorage.getItem(key)).toBe('25')
  })
})
