import { describe, expect, it } from 'vitest'

import { excerptOf } from './file-types'
import { isBlankPage, withoutTitle } from './page-text'

describe('a page that opens with its own title', () => {
  it('shows the title once: neither the text nor the excerpt repeats it', () => {
    expect(withoutTitle('# Winter menu\n\nSoups', 'Winter menu')).toBe('Soups')
    expect(excerptOf({ excerpt: 'Winter menu Soups', title: 'Winter menu' })).toBe('Soups')
  })

  it('keeps a heading that says something else', () => {
    expect(withoutTitle('# Winter menu 2027\n\nSoups', 'Winter menu')).toBe('# Winter menu 2027\n\nSoups')
    expect(withoutTitle('Winter menu\n\nSoups', 'Winter menu')).toBe('Winter menu\n\nSoups')
    expect(excerptOf({ excerpt: 'Winter menus of old', title: 'Winter menu' })).toBe('Winter menus of old')
  })
})

describe('isBlankPage', () => {
  it('goes by the blocks where there are any, so a page of one block without text is not empty', () => {
    const page = (...blocks: object[]) => ({ content: JSON.stringify(blocks), markdown: '' })

    expect(isBlankPage(page({ content: [], type: 'paragraph' }))).toBe(true)
    expect(isBlankPage(page({ props: { fileId: 'a' }, type: 'interactive' }))).toBe(false)
    expect(isBlankPage(page({ content: [{ text: 'x', type: 'text' }], type: 'paragraph' }))).toBe(false)
    expect(isBlankPage({ content: null, markdown: '# Soups' })).toBe(false)
    expect(isBlankPage({ content: null, markdown: ' ' })).toBe(true)
  })
})
