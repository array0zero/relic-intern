import { DEFAULT_SETTINGS, type PlaySession } from '@/types'
import type { SessionRepository, SettingsRepository } from './types'

const SESSIONS_KEY = 'pose-biyori:sessions'
const SETTINGS_KEY = 'pose-biyori:settings'

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function readSessions(): PlaySession[] {
  const value = read<unknown>(SESSIONS_KEY, [])
  return Array.isArray(value) ? (value as PlaySession[]) : []
}

export const localSessions: SessionRepository = {
  async save(session) {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([...readSessions(), session]))
  },
  async list() {
    return readSessions()
  },
}

export const localSettings: SettingsRepository = {
  async load() {
    return { ...DEFAULT_SETTINGS, ...read(SETTINGS_KEY, {}) }
  },
  async save(settings) {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  },
}
