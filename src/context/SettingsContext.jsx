import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { load, save, KEYS } from '../lib/storage'
import { themeById } from '../lib/themes'

export const DEFAULT_SETTINGS = {
  // test configuration
  mode: 'time', // time | words | custom
  duration: 30,
  wordCount: 25,
  content: 'words', // words | sentences
  difficulty: 'medium',
  punctuation: false,
  numbers: false,
  // appearance & behaviour
  theme: 'midnight',
  fontSize: 'md',
  fontFamily: 'jetbrains',
  caretStyle: 'line',
  smoothCaret: true,
  liveWpm: true,
  liveAcc: true,
  liveGraph: true,
  sound: false,
  soundType: 'click',
  confidence: false,
  focusMode: true,
}

const SettingsContext = createContext(null)

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => ({ ...DEFAULT_SETTINGS, ...load(KEYS.settings, {}) }))

  useEffect(() => {
    save(KEYS.settings, settings)
  }, [settings])

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = settings.theme
    root.style.colorScheme = themeById(settings.theme).mode
  }, [settings.theme])

  const update = useCallback((patch) => setSettings((s) => ({ ...s, ...patch })), [])
  const reset = useCallback(() => setSettings({ ...DEFAULT_SETTINGS }), [])

  const value = useMemo(() => ({ settings, update, reset }), [settings, update, reset])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider')
  return ctx
}
