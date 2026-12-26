import { useEffect, useRef, useState } from 'react'
import type { PoseFrame } from '@/pose/classifier'
import type { PoseSource } from '@/pose/source'
import { initialState, skip, step, type GameConfig } from './engine'

const TICK_MS = 50
/** これより古い姿勢データは使わない */
const STALE_MS = 1000

/** configは、描画のたびに作り直さないこと */
export function useGame(source: PoseSource, config: GameConfig, paused: boolean) {
  const [state, setState] = useState(initialState)
  const frameRef = useRef<PoseFrame | null>(null)

  useEffect(() => source.subscribe((frame) => { frameRef.current = frame }), [source])

  useEffect(() => {
    if (paused) return
    let last = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now()
      // 別のタブを見ていた時間などで、一気に進まないようにする。
      const dt = Math.min(now - last, 200)
      last = now
      const frame = frameRef.current
      const fresh = frame && now - frame.time < STALE_MS ? frame : null
      setState((current) => step(current, dt, fresh, config))
    }, TICK_MS)
    return () => window.clearInterval(timer)
  }, [config, paused])

  return { state, skip: () => setState((current) => skip(current, config)) }
}
