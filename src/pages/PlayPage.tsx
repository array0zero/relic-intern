import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { CameraView } from '@/components/CameraView'
import { PoseGuide } from '@/components/Figure'
import { GardenStage } from '@/components/GardenStage'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import type { GameConfig, GameState } from '@/game/engine'
import { SUNRISE_TIMES, WATERING_TIMES } from '@/game/tracker'
import { useGame } from '@/game/useGame'
import { playBloom, playStep, speak, stopSpeaking } from '@/lib/sound'
import { isMotion, type Activity } from '@/pose/activities'
import { describeCameraProblem } from '@/pose/cameraSource'
import type { Calibration } from '@/pose/classifier'
import { DemoPoseSource } from '@/pose/demoSource'
import { sessionRepository } from '@/repositories'
import { useSession } from '@/session/SessionLayout'
import { useSettings } from '@/session/settings'
import type { PoseResult } from '@/types'

/** 進みがこの時間止まったら、お手本を出す */
const IDLE_GUIDE_MS = 6000

export function PlayPage() {
  const { calibration, to } = useSession()
  // 準備を通らずに開いたときは、安全の確認から始める。
  if (!calibration) return <Navigate to={to('/prepare')} replace />
  return <Game calibration={calibration} />
}

/** 画面の見出しと、その下の短い助言 */
function describe(state: GameState, activities: Activity[]): { title: string; message: string } {
  const activity = activities[state.index]
  switch (state.phase) {
    case 'ready': return { title: '手をひざに置いて待ちましょう', message: `はじめは「${activity.name}」です` }
    case 'rest': return { title: '手をおろして、ひと休み', message: `つぎは「${activities[state.index + 1].name}」です` }
    case 'active': return { title: activity.instruction, message: state.tracker.hint || activity.tip }
    default:
      return state.results.at(-1)?.achieved
        ? { title: activity.done, message: 'お見事です' }
        : { title: 'つぼみがつきました', message: '無理をせず、このまま進みましょう' }
  }
}

function remaining(activity: Activity, count: number): string | null {
  const times = activity.id === 'sunrise' ? SUNRISE_TIMES : activity.id === 'watering' ? WATERING_TIMES : null
  return times === null ? null : `あと${Math.max(0, times - count)}回`
}

function Game({ calibration }: { calibration: Calibration }) {
  const { source, isDemo, activities, setResults, to } = useSession()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [demoMoving, setDemoMoving] = useState(false)
  const startedAt = useRef(new Date().toISOString())
  const finished = useRef(false)

  const config = useMemo<GameConfig>(
    () => ({
      activities: activities.map((activity) => activity.id),
      calibration,
      holdMs: settings.holdSeconds * 1000,
      restMs: settings.restSeconds * 1000,
    }),
    [activities, calibration, settings.holdSeconds, settings.restSeconds],
  )
  const { state, skip } = useGame(source, config, confirming || problem !== null)
  const activity = activities[state.index]
  const active = state.phase === 'active'
  const { title, message } = describe(state, activities)

  useEffect(() => {
    source.start().catch((error) => setProblem(describeCameraProblem(error)))
    return () => {
      source.stop()
      stopSpeaking()
    }
  }, [source])

  useEffect(() => {
    if (state.phase === 'finished') return
    if (state.phase === 'bloom' && state.results.at(-1)?.achieved) playBloom(settings.volume)
    speak(title, settings.volume)
  }, [state.phase, state.index])

  useEffect(() => {
    if (active && state.tracker.count > 0) playStep(state.tracker.count, settings.volume)
  }, [state.tracker.count])

  useEffect(() => {
    if (source instanceof DemoPoseSource) source.setPose(demoMoving && active ? activity.id : 'rest')
    if (demoMoving && !active) setDemoMoving(false)
  }, [demoMoving, active, activity, source])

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

  // お手本は、始まる前と、進みが止まったときだけ出す。
  const upcoming = state.phase === 'ready' ? activity : state.phase === 'rest' ? activities[state.index + 1] : null
  const guide = upcoming ?? (active && state.idleMs > IDLE_GUIDE_MS ? activity : null)
  // ふだんは自分の映像を出さず、体が映っていないときだけ見せる。
  const lost = active && !isDemo && (state.tracker.status === 'absent' || state.tracker.status === 'unclear')
  const left = active && isMotion(activity.id) ? remaining(activity, state.tracker.count) : null

  return (
    <main className="relative h-dvh min-h-[560px] overflow-hidden">
      <GardenStage state={state} activities={activities} source={source} calibration={calibration} />

      <div className="absolute inset-x-0 top-0 flex flex-col gap-2 p-2 md:p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="rounded-xl bg-background px-3 py-1 font-bold whitespace-nowrap">
            {state.index + 1}／{activities.length}
            {isDemo && <span className="ml-2 max-sm:hidden">お試し中</span>}
          </p>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={skip} disabled={!active} className="max-sm:px-3 max-sm:text-base disabled:opacity-100 disabled:text-[#8b9a8c]">つぎへ</Button>
            <Button variant="outline" className="max-sm:px-3 max-sm:text-base" onClick={() => setConfirming(true)}>やめる</Button>
          </div>
        </div>
        <section className="mx-auto w-full max-w-[1000px] rounded-3xl bg-background px-3 py-3 text-center min-[1360px]:-mt-[76px] min-[1360px]:w-[49%]">
          <h1 className="text-[32px] md:text-[48px]" aria-live="assertive">{title}</h1>
          <p role="status" className="text-lg font-bold md:text-[30px] md:leading-snug">
            {message}
            {left && <span className="ml-4 inline-block text-primary">{left}</span>}
          </p>
          <div
            role="progressbar"
            aria-label="進み具合"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(state.tracker.progress * 100)}
            className={`mt-2 h-5 overflow-hidden rounded-full border-2 border-input bg-card ${active ? '' : 'invisible'}`}
          >
            <div className="h-full bg-primary" style={{ width: `${state.tracker.progress * 100}%` }} />
          </div>
        </section>
      </div>

      {guide && (
        <section aria-label="お手本" className="absolute bottom-3 left-3 w-[36vw] max-w-[270px] rounded-3xl bg-background p-2 text-center">
          <PoseGuide key={guide.id} pose={guide.id} className="h-[17dvh] w-full md:h-[27dvh]" />
          <p className="font-bold">お手本</p>
        </section>
      )}
      {lost && (
        <div className="absolute right-3 bottom-3 w-[36vw] max-w-[340px]">
          <CameraView className="w-full border-4 border-background" />
        </div>
      )}
      {isDemo && (
        <Button
          className="absolute right-3 bottom-3 max-w-[45vw] shadow-lg md:min-w-[260px]"
          disabled={!active || demoMoving}
          onClick={() => setDemoMoving(true)}
        >
          {demoMoving ? '動いています' : '動いてみる'}
        </Button>
      )}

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
    </main>
  )
}
