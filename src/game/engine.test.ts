import { describe, expect, it } from 'vitest'
import { DEFAULT_CALIBRATION, type PoseFrame } from '@/pose/classifier'
import { syntheticFrame, type DemoPose } from '@/pose/synthetic'
import type { ActivityId } from '@/types'
import { DEFAULT_AMOUNTS } from './plan'
import { initialState, skip, step, type GameConfig, type GameState } from './engine'

const configFor = (...ids: ActivityId[]): GameConfig => ({
  items: ids.map((activityId) => ({ activityId, amount: DEFAULT_AMOUNTS[activityId] })),
  hand: 'both', calibration: DEFAULT_CALIBRATION, restMs: 3000,
})
const active: GameState = { ...initialState, phase: 'active' }

type FrameAt = (time: number) => PoseFrame | null
const moving = (pose: DemoPose): FrameAt => (time) => syntheticFrame(pose, time)

function run(state: GameState, ms: number, frameAt: FrameAt, config: GameConfig) {
  for (let t = 0; t < ms; t += 50) state = step(state, 50, frameAt(t), config)
  return state
}

describe('止まるポーズ', () => {
  const config = configFor('both_up')

  it('続ければ花が咲く', () => {
    const state = run(active, 2000, moving('both_up'), config)
    expect(state.results).toEqual([{ poseId: 'both_up', achieved: true, holdMs: 2000 }])
  })

  it('短い認識漏れではキープが減らず、長いと少しずつ減る', () => {
    const held = run(active, 1000, moving('both_up'), config)
    expect(run(held, 400, moving('rest'), config).tracker.holdMs).toBe(1000)
    const later = run(held, 1000, moving('rest'), config).tracker.holdMs
    expect(later).toBeLessThan(1000)
    expect(later).toBeGreaterThan(0)
  })
})

describe('動く遊び', () => {
  it.each(['sunrise', 'watering', 'wave'] as const)('%s は、その動きで完了し、じっとしていると進まない', (id) => {
    const config = configFor(id)
    const done = run(active, 20000, moving(id), config)
    expect(done.results).toEqual([{ poseId: id, achieved: true, holdMs: 0 }])
    expect(run(active, 20000, moving('rest'), config).tracker.count).toBe(0)
  })

  it('朝をよぶ：手を上げたままでは1回だけ数える', () => {
    const config = configFor('sunrise')
    const lowered = run(active, 100, moving('rest'), config)
    expect(run(lowered, 10000, moving('both_up'), config).tracker.count).toBe(1)
  })

  it('朝をよぶ：急いで上げても、太陽はゆっくり昇る', () => {
    const config = configFor('sunrise')
    const lowered = run(active, 100, moving('rest'), config)
    expect(run(lowered, 600, moving('both_up'), config).tracker.count).toBe(0)
  })

  it('朝をよぶ：片手が動かない人は、動くほうの手だけで完了できる', () => {
    const config = { ...configFor('sunrise'), calibration: { left: -1.4, right: 1.2 } }
    const rightOnly: FrameAt = (time) => {
      const frame = syntheticFrame('sunrise', time)
      const rest = syntheticFrame('rest')
      for (const i of [13, 15]) frame.landmarks![i] = rest.landmarks![i]
      return frame
    }
    expect(run(active, 20000, rightOnly, config).results[0]?.achieved).toBe(true)
  })

  it('水やり：両手を同時に上げても数えない', () => {
    expect(run(active, 15000, moving('sunrise'), configFor('watering')).tracker.count).toBe(0)
  })

  it('水やり：同じ手だけでも完了できる', () => {
    const rightOnly: FrameAt = (time) => syntheticFrame('watering', time % 2400)
    expect(run(active, 20000, rightOnly, configFor('watering')).results[0]?.achieved).toBe(true)
  })

  it('蝶をよぶ：細かい揺れは数えない', () => {
    const jitter: FrameAt = (time) => {
      const frame = syntheticFrame('right_up')
      frame.landmarks![16].x += 0.015 * Math.sin(time / 60)
      return frame
    }
    expect(run(active, 10000, jitter, configFor('wave')).tracker.count).toBe(0)
  })
})

describe('使う手と回数', () => {
  const oneHand = (id: ActivityId, amount: number): GameConfig => ({
    ...configFor(id), hand: 'right', items: [{ activityId: id, amount }],
  })

  it.each(['sunrise', 'watering', 'wave'] as const)('%s は、右手だけの動きで完了し、左手だけでは進まない', (id) => {
    const config = oneHand(id, 2)
    expect(run(active, 15000, (t) => syntheticFrame(id, t, 'right'), config).results[0]?.achieved).toBe(true)
    expect(run(active, 15000, (t) => syntheticFrame(id, t, 'left'), config).tracker.count).toBe(0)
  })

  it('決めた回数で終わる', () => {
    const config = { ...configFor('sunrise'), items: [{ activityId: 'sunrise' as const, amount: 5 }] }
    const state = run(active, 40000, moving('sunrise'), config)
    expect(state.done[0].count).toBe(5)
  })
})

describe('進行', () => {
  const config = configFor('sunrise', 'both_up')

  it('終わらなくても、つぼみで次へ進む', () => {
    const state = run(active, 60000, moving('rest'), config)
    expect(state.phase).toBe('bloom')
    expect(state.results[0].achieved).toBe(false)
    expect(run(state, 6100, moving('rest'), config)).toMatchObject({ phase: 'active', index: 1 })
  })

  it('人がいない間は時間切れにならない', () => {
    expect(run(active, 90000, () => null, config).phase).toBe('active')
  })

  it('つぎへは、動いている間だけ効く', () => {
    expect(skip(active, config).results).toHaveLength(1)
    expect(skip(initialState, config)).toBe(initialState)
  })
})
