import { useEffect, useState } from 'react'
import { sessionRepository } from '@/repositories'
import type { PlaySession } from '@/types'

/** 読み込みが終わるまではnull */
export function useSessions(): PlaySession[] | null {
  const [sessions, setSessions] = useState<PlaySession[] | null>(null)
  useEffect(() => {
    sessionRepository.list().then(setSessions, () => setSessions([]))
  }, [])
  return sessions
}
