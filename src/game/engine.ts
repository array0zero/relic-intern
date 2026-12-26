import type { PoseReading } from '@/pose/classifier'
import type { PoseId, PoseResult } from '@/types'

export type Phase = 'ready' | 'pose' | 'bloom' | 'rest' | 'finished'

export interface GameConfig {
  poses: PoseId[]
  holdMs: number
  restMs: number
}

export interface GameState {
  phase: Phase
  index: number
  /** 今のphaseに入ってからの時間 */
  phaseMs: number
  holdMs: number
  /** ポーズが外れてからの時間 */
  missMs: number
  results: PoseResult[]
}

export const READY_MS = 4000
export const BLOOM_MS = 2500
/** この時間でポーズができなくても、つぼみをつけて次へ進む */
export const POSE_LIMIT_MS = 25000
/** 一瞬の認識漏れでは、キープを減らさない */
const GRACE_MS = 500

export const initialState: GameState = {
  phase: 'ready', index: 0, phaseMs: 0, holdMs: 0, missMs: 0, results: [],
}

function enter(state: GameState, phase: Phase, index = state.index): GameState {
  return { ...state, phase, index, phaseMs: 0, holdMs: phase === 'bloom' ? state.holdMs : 0, missMs: 0 }
}

function complete(state: GameState, config: GameConfig, achieved: boolean): GameState {
  const result: PoseResult = { poseId: config.poses[state.index], achieved, holdMs: Math.round(state.holdMs) }
  return enter({ ...state, results: [...state.results, result] }, 'bloom')
}

export function step(state: GameState, dt: number, reading: PoseReading, config: GameConfig): GameState {
  const phaseMs = state.phaseMs + dt

  switch (state.phase) {
    case 'ready':
      return phaseMs >= READY_MS ? enter(state, 'pose') : { ...state, phaseMs }

    case 'rest':
      return phaseMs >= config.restMs ? enter(state, 'pose', state.index + 1) : { ...state, phaseMs }

    case 'bloom':
      if (phaseMs < BLOOM_MS) return { ...state, phaseMs }
      return enter(state, state.index + 1 < config.poses.length ? 'rest' : 'finished')

    case 'pose': {
      if (reading.status === 'match') {
        const next = { ...state, phaseMs, missMs: 0, holdMs: Math.min(config.holdMs, state.holdMs + dt) }
        return next.holdMs >= config.holdMs ? complete(next, config, true) : next
      }
      const missMs = state.missMs + dt
      // いきなり0に戻さず、ゆっくり減らす。
      const holdMs = missMs > GRACE_MS ? Math.max(0, state.holdMs - dt / 2) : state.holdMs
      // 人が映っていない間は、時間を進めない。
      const next = { ...state, missMs, holdMs, phaseMs: reading.status === 'absent' ? state.phaseMs : phaseMs }
      return next.phaseMs >= POSE_LIMIT_MS ? complete(next, config, false) : next
    }

    case 'finished':
      return state
  }
}

/** 「つぎへ」を押したとき */
export function skip(state: GameState, config: GameConfig): GameState {
  return state.phase === 'pose' ? complete(state, config, false) : state
}
