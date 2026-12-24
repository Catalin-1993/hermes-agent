import { act, cleanup, render, screen } from '@testing-library/react'
import { useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { $composerPopout, $composerPopoutGesturesEnabled } from '@/store/composer-popout'
import { $proMode } from '@/store/pro-mode'

import { useComposerPopout } from './use-composer-popout'

vi.mock('@/components/pane-shell/pane-visibility', () => ({
  usePaneGroup: () => 'test-zone',
  usePaneVisible: () => true
}))

vi.mock('@/hooks/use-resize-observer', () => ({ useResizeObserver: () => undefined }))
vi.mock('@/store/windows', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  isSecondaryWindow: () => false
}))

function PopoutAffordanceHarness() {
  const composerRef = useRef<HTMLFormElement>(null)
  const { popoutAllowed } = useComposerPopout({ composerRef })

  return (
    <form ref={composerRef}>{popoutAllowed && <div data-slot="composer-drag-region" data-testid="drag-region" />}</form>
  )
}

describe('useComposerPopout', () => {
  beforeEach(() => {
    $composerPopout.set({ poppedOut: false, position: { bottom: 24, right: 24 } })
    $composerPopoutGesturesEnabled.set(true)
  })

  afterEach(() => {
    cleanup()
    $proMode.set(false)
    $composerPopout.set({ poppedOut: false, position: { bottom: 24, right: 24 } })
    $composerPopoutGesturesEnabled.set(true)
  })

  it('removes the pop-out affordance when gestures are disabled', () => {
    $composerPopoutGesturesEnabled.set(false)

    render(<PopoutAffordanceHarness />)

    expect(screen.queryByTestId('drag-region')).toBeNull()
  })

  it('keeps a bar that was floating in its dock in Brain, and lets it float again without Pro Mode', () => {
    $composerPopout.set({ poppedOut: true, position: { bottom: 24, right: 24 } })
    $proMode.set(true)

    const { rerender } = render(<PopoutAffordanceHarness />)
    expect(screen.queryByTestId('drag-region')).toBeNull()

    act(() => $proMode.set(false))
    rerender(<PopoutAffordanceHarness />)
    expect(screen.getByTestId('drag-region')).toBeTruthy()
  })
})
