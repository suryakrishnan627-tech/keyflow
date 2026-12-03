import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { RotateCcw, Flame, X, MousePointerClick } from 'lucide-react'
import ConfigBar, { DURATIONS, WORD_COUNTS } from '../components/ConfigBar'
import WordsDisplay from '../components/WordsDisplay'
import LiveStats from '../components/LiveStats'
import LiveGraph from '../components/LiveGraph'
import ResultsDashboard from '../components/ResultsDashboard'
import { Kbd, cx } from '../components/ui'
import { useTypingTest } from '../hooks/useTypingTest'
import { useSettings } from '../context/SettingsContext'
import { useData } from '../context/DataContext'
import { playKey } from '../lib/sound'
import { validateResult } from '../lib/engine'

const MOBILE_SENTINEL = '  '
const DIFF_ORDER = ['easy', 'medium', 'hard']
const MODE_ORDER = ['time', 'words', 'custom']

export default function TestPage({ active, customText, onEditCustom, challenge, onExitChallenge, onRunningChange, navigate }) {
  const { settings, update } = useSettings()
  const { addResult, markStarted } = useData()
  const [view, setView] = useState(null) // finished test results
  const [hasFocus, setHasFocus] = useState(() => document.hasFocus())
  const inputRef = useRef(null)
  const rootRef = useRef(null)

  const config = useMemo(() => {
    if (challenge) {
      return {
        mode: 'time',
        duration: challenge.duration,
        content: challenge.content,
        difficulty: challenge.difficulty,
        punctuation: challenge.punctuation,
        numbers: challenge.numbers,
        seed: challenge.seed,
        label: `Daily · ${challenge.title}`,
      }
    }
    return {
      mode: settings.mode,
      duration: settings.duration,
      wordCount: settings.wordCount,
      content: settings.content,
      difficulty: settings.difficulty,
      punctuation: settings.punctuation,
      numbers: settings.numbers,
      customText,
    }
  }, [challenge, settings.mode, settings.duration, settings.wordCount, settings.content, settings.difficulty, settings.punctuation, settings.numbers, customText])

  const onFinish = useCallback(
    (result, finalState) => {
      if (finalState.totalTyped === 0) return
      const validity = validateResult(result)
      const comparison = validity.valid
        ? addResult(result, config, challenge)
        : { isPb: false, previousBest: null, previous: null, recentAvg: null, recent: [], dailyOutcome: null }
      setView({ result, comparison, config, challenge, validity })
    },
    [addResult, config, challenge],
  )

  const { state, now, testId, typeChar, backspace, restart, repeat } = useTypingTest(config, {
    onStart: markStarted,
    onFinish,
  })

  const running = state.status === 'running'
  useEffect(() => onRunningChange?.(running), [running, onRunningChange])

  // Any config change or explicit restart drops the results view.
  useEffect(() => setView(null), [testId])

  const newTest = useCallback(() => {
    setView(null)
    restart()
  }, [restart])

  const repeatTest = useCallback(() => {
    setView(null)
    repeat()
  }, [repeat])

  // Latest values for the global key handler without re-binding on every keystroke.
  const live = useRef({})
  live.current = { state, settings, view, active, typeChar, backspace, newTest, update, challenge }

  const handleChar = useCallback((ch) => {
    const { state: s, settings: st, typeChar: tc } = live.current
    if (s.status === 'finished') return
    if (st.sound) {
      const target = s.words[s.wordIndex] ?? ''
      const typed = s.typed[s.wordIndex] ?? ''
      const isError = ch === ' ' ? typed !== target && typed.length > 0 : ch !== target[typed.length]
      playKey(st.soundType, isError)
    }
    tc(ch)
  }, [])

  const handleBackspace = useCallback((whole) => {
    const { settings: st, backspace: bs, state: s } = live.current
    if (st.confidence || s.status === 'finished') return
    bs(whole)
  }, [])

  // Global keyboard handling: typing works without focusing anything first.
  useEffect(() => {
    function onKeyDown(e) {
      const L = live.current
      if (!L.active || e.defaultPrevented) return
      const t = e.target
      const inOtherField =
        t !== inputRef.current && (t?.tagName === 'INPUT' || t?.tagName === 'TEXTAREA' || t?.tagName === 'SELECT' || t?.isContentEditable)
      if (inOtherField) return

      if (e.key === 'Tab') {
        e.preventDefault()
        L.newTest()
        return
      }
      if (L.view) {
        if (e.key === 'Enter') {
          e.preventDefault()
          L.newTest()
        }
        return
      }

      // Alt shortcuts for keyboard-only configuration (use e.code: macOS Option changes e.key).
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.key !== 'Backspace' && !L.challenge) {
        const s = L.settings
        const digit = /^Digit([1-4])$/.exec(e.code)
        let handled = true
        if (digit) {
          const i = Number(digit[1]) - 1
          if (s.mode === 'time') L.update({ duration: DURATIONS[i] })
          else if (s.mode === 'words') L.update({ wordCount: WORD_COUNTS[i] })
        } else if (e.code === 'KeyP') L.update({ punctuation: !s.punctuation })
        else if (e.code === 'KeyN') L.update({ numbers: !s.numbers })
        else if (e.code === 'KeyD') L.update({ difficulty: DIFF_ORDER[(DIFF_ORDER.indexOf(s.difficulty) + 1) % 3] })
        else if (e.code === 'KeyM') L.update({ mode: MODE_ORDER[(MODE_ORDER.indexOf(s.mode) + 1) % 3] })
        else if (e.code === 'KeyW') L.update({ content: s.content === 'words' ? 'sentences' : 'words' })
        else handled = false
        if (handled) {
          e.preventDefault()
          return
        }
      }

      if (e.isComposing || e.key === 'Dead') return
      // Virtual keyboards report "Unidentified"/"Process" — let the hidden input's input event handle them.
      if (e.key === 'Unidentified' || e.key === 'Process') return

      if (e.key === 'Backspace') {
        e.preventDefault()
        handleBackspace(e.ctrlKey || e.altKey || e.metaKey)
        return
      }
      const altGr = e.getModifierState?.('AltGraph')
      if ((e.ctrlKey || e.metaKey || e.altKey) && !altGr) return // leave browser shortcuts alone
      if (e.key.length === 1) {
        e.preventDefault() // also stops Space from scrolling the page
        handleChar(e.key)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleChar, handleBackspace])

  // Mobile / IME fallback: diff the hidden input against a sentinel value.
  const onHiddenInput = useCallback(
    (e) => {
      const el = e.currentTarget
      const value = el.value
      if (value.length < MOBILE_SENTINEL.length) handleBackspace(false)
      else for (const ch of value.slice(MOBILE_SENTINEL.length)) handleChar(ch === '\n' ? ' ' : ch)
      el.value = MOBILE_SENTINEL
    },
    [handleChar, handleBackspace],
  )

  const focusInput = useCallback(() => {
    const el = inputRef.current
    if (!el) return
    el.value = MOBILE_SENTINEL
    el.focus({ preventScroll: true })
  }, [])

  useEffect(() => {
    if (active) focusInput()
  }, [active, testId, focusInput])

  useEffect(() => {
    const on = () => setHasFocus(document.hasFocus())
    window.addEventListener('focus', on)
    window.addEventListener('blur', on)
    return () => {
      window.removeEventListener('focus', on)
      window.removeEventListener('blur', on)
    }
  }, [])

  // GSAP: fade the typing area in on every new test.
  useLayoutEffect(() => {
    if (view) return
    const ctx = gsap.context(() => {
      gsap.fromTo('.tp-words', { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' })
    }, rootRef)
    return () => ctx.revert()
  }, [testId, view])

  const focused = active && hasFocus
  const emptyCustom = config.mode === 'custom' && state.words.length === 0

  return (
    <div ref={rootRef} className="w-full">
      <input
        ref={inputRef}
        aria-label="Typing input"
        className="pointer-events-none fixed top-0 left-0 h-px w-px opacity-0"
        autoCapitalize="off"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        defaultValue={MOBILE_SENTINEL}
        onInput={onHiddenInput}
      />

      {view ? (
        <ResultsDashboard view={view} onNext={newTest} onRepeat={repeatTest} onStats={() => navigate('stats')} />
      ) : (
        <div className="mx-auto w-full max-w-5xl">
          {challenge ? (
            <div
              className={cx(
                'mx-auto flex w-fit max-w-full flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-2xl border border-main/40 bg-main-soft px-4 py-2 text-sm transition-opacity duration-300',
                running && settings.focusMode && 'opacity-0',
              )}
            >
              <span className="inline-flex items-center gap-1.5 font-semibold text-main">
                <Flame size={15} /> Daily challenge · {challenge.title}
              </span>
              <span className="text-sub">
                {challenge.duration}s · {challenge.difficulty}
                {challenge.punctuation && ' · punctuation'}
                {challenge.numbers && ' · numbers'} · goal {challenge.goalWpm} wpm @ {challenge.goalAcc}%
              </span>
              <button
                type="button"
                onClick={onExitChallenge}
                className="focus-ring inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-sub hover:text-text"
              >
                <X size={14} /> exit
              </button>
            </div>
          ) : (
            <ConfigBar settings={settings} update={update} onEditCustom={onEditCustom} disabled={running && settings.focusMode} />
          )}

          <div className="mt-10 sm:mt-14">
            <LiveStats state={state} now={now} config={config} settings={settings} />

            {emptyCustom ? (
              <div className="flex h-[9rem] flex-col items-center justify-center gap-3 text-center">
                <p className="text-sub">No custom text yet.</p>
                <button type="button" onClick={onEditCustom} className="focus-ring rounded-xl bg-main px-4 py-2 text-sm font-semibold text-on-main">
                  Add your text
                </button>
              </div>
            ) : (
              <div className="tp-words relative">
                <WordsDisplay state={state} settings={settings} focused={focused} onRequestFocus={focusInput} testId={testId} />
                {!focused && active && (
                  <button
                    type="button"
                    onClick={() => {
                      window.focus()
                      focusInput()
                      setHasFocus(true)
                    }}
                    className="absolute inset-0 flex items-center justify-center gap-2 rounded-xl bg-bg/60 text-sm font-medium text-text backdrop-blur-[3px]"
                  >
                    <MousePointerClick size={16} /> Click here or press any key to focus
                  </button>
                )}
              </div>
            )}

            <div className={cx('mt-6 transition-opacity duration-300', !(running && settings.liveGraph) && 'opacity-0')}>
              {settings.liveGraph && <LiveGraph samples={state.samples} />}
            </div>

            <div className="mt-4 flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={newTest}
                aria-label="Restart test"
                title="Restart (Tab)"
                className="focus-ring group rounded-xl p-3 text-sub transition-colors hover:bg-surface hover:text-text"
              >
                <RotateCcw size={20} className="transition-transform duration-300 group-hover:-rotate-180" />
              </button>
              <p className={cx('hidden text-xs text-sub transition-opacity sm:block', running && 'opacity-0')}>
                <Kbd>tab</Kbd> restart · <Kbd>esc</Kbd> settings · start typing to begin
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
