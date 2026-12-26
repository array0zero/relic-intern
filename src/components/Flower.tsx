import type { ActivityId } from '@/types'

interface FlowerStyle {
  petals: number
  petal: string
  color: string
  center: string
  centerSize: number
}

const STYLES: Record<ActivityId, FlowerStyle> = {
  sunrise: { petals: 16, petal: 'M0 0C-9 -14 -8 -34 0 -43C8 -34 9 -14 0 0Z', color: '#F2B632', center: '#7A4B26', centerSize: 18 },
  watering: { petals: 6, petal: 'M0 0C-19 -12 -16 -32 0 -41C16 -32 19 -12 0 0Z', color: '#FBE9A9', center: '#EE9A2B', centerSize: 13 },
  wave: { petals: 8, petal: 'M0 0C-15 -16 -14 -36 -5 -40L0 -37L5 -40C14 -36 15 -16 0 0Z', color: '#E77FB0', center: '#F3C64E', centerSize: 9 },
  both_up: { petals: 5, petal: 'M0 0C-17 -10 -17 -32 -6 -40L0 -33L6 -40C17 -32 17 -10 0 0Z', color: '#F2A7B5', center: '#C9566F', centerSize: 6 },
  right_up: { petals: 6, petal: 'M0 0C-24 -8 -22 -36 0 -38C22 -36 24 -8 0 0Z', color: '#C8403F', center: '#F3C64E', centerSize: 11 },
  left_up: { petals: 5, petal: 'M0 0C-22 -12 -17 -26 0 -42C17 -26 22 -12 0 0Z', color: '#7A6BB8', center: '#EDE6F7', centerSize: 7 },
  side_open: { petals: 14, petal: 'M0 0C-7 -14 -6 -34 0 -39C6 -34 7 -14 0 0Z', color: '#EDB92E', center: '#C98A16', centerSize: 11 },
  hands_together: { petals: 5, petal: 'M0 0C-26 -14 -24 -36 0 -38C24 -36 26 -14 0 0Z', color: '#4F86C6', center: '#FFFFFF', centerSize: 14 },
}

/** 花の頭だけ。SVGの中で、原点を中心に描く。 */
export function FlowerHead({ poseId }: { poseId: ActivityId }) {
  const style = STYLES[poseId]
  return (
    <g>
      {Array.from({ length: style.petals }, (_, i) => (
        <path
          key={i}
          d={style.petal}
          fill={style.color}
          stroke="#3B2F2A"
          strokeOpacity={0.18}
          transform={`rotate(${(360 / style.petals) * i})`}
        />
      ))}
      <circle r={style.centerSize} fill={style.center} />
    </g>
  )
}

function BudHead({ poseId }: { poseId: ActivityId }) {
  return (
    <g>
      <path d="M0 8C-17 4 -14 -18 0 -30C14 -18 17 4 0 8Z" fill={STYLES[poseId].color} />
      <path d="M0 10C-18 8 -18 -8 -13 -14C-8 -6 -4 -4 0 -8C4 -4 8 -6 13 -14C18 -8 18 8 0 10Z" fill="#4E8A5E" />
    </g>
  )
}

/** 茎つきの花。根元が原点。 */
export function Plant({ poseId, achieved }: { poseId: ActivityId; achieved: boolean }) {
  return (
    <g>
      <path d="M0 0C4 -25 -3 -50 0 -78" fill="none" stroke="#4E8A5E" strokeWidth={6} strokeLinecap="round" />
      <path d="M1 -22C16 -46 34 -42 38 -38C30 -22 14 -16 1 -22Z" fill="#5F9D6C" />
      <path d="M0 -34C-14 -56 -30 -52 -35 -47C-28 -32 -14 -28 0 -34Z" fill="#4E8A5E" />
      <g transform="translate(0 -84)">{achieved ? <FlowerHead poseId={poseId} /> : <BudHead poseId={poseId} />}</g>
    </g>
  )
}

export function FlowerIcon({ poseId, className }: { poseId: ActivityId; className?: string }) {
  return (
    <svg viewBox="-45 -45 90 90" className={className} aria-hidden="true">
      <FlowerHead poseId={poseId} />
    </svg>
  )
}
