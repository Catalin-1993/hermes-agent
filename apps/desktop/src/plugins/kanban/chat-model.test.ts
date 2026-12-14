import { describe, expect, it } from 'vitest'

import { answerLine, isAnswered, isEchoed, isOwner, SLOW_MS, threadLines, waitingPhase } from './chat-model'

const comment = (id: number, author: string, body: string, created_at: number) => ({ author, body, created_at, id })
const event = (id: number, kind: string, created_at: number) => ({ created_at, id, kind, payload: null })

describe('threadLines', () => {
  it('puts messages and work events in time order, the owner marked as mine', () => {
    const lines = threadLines(
      't1',
      [comment(1, 'analist', 'Am preluat BTC.', 20), comment(2, 'dashboard', 'Mulțumesc!', 40)],
      [event(1, 'claimed', 10), event(2, 'heartbeat', 15), event(3, 'completed', 50)]
    )

    expect(lines.map(line => line.id)).toEqual(['e1', 'c1', 'c2', 'e3'])
    expect(lines.find(line => line.id === 'c2')).toMatchObject({ kind: 'message', mine: true })
    expect(lines.find(line => line.id === 'c1')).toMatchObject({ mine: false })
  })
})

describe('answers', () => {
  it('knows the owner by the app author name, and shows a done card result as its answer', () => {
    expect(isOwner('dashboard')).toBe(true)
    expect(isOwner('risc')).toBe(false)
    expect(
      answerLine('q', { assignee: 'designer', completed_at: 9, result: 'Albastru.', status: 'done' })
    ).toMatchObject({
      author: 'designer',
      body: 'Albastru.',
      mine: false
    })
    expect(answerLine('q', { assignee: 'designer', result: 'Albastru.', status: 'running' })).toBeNull()
    expect(isOwner('desktop')).toBe(true)
  })
})

describe('waiting for an answer', () => {
  const sent = { agent: 'designer', at: 0, seen: 0, taskId: 't', text: 'Ce culori?' }

  it("counts only a new answer from an agent, not the owner or the board's own notes", () => {
    const mine = threadLines(
      't',
      [comment(1, 'desktop', 'Ce culori?', 5), comment(2, 'auto-decomposer', 'Specified', 6)],
      []
    )

    expect(isEchoed(sent, mine)).toBe(true)
    expect(isAnswered(sent, mine)).toBe(false)
    expect(isAnswered(sent, threadLines('t', [comment(3, 'designer', 'Albastru.', 9)], []))).toBe(true)
    expect(isAnswered({ ...sent, seen: 1 }, threadLines('t', [comment(3, 'designer', 'Albastru.', 9)], []))).toBe(false)
  })

  it('says what state the work is in, and admits when it is slow', () => {
    expect(waitingPhase('running', 0)).toBe('working')
    expect(waitingPhase('blocked', 0)).toBe('you')
    expect(waitingPhase('ready', 1000)).toBe('queued')
    expect(waitingPhase('ready', SLOW_MS + 1)).toBe('slow')
  })
})
