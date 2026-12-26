export type PoseId = 'both_up' | 'right_up' | 'left_up' | 'side_open' | 'hands_together'
export type MotionId = 'sunrise' | 'watering' | 'wave'
export type ActivityId = PoseId | MotionId

export type Side = 'left' | 'right'
/** 遊ぶときに使う手 */
export type Hand = 'both' | Side

export interface GameItem {
  activityId: ActivityId
  /** 動く遊びでは回数、止まるポーズでは続ける秒数 */
  amount: number
}

/** 職員が作ったゲーム。テーブル custom_games に対応 */
export interface CustomGame {
  id: string
  name: string
  hand: Hand
  items: GameItem[]
  /** itemsをくり返す回数 */
  rounds: number
  restSeconds: number
  updatedAt: string
}

/** テーブル pose_results に対応 */
export interface PoseResult {
  poseId: ActivityId
  achieved: boolean
  /** 止まるポーズを続けた時間。動く遊びでは0 */
  holdMs: number
}

/** テーブル play_sessions に対応（resultsはpose_resultsとして別テーブルに保存する想定） */
export interface PlaySession {
  id: string
  /** 未ログインの間はnull */
  userId: string | null
  /** 作ったゲームで遊んだときのid */
  gameId?: string
  startedAt: string
  finishedAt: string
  results: PoseResult[]
}

/** テーブル user_settings に対応 */
export interface UserSettings {
  /** 0〜100 */
  volume: number
  holdSeconds: number
  restSeconds: number
  textSize: 'standard' | 'large'
}

export const DEFAULT_SETTINGS: UserSettings = {
  volume: 70,
  holdSeconds: 2,
  restSeconds: 4,
  textSize: 'standard',
}
