export type PoseId = 'both_up' | 'right_up' | 'left_up' | 'side_open' | 'hands_together'
export type MotionId = 'sunrise' | 'watering' | 'wave'
export type ActivityId = PoseId | MotionId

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
