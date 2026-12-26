import type { CustomGame, PlaySession, UserSettings } from '@/types'

export interface SessionRepository {
  save(session: PlaySession): Promise<void>
  /** startedAtの古い順 */
  list(): Promise<PlaySession[]>
}

export interface GameRepository {
  /** 新しく直した順 */
  list(): Promise<CustomGame[]>
  /** 同じidがあれば置き換える */
  save(game: CustomGame): Promise<void>
  remove(id: string): Promise<void>
}

export interface SettingsRepository {
  load(): Promise<UserSettings>
  save(settings: UserSettings): Promise<void>
}
