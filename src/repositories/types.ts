import type { PlaySession, UserSettings } from '@/types'

export interface SessionRepository {
  save(session: PlaySession): Promise<void>
  /** startedAtの古い順 */
  list(): Promise<PlaySession[]>
}

export interface SettingsRepository {
  load(): Promise<UserSettings>
  save(settings: UserSettings): Promise<void>
}
