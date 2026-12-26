import type { ActivityId, MotionId, PoseId } from '@/types'

export interface Activity {
  id: ActivityId
  name: string
  instruction: string
  tip: string
  flowerName: string
  /** 終わったときに、庭で起きたこと */
  done: string
}

/** 動く遊び。この順番で、庭の一日が進む。 */
export const MOTIONS: (Activity & { id: MotionId })[] = [
  { id: 'sunrise', name: '朝をよぶ', instruction: '両手をゆっくり上げましょう', tip: '上がるところまでで大丈夫です', flowerName: 'ひまわり', done: '朝になりました' },
  { id: 'watering', name: '花に水やり', instruction: '片手ずつ交代で上げましょう', tip: '上げた手のじょうろから水が出ます', flowerName: 'すいせん', done: '花が元気になりました' },
  { id: 'wave', name: '蝶をよぶ', instruction: '手を左右にふりましょう', tip: 'どちらの手でも大丈夫です', flowerName: 'コスモス', done: '蝶が遊びに来ました' },
]

/** 止まるポーズ */
export const POSES: (Activity & { id: PoseId })[] = [
  { id: 'both_up', name: 'ばんざい', instruction: '両手を上にあげましょう', tip: '上がるところまでで大丈夫です', flowerName: 'さくら', done: 'さくらが咲きました' },
  { id: 'right_up', name: '右手をあげる', instruction: '右手だけ上にあげましょう', tip: '左手はひざの上に置きます', flowerName: 'つばき', done: 'つばきが咲きました' },
  { id: 'left_up', name: '左手をあげる', instruction: '左手だけ上にあげましょう', tip: '右手はひざの上に置きます', flowerName: 'ききょう', done: 'ききょうが咲きました' },
  { id: 'side_open', name: '大きくひろげる', instruction: '両手を横にひろげましょう', tip: 'となりの人に当たらないように', flowerName: 'たんぽぽ', done: 'たんぽぽが咲きました' },
  { id: 'hands_together', name: '手をあわせる', instruction: '胸の前で手をあわせましょう', tip: 'ひじは楽にしてください', flowerName: 'あさがお', done: 'あさがおが咲きました' },
]

const ALL: Activity[] = [...MOTIONS, ...POSES]

export function isMotion(id: ActivityId): id is MotionId {
  return MOTIONS.some((motion) => motion.id === id)
}

/** URLの ?play=wave,both_up を読む。指定がなければ、動く遊びを全部。 */
export function parseActivities(value: string | null): Activity[] {
  const ids = value?.split(',') ?? []
  const selected = ALL.filter((activity) => ids.includes(activity.id))
  return selected.length > 0 ? selected : MOTIONS
}
