import { afterEach, describe, expect, it, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import App from '../src/App.vue'
import { isPageId, pageDescription, pagePath, pageTitles } from '../src/routes'

vi.mock('../src/analytics', () => ({ trackCalculatorView: vi.fn() }))
window.scrollTo = vi.fn()

describe('calculator routes', () => {
  it('creates paths relative to the deployment base', () => {
    expect(pagePath('home', '/calculator/')).toBe('/calculator/')
    expect(pagePath('linear-wave', '/calculator/')).toBe('/calculator/linear-wave/')
    expect(pagePath('linear-wave', '/marine_calculators_web/')).toBe('/marine_calculators_web/linear-wave/')
  })

  describe('navigation', () => {
    const base = import.meta.env.BASE_URL
    afterEach(() => history.replaceState(null, '', base))

    it('migrates a legacy hash and supports navigation and browser history', async () => {
      history.replaceState(null, '', `${base}#linear-wave`)
      const app = shallowMount(App)
      expect(location.pathname).toBe(`${base}linear-wave/`)
      expect(location.hash).toBe('')
      expect(document.title).toBe('Linear Wave Theory | Marine Calculators')

      await app.get(`a[href="${base}fall-velocity/"]`).trigger('click')
      expect(location.pathname).toBe(`${base}fall-velocity/`)
      expect(document.title).toBe('Fall Velocity | Marine Calculators')
      history.replaceState(null, '', `${base}linear-wave/`)
      window.dispatchEvent(new PopStateEvent('popstate'))
      await app.vm.$nextTick()
      expect(document.title).toBe('Linear Wave Theory | Marine Calculators')
      app.unmount()
    })

    it('does not pass an unknown path into a calculator', async () => {
      history.replaceState(null, '', `${base}not-a-calculator/`)
      const app = shallowMount(App)
      await app.vm.$nextTick()
      expect(app.text()).toContain('Page not found')
      app.unmount()
    })
  })

  it('recognises only available public pages', () => {
    expect(isPageId('linear-wave')).toBe(true)
    expect(isPageId('theory-selection')).toBe(true)
    expect(isPageId('toString')).toBe(false)
    expect(isPageId('not-a-calculator')).toBe(false)
  })

  it('only exposes the additional menu with the preview link', async () => {
    const base = import.meta.env.BASE_URL
    history.replaceState(null, '', base)
    const app = shallowMount(App)
    expect(app.text()).not.toContain('Additional Calculators')
    expect(app.text()).not.toContain('Composite Vertical Walls')
    history.replaceState(null, '', `${base}?preview=1`)
    window.dispatchEvent(new PopStateEvent('popstate'))
    await app.vm.$nextTick()
    expect(app.text()).toContain('Additional Calculators')
    expect(app.text()).toContain('Composite Vertical Walls')
    await app.get(`a[href="${base}theory-selection/?preview=1"]`).trigger('click')
    expect(location.pathname).toBe(`${base}theory-selection/`)
    expect(location.search).toBe('?preview=1')
    app.unmount()
    history.replaceState(null, '', base)
  })

  it('supplies a title and description for each page', () => {
    for (const id of Object.keys(pageTitles)) {
      if (!isPageId(id)) throw new Error(`Unknown page ${id}`)
      expect(pageDescription(id)).toContain(id === 'home' ? 'coastal' : id === 'resources' ? 'References' : pageTitles[id])
    }
  })
})
