/** The sample content the "+" / "/" block menu draws in its preview card, a small real page per block, the way
 *  Notion shows its blocks (`app/library/block-menu.tsx`). */
export interface BlockSampleTranslations {
  paragraph: string
  heading: string
  heading2: string
  heading3: string
  headingBody: string
  quote: string
  quoteBy: string
  toggleOpen: string
  toggleAnswer: string
  toggleClosed: string
  numbered: string[]
  bullets: string[]
  todos: string[]
  tableColumns: string[]
  tableRows: { label: string; values: string[] }[]
  fileName: string
  fileMeta: string
  audioTitle: string
  audioTime: string
  videoTime: string
  dividerAbove: string
  dividerBelow: string
  pageBreak: string
  pageIntro: string
  pageLinks: string[]
  appTitle: string
  appFields: { label: string; value: string }[]
  appResult: string
  appResultValue: string
  imageCaption: string
}
