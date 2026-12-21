// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const desktopWindow = window as unknown as { hermesDesktop?: Partial<Window['hermesDesktop']> }

// The bridge reports native capability as a fact, so no host OS is faked.
async function loadTranslucency(host: 'browser' | 'electron') {
  document.documentElement.dataset.hermesDesktopHost = host
  desktopWindow.hermesDesktop = { glassSupported: true, translucencySupported: true }
  vi.resetModules()

  return import('@/store/translucency')
}

describe('browser translucency capability', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-hermes-desktop-host')
  })

  afterEach(() => {
    Reflect.deleteProperty(desktopWindow, 'hermesDesktop')
    vi.restoreAllMocks()
    vi.resetModules()
  })

  it('disables native window translucency in the browser host even when the bridge reports support', async () => {
    const translucency = await loadTranslucency('browser')

    expect(translucency.GLASS_SUPPORTED).toBe(false)
    expect(translucency.TRANSLUCENCY_SUPPORTED).toBe(false)
  })

  it('ends the glass at the outer edge of Brain’s whole menu, not of the chat list inside it', async () => {
    const translucency = await loadTranslucency('electron')
    const edge = (el: Element, right: number) => {
      el.getBoundingClientRect = () => ({ left: 0, right }) as DOMRect
    }
    document.body.innerHTML = '<div data-slot="global-nav"><div data-slot="sidebar"></div></div>'
    edge(document.querySelector('[data-slot="global-nav"]')!, 240)
    edge(document.querySelector('[data-slot="sidebar"]')!, 200)
    document.documentElement.setAttribute('data-pro-mode', '')

    try {
      translucency.setTranslucencyMode('glass')
      translucency.setTranslucencyScope('sidebar')
      translucency.setTranslucency(44)
      expect(document.documentElement.style.getPropertyValue('--glass-rail-edge')).toBe('240px')
    } finally {
      translucency.setTranslucency(0)
      document.documentElement.removeAttribute('data-pro-mode')
      document.body.innerHTML = ''
    }
  })

  it('retains native capability detection outside the browser host', async () => {
    const translucency = await loadTranslucency('electron')

    expect(translucency.TRANSLUCENCY_SUPPORTED).toBe(true)
  })
})
