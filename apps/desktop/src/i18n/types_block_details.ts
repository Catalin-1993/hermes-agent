/** The "+" / "/" block menu's preview card: for each block, what it does, what it suits and how to make it fast
 *  (`app/library/block-menu.tsx`). Keyed by the block's kind; a kind with no entry shows its one-line hint alone. */
export interface BlockDetail {
  about: string
  uses: string[]
  shortcut?: string
}

export interface BlockDetailsTranslations {
  usesLabel: string
  shortcutLabel: string
  kinds: Record<string, BlockDetail>
}
