import { DEFAULT_SETTINGS, type CustomGame, type PlaySession } from '@/types'
import type { GameRepository, SessionRepository, SettingsRepository } from './types'

const SESSIONS_KEY = 'pose-biyori:sessions'
const GAMES_KEY = 'pose-biyori:games'
const SETTINGS_KEY = 'pose-biyori:settings'

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function readList<T>(key: string): T[] {
  const value = read<unknown>(key, [])
  return Array.isArray(value) ? (value as T[]) : []
}

export const localSessions: SessionRepository = {
  async save(session) {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([...readList<PlaySession>(SESSIONS_KEY), session]))
  },
  async list() {
    return readList<PlaySession>(SESSIONS_KEY)
  },
}

export const localGames: GameRepository = {
  async list() {
    return readList<CustomGame>(GAMES_KEY).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },
  async save(game) {
    const others = readList<CustomGame>(GAMES_KEY).filter((other) => other.id !== game.id)
    localStorage.setItem(GAMES_KEY, JSON.stringify([...others, game]))
  },
  async remove(id) {
    localStorage.setItem(GAMES_KEY, JSON.stringify(readList<CustomGame>(GAMES_KEY).filter((game) => game.id !== id)))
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
