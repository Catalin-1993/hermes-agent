/**
 * Where open session tabs are kept between launches: one bucket per connection and profile, one that every Bot Mode
 * tab shares, and Brain's (Pro Mode) own.
 */

import { backendScopeKey, LOCAL_CONNECTION_ID } from '@hermes/shared'

import { readJson, writeJson } from '@/lib/storage'

import { normalizeProfileKey } from './profile'
import { isSessionOwnerRoute, type SessionOwnerScope } from './session-request-router'
import type { SessionTile } from './session-states'
import { parseTileList, type StoredTile } from './session-tile-identity'

// Tiles are persisted per connection and profile: same-named profiles on two
// backends own different sessions. Switching either scope swaps the visible
// set, with runtime bindings dropped so tiles re-resume on their own gateway.
export const TILES_KEY = 'hermes.desktop.sessionTiles.v2'
const LEGACY_TILES_KEY = 'hermes.desktop.sessionTiles.v1'
export const BOTS_TILE_BUCKET = '__bots_workspace__'

/** Brain lists every agent's chats together, so its row of tabs is one per connection, whoever each chat is with. Kept
 *  beside the profiles' own buckets, which the community app goes back to with Pro Mode off. */
const BRAIN_TILE_BUCKET = '__brain_strip__'

export const brainTileScope = (connectionId: null | string): string => backendScopeKey(connectionId, BRAIN_TILE_BUCKET)

/** The buckets that hold several owners' tabs. */
export const isSharedTileBucket = (bucket: string): boolean =>
  bucket === BOTS_TILE_BUCKET || bucket === BRAIN_TILE_BUCKET || bucket.endsWith(`::${BRAIN_TILE_BUCKET}`)

/** Existing profile-only buckets belong to the local connection. New remote buckets carry the same backend scope key as
 *  the socket pool; never collapse them back into a same-named local profile on reload. */
function storedBucket(name: string): { key: string; scoped: boolean } {
  const separator = name.lastIndexOf('::')
  const scoped = name.startsWith('conn:') && separator > 'conn:'.length

  if (name === BOTS_TILE_BUCKET) {
    return { key: name, scoped: false }
  }

  const profile = normalizeProfileKey(scoped ? name.slice(separator + 2) : name)

  return { key: scoped ? backendScopeKey(name.slice('conn:'.length, separator), profile) : profile, scoped }
}

export function loadTilesByProfile(): Record<string, StoredTile[]> {
  const byProfile: Record<string, StoredTile[]> = Object.create(null)
  const parsed = readJson<unknown>(TILES_KEY)

  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
    for (const [profile, list] of Object.entries(parsed as Record<string, unknown>)) {
      const tiles = parseTileList(list)
      const { key, scoped } = storedBucket(profile)

      // Emptied is not the same as never filled: every tab was closed there.
      if (tiles.length === 0 && isSharedTileBucket(key) && key !== BOTS_TILE_BUCKET) {
        byProfile[key] ??= []
      }

      if (tiles.length > 0) {
        const sessionTiles = tiles.filter(tile => tile.workspaceMode !== 'bots')
        const botTiles = tiles.filter(tile => tile.workspaceMode === 'bots')

        for (const tile of sessionTiles) {
          // Old profile-only buckets can contain remote tiles whose owner was
          // already recorded. Preserve those tabs on upgrade; unknown owners
          // stay local rather than being guessed onto another backend.
          const scope = scoped || isSharedTileBucket(key) ? key : backendScopeKey(tile.ownerRoute?.connectionId, key)

          byProfile[scope] = [...(byProfile[scope] ?? []), tile]
        }

        if (botTiles.length > 0) {
          byProfile[BOTS_TILE_BUCKET] = [...(byProfile[BOTS_TILE_BUCKET] ?? []), ...botTiles]
        }
      }
    }
  }

  // Migrate a v1 flat list into the default profile, then retire the key.
  const legacy = parseTileList(readJson<unknown>(LEGACY_TILES_KEY))

  if (legacy.length > 0) {
    const key = normalizeProfileKey('default')
    const sessionTiles = legacy.filter(tile => tile.workspaceMode !== 'bots')
    const botTiles = legacy.filter(tile => tile.workspaceMode === 'bots')

    byProfile[key] = [...(byProfile[key] ?? []), ...sessionTiles]
    byProfile[BOTS_TILE_BUCKET] = [...(byProfile[BOTS_TILE_BUCKET] ?? []), ...botTiles]
  }

  if (byProfile[BOTS_TILE_BUCKET]?.length) {
    byProfile[BOTS_TILE_BUCKET] = [
      ...new Map(byProfile[BOTS_TILE_BUCKET].map(tile => [tile.storedSessionId, tile])).values()
    ]
  }

  writeJson(LEGACY_TILES_KEY, null)

  return byProfile
}

/** A tab with whose chat it is written on it, so it opens on that agent's own backend whichever agent the window is on:
 *  the owner known for the chat, else the profile it was opened under. */
export function withTileOwner<T extends SessionTile | StoredTile>(
  tile: T,
  known: SessionOwnerScope,
  connectionId: null | string,
  profile: string
): T {
  if (tile.ownerRoute) {
    return tile
  }

  if (isSessionOwnerRoute(known)) {
    return { ...tile, ownerRoute: known }
  }

  const ownerProfile = normalizeProfileKey(typeof known === 'string' ? known : tile.ownerProfile || profile)

  // A direct remote with no registry id has no exact route to name.
  if (connectionId?.startsWith('url:')) {
    return { ...tile, ownerProfile }
  }

  const id = connectionId || LOCAL_CONNECTION_ID

  return {
    ...tile,
    ownerRoute: { connectionId: id, mode: id === LOCAL_CONNECTION_ID ? 'local' : 'remote', profile: ownerProfile }
  }
}

/** The tabs of every agent on `connectionId` that `onScreen` holds, each with its agent on it, as Brain's one row. */
export function firstBrainTiles(
  byProfile: Record<string, StoredTile[]>,
  connectionId: null | string,
  onScreen: (storedSessionId: string) => boolean
): StoredTile[] {
  const tiles = new Map<string, StoredTile>()

  for (const [bucket, list] of Object.entries(byProfile)) {
    const profile = bucket.split('::').at(-1)!

    if (isSharedTileBucket(bucket) || backendScopeKey(connectionId, profile) !== bucket) {
      continue
    }

    for (const tile of list.filter(({ storedSessionId }) => onScreen(storedSessionId))) {
      tiles.set(tile.storedSessionId, withTileOwner(tile, undefined, connectionId, profile))
    }
  }

  return [...tiles.values()]
}
