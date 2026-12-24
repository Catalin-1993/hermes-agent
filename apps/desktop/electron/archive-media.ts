import type { Session } from 'electron'

// Internet Archive answers a film's address with `Access-Control-Allow-Origin: *` and a redirect to one of its file
// servers, which leaves the header out. A <video> that asks for readable frames (the Streaming page's sharper
// picture and live captions) then refuses to play at all, so the header is put back on those files here.
const ARCHIVE_FILES = 'https://*.archive.org/*'

type Headers = Record<string, string[]>

export function withOpenMedia(headers: Headers = {}): Headers {
  const names = Object.keys(headers).map(name => [name, name.toLowerCase()] as const)
  const type = names.find(([, lower]) => lower === 'content-type')

  if (!type || !/^(video|audio)\//i.test(headers[type[0]][0] ?? '')) {
    return headers
  }

  return names.some(([, lower]) => lower === 'access-control-allow-origin')
    ? headers
    : { ...headers, 'Access-Control-Allow-Origin': ['*'] }
}

/** Electron keeps one `onHeadersReceived` listener per session: anything else for this one folds in here. */
export function installArchiveMedia(session: Pick<Session, 'webRequest'>): void {
  session.webRequest.onHeadersReceived({ urls: [ARCHIVE_FILES] }, (details, callback) =>
    callback({ responseHeaders: withOpenMedia(details.responseHeaders) })
  )
}
