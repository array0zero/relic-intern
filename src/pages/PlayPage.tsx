import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { CameraView } from '@/components/CameraView'
import { FlowerIcon, Plant } from '@/components/Flower'
import { PoseGuide } from '@/components/PoseGuide'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import type { GameConfig, Phase } from '@/game/engine'
import { useGame } from '@/game/useGame'
import { playBloom, speak, stopSpeaking } from '@/lib/sound'
import { describeCameraProblem } from '@/pose/cameraSource'
import type { Calibration } from '@/pose/classifier'
import { DemoPoseSource } from '@/pose/demoSource'
import type { PoseDefinition } from '@/pose/poses'
import { sessionRepository } from '@/repositories'
import { useSession } from '@/session/SessionLayout'
import { useSettings } from '@/session/settings'
import type { PoseResult } from '@/types'

const PRAISE = ['お見事です', 'きれいに咲きました', 'いい姿勢です', 'その調子です', 'すてきです']

export function PlayPage() {
  const { calibration, to } = useSession()
  // 準備を通らずに開いたときは、安全の確認から始める。
  if (!calibration) return <Navigate to={to('/prepare')} replace />
  return <Game calibration={calibration} />
}

function headline(phase: Phase, pose: PoseDefinition, last: PoseResult | undefined, index: number) {
  switch (phase) {
    case 'ready': return '手をひざに置いて待ちましょう'
    case 'rest': return '手をおろして、ひと休み'
    case 'pose': return pose.instruction
    default: return last?.achieved ? PRAISE[index % PRAISE.length] : 'つぼみがつきました'
  }
}

function Game({ calibration }: { calibration: Calibration }) {
  const { source, isDemo, poses, setResults, to } = useSession()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [demoPosing, setDemoPosing] = useState(false)
  const startedAt = useRef(new Date().toISOString())
  const finished = useRef(false)

  const config = useMemo<GameConfig>(
    () => ({
      poses: poses.map((pose) => pose.id),
      holdMs: settings.holdSeconds * 1000,
      restMs: settings.restSeconds * 1000,
    }),
    [poses, settings.holdSeconds, settings.restSeconds],
  )
  const { state, reading, skip } = useGame(source, config, calibration, confirming || problem !== null)
  const pose = poses[state.index]
  const last = state.results.at(-1)
  const title = headline(state.phase, pose, last, state.index)

  useEffect(() => {
    source.start().catch((error) => setProblem(describeCameraProblem(error)))
    return () => {
      source.stop()
      stopSpeaking()
    }
  }, [source])

  useEffect(() => {
    if (state.phase === 'finished') return
    if (state.phase === 'bloom' && last?.achieved) playBloom(settings.volume)
    speak(title, settings.volume)
  }, [state.phase, state.index])

  useEffect(() => {
    const posing = demoPosing && state.phase === 'pose'
    if (source instanceof DemoPoseSource) source.setPose(posing ? pose.id : 'rest')
    if (demoPosing && state.phase !== 'pose') setDemoPosing(false)
  }, [demoPosing, state.phase, pose, source])

  const finish = async (results: PoseResult[]) => {
    if (finished.current) return
    finished.current = true
    if (results.length === 0) {
      navigate('/')
      return
    }
    if (!isDemo) {
      await sessionRepository
        .save({
          id: crypto.randomUUID(),
          userId: null,
          startedAt: startedAt.current,
          finishedAt: new Date().toISOString(),
          results,
        })
        .catch(() => {})
    }
    setResults(results)
    navigate(to('/result'), { replace: true })
  }

  useEffect(() => {
    if (state.phase === 'finished') void finish(state.results)
  }, [state.phase])

  if (problem) {
    return (
      <main className="mx-auto grid min-h-dvh max-w-2xl content-center gap-6 px-4">
        <p role="alert" className="text-xl font-bold">{problem}</p>
        <Button onClick={() => navigate(to('/prepare'))}>準備に戻る</Button>
      </main>
    )
  }

  const guidePose = state.phase === 'pose' ? pose.id : 'rest'
  const seconds = Math.min(settings.holdSeconds, state.holdMs / 1000)
  const message =
    state.phase === 'pose'
      ? reading.status === 'match' ? 'そのまま、そのまま' : reading.hint
      : state.phase === 'rest' ? `つぎは「${poses[state.index + 1].name}」です`
      : state.phase === 'bloom' ? (last?.achieved ? `${pose.flowerName}が咲きました` : '無理をせず、このまま進みましょう')
      : 'まもなく始まります'

  return (
    <div className="mx-auto flex min-h-dvh max-w-[1500px] flex-col gap-3 px-3 py-3 md:px-6">
      <header className="flex items-center justify-between gap-3">
        <p className="font-bold">{state.index + 1}／{poses.length}</p>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={skip} disabled={state.phase !== 'pose'}>つぎへ</Button>
          <Button variant="outline" onClick={() => setConfirming(true)}>やめる</Button>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-3">
        <h1
          className="flex min-h-[2.7em] items-center justify-center text-center text-[32px] md:min-h-[1.5em] md:text-[48px] xl:text-[60px]"
          aria-live="assertive"
        >
          {title}
        </h1>

        <div className="grid flex-1 grid-cols-2 items-center gap-3 md:gap-6">
          <section aria-label="お手本" className="flex h-full max-h-[56dvh] flex-col items-center justify-center rounded-3xl bg-secondary p-2 md:p-4">
            {state.phase === 'bloom' && last ? (
              last.achieved ? (
                <FlowerIcon key={state.index} poseId={last.poseId} className="min-h-0 w-full flex-1 animate-bloom" />
              ) : (
                <svg viewBox="-60 -130 120 135" className="min-h-0 w-full flex-1" aria-hidden="true">
                  <Plant poseId={last.poseId} achieved={false} />
                </svg>
              )
            ) : (
              <PoseGuide pose={guidePose} className="min-h-0 w-full flex-1" />
            )}
            <p className="text-center font-bold md:text-xl">{state.phase === 'pose' ? pose.tip : ' '}</p>
          </section>
          <CameraView
            className="mx-auto max-h-[56dvh] w-full max-w-[calc(56dvh*1.78)]"
            demoPose={demoPosing ? pose.id : 'rest'}
          />
        </div>

        <section className="grid gap-2">
          <p role="status" className="min-h-[1.6em] text-center text-2xl font-bold md:text-[34px] md:leading-snug">
            {message}
          </p>
          <div
            role="progressbar"
            aria-label="ポーズを続けた時間"
            aria-valuemin={0}
            aria-valuemax={settings.holdSeconds}
            aria-valuenow={Number(seconds.toFixed(1))}
            className={`h-9 overflow-hidden rounded-full border-2 border-input bg-card ${state.phase === 'pose' ? '' : 'invisible'}`}
          >
            <div className="h-full bg-primary" style={{ width: `${(state.holdMs / config.holdMs) * 100}%` }} />
          </div>
          {isDemo && (
            <Button
              className="mx-auto w-full max-w-md"
              disabled={state.phase !== 'pose' || demoPosing}
              onClick={() => setDemoPosing(true)}
            >
              ポーズをとる
            </Button>
          )}
        </section>
      </main>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogTitle>ここで終わりますか？</DialogTitle>
          <DialogDescription>{isDemo ? 'お試しのため、花は花畑に残りません。' : 'ここまでに咲いた花は、花畑に残ります。'}</DialogDescription>
          <div className="mt-6 grid gap-3">
            <Button onClick={() => void finish(state.results)}>終わる</Button>
            <DialogClose asChild><Button variant="outline">続ける</Button></DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
