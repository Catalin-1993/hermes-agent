export type WindowControlAction =
  | 'close'
  | 'exit-fullscreen'
  | 'hide-buttons'
  | 'minimize'
  | 'show-buttons'
  | 'toggle-maximize'

/**
 * Windows, plain Linux and WSLg all draw their caption buttons in the renderer
 * (WindowControls, app/shell/window-controls.tsx): the app deliberately runs
 * without the OS overlay so Linux is uniform across window managers and Windows
 * keeps its DWM frame (shadow, rounded corners, Snap, resize borders).
 * macOS alone keeps the native traffic lights.
 */
export function customWindowControlsEnabled(platform: NodeJS.Platform = process.platform): boolean {
  return platform !== 'darwin'
}

interface ControllableWindow {
  close?: () => void
  focus?: () => void
  isDestroyed?: () => boolean
  isFullScreen?: () => boolean
  isMaximized?: () => boolean
  maximize?: () => void
  minimize?: () => void
  once?: (event: 'leave-full-screen', listener: () => void) => unknown
  setFullScreen?: (flag: boolean) => void
  setWindowButtonVisibility?: (visible: boolean) => void
  unmaximize?: () => void
}

export function performWindowControl(win: ControllableWindow | null | undefined, action: string): boolean {
  if (!win || win.isDestroyed?.()) {
    return false
  }

  if (action === 'minimize' && win.minimize) {
    // macOS cannot minimize a native-fullscreen window: leave fullscreen, then minimize.
    if (win.isFullScreen?.() && win.setFullScreen && win.once) {
      win.once('leave-full-screen', () => win.minimize?.())
      win.setFullScreen(false)

      return true
    }

    win.minimize()

    return true
  }

  // macOS only: Brain's folded rail takes the corner the traffic lights stand in (app/pro/window-nav.tsx).
  if ((action === 'hide-buttons' || action === 'show-buttons') && win.setWindowButtonVisibility) {
    win.setWindowButtonVisibility(action === 'show-buttons')

    return true
  }

  if (action === 'exit-fullscreen' && win.setFullScreen) {
    win.setFullScreen(false)

    return true
  }

  if (action === 'toggle-maximize' && win.maximize && win.unmaximize) {
    if (win.isMaximized?.()) {
      win.unmaximize()
    } else {
      win.maximize()
    }

    // WSLg's RAIL host can keep pointer activation while dropping the keyboard
    // focus after a renderer-owned maximize/restore button invokes Electron.
    // Reassert the BrowserWindow immediately so typing and Ctrl+V continue to
    // reach the existing focused editor instead of requiring an app restart.
    win.focus?.()

    return true
  }

  if (action === 'close' && win.close) {
    win.close()

    return true
  }

  return false
}

export function windowControlState(win: ControllableWindow | null | undefined, customWindowControls: boolean) {
  return {
    customWindowControls,
    isMaximized: Boolean(win && !win.isDestroyed?.() && win.isMaximized?.())
  }
}

interface WindowControlIpc {
  on(channel: string, listener: (event: { sender: Electron.WebContents }, action: unknown) => void): unknown
}

// Registers the renderer → main channel that the Windows/Linux/WSLg window-control buttons
// send on. Kept here (not inline in main.ts) so the registration + dispatch is unit-testable
// without importing the electron entry module.
export function registerWindowControlIpc(
  ipcMain: WindowControlIpc,
  resolveWindow: (sender: Electron.WebContents) => ControllableWindow | null | undefined
): void {
  ipcMain.on('hermes:window-control', (event, action) => {
    performWindowControl(resolveWindow(event.sender), typeof action === 'string' ? action : '')
  })
}
