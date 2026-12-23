import { expect, it } from 'vitest'

import type { MessagingEnvVarInfo, MessagingPlatformInfo } from '@/hermes'
import { en } from '@/i18n/en'

import { fieldCopy, platformDescription } from './platform-copy'

it('says the app’s own name where the backend says its upstream one, and leaves commands and ids alone', () => {
  const platform = {
    description: 'Talk to Hermes from Zulip. Run `hermes gateway setup` first.',
    id: 'zulip'
  } as MessagingPlatformInfo

  const field = {
    description: 'Where Hermes posts its results.',
    key: 'ZULIP_HERMES_CHANNEL'
  } as MessagingEnvVarInfo

  expect(platformDescription(platform)).toBe('Talk to Brain from Zulip. Run `hermes gateway setup` first.')
  expect(fieldCopy(field, en.messaging)).toMatchObject({
    help: 'Where Brain posts its results.',
    label: 'ZULIP_HERMES_CHANNEL'
  })
})
