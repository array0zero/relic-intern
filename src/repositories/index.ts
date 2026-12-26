import { localSessions, localSettings } from './local'
import type { SessionRepository, SettingsRepository } from './types'

// Supabaseへ接続するときは、同じインターフェースの実装を作り、ここだけを差し替える。
export const sessionRepository: SessionRepository = localSessions
export const settingsRepository: SettingsRepository = localSettings
