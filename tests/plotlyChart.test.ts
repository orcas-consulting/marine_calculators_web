import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PlotlyChart from '../src/components/PlotlyChart.vue'

const { react, purge } = vi.hoisted(() => ({
  react: vi.fn<(target: HTMLDivElement, data: { y: number[] }[]) => Promise<void>>(),
  purge: (target: HTMLDivElement) => { target.textContent = '' },
}))
vi.mock('plotly.js-dist-min', () => ({ default: { react, purge } }))

enableAutoUnmount(afterEach)
const points = (value: number) => [{ x: [1], y: [value] }]

beforeEach(() => {
  react.mockReset().mockImplementation(async (target, data) => {
    target.textContent = String(data[0].y[0])
  })
})

describe('chart failure handling', () => {
  it('hides partial output on failure and restores the chart when the user retries', async () => {
    react.mockImplementationOnce(async target => {
      target.textContent = 'partial chart'
      throw new Error('Draw failed')
    })
    const chart = mount(PlotlyChart, { attachTo: document.body, props: { data: points(2), layout: {} } })
    await flushPromises()
    expect(chart.get('[role="alert"]').text()).toContain('Could not draw the chart.')
    expect(chart.get('.plot').isVisible()).toBe(false)

    await chart.get('button').trigger('click')
    await flushPromises()
    expect(chart.find('[role="alert"]').exists()).toBe(false)
    expect(chart.get('.plot').isVisible()).toBe(true)
    expect(chart.get('.plot').text()).toBe('2')
  })

  it('shows the latest inputs when an older draw completes after rapid edits', async () => {
    const oldDraw = Promise.withResolvers<void>()
    react.mockImplementationOnce(async (target, data) => {
      await oldDraw.promise
      target.textContent = String(data[0].y[0])
    })
    const chart = mount(PlotlyChart, { props: { data: points(1), layout: {} } })
    await flushPromises()
    await chart.setProps({ data: points(2) })
    await chart.setProps({ data: points(3) })
    oldDraw.resolve()
    await flushPromises()
    expect(chart.get('.plot').text()).toBe('3')
  })
})
