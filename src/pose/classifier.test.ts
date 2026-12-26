import { describe, expect, it } from 'vitest'
import { DEFAULT_CALIBRATION, raiseThreshold, readPose } from './classifier'
import { POSES } from './activities'
import { syntheticFrame } from './synthetic'

const ids = POSES.map((pose) => pose.id)

describe('readPose', () => {
  it.each(ids)('%s は、そのポーズのときだけ一致する', (target) => {
    const matched = ([...ids, 'rest'] as const).filter(
      (pose) => readPose(target, syntheticFrame(pose), DEFAULT_CALIBRATION).status === 'match',
    )
    expect(matched).toEqual([target])
  })

  it('人が映っていなければabsent', () => {
    const frame = { ...syntheticFrame('rest'), landmarks: null }
    expect(readPose('both_up', frame, DEFAULT_CALIBRATION).status).toBe('absent')
  })

  it('肩が見えなければunclear', () => {
    const frame = syntheticFrame('both_up')
    frame.landmarks![11].visibility = 0.1
    expect(readPose('both_up', frame, DEFAULT_CALIBRATION).status).toBe('unclear')
  })

  it('肩の高さまでしか上がらない人は、測定後なら一致する', () => {
    const frame = syntheticFrame('right_up')
    frame.landmarks![16].y = frame.landmarks![12].y // 手首が肩と同じ高さ
    expect(readPose('right_up', frame, DEFAULT_CALIBRATION).status).toBe('adjust')
    expect(readPose('right_up', frame, { left: 1.2, right: 0 }).status).toBe('match')
  })

  it('ほとんど上がらなくても、ひざの上の手は「上げた」とみなさない', () => {
    expect(raiseThreshold(-1.4)).toBeGreaterThan(-1.4)
    expect(readPose('both_up', syntheticFrame('rest'), { left: -1.4, right: -1.4 }).status).toBe('adjust')
  })

  it('おろした手が隠れていても、片手上げは一致する', () => {
    const frame = syntheticFrame('left_up')
    frame.landmarks![16].visibility = 0
    expect(readPose('left_up', frame, DEFAULT_CALIBRATION).status).toBe('match')
  })
})
