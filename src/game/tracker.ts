import {
  measure, raiseThreshold, readPose, REST_HEIGHT,
  type Arm, type BodyMeasure, type Calibration, type PoseFrame,
} from '@/pose/classifier'
import { isMotion } from '@/pose/activities'
import type { ActivityId, Hand, MotionId, Side } from '@/types'

export const sidesOf = (hand: Hand): Side[] => (hand === 'both' ? ['left', 'right'] : [hand])

/** 手を上げきるまでにかかる最短の時間。急いで上げても、太陽は早く昇らない。 */
const RAISE_MS = 1200
/** ふったとみなす幅（肩幅を1とする） */
const SWING = 0.25
/** 手をふるときの、最低の高さ。ひざの上の動きは数えない */
const WAVE_HEIGHT = -0.9
/** 一瞬の認識漏れでは、キープを減らさない */
const GRACE_MS = 500

interface Swing {
  direction: 1 | -1
  extreme: number
}

/** 一つの遊びの途中経過 */
export interface Tracker {
  /** 0〜1 */
  progress: number
  /** できた回数 */
  count: number
  status: 'good' | 'adjust' | 'unclear' | 'absent'
  hint: string
  holdMs: number
  missMs: number
  /** 今の1回で、手がどこまで上がったか（0〜1） */
  lift: number
  /** 手をおろして、次に上げる準備ができている */
  lowered: Record<Side, boolean>
  /** 水をやった手の順番 */
  watered: Side[]
  swing: Partial<Record<Side, Swing>>
}

export const initialTracker: Tracker = {
  progress: 0, count: 0, status: 'adjust', hint: '', holdMs: 0, missMs: 0,
  lift: 0, lowered: { left: false, right: false }, watered: [], swing: {},
}

const HIDDEN = '手が映るように、少し離れましょう'

export interface TrackContext {
  frame: PoseFrame | null
  calibration: Calibration
  hand: Hand
  /** 動く遊びでは回数、止まるポーズでは続ける秒数 */
  amount: number
}

export function track(id: ActivityId, tracker: Tracker, dt: number, context: TrackContext): Tracker {
  const { frame } = context
  if (!isMotion(id)) return trackPose(id, tracker, dt, context)

  if (!frame?.landmarks) return { ...tracker, status: 'absent', hint: 'カメラの前に座りましょう' }
  const body = measure(frame)
  if (!body) return { ...tracker, status: 'unclear', hint: '両方の肩が映るように座りましょう' }
  return MOTION_TRACKERS[id](tracker, body, dt, context)
}

function trackPose(id: Exclude<ActivityId, MotionId>, tracker: Tracker, dt: number, context: TrackContext): Tracker {
  const reading = context.frame
    ? readPose(id, context.frame, context.calibration)
    : { status: 'absent' as const, hint: 'カメラの前に座りましょう' }
  const goalMs = context.amount * 1000
  const matched = reading.status === 'match'
  const missMs = matched ? 0 : tracker.missMs + dt
  const holdMs = matched
    ? Math.min(goalMs, tracker.holdMs + dt)
    : missMs > GRACE_MS ? Math.max(0, tracker.holdMs - dt / 2) : tracker.holdMs
  return {
    ...tracker,
    holdMs,
    missMs,
    progress: holdMs / goalMs,
    status: reading.status === 'match' ? 'good' : reading.status,
    hint: reading.status === 'match' ? 'そのまま、そのまま' : reading.hint,
  }
}

interface ArmState {
  up: boolean
  down: boolean
  /** ひざの上を0、目標の高さを1とする */
  lift: number
  /** 上がっているようだが、手が映っていない */
  hidden: boolean
}

function readArm(arm: Arm, maxHeight: number): ArmState {
  const line = raiseThreshold(maxHeight)
  const down = arm.height < line - 0.3
  return {
    up: arm.visible && arm.height >= line,
    down,
    lift: Math.min(1, Math.max(0, (arm.height - REST_HEIGHT) / (line - REST_HEIGHT))),
    hidden: !arm.visible && !down,
  }
}

type MotionTracker = (tracker: Tracker, body: BodyMeasure, dt: number, context: TrackContext) => Tracker

const sunrise: MotionTracker = (tracker, body, dt, { calibration, hand, amount }) => {
  // 測定でほとんど動かなかった手は数えず、動くほうの手だけで遊べるようにする。
  const sides = sidesOf(hand)
  const movable = sides.filter((side) => calibration[side] > -0.9)
  const arms = (movable.length > 0 ? movable : sides).map((side) => readArm(body[side], calibration[side]))

  if (arms.some((arm) => arm.hidden)) return { ...tracker, status: 'unclear', hint: HIDDEN }
  const ready = tracker.lowered.left || arms.every((arm) => arm.down)
  if (!ready) return { ...tracker, status: 'adjust', hint: 'ゆっくり手をおろしましょう' }

  const target = Math.min(...arms.map((arm) => arm.lift))
  const lift = Math.min(target, tracker.lift + dt / RAISE_MS)
  const reached = lift >= 0.99 && arms.every((arm) => arm.up)
  const count = tracker.count + (reached ? 1 : 0)
  return {
    ...tracker,
    count,
    lift: reached ? 0 : lift,
    lowered: { left: !reached, right: !reached },
    progress: Math.min(1, (count + (reached ? 0 : lift)) / amount),
    status: lift > 0.4 ? 'good' : 'adjust',
    hint: reached ? 'ゆっくり手をおろしましょう' : lift > 0.4 ? 'その調子で、ゆっくり上へ' : 'ゆっくり上へ',
  }
}

const watering: MotionTracker = (tracker, body, _dt, { calibration, hand, amount }) => {
  const sides = sidesOf(hand)
  const arms = {
    left: readArm(body.left, calibration.left),
    right: readArm(body.right, calibration.right),
  }
  if (sides.some((side) => arms[side].hidden)) return { ...tracker, status: 'unclear', hint: HIDDEN }

  const lowered = {
    left: tracker.lowered.left || arms.left.down,
    right: tracker.lowered.right || arms.right.down,
  }
  if (sides.every((side) => arms[side].up) && sides.length > 1) {
    return { ...tracker, lowered, status: 'adjust', hint: '片手ずつ上げましょう' }
  }
  // 交代は促すだけにする。片手しか動かせない人は、同じ手で続けてもよい。
  const side = sides.find((s) => arms[s].up && lowered[s])
  const watered = side ? [...tracker.watered, side] : tracker.watered
  if (side) lowered[side] = false
  const last = watered.at(-1)
  return {
    ...tracker,
    lowered,
    watered,
    count: watered.length,
    progress: Math.min(1, watered.length / amount),
    status: sides.some((s) => arms[s].up) ? 'good' : 'adjust',
    hint: sides.length === 1 ? (lowered[sides[0]] ? 'ゆっくり上へ' : 'ゆっくり手をおろしましょう') : !last ? 'どちらかの手を上げましょう' : last === 'left' ? 'つぎは右手です' : 'つぎは左手です',
  }
}

const wave: MotionTracker = (tracker, body, _dt, { hand, amount }) => {
  let count = tracker.count
  const swing: Tracker['swing'] = {}
  for (const side of sidesOf(hand)) {
    const arm = body[side]
    if (!arm.visible || arm.height < WAVE_HEIGHT) continue
    const x = arm.outward
    const previous = tracker.swing[side]
    if (!previous) {
      swing[side] = { direction: 1, extreme: x }
    } else if ((x - previous.extreme) * previous.direction >= 0) {
      swing[side] = { ...previous, extreme: x }
    } else if (Math.abs(x - previous.extreme) >= SWING) {
      count += 1
      swing[side] = { direction: previous.direction === 1 ? -1 : 1, extreme: x }
    } else {
      swing[side] = previous
    }
  }
  const raised = swing.left !== undefined || swing.right !== undefined
  return {
    ...tracker,
    count,
    swing,
    progress: Math.min(1, count / amount),
    status: raised ? 'good' : 'adjust',
    hint: raised ? 'ゆっくり、大きくふりましょう' : '手を胸より上に出しましょう',
  }
}

const MOTION_TRACKERS: Record<MotionId, MotionTracker> = { sunrise, watering, wave }
