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

  it('keeps Brain’s window solid where the community’s menu would be glass, and leaves the HUD its glass', async () => {
    localStorage.setItem('hermes.desktop.pro-mode.v2', 'true')
    const translucency = await loadTranslucency('electron')
    const { windowOpacityFor } = await import('@hermes/shared/translucency')
    const root = document.documentElement

    translucency.setTranslucencyMode('glass')
    translucency.setTranslucencyScope('sidebar')
    translucency.setTranslucency(44)
    translucency.setTranslucencyFade(23)

    expect(root.hasAttribute('data-hermes-glass')).toBe(false)
    expect(windowOpacityFor(translucency.$translucency.get())).toBe(1)
    expect(root.hasAttribute('data-hermes-glass-on')).toBe(true)

    // The whole window as glass stays a choice.
    translucency.setTranslucencyScope('window')
    expect(root.hasAttribute('data-hermes-glass')).toBe(true)

    // Without Pro Mode the menu is glass, as it was.
    translucency.setTranslucencyScope('sidebar')
    const { setProMode } = await import('@/store/pro-mode')
    setProMode(false)
    expect(root.getAttribute('data-hermes-glass-scope')).toBe('sidebar')
    translucency.setTranslucency(0)
  })

  it('retains native capability detection outside the browser host', async () => {
    const translucency = await loadTranslucency('electron')

    expect(translucency.TRANSLUCENCY_SUPPORTED).toBe(true)
  })
})
