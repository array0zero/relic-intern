import type { ActivityId } from '@/types'
import { cn } from '@/lib/utils'
import { Plant } from './Flower'

const MAX_FLOWERS = 30
const ROWS = [
  { y: 335, scale: 0.95, shift: 0 },
  { y: 285, scale: 0.8, shift: 38 },
  { y: 243, scale: 0.65, shift: -22 },
]

/** 中央から外へ向かって植える。狭い画面で左右が切れても、花が残るようにするため。 */
function place(index: number) {
  const row = ROWS[index % ROWS.length]
  const column = Math.floor(index / ROWS.length)
  const side = column % 2 === 0 ? 1 : -1
  const jitter = ((index * 37) % 17) - 8
  return { x: 400 + side * Math.ceil(column / 2) * 76 + row.shift + jitter, y: row.y + jitter / 2, scale: row.scale }
}

interface GardenSceneProps {
  flowers: { poseId: ActivityId; achieved: boolean }[]
  className?: string
}

export function GardenScene({ flowers, className }: GardenSceneProps) {
  const planted = flowers
    .slice(-MAX_FLOWERS)
    .map((flower, i) => ({ ...flower, ...place(i), key: i }))
    .sort((a, b) => a.y - b.y)
  const bloomed = flowers.filter((flower) => flower.achieved).length

  return (
    <svg
      viewBox="0 0 800 360"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={flowers.length === 0 ? 'まだ花のない花畑' : `花が${bloomed}輪咲いた花畑`}
      className={cn('block w-full', className)}
    >
      <rect y={-600} width={800} height={960} fill="#DCEBF0" />
      <circle cx={555} cy={105} r={34} fill="#F6D77A" />
      <path d="M0 190C130 105 250 130 380 175C520 105 660 110 800 180V360H0Z" fill="#B9D3B4" />
      <path d="M0 235C180 175 330 200 470 215C610 190 710 200 800 220V360H0Z" fill="#9CC296" />
      <path d="M0 290C200 250 480 285 800 262V360H0Z" fill="#83B07F" />
      {planted.map((flower) => (
        <g key={flower.key} transform={`translate(${flower.x} ${flower.y}) scale(${flower.scale})`}>
          <Plant poseId={flower.poseId} achieved={flower.achieved} />
        </g>
      ))}
    </svg>
  )
}
