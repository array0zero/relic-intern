import { useEffect, useRef, useState } from 'react'
import { readPose, type Calibration, type PoseFrame, type PoseReading } from '@/pose/classifier'
import type { PoseSource } from '@/pose/source'
import { initialState, skip, step, type GameConfig } from './engine'

const TICK_MS = 50
/** これより古い姿勢データは使わない */
const STALE_MS = 1000
const NOBODY: PoseReading = { status: 'absent', hint: 'カメラの前に座りましょう' }

export function useGame(source: PoseSource, config: GameConfig, calibration: Calibration, paused: boolean) {
  const [game, setGame] = useState({ state: initialState, reading: NOBODY })
  const frameRef = useRef<PoseFrame | null>(null)
  const { poses, holdMs, restMs } = config

  useEffect(() => source.subscribe((frame) => { frameRef.current = frame }), [source])

  useEffect(() => {
    if (paused) return
    let last = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now()
      // 別のタブを見ていた時間などで、一気に進まないようにする。
      const dt = Math.min(now - last, 200)
      last = now
      setGame(({ state }) => {
        const frame = frameRef.current
        const reading =
          frame && now - frame.time < STALE_MS ? readPose(poses[state.index], frame, calibration) : NOBODY
        return { reading, state: step(state, dt, reading, { poses, holdMs, restMs }) }
      })
    }, TICK_MS)
    return () => window.clearInterval(timer)
  }, [poses, holdMs, restMs, calibration, paused])

  return {
    ...game,
    skip: () => setGame((current) => ({ ...current, state: skip(current.state, config) })),
  }
}
