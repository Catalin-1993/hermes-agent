import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { queryClient } from '@/lib/query-client'

import { compactsAt, ContextLimitMenu, useContextLimit } from './context-limit'

const api = vi.fn()
let compression: Record<string, unknown>

function Menu({ windowTokens }: { windowTokens: number }) {
  return <ContextLimitMenu limit={useContextLimit()} windowTokens={windowTokens} />
}

const openMenu = async (windowTokens = 1_000_000) => {
  render(
    <QueryClientProvider client={queryClient}>
      <Menu windowTokens={windowTokens} />
    </QueryClientProvider>
  )

  const button = await screen.findByTestId('context-limit')
  fireEvent.pointerDown(button, { button: 0, ctrlKey: false })
  await screen.findByTestId('context-limit-menu')

  return button
}

const row = (name: RegExp) => screen.getByRole('menuitemradio', { name })
const writes = () => api.mock.calls.map(([request]) => request).filter(request => request.method === 'PUT')

beforeEach(() => {
  compression = { enabled: true, trigger_tokens: null }
  api.mockReset()
  api.mockImplementation(async (request: { method?: string }) =>
    request.method === 'PUT' ? { ok: true } : { compression: { ...compression } }
  )
  Object.assign(window, { hermesDesktop: { api } })
})

afterEach(() => {
  cleanup()
  queryClient.clear()
})

describe('context limit', () => {
  it('is Auto until a size is chosen, then saves that size for the engine', async () => {
    const button = await openMenu()
    expect(button.textContent).toContain('Auto')
    expect(row(/^Auto/).getAttribute('aria-checked')).toBe('true')

    fireEvent.click(row(/^600k/))

    await waitFor(() => expect(button.textContent).toContain('600k'))
    expect(writes()[0].body).toEqual({ config: { compression: { enabled: true, trigger_tokens: 600_000 } } })
  })

  it('goes back to Auto by clearing the size', async () => {
    compression = { enabled: true, trigger_tokens: 800_000 }
    const button = await openMenu()
    expect(button.textContent).toContain('800k')

    fireEvent.click(row(/^Auto/))

    await waitFor(() => expect(button.textContent).toContain('Auto'))
    expect(writes()[0].body.config.compression.trigger_tokens).toBeNull()
  })

  it('does not offer a size the model cannot hold', async () => {
    await openMenu(400_000)

    expect(row(/^200k/).hasAttribute('data-disabled')).toBe(false)
    expect(row(/^400k/).textContent).toContain('~340k')
    expect(row(/^600k/).hasAttribute('data-disabled')).toBe(true)
  })

  it('says when automatic compacting is off', async () => {
    compression = { enabled: false, trigger_tokens: null }
    const button = await openMenu()

    expect(button.textContent).toContain('Off')
    expect(row(/^Auto/).getAttribute('aria-checked')).toBe('false')
  })

  it('returns to the saved size when saving fails', async () => {
    api.mockImplementation(async (request: { method?: string }) => {
      if (request.method === 'PUT') {
        throw new Error('offline')
      }

      return { compression: { ...compression } }
    })
    const button = await openMenu()

    fireEvent.click(row(/^200k/))

    await waitFor(() => expect(writes()).toHaveLength(1))
    await waitFor(() => expect(button.textContent).toContain('Auto'))
  })
})

describe('compactsAt', () => {
  it('leaves the model room to answer', () => {
    expect(compactsAt(800_000, 1_000_000)).toBe(800_000)
    expect(compactsAt(1_000_000, 1_000_000)).toBe(850_000)
    expect(compactsAt(600_000, 0)).toBe(600_000)
  })
})
