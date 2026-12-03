import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import Navbar from './components/Navbar'
import SettingsPanel, { FONTS } from './components/SettingsPanel'
import CustomTextModal from './components/CustomTextModal'
import TestPage from './pages/TestPage'
import { SettingsProvider, useSettings } from './context/SettingsContext'
import { DataProvider, useData } from './context/DataContext'
import { useHashRoute } from './hooks/useHashRoute'
import { themeById } from './lib/themes'
import { computeStreak } from './lib/daily'
import { load, save, KEYS } from './lib/storage'
import { cx } from './components/ui'

const StatsPage = lazy(() => import('./pages/StatsPage'))
const DailyPage = lazy(() => import('./pages/DailyPage'))

const DEFAULT_CUSTOM =
  'Practice makes progress. Type this short passage at a calm and even pace, then try again a little faster.'

function Shell() {
  const { settings, update } = useSettings()
  const { daily } = useData()
  const [route, navigate] = useHashRoute()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [customOpen, setCustomOpen] = useState(false)
  const [customText, setCustomText] = useState(() => load(KEYS.customText, DEFAULT_CUSTOM))
  const [challenge, setChallenge] = useState(null)
  const [running, setRunning] = useState(false)
  const mainRef = useRef(null)

  const toggleTheme = useCallback(() => {
    update({ theme: themeById(settings.theme).mode === 'dark' ? 'paper' : 'midnight' })
  }, [settings.theme, update])

  const go = useCallback(
    (r) => {
      if (r === 'test') setChallenge(null)
      navigate(r)
    },
    [navigate],
  )

  // Typing font
  useEffect(() => {
    document.documentElement.style.setProperty('--type-font', (FONTS[settings.fontFamily] ?? FONTS.jetbrains).css)
  }, [settings.fontFamily])

  // Global shortcuts
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented) return
      if (e.key === 'Escape' && !customOpen) {
        e.preventDefault()
        setSettingsOpen((o) => !o)
        return
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey && !settingsOpen && !customOpen) {
        const map = { KeyT: () => toggleTheme(), KeyS: () => go('stats'), KeyY: () => go('daily'), KeyK: () => go('test') }
        const fn = map[e.code]
        if (fn) {
          e.preventDefault()
          fn()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [customOpen, settingsOpen, toggleTheme, go])

  // Page transition
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(mainRef.current, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' })
    })
    return () => ctx.revert()
  }, [route])

  // If the user picks "custom" with no text yet, open the editor.
  useEffect(() => {
    if (settings.mode === 'custom' && !customText.trim()) setCustomOpen(true)
  }, [settings.mode, customText])

  const startDaily = useCallback(
    (c) => {
      navigate('test')
      setChallenge(c)
    },
    [navigate],
  )

  const saveCustom = (text) => {
    setCustomText(text)
    save(KEYS.customText, text)
    update({ mode: 'custom' })
    setChallenge(null)
    setCustomOpen(false)
    navigate('test')
  }

  const hideChrome = running && settings.focusMode && route === 'test'
  const streak = computeStreak(daily)

  return (
    <div className="flex min-h-dvh flex-col">
      <Navbar
        route={route}
        navigate={go}
        theme={settings.theme}
        onToggleTheme={toggleTheme}
        onOpenSettings={() => setSettingsOpen(true)}
        streak={streak}
        hidden={hideChrome}
      />

      <main ref={mainRef} className={cx('mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pb-10 sm:px-8', route === 'test' && 'justify-center')}>
        {route === 'test' && (
          <TestPage
            active={!settingsOpen && !customOpen}
            customText={customText}
            onEditCustom={() => setCustomOpen(true)}
            challenge={challenge}
            onExitChallenge={() => setChallenge(null)}
            onRunningChange={setRunning}
            navigate={go}
          />
        )}
        <Suspense fallback={<div className="py-20 text-center text-sm text-sub">Loading…</div>}>
          {route === 'stats' && <StatsPage navigate={go} />}
          {route === 'daily' && <DailyPage onStart={startDaily} />}
        </Suspense>
      </main>

      <footer className={cx('px-4 pb-6 text-center text-xs text-sub transition-opacity duration-300 sm:px-8', hideChrome && 'opacity-0')}>
        <span className="font-semibold text-text">keyflow</span> · stats are saved locally in your browser ·{' '}
        <button type="button" className="focus-ring rounded underline-offset-4 hover:text-text hover:underline" onClick={() => setSettingsOpen(true)}>
          shortcuts &amp; settings
        </button>
      </footer>

      <SettingsPanel open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <CustomTextModal open={customOpen} onClose={() => setCustomOpen(false)} value={customText} onSave={saveCustom} />
    </div>
  )
}

export default function App() {
  return (
    <SettingsProvider>
      <DataProvider>
        <Shell />
      </DataProvider>
    </SettingsProvider>
  )
}
