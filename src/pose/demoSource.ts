import type { Hand } from '@/types'
import { FrameEmitter, type PoseSource } from './source'
import { syntheticFrame, type DemoPose } from './synthetic'

export class DemoPoseSource extends FrameEmitter implements PoseSource {
  private pose: DemoPose = 'rest'
  private hand: Hand = 'both'
  private since = 0
  private timer: number | undefined

  async start() {
    this.stop()
    this.timer = window.setInterval(() => {
      const now = performance.now()
      this.emit({ ...syntheticFrame(this.pose, now - this.since, this.hand), time: now })
    }, 50)
  }

  stop() {
    window.clearInterval(this.timer)
    this.pose = 'rest'
  }

  setPose(pose: DemoPose, hand: Hand) {
    this.hand = hand
    this.pose = pose
    this.since = performance.now()
  }

  getStream() {
    return null
  }
}
