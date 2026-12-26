import type { PoseId } from '@/types'
import type { PoseFrame } from './classifier'

export type FrameListener = (frame: PoseFrame) => void

/** 姿勢データの入力元。カメラとお試しモードを同じ形で扱う。 */
export interface PoseSource {
  start(): Promise<void>
  stop(): void
  subscribe(listener: FrameListener): () => void
  /** カメラの映像。お試しモードではnull */
  getStream(): MediaStream | null
}

export class FrameEmitter {
  private listeners = new Set<FrameListener>()

  subscribe = (listener: FrameListener) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  protected emit(frame: PoseFrame) {
    this.listeners.forEach((listener) => listener(frame))
  }
}

export type DemoPose = PoseId | 'rest'
