import { createContext, use, useEffect, useMemo, useState } from 'react'
import { Outlet, useSearchParams } from 'react-router-dom'
import { CameraPoseSource } from '@/pose/cameraSource'
import type { Calibration } from '@/pose/classifier'
import { DemoPoseSource } from '@/pose/demoSource'
import { parsePoses, type PoseDefinition } from '@/pose/poses'
import type { PoseSource } from '@/pose/source'
import type { PoseResult } from '@/types'

interface SessionContextValue {
  isDemo: boolean
  poses: PoseDefinition[]
  source: PoseSource
  /** 準備が済むまではnull。端末には保存しない */
  calibration: Calibration | null
  setCalibration(value: Calibration | null): void
  results: PoseResult[] | null
  setResults(value: PoseResult[] | null): void
  /** 選んだポーズなどを引き継いだURLを作る */
  to(path: string): string
}

const SessionContext = createContext<SessionContextValue | null>(null)

/** 準備・プレイ・結果の3画面で、カメラと測定結果を共有する。 */
export function SessionLayout() {
  const [params] = useSearchParams()
  const isDemo = params.get('mode') === 'demo'
  const posesParam = params.get('poses')
  const search = params.toString()

  const source = useMemo<PoseSource>(() => (isDemo ? new DemoPoseSource() : new CameraPoseSource()), [isDemo])
  const poses = useMemo(() => parsePoses(posesParam), [posesParam])
  const [calibration, setCalibration] = useState<Calibration | null>(null)
  const [results, setResults] = useState<PoseResult[] | null>(null)

  useEffect(() => () => source.stop(), [source])

  const to = (path: string) => (search ? `${path}?${search}` : path)

  return (
    <SessionContext value={{ isDemo, poses, source, calibration, setCalibration, results, setResults, to }}>
      <Outlet />
    </SessionContext>
  )
}

export function useSession() {
  const value = use(SessionContext)
  if (!value) throw new Error('SessionLayoutの中で使ってください')
  return value
}
