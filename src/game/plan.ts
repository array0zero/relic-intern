import { activitiesFor, getActivity, HAND_NAMES, isMotion, MOTIONS, type Activity } from '@/pose/activities'
import type { ActivityId, CustomGame, GameItem, Hand } from '@/types'

/** 動く遊びは回数、止まるポーズは秒数 */
export const DEFAULT_AMOUNTS: Record<ActivityId, number> = {
  sunrise: 3, watering: 6, wave: 8,
  both_up: 2, right_up: 2, left_up: 2, side_open: 2, hands_together: 2,
}

export const AMOUNT_RANGE: Record<'motion' | 'pose', { min: number; max: number }> = {
  motion: { min: 2, max: 12 },
  pose: { min: 1, max: 10 },
}
export const MAX_ROUNDS = 4

/** 1回の動きにかかる、おおよその秒数 */
export function secondsPerTime(id: ActivityId): number {
  return id === 'sunrise' ? 5 : id === 'watering' ? 3 : 1
}

/** 遊び1回分の内容。画面とゲームの進行は、これだけを見る。 */
export interface GamePlan {
  gameId: string | null
  name: string | null
  hand: Hand
  items: GameItem[]
  /** itemsと同じ並びの、表示用の情報 */
  activities: Activity[]
  /** 1周の長さ。1周が庭の一日になる */
  perRound: number
  /** nullなら設定の値を使う */
  restSeconds: number | null
}

/** 「はじめる」と「これだけ遊ぶ」のとき */
export function standardPlan(playParam: string | null, holdSeconds: number): GamePlan {
  const ids = playParam?.split(',') ?? []
  const selected = activitiesFor('both').filter((activity) => ids.includes(activity.id))
  const activities = selected.length > 0 ? selected : MOTIONS
  return {
    gameId: null,
    name: null,
    hand: 'both',
    items: activities.map(({ id }) => ({ activityId: id, amount: isMotion(id) ? DEFAULT_AMOUNTS[id] : holdSeconds })),
    activities,
    perRound: activities.length,
    restSeconds: null,
  }
}

export function planFromGame(game: CustomGame): GamePlan {
  const items = Array.from({ length: game.rounds }, () => game.items).flat()
  return {
    gameId: game.id,
    name: game.name,
    hand: game.hand,
    items,
    activities: items.map((item) => getActivity(item.activityId, game.hand)),
    perRound: game.items.length,
    restSeconds: game.restSeconds,
  }
}

/** 遊ぶ時間の目安（秒）。準備の時間は含まない。 */
export function estimateSeconds(game: Pick<CustomGame, 'items' | 'rounds' | 'restSeconds'>): number {
  const round = game.items.reduce((sum, { activityId, amount }) => {
    const active = isMotion(activityId) ? amount * secondsPerTime(activityId) : amount + 3
    return sum + active + 3
  }, 0)
  const rests = Math.max(0, game.items.length * game.rounds - 1) * game.restSeconds
  return 5 + round * game.rounds + rests
}

export function formatDuration(seconds: number): string {
  if (seconds < 50) return '1分以内'
  const minutes = Math.round((seconds / 60) * 2) / 2
  return `約${Math.floor(minutes)}分${minutes % 1 ? '半' : ''}`
}

export function formatAmount({ activityId, amount }: GameItem): string {
  return `${amount}${isMotion(activityId) ? '回' : '秒'}`
}

/** 名前を付けなかったとき */
export function defaultName(hand: Hand): string {
  return `${HAND_NAMES[hand]}の庭`
}
