import type { ActivityId, Hand, PoseId } from '@/types'
import type { Point, PoseFrame } from './classifier'

const ASPECT = 4 / 3
const SHOULDER_WIDTH = 0.24

export type DemoPose = ActivityId | 'rest'

/** 肩から見た手首の位置。肩幅を1とする */
type ArmPosition = [outward: number, height: number]
const REST: ArmPosition = [-0.05, -1.4]
const UP: ArmPosition = [0.3, 1.35]
const SIDE: ArmPosition = [1.5, 0]
const TOGETHER: ArmPosition = [-0.4, -0.5]

interface Arms {
  left: ArmPosition
  right: ArmPosition
}

const POSE_ARMS: Record<PoseId, Arms> = {
  both_up: { left: UP, right: UP },
  right_up: { left: REST, right: UP },
  left_up: { left: UP, right: REST },
  side_open: { left: SIDE, right: SIDE },
  hands_together: { left: TOGETHER, right: TOGETHER },
}

/** ひざの上（0）から上（1）まで、体の横を通って弧を描く */
function raised(t: number): ArmPosition {
  const height = REST[1] + (UP[1] - REST[1]) * t
  return [REST[0] + (UP[0] - REST[0]) * t + 0.75 * Math.sin(Math.PI * t), height]
}

/** 上げる、止める、おろすを滑らかにくり返す（0〜1） */
function upAndDown(time: number, period: number): number {
  const wave = 0.5 - 0.5 * Math.cos((2 * Math.PI * time) / period)
  return Math.min(1, wave * 1.15)
}

function armsAt(pose: DemoPose, time: number, hand: Hand): Arms {
  const using = (right: ArmPosition, left: ArmPosition): Arms => ({
    left: hand === 'right' ? REST : left,
    right: hand === 'left' ? REST : right,
  })
  switch (pose) {
    case 'rest': return { left: REST, right: REST }
    case 'sunrise': {
      const arm = raised(upAndDown(time, 4400))
      return using(arm, arm)
    }
    case 'watering': {
      const period = 2400
      const arm = raised(upAndDown(time % period, period))
      if (hand !== 'both') return using(arm, arm)
      return Math.floor(time / period) % 2 === 0 ? { left: REST, right: arm } : { left: arm, right: REST }
    }
    case 'wave': {
      const arm: ArmPosition = [0.45 + 0.4 * Math.sin((2 * Math.PI * time) / 1600), 0.75]
      return hand === 'left' ? { left: arm, right: REST } : { left: REST, right: arm }
    }
    default: return POSE_ARMS[pose]
  }
}

/** お手本の動き、お試しモード、自動テストで使う、作り物の姿勢データ。 */
export function syntheticFrame(pose: DemoPose, time = 0, hand: Hand = 'both'): PoseFrame {
  const landmarks: Point[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }))
  const put = (index: number, x: number, y: number) => {
    landmarks[index] = { x: x / ASPECT, y, visibility: 1 }
  }
  const arms = armsAt(pose, time, hand)
  const y = 0.5
  put(0, ASPECT / 2, y - 0.62 * SHOULDER_WIDTH)
  const sides = [
    { direction: 1, arm: arms.left, shoulder: 11, elbow: 13, wrist: 15 },
    { direction: -1, arm: arms.right, shoulder: 12, elbow: 14, wrist: 16 },
  ]
  for (const { direction, arm: [outward, height], shoulder, elbow, wrist } of sides) {
    const x = ASPECT / 2 + (direction * SHOULDER_WIDTH) / 2
    // 手が体に近いほど、ひじを外へ曲げる。
    const bend = Math.max(0, 0.42 - Math.abs(outward) * 0.25)
    put(shoulder, x, y)
    put(elbow, x + direction * (outward / 2 + bend) * SHOULDER_WIDTH, y - (height / 2) * SHOULDER_WIDTH)
    put(wrist, x + direction * outward * SHOULDER_WIDTH, y - height * SHOULDER_WIDTH)
  }
  return { landmarks, aspect: ASPECT, time }
}
