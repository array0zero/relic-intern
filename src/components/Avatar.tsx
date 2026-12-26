import { useEffect, useRef, useState } from 'react'
import type { Side } from '@/game/tracker'
import type { PoseSource } from '@/pose/source'
import { armsFromFrame, Figure, RESTING_ARMS, SHOULDER_Y, type Arms, type Joint } from './Figure'

const SIDES: Side[] = ['left', 'right']
/** これより長く姿勢が取れなければ、手をひざに戻す */
const STALE_MS = 800

function blend(from: Joint, to: Joint, t: number): Joint {
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
}

function blendArms(from: Arms, to: Arms, t: number): Arms {
  const side = (s: Side) => ({ elbow: blend(from[s].elbow, to[s].elbow, t), wrist: blend(from[s].wrist, to[s].wrist, t) })
  return { left: side('left'), right: side('right') }
}

/** 自分の腕と同じように動く分身。 */
export function Avatar({ source, wateringCan }: { source: PoseSource; wateringCan: boolean }) {
  const [arms, setArms] = useState(RESTING_ARMS)
  const target = useRef({ arms: RESTING_ARMS, time: 0 })

  useEffect(
    () =>
      source.subscribe((frame) => {
        const next = armsFromFrame(frame)
        if (next) target.current = { arms: next, time: frame.time }
      }),
    [source],
  )

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const t = 1 - Math.exp(-(now - last) / 70)
      last = now
      const goal = now - target.current.time < STALE_MS ? target.current.arms : RESTING_ARMS
      setArms((current) => blendArms(current, goal, t))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <g>
      <Figure arms={arms} />
      {wateringCan &&
        SIDES.map((side) => (
          <WateringCan key={side} side={side} at={arms[side].wrist} pouring={arms[side].wrist[1] < SHOULDER_Y - 20} />
        ))}
    </g>
  )
}

function WateringCan({ side, at, pouring }: { side: Side; at: Joint; pouring: boolean }) {
  const direction = side === 'left' ? -1 : 1
  return (
    <g transform={`translate(${at[0]} ${at[1]}) scale(${direction} 1)`}>
      <g transform={pouring ? 'rotate(24)' : undefined}>
        <path d="M-2 -4Q18 -26 34 -2" fill="none" stroke="#2F6F9F" strokeWidth={6} />
        <path d="M34 22L62 0" stroke="#3F87B8" strokeWidth={9} strokeLinecap="round" />
        <path d="M55 -8L70 8" stroke="#2F6F9F" strokeWidth={8} strokeLinecap="round" />
        <rect x={0} y={-4} width={38} height={36} rx={6} fill="#3F87B8" />
      </g>
      {pouring &&
        [0, 1, 2, 3, 4].map((i) => (
          <ellipse
            key={i}
            cx={56 + i * 7}
            cy={40}
            rx={3.5}
            ry={7}
            fill="#5AA9DB"
            className="animate-drop"
            style={{ animationDelay: `${i * -0.23}s` }}
          />
        ))}
    </g>
  )
}
