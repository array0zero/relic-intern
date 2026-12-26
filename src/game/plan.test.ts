import { describe, expect, it } from 'vitest'
import type { CustomGame } from '@/types'
import { estimateSeconds, formatDuration, planFromGame, standardPlan } from './plan'

const game: CustomGame = {
  id: 'g', name: 'さくらさんの庭', hand: 'right', rounds: 2, restSeconds: 4, updatedAt: '',
  items: [{ activityId: 'sunrise', amount: 3 }, { activityId: 'wave', amount: 8 }],
}

describe('plan', () => {
  it('くり返しを展開し、指示を使う手に合わせる', () => {
    const plan = planFromGame(game)
    expect(plan.items.map((item) => item.activityId)).toEqual(['sunrise', 'wave', 'sunrise', 'wave'])
    expect(plan.perRound).toBe(2)
    expect(plan.activities[0].instruction).toBe('右手をゆっくり上げましょう')
  })

  it('指定がなければ動く遊び3つ、あれば選んだものだけ', () => {
    expect(standardPlan(null, 2).items).toHaveLength(3)
    expect(standardPlan('left_up', 5).items).toEqual([{ activityId: 'left_up', amount: 5 }])
    expect(standardPlan('unknown', 2).items).toHaveLength(3)
  })

  it('時間の目安は、くり返すほど長くなる', () => {
    // 5 + (15+3 + 8+3)×2 + 休憩4秒×3回
    expect(estimateSeconds(game)).toBe(75)
    expect(formatDuration(75)).toBe('約1分半')
    expect(formatDuration(180)).toBe('約3分')
  })
})
