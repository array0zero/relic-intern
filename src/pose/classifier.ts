import type { PoseId } from '@/types'

export interface Point {
  x: number
  y: number
  visibility: number
}

export interface PoseFrame {
  /** MediaPipe Poseの33点。人が映っていなければnull */
  landmarks: Point[] | null
  /** 映像の 幅÷高さ */
  aspect: number
  time: number
}

/** 手首が肩よりどれだけ高く上がるか（肩幅を1とする）。左右別に測る。 */
export interface Calibration {
  left: number
  right: number
}

export const DEFAULT_CALIBRATION: Calibration = { left: 1.2, right: 1.2 }

export type PoseReading =
  | { status: 'match' }
  | { status: 'adjust' | 'unclear' | 'absent'; hint: string }

// 番号は、画面上ではなく本人から見た左右を表す。
const LEFT = { shoulder: 11, wrist: 15 }
const RIGHT = { shoulder: 12, wrist: 16 }

/** 手をひざに置いたときの、おおよその高さ */
export const REST_HEIGHT = -1.4
const LOWEST_THRESHOLD = -0.6

export interface Arm {
  /** 肩から手首までの高さ。上がプラス */
  height: number
  /** 肩から手首までの外側への距離。外側がプラス */
  outward: number
  visible: boolean
}

export interface BodyMeasure {
  left: Arm
  right: Arm
  wristGap: number
  /** 両手首の中間点が、体の中心から横にどれだけずれているか */
  wristCenterOffset: number
}

export function measure(frame: PoseFrame): BodyMeasure | null {
  const points = frame.landmarks
  if (!points) return null
  const at = (index: number) => ({
    x: points[index].x * frame.aspect,
    y: points[index].y,
    visibility: points[index].visibility,
  })
  const ls = at(LEFT.shoulder)
  const rs = at(RIGHT.shoulder)
  const lw = at(LEFT.wrist)
  const rw = at(RIGHT.wrist)
  const width = Math.hypot(ls.x - rs.x, ls.y - rs.y)
  if (ls.visibility < 0.5 || rs.visibility < 0.5 || width < 0.05) return null

  const direction = ls.x >= rs.x ? 1 : -1
  return {
    left: {
      height: (ls.y - lw.y) / width,
      outward: ((lw.x - ls.x) * direction) / width,
      visible: lw.visibility >= 0.3,
    },
    right: {
      height: (rs.y - rw.y) / width,
      outward: ((rs.x - rw.x) * direction) / width,
      visible: rw.visibility >= 0.3,
    },
    wristGap: Math.hypot(lw.x - rw.x, lw.y - rw.y) / width,
    wristCenterOffset: Math.abs((lw.x + rw.x) / 2 - (ls.x + rs.x) / 2) / width,
  }
}

/** 測った高さの約75%まで上がれば「上げた」とみなす。 */
export function raiseThreshold(maxHeight: number): number {
  return Math.max(LOWEST_THRESHOLD, REST_HEIGHT + 0.75 * (maxHeight - REST_HEIGHT))
}

const adjust = (hint: string): PoseReading => ({ status: 'adjust', hint })
const MATCH: PoseReading = { status: 'match' }

export function readPose(target: PoseId, frame: PoseFrame, calibration: Calibration): PoseReading {
  if (!frame.landmarks) return { status: 'absent', hint: 'カメラの前に座りましょう' }
  const body = measure(frame)
  if (!body) return { status: 'unclear', hint: '両方の肩が映るように座りましょう' }

  const { left, right } = body
  const handsHidden: PoseReading = { status: 'unclear', hint: '手が映るように、少し離れましょう' }

  // 手を合わせると手首が隠れやすいため、見えにくさでは判定を止めない。
  if (target === 'hands_together') {
    const atChest = [left, right].every((arm) => arm.height > -1.05 && arm.height < 0.2)
    if (!atChest) return adjust('手を胸の高さにしましょう')
    if (body.wristGap > 0.7 || body.wristCenterOffset > 0.5) return adjust('両手を近づけましょう')
    return MATCH
  }

  if (target === 'side_open') {
    if (!left.visible || !right.visible) return handsHidden
    const level = [left, right].every((arm) => Math.abs(arm.height) < 0.7)
    if (!level) return adjust('手を肩の高さにしましょう')
    if (left.outward < 0.8 || right.outward < 0.8) return adjust('もう少し横にひろげましょう')
    return MATCH
  }

  const leftLine = raiseThreshold(calibration.left)
  const rightLine = raiseThreshold(calibration.right)
  const isUp = (arm: Arm, line: number) => arm.visible && arm.height >= line
  const isDown = (arm: Arm, line: number) => arm.height < line - 0.3

  if (target === 'both_up') {
    if (isUp(left, leftLine) && isUp(right, rightLine)) return MATCH
    if (!left.visible || !right.visible) return handsHidden
    return adjust('できるところまで、両手を上へ')
  }

  const [raised, raisedLine, lowered, loweredLine, raisedName, loweredName] =
    target === 'right_up'
      ? ([right, rightLine, left, leftLine, '右手', '左手'] as const)
      : ([left, leftLine, right, rightLine, '左手', '右手'] as const)
  if (!raised.visible) return handsHidden
  if (raised.height < raisedLine) return adjust(`できるところまで、${raisedName}を上へ`)
  // おろした手は机やひざで隠れることがあるので、見えていなくてもよい。
  if (lowered.visible && !isDown(lowered, loweredLine)) return adjust(`${loweredName}はおろしましょう`)
  return MATCH
}
