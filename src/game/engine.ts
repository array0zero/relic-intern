import { isMotion } from '@/pose/activities'
import type { Calibration, PoseFrame } from '@/pose/classifier'
import type { GameItem, Hand, PoseResult } from '@/types'
import { secondsPerTime } from './plan'
import { initialTracker, track, type Tracker } from './tracker'

export type Phase = 'ready' | 'active' | 'bloom' | 'rest' | 'finished'

export interface GameConfig {
  /** くり返しを展開した、遊ぶ順番 */
  items: GameItem[]
  hand: Hand
  calibration: Calibration
  restMs: number
}

export interface GameState {
  phase: Phase
  index: number
  /** 今のphaseに入ってからの時間 */
  phaseMs: number
  /** 進みが止まってからの時間。長いときはお手本を出す */
  idleMs: number
  tracker: Tracker
  /** 終わった遊びの経過。庭に残す */
  done: Tracker[]
  results: PoseResult[]
}

export const READY_MS = 5000
export const BLOOM_MS = 3000
/** この時間で終わらなくても、つぼみをつけて次へ進む */
export const POSE_LIMIT_MS = 23000
export const MOTION_LIMIT_MS = 60000

export const initialState: GameState = {
  phase: 'ready', index: 0, phaseMs: 0, idleMs: 0, tracker: initialTracker, done: [], results: [],
}

function enter(state: GameState, phase: Phase, index = state.index): GameState {
  return { ...state, phase, index, phaseMs: 0, idleMs: 0, tracker: phase === 'active' ? initialTracker : state.tracker }
}

function complete(state: GameState, config: GameConfig, achieved: boolean): GameState {
  const result: PoseResult = {
    poseId: config.items[state.index].activityId,
    achieved,
    holdMs: Math.round(state.tracker.holdMs),
  }
  return enter({ ...state, results: [...state.results, result], done: [...state.done, state.tracker] }, 'bloom')
}

export function step(state: GameState, dt: number, frame: PoseFrame | null, config: GameConfig): GameState {
  const phaseMs = state.phaseMs + dt

  switch (state.phase) {
    case 'ready':
      return phaseMs >= READY_MS ? enter(state, 'active') : { ...state, phaseMs }

    case 'rest':
      return phaseMs >= config.restMs ? enter(state, 'active', state.index + 1) : { ...state, phaseMs }

    case 'bloom':
      if (phaseMs < BLOOM_MS) return { ...state, phaseMs }
      return enter(state, state.index + 1 < config.items.length ? 'rest' : 'finished')

    case 'active': {
      const { activityId: id, amount } = config.items[state.index]
      const tracker = track(id, state.tracker, dt, {
        frame, amount, calibration: config.calibration, hand: config.hand,
      })
      const next: GameState = {
        ...state,
        tracker,
        idleMs: tracker.progress > state.tracker.progress ? 0 : state.idleMs + dt,
        // 人が映っていない間は、時間を進めない。
        phaseMs: tracker.status === 'absent' ? state.phaseMs : phaseMs,
      }
      if (tracker.progress >= 1) return complete(next, config, true)
      const limit = isMotion(id)
        ? Math.max(MOTION_LIMIT_MS, amount * secondsPerTime(id) * 3000)
        : POSE_LIMIT_MS + amount * 1000
      return next.phaseMs >= limit ? complete(next, config, false) : next
    }

    case 'finished':
      return state
  }
}

/** 「つぎへ」を押したとき */
export function skip(state: GameState, config: GameConfig): GameState {
  return state.phase === 'active' ? complete(state, config, false) : state
}
