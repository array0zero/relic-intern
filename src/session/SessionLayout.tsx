import { createContext, use, useEffect, useMemo, useState } from 'react'
import { Navigate, Outlet, useSearchParams } from 'react-router-dom'
import { planFromGame, standardPlan, type GamePlan } from '@/game/plan'
import { CameraPoseSource } from '@/pose/cameraSource'
import type { Calibration } from '@/pose/classifier'
import { DemoPoseSource } from '@/pose/demoSource'
import type { PoseSource } from '@/pose/source'
import { gameRepository } from '@/repositories'
import type { CustomGame, PoseResult } from '@/types'
import { useSettings } from './settings'

interface SessionContextValue {
  isDemo: boolean
  plan: GamePlan
  source: PoseSource
  /** 準備が済むまではnull。端末には保存しない */
  calibration: Calibration | null
  setCalibration(value: Calibration | null): void
  results: PoseResult[] | null
  setResults(value: PoseResult[] | null): void
  /** 選んだゲームなどを引き継いだURLを作る */
  to(path: string): string
}

const SessionContext = createContext<SessionContextValue | null>(null)

/** 準備・プレイ・結果の3画面で、ゲームの内容、カメラ、測定結果を共有する。 */
export function SessionLayout() {
  const [params] = useSearchParams()
  const { settings } = useSettings()
  const isDemo = params.get('mode') === 'demo'
  const playParam = params.get('play')
  const gameId = params.get('game')
  const search = params.toString()

  /** undefinedは読み込み中、nullは見つからなかったとき */
  const [game, setGame] = useState<CustomGame | null | undefined>(undefined)
  useEffect(() => {
    if (!gameId) return
    gameRepository.list().then(
      (games) => setGame(games.find((candidate) => candidate.id === gameId) ?? null),
      () => setGame(null),
    )
  }, [gameId])

  const source = useMemo<PoseSource>(() => (isDemo ? new DemoPoseSource() : new CameraPoseSource()), [isDemo])
  const plan = useMemo(() => {
    if (!gameId) return standardPlan(playParam, settings.holdSeconds)
    return game ? planFromGame(game) : null
  }, [gameId, game, playParam, settings.holdSeconds])
  const [calibration, setCalibration] = useState<Calibration | null>(null)
  const [results, setResults] = useState<PoseResult[] | null>(null)

  useEffect(() => () => source.stop(), [source])

  if (gameId && game === null) return <Navigate to="/games" replace />
  if (!plan) return <p role="status" className="p-6">ゲームを開いています</p>

  const to = (path: string) => (search ? `${path}?${search}` : path)

  return (
    <SessionContext value={{ isDemo, plan, source, calibration, setCalibration, results, setResults, to }}>
      <Outlet />
    </SessionContext>
  )
}

export function useSession() {
  const value = use(SessionContext)
  if (!value) throw new Error('SessionLayoutの中で使ってください')
  return value
}
