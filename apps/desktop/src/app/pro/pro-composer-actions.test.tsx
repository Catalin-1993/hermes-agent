/** Brain: Pro Mode adds Brain's jobs to the community composer's + menu, through the menu's own contributions. */
import { act, cleanup, render, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'

import { useComposerAttachmentProviders } from '@/app/chat/composer/contrib'
import { I18nProvider } from '@/i18n'
import { $proMode } from '@/store/pro-mode'
import { $shellChoice } from '@/store/shell-variant'

import { ProComposerActionsHost } from './pro-composer-actions'

afterEach(() => {
  cleanup()
  $proMode.set(false)
  $shellChoice.set(null)
})

function mountHost() {
  render(
    <I18nProvider configClient={null} initialLocale="en">
      <ProComposerActionsHost />
    </I18nProvider>
  )
}

const labels = () => renderHook(() => useComposerAttachmentProviders()).result.current.map(row => row.label)

describe('Brain jobs in the community + menu', () => {
  it('are there while Pro Mode is on, and gone again when it is turned off', () => {
    $proMode.set(true)
    mountHost()
    expect(labels()).toEqual(
      expect.arrayContaining(['Work until done', 'Teach a task: Describe it', 'Teach a task: Show me in the browser'])
    )

    act(() => $proMode.set(false))
    expect(labels()).not.toContain('Work until done')
  })

  it('are left out of the classic composer, which draws them as its own rows', () => {
    $proMode.set(true)
    $shellChoice.set(false)
    mountHost()
    expect(labels()).not.toContain('Work until done')
  })
})
