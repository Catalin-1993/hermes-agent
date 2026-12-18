import { act, cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type * as FocusModule from '@/app/chat/composer/focus'
import { ComposerScopeProvider, MAIN_COMPOSER_SCOPE } from '@/app/chat/composer/scope'

import { InlinePreviewDirective } from './inline-preview-directive'

const submit = vi.hoisted(() => vi.fn(() => true))

vi.mock('@/app/chat/composer/focus', async importOriginal => ({
  ...(await importOriginal<typeof FocusModule>()),
  requestComposerSubmit: submit
}))

const original = window.hermesDesktop

// The frame reads its file through the desktop bridge, as it does in the app.
beforeEach(() => {
  submit.mockClear()
  window.hermesDesktop = {
    ...original,
    readFileText: async (path: string) => ({
      path,
      text: '<html><body><div style="width:300px">card</div></body></html>'
    })
  }
})

afterEach(() => {
  cleanup()
  window.hermesDesktop = original
})

async function mountFrame(target?: string) {
  const directive = <InlinePreviewDirective attrs={{ file: '/work/card.html' }} streaming={false} />
  const { container } = render(
    target ? (
      <ComposerScopeProvider value={{ ...MAIN_COMPOSER_SCOPE, target }}>{directive}</ComposerScopeProvider>
    ) : (
      directive
    )
  )

  const iframe = await waitFor(() => {
    const node = container.querySelector('iframe')

    if (!node?.parentElement) {
      throw new Error('preview frame not mounted yet')
    }

    return node
  })

  const token = /var t="([^"]+)"/.exec(iframe.getAttribute('srcdoc') ?? '')?.[1]
  expect(token).toBeDefined()

  const report = (size: { height: number; width?: number }) =>
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          source: iframe.contentWindow,
          data: { type: 'hermes-inline-preview-size', token, ...size }
        })
      )
    })

  return { box: iframe.parentElement, iframe, report, token }
}

describe('inline preview widget intents', () => {
  it('ignores intents and size reports from another frame even with the right token', async () => {
    const { box, token } = await mountFrame()
    const { iframe } = await mountFrame()
    const source = iframe.contentWindow
    const height = box!.style.height

    await act(async () => {
      for (const data of [
        { id: 1, prompt: 'refresh the chart', token, type: 'hermes-inline-preview-intent' },
        { height: 437, token, type: 'hermes-inline-preview-size' }
      ]) {
        window.dispatchEvent(new MessageEvent('message', { data, source }))
      }
    })

    expect.soft(submit).not.toHaveBeenCalled()
    expect(box!.style.height).toBe(height)
  })

  it("sends the widget's prompt to its own tile composer, not the active one", async () => {
    const { iframe, token } = await mountFrame('tile:split-1')

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          source: iframe.contentWindow,
          data: { id: 1, prompt: 'refresh the chart', token, type: 'hermes-inline-preview-intent' }
        })
      )
    })

    expect(submit).toHaveBeenCalledWith('refresh the chart', { displayKind: 'hidden', target: 'tile:split-1' })
  })
})
