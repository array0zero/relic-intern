import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import type { DemoPose } from '@/pose/source'
import { useSession } from '@/session/SessionLayout'
import { PoseGuide } from './PoseGuide'

const ARM_LINES = [[12, 11], [11, 13], [13, 15], [12, 14], [14, 16]]

interface CameraViewProps {
  className?: string
  /** お試しモードで、カメラの代わりに見せる姿勢 */
  demoPose?: DemoPose
}

/** 鏡のように反転した映像に、腕の線を重ねる。映像はどこにも送らない。 */
export function CameraView({ className, demoPose = 'rest' }: CameraViewProps) {
  const { source, isDemo } = useSession()
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [aspect, setAspect] = useState(4 / 3)

  useEffect(() => {
    if (isDemo) return
    return source.subscribe((frame) => {
      const video = videoRef.current
      const canvas = canvasRef.current
      if (!video || !canvas) return
      const stream = source.getStream()
      if (video.srcObject !== stream) {
        video.srcObject = stream
        video.play().catch(() => {})
      }
      setAspect(frame.aspect)

      const height = 480
      const width = Math.round(height * frame.aspect)
      if (canvas.width !== width) canvas.width = width
      if (canvas.height !== height) canvas.height = height
      const g = canvas.getContext('2d')
      if (!g) return
      g.clearRect(0, 0, width, height)
      const points = frame.landmarks
      if (!points) return
      const seen = (i: number) => points[i].visibility >= 0.3
      g.lineCap = 'round'
      g.lineWidth = 9
      g.strokeStyle = '#FFFBF2'
      for (const [a, b] of ARM_LINES) {
        if (!seen(a) || !seen(b)) continue
        g.beginPath()
        g.moveTo(points[a].x * width, points[a].y * height)
        g.lineTo(points[b].x * width, points[b].y * height)
        g.stroke()
      }
      for (const i of [15, 16]) {
        if (!seen(i)) continue
        g.beginPath()
        g.arc(points[i].x * width, points[i].y * height, 15, 0, Math.PI * 2)
        g.fillStyle = '#F2A7B5'
        g.fill()
        g.lineWidth = 5
        g.stroke()
      }
    })
  }, [source, isDemo])

  return (
    <div
      className={cn('relative overflow-hidden rounded-3xl bg-[#3b2f2a]', className)}
      style={{ aspectRatio: aspect }}
    >
      {isDemo ? (
        <div className="absolute inset-0 bg-secondary p-2">
          <PoseGuide pose={demoPose} className="h-full w-full" />
          <p className="absolute top-1 left-2 rounded-lg bg-card px-2 text-[0.8rem] font-bold">お試し中</p>
        </div>
      ) : (
        <div className="absolute inset-0 -scale-x-100">
          <video ref={videoRef} muted playsInline aria-label="カメラの映像" className="h-full w-full object-cover" />
          <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        </div>
      )}
    </div>
  )
}
