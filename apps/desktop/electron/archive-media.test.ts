import { describe, expect, it } from 'vitest'

import { withOpenMedia } from './archive-media'

describe('withOpenMedia', () => {
  it('lets a page read a film whose server left the header out', () => {
    expect(withOpenMedia({ 'content-type': ['video/mp4'] })['Access-Control-Allow-Origin']).toEqual(['*'])
  })

  it('leaves pages, and a header the server did send, as they are', () => {
    const page = { 'Content-Type': ['text/html'] }
    const open = { 'Content-Type': ['video/mp4'], 'access-control-allow-origin': ['https://a.example'] }

    expect(withOpenMedia(page)).toBe(page)
    expect(withOpenMedia(open)).toBe(open)
    expect(withOpenMedia()).toEqual({})
  })
})
