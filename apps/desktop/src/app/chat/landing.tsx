import { useStore } from '@nanostores/react'
import { type ReactNode, useMemo } from 'react'

import { LandingGreeting } from '@/app/discovery/starter-ideas'
import { $introHoldsThread } from '@/components/onboarding/first-run/intro'
import { useStoreSelector } from '@/lib/use-session-slice'
import { $introView } from '@/store/onboarding-intro'
import { useProMode } from '@/store/pro-mode'
import { $setupGuideOnboarding } from '@/store/shell-policy'
import { usePortalShell } from '@/store/shell-variant'
import { $signUpRequired } from '@/store/visitor-access'
import { isMainWindow } from '@/store/windows'

import type { ComposerTarget } from './composer/focus'

/** Classic's first-run intro on the main window's primary chat; the redesign's setup guide
 *  replaces it, so none of it holds the thread or marks the guide as arrived there. */
export function useClassicIntro(isPrimary: boolean) {
  const setupGuide = useStore($setupGuideOnboarding)
  const classicPrimary = !setupGuide && isPrimary && isMainWindow()
  const introHoldsThread = useStore($introHoldsThread) && classicPrimary
  const guideStarted = useStoreSelector($introView, view => view === 'intro' || view === 'ended') && !setupGuide

  return { classicPrimary, guideStarted, introHoldsThread }
}

export function useChatLanding(
  showIntro: boolean,
  onboarding: boolean,
  setup: boolean,
  personality?: string,
  seed?: number
) {
  const enabled = usePortalShell()
  // Brain (Pro Mode): a new chat shows Brain's own splash (the brain and its greeting), not the centred landing.
  const brain = useProMode()
  const centered = enabled && !brain && showIntro && !onboarding && !setup

  // Brain also keeps a new chat's composer the compact bar a conversation has, not the roomier home one.
  const composerHome = (draft: boolean) => draft && !brain

  return { centered, composerHome, intro: showIntro && !centered ? { personality, seed } : undefined }
}

interface ComposerLanding {
  /** What the landing lays above the composer: a newcomer's greeting. */
  around?: { above: ReactNode }
  /** The composer waits for a connection, except a visitor's who must sign up: what they send is
   *  held, never sent. */
  disabled: boolean
}

/** The composer's part in the primary chat's centred landing. */
export function useComposerLanding(
  centered: boolean,
  primary: boolean,
  target: ComposerTarget,
  gatewayOpen: boolean
): ComposerLanding {
  const signUpRequired = useStore($signUpRequired)
  const landing = centered && primary

  const around = useMemo(
    () => (landing ? { above: <LandingGreeting target={target} /> } : undefined),
    [landing, target]
  )

  return { around, disabled: !gatewayOpen && !signUpRequired }
}
