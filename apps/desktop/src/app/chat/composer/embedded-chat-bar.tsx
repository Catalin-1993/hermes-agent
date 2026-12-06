/**
 * The chat bar a page embeds — the main composer itself, not a lookalike: the same surface, the + menu (tiles,
 * paste, URL, snippets, agents), the approval pill, the model pill with the app's model menu, dictation with its
 * live waves and the voice button. What the page owns is what a send MEANS (`onSubmit` gets the words and the
 * attachment chips) and which model it runs with (`model` / `onSelectModel`; null follows the profile's own
 * model). Exported to plugins through the SDK (`@hermes/plugin-sdk` → `EmbeddedChatBar`).
 *
 * It lives in a composer scope of its own (attachment chips, focus target, draft key), the way a session tile's
 * bar does, so it never shares a draft or a chip with the chat; it is always docked in its page, never part of
 * the window's pop-out. The dock sits at the bottom centre of the nearest positioned ancestor, as in the chat.
 */

import { AssistantRuntimeProvider, type ThreadMessageLike, useExternalStoreRuntime } from '@assistant-ui/react'
import { useStore } from '@nanostores/react'
import { useQuery } from '@tanstack/react-query'
import { atom } from 'nanostores'
import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react'

import { useGatewayRequest } from '@/app/gateway/hooks/use-gateway-request'
import { blobToDataUrl } from '@/app/session/hooks/use-prompt-actions/utils'
import { ModelCatalogMenu, type ModelMenuController } from '@/app/shell/model-catalog-menu'
import { formatRefValue } from '@/components/assistant-ui/directive-text'
import { type ResolvedOwner, transcribeAudio } from '@/hermes'
import type { ChatMessage } from '@/lib/chat-messages'
import { modelOptionsQueryKey, requestModelOptions } from '@/lib/model-options'
import { transcribeAudioClientDirect } from '@/lib/voice-client-direct'
import { type ComposerAttachment, createComposerAttachmentScope } from '@/store/composer'
import { $activeConnectionId } from '@/store/connections'
import { $activeGatewayProfile } from '@/store/profile'
import { $gatewayState } from '@/store/session'

import { useComposerActions } from '../hooks/use-composer-actions'
import { useChatBarState } from '../use-chat-bar-state'

import { type ComposerScope, ComposerScopeProvider, ComposerSurfaceProvider } from './scope'

import { ChatBar } from './index'

/** One chip of the bar at send time: a file or folder (its local path), an image, a URL. */
export interface EmbeddedChatAttachment {
  /** A data URL of an image the bar holds in memory (a paste, a camera shot), when there is no file. */
  dataUrl?: string
  kind: ComposerAttachment['kind']
  label: string
  /** The local path of a picked file, folder or image. */
  path?: string
  /** What the chat would send for it (`@file:…`, `@url:…`). */
  refText?: string
}

export interface EmbeddedModel {
  model: string
  provider: string
}

export interface EmbeddedChatBarProps {
  /** Something is being made: the send button turns into Stop. */
  busy: boolean
  /** Stable per page: the bar's draft, chips and focus target are keyed on it. */
  id: string
  /** The model the page runs with; null = the profile's own model. */
  model: EmbeddedModel | null
  onCancel: () => void
  onSelectModel: (model: EmbeddedModel) => void
  /** The words and the chips. True when taken: the bar clears; false keeps them for another try. */
  onSubmit: (text: string, attachments: EmbeddedChatAttachment[]) => Promise<boolean> | boolean
  /** Rows under the model menu's catalog (e.g. a "use the profile's model" row). */
  modelMenuFooter?: ReactNode
}

const NO_MESSAGES: ThreadMessageLike[] = []

const toEmbedded = (attachment: ComposerAttachment): EmbeddedChatAttachment => ({
  ...(attachment.previewUrl?.startsWith('data:') ? { dataUrl: attachment.previewUrl } : {}),
  kind: attachment.kind,
  label: attachment.label,
  ...(attachment.path ? { path: attachment.path } : {}),
  ...(attachment.refText ? { refText: attachment.refText } : {})
})

// The same ladder the chat and the tiles use: the profile's own speech-to-text first, the gateway relay after.
const transcribe = async (audio: Blob, owner?: ResolvedOwner) => {
  const direct = await transcribeAudioClientDirect(audio, owner)

  return direct ?? (await transcribeAudio(await blobToDataUrl(audio), audio.type, owner)).transcript
}

export function EmbeddedChatBar({
  busy,
  id,
  model,
  modelMenuFooter,
  onCancel,
  onSelectModel,
  onSubmit
}: EmbeddedChatBarProps) {
  const { gateway, requestGateway } = useGatewayRequest()
  const gatewayState = useStore($gatewayState)
  const profile = useStore($activeGatewayProfile)
  const connectionId = useStore($activeConnectionId) || undefined
  const gatewayOpen = gatewayState === 'open'
  const target = `embedded:${id}`

  const [attachments] = useState(() => createComposerAttachmentScope())

  const [scope] = useState<ComposerScope>(() => ({
    $awaitingInput: atom(false),
    $messages: atom<ChatMessage[]>([]),
    attachments,
    target
  }))

  const composer = useComposerActions({
    activeSessionId: null,
    currentCwd: '',
    requestGateway,
    scope: {
      add: attachments.add,
      remove: attachments.remove,
      target,
      update: attachments.update,
      updateIfCurrent: attachments.updateIfCurrent
    },
    storedSessionId: null
  })

  // The profile's own model: what a page runs with until a model is picked here.
  const options = useQuery({
    enabled: gatewayOpen,
    queryFn: () =>
      requestModelOptions({ gateway: gateway || undefined, profile, request: requestGateway, sessionId: null }),
    queryKey: modelOptionsQueryKey(profile, null, connectionId)
  })

  const current = model ?? { model: options.data?.model ?? '', provider: options.data?.provider ?? '' }
  const selectRef = useRef(onSelectModel)

  selectRef.current = onSelectModel

  const controller = useMemo<ModelMenuController>(
    () => ({
      allowSpeed: false,
      applyPreset: () => undefined,
      current: { effort: '', fast: false, model: current.model, provider: current.provider },
      presetFor: () => ({}),
      select: (picked, provider) => selectRef.current({ model: picked, provider }),
      setOptions: () => undefined
    }),
    [current.model, current.provider]
  )

  const modelMenuContent = useMemo(
    () =>
      gatewayOpen ? (
        <ModelCatalogMenu
          controller={controller}
          footer={modelMenuFooter}
          gateway={gateway || undefined}
          ownerConnectionId={connectionId}
          profile={profile}
          request={requestGateway}
        />
      ) : null,
    [connectionId, controller, gateway, gatewayOpen, modelMenuFooter, profile, requestGateway]
  )

  const state = useChatBarState({
    activeGatewayProfile: profile,
    activeSessionId: null,
    contextSuggestions: undefined,
    currentModel: current.model,
    currentProvider: current.provider,
    gateway,
    gatewayOpen,
    modelMenuContent,
    modelOptionsOwnerConnectionId: connectionId,
    modelOptionsProfile: profile,
    requestModelOptionsForOwner: requestGateway
  })

  const runtime = useExternalStoreRuntime({
    convertMessage: (message: ThreadMessageLike) => message,
    isRunning: busy,
    messages: NO_MESSAGES,
    onNew: async () => undefined
  })

  const submit = useCallback(
    async (text: string) => {
      const chips = attachments.$attachments.get()
      const taken = await onSubmit(text, chips.map(toEmbedded))

      if (taken) {
        attachments.clear()
      }

      return taken
    },
    [attachments, onSubmit]
  )

  const { addContextRefAttachment, pasteClipboardImage, pickContextPaths, pickImages, removeAttachment } = composer

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ComposerSurfaceProvider value={target}>
        <ComposerScopeProvider value={scope}>
          <ChatBar
            busy={busy}
            disabled={!gatewayOpen}
            docked
            focusKey={target}
            freshDraftKey={target}
            gateway={gateway}
            onAddContextRef={addContextRefAttachment}
            onAddUrl={url => addContextRefAttachment(`@url:${formatRefValue(url)}`, url)}
            onAttachDroppedItems={composer.attachDroppedItems}
            onAttachImageBlob={composer.attachImageBlob}
            onAttachPastedText={composer.attachPastedText}
            onCancel={onCancel}
            onPasteClipboardImage={opts => pasteClipboardImage(opts)}
            onPickFiles={() => void pickContextPaths('file')}
            onPickFolders={() => void pickContextPaths('folder')}
            onPickImages={() => void pickImages()}
            onRemoveAttachment={attachmentId => void removeAttachment(attachmentId)}
            onSubmit={submit}
            onTranscribeAudio={transcribe}
            profile={profile}
            queueSessionKey={target}
            sessionId={null}
            state={state}
          />
        </ComposerScopeProvider>
      </ComposerSurfaceProvider>
    </AssistantRuntimeProvider>
  )
}
