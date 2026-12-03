import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { Keyboard, ChartColumn, Flame, Settings, Sun, Moon } from 'lucide-react'
import { cx } from './ui'
import { themeById } from '../lib/themes'

const LINKS = [
  { id: 'test', label: 'Test', icon: Keyboard },
  { id: 'daily', label: 'Daily', icon: Flame },
  { id: 'stats', label: 'Stats', icon: ChartColumn },
]

export function ThemeToggle({ theme, onToggle }) {
  const dark = themeById(theme).mode === 'dark'
  const ref = useRef(null)
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => {
        gsap.fromTo(ref.current.firstChild, { rotate: -90, scale: 0.5 }, { rotate: 0, scale: 1, duration: 0.45, ease: 'back.out(2)' })
        onToggle()
      }}
      aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
      title="Toggle theme (Alt+T)"
      className="focus-ring rounded-xl p-2.5 text-sub transition-colors hover:bg-surface hover:text-text"
    >
      <span className="block">{dark ? <Sun size={19} /> : <Moon size={19} />}</span>
    </button>
  )
}

export default function Navbar({ route, navigate, theme, onToggleTheme, onOpenSettings, streak, hidden }) {
  const pillRef = useRef(null)
  const linksRef = useRef({})

  // GSAP sliding indicator under the active link.
  useLayoutEffect(() => {
    const el = linksRef.current[route]
    if (!el || !pillRef.current) return
    gsap.to(pillRef.current, {
      x: el.offsetLeft,
      width: el.offsetWidth,
      duration: 0.4,
      ease: 'power3.out',
    })
  }, [route])

  // Re-measure without animation when fonts load or the viewport changes.
  useLayoutEffect(() => {
    const snap = () => {
      const el = linksRef.current[route]
      if (el && pillRef.current) gsap.set(pillRef.current, { x: el.offsetLeft, width: el.offsetWidth })
    }
    document.fonts?.ready.then(snap)
    window.addEventListener('resize', snap)
    return () => window.removeEventListener('resize', snap)
  }, [route])

  return (
    <header className={cx('transition-opacity duration-300', hidden && 'pointer-events-none opacity-0')}>
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-5 sm:px-8">
        <button
          type="button"
          onClick={() => navigate('test')}
          className="focus-ring group flex items-center gap-2.5 rounded-xl"
          aria-label="Keyflow home"
        >
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-main text-on-main transition-transform duration-300 group-hover:rotate-[-8deg]">
            <Keyboard size={19} strokeWidth={2.4} />
          </span>
          <span className="hidden text-xl font-extrabold tracking-tight text-text sm:block">
            key<span className="text-main">flow</span>
          </span>
        </button>

        <div className="relative flex items-center rounded-2xl border border-border bg-surface p-1">
          <span ref={pillRef} className="absolute top-1 bottom-1 left-0 rounded-xl bg-main-soft" style={{ width: 0 }} aria-hidden />
          {LINKS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              ref={(el) => (linksRef.current[id] = el)}
              type="button"
              onClick={() => navigate(id)}
              aria-current={route === id ? 'page' : undefined}
              className={cx(
                'focus-ring relative z-10 flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-semibold transition-colors sm:px-4',
                route === id ? 'text-main' : 'text-sub hover:text-text',
              )}
            >
              <Icon size={16} />
              <span className="hidden sm:inline">{label}</span>
              {id === 'daily' && streak > 0 && (
                <span className="rounded-md bg-main px-1.5 text-[10px] leading-4 font-bold text-on-main">{streak}</span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1">
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            title="Settings (Esc)"
            className="focus-ring group rounded-xl p-2.5 text-sub transition-colors hover:bg-surface hover:text-text"
          >
            <Settings size={19} className="transition-transform duration-500 group-hover:rotate-90" />
          </button>
        </div>
      </nav>
    </header>
  )
}
