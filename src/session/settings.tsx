import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { settingsRepository } from '@/repositories'
import { DEFAULT_SETTINGS, type UserSettings } from '@/types'

interface SettingsContextValue {
  settings: UserSettings
  update(patch: Partial<UserSettings>): void
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS)

  useEffect(() => {
    settingsRepository.load().then(setSettings, () => {})
  }, [])

  useEffect(() => {
    document.documentElement.dataset.textSize = settings.textSize
  }, [settings.textSize])

  const update = (patch: Partial<UserSettings>) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    settingsRepository.save(next).catch(() => {})
  }

  return <SettingsContext value={{ settings, update }}>{children}</SettingsContext>
}

export function useSettings() {
  const value = use(SettingsContext)
  if (!value) throw new Error('SettingsProviderの中で使ってください')
  return value
}
