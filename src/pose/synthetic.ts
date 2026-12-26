import type { PoseId } from '@/types'
import type { Point, PoseFrame } from './classifier'

const ASPECT = 4 / 3
const SHOULDER_WIDTH = 0.24

type ArmPosition = [outward: number, height: number]
const REST: ArmPosition = [-0.15, -1.4]
const UP: ArmPosition = [0.15, 1.3]
const SIDE: ArmPosition = [1.5, 0]
const TOGETHER: ArmPosition = [-0.4, -0.5]

const ARMS: Record<PoseId | 'rest', { left: ArmPosition; right: ArmPosition }> = {
  rest: { left: REST, right: REST },
  both_up: { left: UP, right: UP },
  right_up: { left: REST, right: UP },
  left_up: { left: UP, right: REST },
  side_open: { left: SIDE, right: SIDE },
  hands_together: { left: TOGETHER, right: TOGETHER },
}

/** お試しモードと自動テストで使う、作り物の姿勢データ。 */
export function syntheticFrame(pose: PoseId | 'rest', time = 0): PoseFrame {
  const landmarks: Point[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 1 }))
  const centerX = ASPECT / 2
  const put = (index: number, x: number, y: number) => {
    landmarks[index] = { x: x / ASPECT, y, visibility: 1 }
  }
  const arms = ARMS[pose]
  const y = 0.5
  const leftX = centerX + SHOULDER_WIDTH / 2
  const rightX = centerX - SHOULDER_WIDTH / 2
  put(11, leftX, y)
  put(12, rightX, y)
  put(15, leftX + arms.left[0] * SHOULDER_WIDTH, y - arms.left[1] * SHOULDER_WIDTH)
  put(16, rightX - arms.right[0] * SHOULDER_WIDTH, y - arms.right[1] * SHOULDER_WIDTH)
  return { landmarks, aspect: ASPECT, time }
}
