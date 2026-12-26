import { localGames, localSessions, localSettings } from './local'
import type { GameRepository, SessionRepository, SettingsRepository } from './types'

// Supabaseへ接続するときは、同じインターフェースの実装を作り、ここだけを差し替える。
export const sessionRepository: SessionRepository = localSessions
export const gameRepository: GameRepository = localGames
export const settingsRepository: SettingsRepository = localSettings
