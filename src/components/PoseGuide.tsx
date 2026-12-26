import type { DemoPose } from '@/pose/source'

type Joint = [number, number]
interface Arm {
  elbow: Joint
  wrist: Joint
}

// 鏡のように向き合って見るため、本人の右手を画面の右側に描く。座標は右側の腕で、左側は反転する。
const UP: Arm = { elbow: [212, 88], wrist: [205, 30] }
const DOWN: Arm = { elbow: [210, 182], wrist: [182, 222] }
const SIDE: Arm = { elbow: [235, 134], wrist: [282, 130] }
const TOGETHER: Arm = { elbow: [212, 186], wrist: [158, 168] }

const ARMS: Record<DemoPose, { left: Arm; right: Arm }> = {
  rest: { left: DOWN, right: DOWN },
  both_up: { left: UP, right: UP },
  right_up: { left: DOWN, right: UP },
  left_up: { left: UP, right: DOWN },
  side_open: { left: SIDE, right: SIDE },
  hands_together: { left: TOGETHER, right: TOGETHER },
}

function ArmShape({ arm }: { arm: Arm }) {
  return (
    <g>
      <polyline
        points={`184,132 ${arm.elbow.join(',')} ${arm.wrist.join(',')}`}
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

/** 椅子に座ったお手本の絵。 */
export function PoseGuide({ pose, className }: { pose: DemoPose; className?: string }) {
  const { left, right } = ARMS[pose]
  return (
    <svg viewBox="0 0 300 320" className={className} aria-hidden="true">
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
      <ArmShape arm={right} />
      <g transform="translate(300 0) scale(-1 1)">
        <ArmShape arm={left} />
      </g>
    </svg>
  )
}
