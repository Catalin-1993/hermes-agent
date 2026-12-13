// @vitest-environment jsdom
import { host } from '@hermes/plugin-sdk'
import { afterEach, describe, expect, it, vi } from 'vitest'

import * as api from './api'
import { belongsTo } from './automations-view'
import { $leadSessions, leadBoardOf, leadBrief, openLead } from './lead-session'

afterEach(() => {
  vi.restoreAllMocks()
  $leadSessions.set({})
})

const curio = { description: 'Activities for kids.', name: 'CURIO', slug: 'curio' }

describe("a project's Lead chat", () => {
  it('is created once, in the Lead folder holding its brief, then reopened', async () => {
    const brief = vi.spyOn(api, 'writeLeadBrief').mockResolvedValue({ cwd: '/boards/curio/lead' })
    const request = vi.spyOn(host, 'request').mockResolvedValue({ session_id: 'rt-1', stored_session_id: 'stored-1' })
    const open = vi.spyOn(host, 'openSession').mockResolvedValue(undefined)

    await openLead(curio, 'cur-showrunner')
    await openLead(curio, 'cur-showrunner')

    expect(brief).toHaveBeenCalledTimes(1)
    expect(brief.mock.calls[0][0]).toBe('curio')
    expect(brief.mock.calls[0][1]).toContain('board="curio"')
    const [method, params] = request.mock.calls[0] as [string, Record<string, any>]
    expect(method).toBe('session.create')
    expect(params).toMatchObject({ cwd: '/boards/curio/lead', cwd_explicit: true, profile: 'cur-showrunner' })
    expect(params).not.toHaveProperty('messages')
    expect(request.mock.calls.filter(([m]) => m === 'session.create')).toHaveLength(1)
    expect(open).toHaveBeenCalledTimes(2)
    expect(open.mock.calls.every(([id]) => id === 'stored-1')).toBe(true)
    expect(leadBoardOf('stored-1')).toBe('curio')
    expect(leadBoardOf('some-other-chat')).toBeNull()
  })

  it('is made again when the remembered chat no longer opens', async () => {
    vi.spyOn(api, 'writeLeadBrief').mockResolvedValue({ cwd: '/boards/curio/lead' })
    vi.spyOn(host, 'request').mockResolvedValue({ stored_session_id: 'stored-2' })
    vi.spyOn(host, 'openSession').mockRejectedValueOnce(new Error('gone')).mockResolvedValue(undefined)
    $leadSessions.set({ 'local::curio': 'stored-old' })

    await openLead(curio, 'cur-showrunner')

    expect(leadBoardOf('stored-2')).toBe('curio')
    expect(leadBoardOf('stored-old')).toBeNull()
  })

  it('tells the Lead the project and where the rest lives', () => {
    const brief = leadBrief(curio)

    expect(brief).toContain('"CURIO"')
    expect(brief).toContain('Activities for kids.')
    expect(brief).toContain('CURIO · ')
  })
})

describe("a project's automations", () => {
  it('are the jobs named for the project or naming its board', () => {
    expect(belongsTo(curio, { name: 'CURIO · Weekly report' })).toBe(true)
    expect(belongsTo(curio, { name: 'Backup', prompt: 'For the project "CURIO" (Kanban board "curio"): …' })).toBe(true)
    expect(belongsTo(curio, { name: 'CURIOUS · other' })).toBe(false)
    expect(belongsTo(curio, { name: 'Daily news', prompt: 'Read the news' })).toBe(false)
  })
})
