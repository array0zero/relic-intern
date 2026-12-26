import type { PoseId } from '@/types'

export interface PoseDefinition {
  id: PoseId
  name: string
  instruction: string
  tip: string
  flowerName: string
}

export const POSES: PoseDefinition[] = [
  { id: 'both_up', name: 'ばんざい', instruction: '両手を上にあげましょう', tip: '上がるところまでで大丈夫です', flowerName: 'さくら' },
  { id: 'right_up', name: '右手をあげる', instruction: '右手だけ上にあげましょう', tip: '左手はひざの上に置きます', flowerName: 'つばき' },
  { id: 'left_up', name: '左手をあげる', instruction: '左手だけ上にあげましょう', tip: '右手はひざの上に置きます', flowerName: 'ききょう' },
  { id: 'side_open', name: '大きくひろげる', instruction: '両手を横にひろげましょう', tip: 'となりの人に当たらないように', flowerName: 'たんぽぽ' },
  { id: 'hands_together', name: '手をあわせる', instruction: '胸の前で手をあわせましょう', tip: 'ひじは楽にしてください', flowerName: 'あさがお' },
]

export function getPose(id: PoseId): PoseDefinition {
  return POSES.find((pose) => pose.id === id)!
}

/** URLの ?poses=right_up,left_up を読む。指定がなければ全ポーズ。 */
export function parsePoses(value: string | null): PoseDefinition[] {
  const ids = value?.split(',') ?? []
  const selected = POSES.filter((pose) => ids.includes(pose.id))
  return selected.length > 0 ? selected : POSES
}
