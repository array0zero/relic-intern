import { FrameEmitter, type DemoPose, type PoseSource } from './source'
import { syntheticFrame } from './synthetic'

export class DemoPoseSource extends FrameEmitter implements PoseSource {
  private pose: DemoPose = 'rest'
  private timer: number | undefined

  async start() {
    this.stop()
    this.timer = window.setInterval(() => this.emit(syntheticFrame(this.pose, performance.now())), 66)
  }

  stop() {
    window.clearInterval(this.timer)
    this.pose = 'rest'
  }

  setPose(pose: DemoPose) {
    this.pose = pose
  }

  getStream() {
    return null
  }
}
