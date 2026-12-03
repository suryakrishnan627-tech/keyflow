import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { load, save, remove, KEYS } from '../lib/storage'
import { goalMet } from '../lib/daily'

const MAX_HISTORY = 1000
const KEEP_SAMPLES = 50

const DataContext = createContext(null)

export function configKey(cfg) {
  const flags = `${cfg.punctuation ? 'p' : ''}${cfg.numbers ? 'n' : ''}` || 'plain'
  if (cfg.mode === 'custom') return 'custom'
  const len = cfg.mode === 'time' ? cfg.duration : cfg.wordCount
  return `${cfg.mode}-${len}-${cfg.content}-${cfg.difficulty}-${flags}`
}

export function DataProvider({ children }) {
  const [history, setHistory] = useState(() => load(KEYS.history, []))
  const [bests, setBests] = useState(() => load(KEYS.bests, {}))
  const [daily, setDaily] = useState(() => load(KEYS.daily, {}))
  const [meta, setMeta] = useState(() => ({ testsStarted: 0, testsCompleted: 0, timeTyping: 0, ...load(KEYS.meta, {}) }))

  useEffect(() => void save(KEYS.history, history), [history])
  useEffect(() => void save(KEYS.bests, bests), [bests])
  useEffect(() => void save(KEYS.daily, daily), [daily])
  useEffect(() => void save(KEYS.meta, meta), [meta])

  const markStarted = useCallback(() => {
    setMeta((m) => ({ ...m, testsStarted: m.testsStarted + 1 }))
  }, [])

  /**
   * Records a finished test. Returns comparison context computed from the
   * state *before* this result was added.
   */
  const addResult = useCallback(
    (result, cfg, challenge = null) => {
      const key = configKey(cfg)
      const previousBest = bests[key] ?? null
      const sameConfig = history.filter((h) => h.key === key)
      const previous = sameConfig[0] ?? history[0] ?? null
      const recent = history.slice(0, 10)
      const recentAvg = recent.length ? recent.reduce((a, h) => a + h.wpm, 0) / recent.length : null
      const isPb = !previousBest || result.wpm > previousBest.wpm

      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        key,
        mode: cfg.mode,
        duration: cfg.mode === 'time' ? cfg.duration : null,
        wordCount: cfg.mode === 'words' ? cfg.wordCount : null,
        content: cfg.content,
        difficulty: cfg.difficulty,
        punctuation: cfg.punctuation,
        numbers: cfg.numbers,
        daily: challenge ? challenge.date : null,
        wpm: result.wpm,
        raw: result.raw,
        accuracy: result.accuracy,
        consistency: result.consistency,
        time: result.time,
        chars: result.chars,
        totalTyped: result.totalTyped,
        samples: result.samples,
        isPb,
      }

      setHistory((h) =>
        [entry, ...h]
          .slice(0, MAX_HISTORY)
          .map((e, i) => (i < KEEP_SAMPLES || !e.samples ? e : { ...e, samples: undefined })),
      )
      if (isPb) {
        setBests((b) => ({
          ...b,
          [key]: { wpm: result.wpm, accuracy: result.accuracy, raw: result.raw, timestamp: entry.timestamp, cfg: { ...cfg } },
        }))
      }
      setMeta((m) => ({ ...m, testsCompleted: m.testsCompleted + 1, timeTyping: m.timeTyping + result.time }))

      let dailyOutcome = null
      if (challenge) {
        const met = goalMet(challenge, result)
        const prev = daily[challenge.date]
        dailyOutcome = { met, firstCompletion: met && !prev?.completed }
        setDaily((d) => {
          const p = d[challenge.date] ?? { attempts: 0, bestWpm: 0, bestAcc: 0, completed: false }
          return {
            ...d,
            [challenge.date]: {
              attempts: p.attempts + 1,
              bestWpm: Math.max(p.bestWpm, result.wpm),
              bestAcc: result.wpm >= p.bestWpm ? result.accuracy : p.bestAcc,
              completed: p.completed || met,
            },
          }
        })
      }

      return { entry, isPb, previousBest, previous, recentAvg, recent, dailyOutcome }
    },
    [bests, history, daily],
  )

  const clearAll = useCallback(() => {
    ;[KEYS.history, KEYS.bests, KEYS.daily, KEYS.meta].forEach(remove)
    setHistory([])
    setBests({})
    setDaily({})
    setMeta({ testsStarted: 0, testsCompleted: 0, timeTyping: 0 })
  }, [])

  const deleteEntry = useCallback(
    (id) => {
      const target = history.find((e) => e.id === id)
      if (!target) return
      const rest = history.filter((e) => e.id !== id)
      setHistory(rest)
      // Keep personal bests truthful: recompute the affected config from what remains.
      if (bests[target.key]?.timestamp === target.timestamp) {
        const best = rest.filter((e) => e.key === target.key).sort((a, b) => b.wpm - a.wpm)[0]
        setBests((b) => {
          const next = { ...b }
          if (best) {
            next[target.key] = {
              wpm: best.wpm,
              accuracy: best.accuracy,
              raw: best.raw,
              timestamp: best.timestamp,
              cfg: b[target.key].cfg,
            }
          } else delete next[target.key]
          return next
        })
      }
    },
    [history, bests],
  )

  const value = useMemo(
    () => ({ history, bests, daily, meta, addResult, markStarted, clearAll, deleteEntry }),
    [history, bests, daily, meta, addResult, markStarted, clearAll, deleteEntry],
  )
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export function useData() {
  const ctx = useContext(DataContext)
  if (!ctx) throw new Error('useData must be used inside DataProvider')
  return ctx
}
