import { useEffect, useRef, useState } from 'react'
import type { GameState } from '@/game/engine'
import { SUNRISE_TIMES, WATERING_TIMES, type Side, type Tracker } from '@/game/tracker'
import { isMotion, type Activity } from '@/pose/activities'
import { raiseThreshold, type Calibration } from '@/pose/classifier'
import type { PoseSource } from '@/pose/source'
import type { ActivityId, PoseId } from '@/types'
import { Avatar } from './Avatar'
import { toFigure } from './Figure'
import { Plant } from './Flower'

const PER_SIDE = WATERING_TIMES / 2

/** 横は画面の半分の幅を1とした位置 */
const STARS = [
  [-0.9, -480], [-0.72, -400], [-0.5, -500], [-0.33, -420], [-0.12, -490],
  [0.14, -430], [0.3, -505], [0.52, -415], [0.7, -490], [0.9, -430],
]

const BUTTERFLIES = [
  { x: -150, y: -330, color: '#F4A340' }, { x: 160, y: -350, color: '#F7F3E8' },
  { x: 205, y: -250, color: '#F4A340' }, { x: -200, y: -240, color: '#8E7CC9' },
  { x: 120, y: -430, color: '#8E7CC9' }, { x: -110, y: -430, color: '#F7F3E8' },
  { x: 175, y: -170, color: '#F2A7B5' }, { x: -175, y: -165, color: '#F2A7B5' },
]

interface GardenStageProps {
  state: GameState
  activities: Activity[]
  source: PoseSource
  calibration: Calibration
}

/**
 * 画面全体の庭。原点は地面の中央で、上がマイナス。
 * 画面の縦横比に合わせて見える範囲を変え、分身と花はいつも収まるようにする。
 */
export function GardenStage({ state, activities, source, calibration }: GardenStageProps) {
  const ref = useRef<SVGSVGElement>(null)
  const [aspect, setAspect] = useState(16 / 9)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width && height) setAspect(width / height)
    })
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])

  const height = Math.max(700, 480 / aspect)
  const width = height * aspect
  const half = width / 2

  const current = activities[state.index]
  /** 今までの経過と、今の経過を合わせて見る */
  const trackerOf = (id: ActivityId): Tracker | undefined => {
    const index = activities.findIndex((activity) => activity.id === id)
    if (index < 0) return undefined
    return state.done[index] ?? (index === state.index && state.phase === 'active' ? state.tracker : undefined)
  }
  const isDone = (id: ActivityId) => state.results.some((result) => result.poseId === id)
  const has = (id: ActivityId) => activities.some((activity) => activity.id === id)

  // 途中で終えても、暗いままにはしない。
  const sun = !has('sunrise') || isDone('sunrise') ? 1 : (trackerOf('sunrise')?.progress ?? 0)
  const watered = countBySide(trackerOf('watering')?.watered ?? [])
  const butterflies = Math.min(BUTTERFLIES.length, trackerOf('wave')?.count ?? 0)
  const poses = activities.filter((activity) => !isMotion(activity.id))
  const bedStep = Math.min(82, (half - 125) / PER_SIDE)
  const active = state.phase === 'active'

  return (
    <svg
      ref={ref}
      viewBox={`${-half} ${-height} ${width} ${height}`}
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <rect x={-half} y={-height} width={width} height={height} fill="#CFE6EF" />
      <rect x={-half} y={-height} width={width} height={height} fill="#5F6B94" opacity={(1 - sun) * 0.9} />
      <rect x={-half} y={-height} width={width} height={height} fill="#F5B98A" opacity={Math.sin(sun * Math.PI) * 0.55} />
      <g fill="#FFF6D6" opacity={Math.max(0, 1 - sun * 2.5)}>
        {STARS.map(([x, y], i) => <circle key={i} cx={x * half} cy={y} r={i % 3 === 0 ? 4 : 2.5} />)}
      </g>
      <g transform={`translate(${half * 0.55} ${-170 - sun * 270})`}>
        <circle r={78} fill="#FBE3A0" opacity={0.6} />
        <circle r={52} fill="#F8CC58" />
      </g>
      <path d={hill(half, -290, 60)} fill="#B4D2AE" />
      <path d={hill(half, -215, -45)} fill="#98C191" />
      <path d={hill(half, -120, 22)} fill="#7DAE78" />
      {/* 夜明け前は、丘も少し暗くする */}
      <rect x={-half} y={-height} width={width} height={height} fill="#35406B" opacity={(1 - sun) * 0.28} />

      {has('watering') &&
        (['left', 'right'] as Side[]).flatMap((side) =>
          Array.from({ length: PER_SIDE }, (_, i) => {
            const x = (side === 'left' ? -1 : 1) * (125 + bedStep * (i + 0.5))
            const grown = i < watered[side]
            return (
              <g key={`${side}${i}`} transform={`translate(${x} ${-28 - (i % 2) * 34}) scale(${Math.min(1, bedStep / 62)})`}>
                {grown ? (
                  <g key="bloom" className="origin-bottom animate-bloom [transform-box:fill-box]">
                    <Plant poseId="watering" achieved />
                  </g>
                ) : (
                  <g transform="scale(0.6)"><Plant poseId="watering" achieved={false} /></g>
                )}
              </g>
            )
          }),
        )}

      {poses.map((pose, i) => {
        const result = state.results.find((r) => r.poseId === pose.id)
        const growth = result ? 1 : (trackerOf(pose.id)?.progress ?? 0)
        const side = i % 2 === 0 ? 1 : -1
        const x = side * Math.min(half - 50, 160 + Math.floor(i / 2) * 110)
        return (
          <g key={pose.id} transform={`translate(${x} -45) scale(${0.35 + growth * 1.25})`}>
            <Plant poseId={pose.id as PoseId} achieved={result?.achieved ?? false} />
          </g>
        )
      })}

      <ellipse cx={0} cy={-34} rx={125} ry={16} fill="#4F7F52" opacity={0.35} />
      <g transform="translate(-172 -386) scale(1.15)">
        {active && <Targets id={current.id} tracker={state.tracker} calibration={calibration} />}
        <Avatar source={source} wateringCan={current.id === 'watering' && state.phase !== 'finished'} />
      </g>

      {BUTTERFLIES.slice(0, butterflies).map((butterfly, i) => (
        <g key={i} transform={`translate(${Math.max(-half + 40, Math.min(half - 40, butterfly.x))} ${butterfly.y})`}>
          <g className="animate-flutter" style={{ animationDelay: `${i * -0.7}s` }}>
            <Butterfly color={butterfly.color} />
          </g>
        </g>
      ))}
    </svg>
  )
}

/** 水をやった側の花から咲かせ、その側が満開なら反対側へ回す。 */
function countBySide(sides: Side[]): Record<Side, number> {
  const counts = { left: 0, right: 0 }
  for (const side of sides) {
    const other = side === 'left' ? 'right' : 'left'
    counts[counts[side] < PER_SIDE ? side : other] += 1
  }
  return counts
}

function hill(half: number, top: number, bump: number): string {
  return `M${-half} ${top}C${-half / 2} ${top - bump} ${-half / 4} ${top - bump} 0 ${top}S${half / 2} ${top + bump} ${half} ${top}V0H${-half}Z`
}

/** 手を伸ばす先の光。測った腕の範囲より先には出さない。 */
function Targets({ id, tracker, calibration }: { id: ActivityId; tracker: Tracker; calibration: Calibration }) {
  let sides: Side[] = []
  if (id === 'sunrise' && tracker.count < SUNRISE_TIMES && tracker.lowered.left) sides = ['left', 'right']
  if (id === 'watering') {
    const last = tracker.watered.at(-1)
    sides = !last ? ['left', 'right'] : last === 'left' ? ['right'] : ['left']
  }
  return (
    <g>
      {sides.map((side) => {
        const [x, y] = toFigure(side, 0.75, raiseThreshold(calibration[side]) + 0.15)
        return (
          <g key={side} transform={`translate(${x} ${y})`}>
            <circle r={34} fill="#FFF3B8" stroke="#F3B829" strokeWidth={5} className="animate-glow" />
          </g>
        )
      })}
    </g>
  )
}

function Butterfly({ color }: { color: string }) {
  return (
    <g fill={color} stroke="#3B2F2A" strokeWidth={2}>
      <path d="M0 0C-10 -26 -36 -26 -32 -6C-30 6 -12 6 0 0Z" />
      <path d="M0 0C10 -26 36 -26 32 -6C30 6 12 6 0 0Z" />
      <path d="M0 0C-16 2 -26 14 -16 22C-8 26 -2 12 0 0Z" />
      <path d="M0 0C16 2 26 14 16 22C8 26 2 12 0 0Z" />
      <path d="M0 -10V14" strokeWidth={5} strokeLinecap="round" />
    </g>
  )
}
