import type { PoseLandmarker } from '@mediapipe/tasks-vision'
import { FrameEmitter, type PoseSource } from './source'

const MIN_INTERVAL_MS = 60

let landmarkerPromise: Promise<PoseLandmarker> | null = null

/** 読み込みに時間がかかるため、一度作ったものを使い回す。 */
function loadLandmarker(): Promise<PoseLandmarker> {
  landmarkerPromise ??= createLandmarker().catch((error) => {
    landmarkerPromise = null
    throw error
  })
  return landmarkerPromise
}

async function createLandmarker(): Promise<PoseLandmarker> {
  const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
  const base = import.meta.env.BASE_URL
  const fileset = await FilesetResolver.forVisionTasks(`${base}mediapipe`)
  const create = (delegate: 'GPU' | 'CPU') =>
    PoseLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: `${base}models/pose_landmarker_lite.task`, delegate },
      runningMode: 'VIDEO',
      numPoses: 1,
    })
  try {
    return await create('GPU')
  } catch {
    return create('CPU')
  }
}

export class CameraPoseSource extends FrameEmitter implements PoseSource {
  private stream: MediaStream | null = null
  private video: HTMLVideoElement | null = null
  private raf = 0
  /** startの途中でstopされたことを知るための番号 */
  private run = 0

  async start() {
    if (this.stream?.active) return
    this.stop()
    const run = this.run
    if (!navigator.mediaDevices) throw new DOMException('camera unavailable', 'SecurityError')

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
    })
    if (run !== this.run) {
      stream.getTracks().forEach((track) => track.stop())
      return
    }
    this.stream = stream

    try {
      const video = document.createElement('video')
      video.muted = true
      video.playsInline = true
      video.srcObject = stream
      this.video = video
      const [landmarker] = await Promise.all([loadLandmarker(), video.play()])
      if (run === this.run) this.loop(landmarker, video)
    } catch (error) {
      if (run !== this.run) return
      this.stop()
      throw error
    }
  }

  private loop(landmarker: PoseLandmarker, video: HTMLVideoElement) {
    let lastTime = 0
    const tick = () => {
      this.raf = requestAnimationFrame(tick)
      const time = performance.now()
      if (time - lastTime < MIN_INTERVAL_MS || video.readyState < 2 || !video.videoWidth) return
      lastTime = time
      const { landmarks } = landmarker.detectForVideo(video, time)
      this.emit({ landmarks: landmarks[0] ?? null, aspect: video.videoWidth / video.videoHeight, time })
    }
    tick()
  }

  stop() {
    this.run += 1
    cancelAnimationFrame(this.raf)
    this.stream?.getTracks().forEach((track) => track.stop())
    this.stream = null
    if (this.video) this.video.srcObject = null
    this.video = null
  }

  getStream() {
    return this.stream
  }
}

/** カメラを使えなかった理由を、次にすることが分かる言葉にする。 */
export function describeCameraProblem(error: unknown): string {
  const name = error instanceof DOMException ? error.name : ''
  switch (name) {
    case 'NotAllowedError':
      return 'カメラの使用が許可されていません。アドレス欄の近くにあるカメラのマークから「許可」を選んで、もう一度お試しください。'
    case 'NotFoundError':
      return 'カメラが見つかりません。Webカメラがつながっているか確かめて、もう一度お試しください。'
    case 'NotReadableError':
    case 'AbortError':
      return 'カメラを使えません。ほかのアプリがカメラを使っていたら閉じて、もう一度お試しください。'
    case 'SecurityError':
      return 'このページではカメラを使えません。「https://」で始まるアドレスで開いてください。'
    default:
      return 'ポーズを見る準備ができませんでした。インターネットの接続を確かめて、もう一度お試しください。'
  }
}
