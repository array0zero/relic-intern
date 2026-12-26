import { FrameEmitter, type PoseSource } from './source'
import { syntheticFrame, type DemoPose } from './synthetic'

export class DemoPoseSource extends FrameEmitter implements PoseSource {
  private pose: DemoPose = 'rest'
  private since = 0
  private timer: number | undefined

  async start() {
    this.stop()
    this.timer = window.setInterval(() => {
      const now = performance.now()
      this.emit({ ...syntheticFrame(this.pose, now - this.since), time: now })
    }, 50)
  }

  stop() {
    window.clearInterval(this.timer)
    this.pose = 'rest'
  }

  setPose(pose: DemoPose) {
    this.pose = pose
    this.since = performance.now()
  }

  getStream() {
    return null
  }
}
