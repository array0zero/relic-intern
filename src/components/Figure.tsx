import { useEffect, useState } from 'react'
import { measure, type PoseFrame } from '@/pose/classifier'
import { syntheticFrame, type DemoPose } from '@/pose/synthetic'
import type { Hand, Side } from '@/types'

// 絵の座標は 300×320。鏡のように向き合って見るため、本人の右手を画面の右側に描く。
export const SHOULDER_Y = 132
export const SHOULDER_WIDTH = 68
const SHOULDER_X: Record<Side, number> = { left: 116, right: 184 }
const OUT: Record<Side, 1 | -1> = { left: -1, right: 1 }

export type Joint = [x: number, y: number]
export interface ArmJoints {
  elbow: Joint
  wrist: Joint
}
export type Arms = Record<Side, ArmJoints>

/** 肩から見た位置（肩幅を1とする）を、絵の座標にする */
export function toFigure(side: Side, outward: number, height: number): Joint {
  return [SHOULDER_X[side] + OUT[side] * outward * SHOULDER_WIDTH, SHOULDER_Y - height * SHOULDER_WIDTH]
}

const RESTING: ArmJoints = { elbow: [0.4, -0.7], wrist: [-0.05, -1.4] }

/** 姿勢データから、分身の腕の形を作る。見えない手はひざに置く。 */
export function armsFromFrame(frame: PoseFrame): Arms | null {
  const body = measure(frame)
  const points = frame.landmarks
  if (!body || !points) return null
  const width = Math.hypot((points[11].x - points[12].x) * frame.aspect, points[11].y - points[12].y)
  const direction = points[11].x >= points[12].x ? 1 : -1
  const build = (side: Side): ArmJoints => {
    const [shoulder, elbow, wrist] = side === 'left' ? [11, 13, 15] : [12, 14, 16]
    if (!body[side].visible) return { elbow: toFigure(side, ...RESTING.elbow), wrist: toFigure(side, ...RESTING.wrist) }
    const sign = (side === 'left' ? 1 : -1) * direction
    const at = (i: number) =>
      toFigure(
        side,
        ((points[i].x - points[shoulder].x) * frame.aspect * sign) / width,
        (points[shoulder].y - points[i].y) / width,
      )
    return { elbow: at(elbow), wrist: at(wrist) }
  }
  return { left: build('left'), right: build('right') }
}

export const RESTING_ARMS: Arms = armsFromFrame(syntheticFrame('rest'))!

function ArmShape({ side, arm }: { side: Side; arm: ArmJoints }) {
  return (
    <g>
      <polyline
        points={`${SHOULDER_X[side]},${SHOULDER_Y} ${arm.elbow.join(',')} ${arm.wrist.join(',')}`}
        fill="none"
        stroke="#2F6B4F"
        strokeWidth={24}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={arm.wrist[0]} cy={arm.wrist[1]} r={14} fill="#F0C9A8" stroke="#3B2F2A" strokeWidth={2} />
    </g>
  )
}

/** 椅子に座った人。お手本と分身で共用する。 */
export function Figure({ arms }: { arms: Arms }) {
  return (
    <g>
      <rect x={96} y={128} width={108} height={120} rx={14} fill="#C9A57B" />
      <rect x={82} y={236} width={136} height={20} rx={8} fill="#A77F54" />
      <path d="M92 254V312M208 254V312" stroke="#A77F54" strokeWidth={10} strokeLinecap="round" />
      <path d="M130 236V298M170 236V298" stroke="#5B6470" strokeWidth={30} strokeLinecap="round" />
      <path d="M118 308H140M160 308H182" stroke="#3B2F2A" strokeWidth={14} strokeLinecap="round" />
      <path d="M108 140Q108 116 132 116H168Q192 116 192 140L186 236H114Z" fill="#3E8263" />
      <rect x={140} y={96} width={20} height={26} rx={8} fill="#F0C9A8" />
      <circle cx={150} cy={74} r={31} fill="#F0C9A8" />
      <path d="M118 74C114 34 186 34 182 74C174 58 160 54 150 55C140 54 126 58 118 74Z" fill="#A9A6A4" />
      <path d="M136 76q4 -5 8 0M156 76q4 -5 8 0M139 88q11 10 22 0" fill="none" stroke="#3B2F2A" strokeWidth={3} strokeLinecap="round" />
      <ArmShape side="left" arm={arms.left} />
      <ArmShape side="right" arm={arms.right} />
    </g>
  )
}

/** お手本の絵。動く遊びでは、くり返し動く。 */
export function PoseGuide({ pose, hand = 'both', className }: { pose: DemoPose; hand?: Hand; className?: string }) {
  const [time, setTime] = useState(0)
  const animated = pose === 'sunrise' || pose === 'watering' || pose === 'wave'

  useEffect(() => {
    if (!animated) return
    const startedAt = performance.now()
    const timer = window.setInterval(() => setTime(performance.now() - startedAt), 50)
    return () => window.clearInterval(timer)
  }, [pose, animated])

  return (
    <svg viewBox="0 0 300 320" className={className} aria-hidden="true">
      <Figure arms={armsFromFrame(syntheticFrame(pose, time, hand)) ?? RESTING_ARMS} />
    </svg>
  )
}
