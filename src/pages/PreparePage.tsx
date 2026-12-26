import { ArrowRight, Camera, Check } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CameraView } from '@/components/CameraView'
import { PoseGuide } from '@/components/Figure'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { speak, stopSpeaking } from '@/lib/sound'
import { describeCameraProblem } from '@/pose/cameraSource'
import { DEFAULT_CALIBRATION, measure, type Calibration } from '@/pose/classifier'
import { sidesOf } from '@/game/tracker'
import { HAND_NAMES } from '@/pose/activities'
import { useSession } from '@/session/SessionLayout'
import { useSettings } from '@/session/settings'

type Step = 'safety' | 'camera' | 'position' | 'range'
const STEPS: Step[] = ['safety', 'camera', 'position', 'range']
const RANGE_MS = 6000

const SAFETY = [
  '動かない、安定した椅子に座っている',
  '手を広げても、人や物に当たらない',
  '痛みや、めまいがない',
]

export function PreparePage() {
  const { isDemo, plan, source, setCalibration, setResults, to } = useSession()
  const [step, setStep] = useState<Step>('safety')
  const navigate = useNavigate()

  // 次の人が使うときに、前の人の測定結果を残さない。
  useEffect(() => {
    setCalibration(null)
    setResults(null)
    setStep('safety')
    return stopSpeaking
  }, [isDemo])

  const play = (calibration: Calibration) => {
    setCalibration(calibration)
    navigate(to('/play'))
  }

  const afterSafety = () => {
    if (isDemo) play(DEFAULT_CALIBRATION)
    else setStep(source.getStream()?.active ? 'position' : 'camera')
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1100px] flex-col px-4 py-5 md:px-8">
      <div className="mb-5 flex items-center justify-between gap-3">
        <p className="min-w-0 font-bold break-words">
          {plan.name && <span className="mr-3 text-lg">{plan.name}</span>}
          <span className="inline-block">{isDemo ? '準備' : `準備 ${STEPS.indexOf(step) + 1}／${STEPS.length}`}</span>
        </p>
        <Button asChild variant="outline" className="shrink-0"><Link to={plan.gameId ? '/games' : '/'}>やめる</Link></Button>
      </div>
      <main className="flex flex-1 flex-col justify-center">
        {step === 'safety' && <SafetyStep onNext={afterSafety} />}
        {step === 'camera' && <CameraStep onNext={() => setStep('position')} />}
        {step === 'position' && <PositionStep onNext={() => setStep('range')} />}
        {step === 'range' && <RangeStep onDone={play} />}
      </main>
    </div>
  )
}

function SafetyStep({ onNext }: { onNext(): void }) {
  return (
    <Card className="mx-auto w-full max-w-3xl">
      <h1 className="text-[1.75rem] md:text-4xl">はじめる前に確かめましょう</h1>
      <ul className="my-6 grid gap-4 text-lg md:text-xl">
        {SAFETY.map((item) => (
          <li key={item} className="flex gap-3">
            <Check aria-hidden="true" className="mt-1 size-[1.3em] shrink-0 text-primary" />
            {item}
          </li>
        ))}
      </ul>
      <p className="mb-6 rounded-2xl bg-secondary p-4 font-bold">
        途中で痛みや疲れを感じたら、すぐにやめましょう。施設では、職員の方がそばで見守ってください。
      </p>
      <Button size="lg" className="w-full" onClick={onNext}>確かめました</Button>
    </Card>
  )
}

function CameraStep({ onNext }: { onNext(): void }) {
  const { source, to } = useSession()
  const link = to('/prepare')
  const demoLink = `${link}${link.includes('?') ? '&' : '?'}mode=demo`
  const [loading, setLoading] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  const start = async () => {
    setLoading(true)
    setProblem(null)
    try {
      await source.start()
      onNext()
    } catch (error) {
      setProblem(describeCameraProblem(error))
      setLoading(false)
    }
  }

  return (
    <Card className="mx-auto w-full max-w-3xl">
      <h1 className="text-[1.75rem] md:text-4xl">カメラを使います</h1>
      <div className="my-6 grid gap-3 text-lg">
        <p>手の位置を見るために使います。映像は、この端末の中だけで使い、保存も送信もしません。</p>
        <p>ボタンを押したあとに確認が出たら、「許可」を選んでください。</p>
      </div>
      {problem && <p role="alert" className="mb-6 rounded-2xl border-2 border-[#b4541a] bg-[#fff3e6] p-4 font-bold">{problem}</p>}
      <Button size="lg" className="w-full" onClick={start} disabled={loading}>
        <Camera aria-hidden="true" />
        {loading ? '準備しています' : 'カメラを使う'}
      </Button>
      {problem && (
        <Button asChild variant="outline" className="mt-4 w-full">
          <Link to={demoLink}>カメラなしで試す</Link>
        </Button>
      )}
    </Card>
  )
}

function CameraStepLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid items-center gap-6 md:grid-cols-[1.2fr_1fr]">
      <CameraView className="mx-auto w-full max-w-[24rem] md:max-w-none" />
      <div className="grid gap-5">
        <h1 className="text-[1.6rem] md:text-4xl">{title}</h1>
        {children}
      </div>
    </div>
  )
}

function PositionStep({ onNext }: { onNext(): void }) {
  const { source } = useSession()
  const [ready, setReady] = useState(false)

  useEffect(() => source.subscribe((frame) => setReady(measure(frame) !== null)), [source])

  return (
    <CameraStepLayout title="体が映るように座りましょう">
      <ul className="grid gap-2 text-lg">
        <li>両手を上げても映るくらい、カメラから離れます。</li>
        <li>映るのは一人だけにします。</li>
      </ul>
      <p role="status" className={`rounded-2xl p-4 text-lg font-bold ${ready ? 'bg-secondary text-secondary-foreground' : 'bg-[#f6efdf]'}`}>
        {ready ? '両方の肩が見えています' : '両方の肩が映るまで、位置を直しましょう'}
      </p>
      <Button size="lg" onClick={onNext} disabled={!ready}>
        つぎへ<ArrowRight aria-hidden="true" />
      </Button>
    </CameraStepLayout>
  )
}

function RangeStep({ onDone }: { onDone(calibration: Calibration): void }) {
  const { source, plan } = useSession()
  const { settings } = useSettings()
  const { hand } = plan
  const pose = hand === 'both' ? 'both_up' : hand === 'right' ? 'right_up' : 'left_up'
  const handName = HAND_NAMES[hand]
  const [progress, setProgress] = useState<number | null>(null)
  const [retry, setRetry] = useState(false)
  const measuring = progress !== null
  const onDoneRef = useRef(onDone)
  onDoneRef.current = onDone

  useEffect(() => {
    if (!measuring) return
    speak(`できるところまで、${handName}を上にあげましょう`, settings.volume)
    // 一瞬の認識の乱れを拾わないよう、上位の値から少し下がったところを採用する。
    const heights = { left: [] as number[], right: [] as number[] }
    const unsubscribe = source.subscribe((frame) => {
      const body = measure(frame)
      if (!body) return
      if (body.left.visible) heights.left.push(body.left.height)
      if (body.right.visible) heights.right.push(body.right.height)
    })
    const startedAt = performance.now()
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - startedAt
      if (elapsed < RANGE_MS) {
        setProgress(elapsed / RANGE_MS)
        return
      }
      window.clearInterval(timer)
      const high = (values: number[]) => values.sort((a, b) => b - a)[Math.floor(values.length * 0.15)]
      if (sidesOf(hand).some((side) => heights[side].length < 10)) {
        setRetry(true)
        setProgress(null)
        return
      }
      const calibration = { ...DEFAULT_CALIBRATION }
      for (const side of sidesOf(hand)) calibration[side] = Math.min(high(heights[side]), 1.6)
      onDoneRef.current(calibration)
    }, 100)
    return () => {
      unsubscribe()
      window.clearInterval(timer)
    }
  }, [measuring, source])

  return (
    <CameraStepLayout title={`できるところまで、${handName}をあげましょう`}>
      <PoseGuide pose={pose} className="mx-auto h-32 md:h-44" />
      <p className="text-lg">上がる高さに合わせて、ゲームを調整します。無理に上げなくて大丈夫です。</p>
      {retry && !measuring && (
        <p role="alert" className="rounded-2xl bg-[#fff3e6] p-4 font-bold">
          手がよく見えませんでした。{handName}が映る位置で、もう一度測りましょう。
        </p>
      )}
      {measuring ? (
        <div>
          <p className="mb-2 text-xl font-bold" role="status">測っています。そのまま続けましょう</p>
          <div className="h-6 overflow-hidden rounded-full bg-border">
            <div className="h-full bg-primary" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
      ) : (
        <>
          <Button size="lg" onClick={() => setProgress(0)}>測りはじめる</Button>
          <Button variant="outline" onClick={() => onDone(DEFAULT_CALIBRATION)}>測らずに進む</Button>
        </>
      )}
    </CameraStepLayout>
  )
}
