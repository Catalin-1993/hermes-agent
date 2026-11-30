// The one floating-list look. DropdownMenu, Select, and every Popover + cmdk
// picker (`<PopoverContent variant="menu">` + `<Command variant="menu">`) paint
// through these, so a list reads the same wherever it opens. Change the menu
// here, never per call site.

// `dt-portal-scrollbar` reproduces the thin themed scrollbar from
// `.scrollbar-dt` for portaled overlays (Radix renders under document.body,
// outside #root's scope). See styles.css.
// The edge is a hairline (stroke-tertiary) and the lift comes from a soft, wide shadow, so a menu reads as
// floating rather than outlined.
export const menuSurfaceClass =
  'dt-portal-scrollbar rounded-lg border border-(--ui-stroke-tertiary) bg-[color-mix(in_srgb,var(--ui-bg-elevated)_96%,transparent)] p-1 text-[length:var(--conversation-text-font-size)] text-popover-foreground shadow-[0_0.75rem_2rem_-0.75rem_rgb(0_0_0/0.3),0_0.125rem_0.375rem_-0.125rem_rgb(0_0_0/0.12)] backdrop-blur-md'

// The open/close motion itself lives in styles.css (`.menu-motion`): a quick fade with a small rise from the
// side the menu opens toward, grown from Radix's transform origin.
export const menuMotionClass = 'menu-motion'

// Row shape only. Each primitive adds its own highlight/disabled selectors:
// Radix rows take real focus (`focus:`), cmdk rows stay behind the input and
// mark `data-selected="true"`.
export const menuItemClass =
  "relative flex items-center gap-2 rounded-md px-2 py-1 text-xs transition-colors duration-100 ease-out focus-visible:outline-hidden select-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5"

export const menuItemFocusClass = 'focus:bg-(--ui-control-active-background) focus:text-foreground'

export const menuLabelClass = 'px-2 py-1 text-xs font-medium text-(--ui-text-tertiary)'
