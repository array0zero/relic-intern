import { describe, expect, it } from 'vitest'
import type { PoseReading } from '@/pose/classifier'
import { initialState, skip, step, type GameConfig, type GameState } from './engine'

const config: GameConfig = { poses: ['both_up', 'right_up'], holdMs: 2000, restMs: 3000 }
const match: PoseReading = { status: 'match' }
const adjust: PoseReading = { status: 'adjust', hint: '' }
const absent: PoseReading = { status: 'absent', hint: '' }

function run(state: GameState, ms: number, reading: PoseReading) {
  for (let t = 0; t < ms; t += 50) state = step(state, 50, reading, config)
  return state
}
const posing = { ...initialState, phase: 'pose' as const }

describe('engine', () => {
  it('ポーズを続ければ最後まで進み、全部の花が咲く', () => {
    const state = run(initialState, 20000, match)
    expect(state.phase).toBe('finished')
    expect(state.results).toEqual([
      { poseId: 'both_up', achieved: true, holdMs: 2000 },
      { poseId: 'right_up', achieved: true, holdMs: 2000 },
    ])
  })

  it('短い認識漏れではキープが減らず、長いと少しずつ減る', () => {
    const held = run(posing, 1000, match)
    expect(run(held, 400, adjust).holdMs).toBe(1000)
    const later = run(held, 1000, adjust).holdMs
    expect(later).toBeLessThan(1000)
    expect(later).toBeGreaterThan(0)
  })

  it('時間がたつと、つぼみで次へ進む', () => {
    const state = run(posing, 25000, adjust)
    expect(state.phase).toBe('bloom')
    expect(state.results[0].achieved).toBe(false)
  })

  it('人がいない間は時間切れにならない', () => {
    expect(run(posing, 60000, absent).phase).toBe('pose')
  })

  it('つぎへは、ポーズ中だけ効く', () => {
    expect(skip(posing, config).results).toHaveLength(1)
    expect(skip(initialState, config)).toBe(initialState)
  })
})
