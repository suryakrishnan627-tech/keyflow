import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { createInitialState, engineReducer, computeResult } from '../lib/engine'
import { createGenerator, customTextToWords } from '../lib/words'

const INITIAL_WORDS = 80
const APPEND_THRESHOLD = 40
const APPEND_COUNT = 50
const TICK_MS = 100

function limitFor(config) {
  return config.mode === 'time' ? { type: 'time', value: config.duration } : { type: 'words' }
}

function buildWords(config, generator) {
  if (config.mode === 'custom') return customTextToWords(config.customText || '')
  if (config.mode === 'words') return generator.next(config.wordCount)
  return generator.next(INITIAL_WORDS)
}

/**
 * Owns a single typing test: text generation, the engine reducer, the clock,
 * and completion. `config` is the fully resolved test configuration.
 */
export function useTypingTest(config, { onStart, onFinish } = {}) {
  const generatorRef = useRef(null)
  const [state, dispatch] = useReducer(engineReducer, undefined, () => createInitialState([], limitFor(config)))
  const [now, setNow] = useState(() => performance.now())
  const [testId, setTestId] = useState(0)
  const finishedRef = useRef(false)
  const callbacks = useRef({ onStart, onFinish })
  callbacks.current = { onStart, onFinish }

  const configKey = useMemo(
    () =>
      JSON.stringify([
        config.mode,
        config.duration,
        config.wordCount,
        config.content,
        config.difficulty,
        config.punctuation,
        config.numbers,
        config.seed ?? null,
        config.mode === 'custom' ? config.customText : null,
      ]),
    [config],
  )

  const configRef = useRef(config)
  configRef.current = config

  const restart = useCallback(() => {
    const cfg = configRef.current
    generatorRef.current = createGenerator({
      content: cfg.content,
      difficulty: cfg.difficulty,
      punctuation: cfg.punctuation,
      numbers: cfg.numbers,
      seed: cfg.seed,
    })
    finishedRef.current = false
    dispatch({ type: 'INIT', words: buildWords(cfg, generatorRef.current), limit: limitFor(cfg) })
    setTestId((n) => n + 1)
  }, [])

  // Same text again (keeps the generator position so time mode can keep appending).
  const repeat = useCallback(() => {
    finishedRef.current = false
    dispatch({ type: 'INIT', words: state.words, limit: limitFor(configRef.current) })
    setTestId((n) => n + 1)
  }, [state.words])

  // (Re)initialise whenever the configuration changes.
  useEffect(() => {
    restart()
  }, [configKey, restart])

  // Keep an endless supply of words for timed tests.
  useEffect(() => {
    if (state.limit.type !== 'time' || !generatorRef.current) return
    if (state.words.length - state.wordIndex < APPEND_THRESHOLD) {
      dispatch({ type: 'APPEND', words: generatorRef.current.next(APPEND_COUNT) })
    }
  }, [state.wordIndex, state.words.length, state.limit.type])

  // Clock: drives the countdown, per-second samples and timed completion.
  useEffect(() => {
    if (state.status !== 'running') return
    const id = setInterval(() => {
      const t = performance.now()
      setNow(t)
      dispatch({ type: 'TICK', time: t })
    }, TICK_MS)
    return () => clearInterval(id)
  }, [state.status])

  const prevStatus = useRef(state.status)
  useEffect(() => {
    if (prevStatus.current === 'idle' && state.status === 'running') callbacks.current.onStart?.()
    prevStatus.current = state.status
  }, [state.status])

  useEffect(() => {
    if (state.status === 'finished' && !finishedRef.current) {
      finishedRef.current = true
      callbacks.current.onFinish?.(computeResult(state), state)
    }
  }, [state])

  const typeChar = useCallback((char) => {
    const t = performance.now()
    setNow(t)
    dispatch({ type: 'CHAR', char, time: t })
  }, [])

  const backspace = useCallback((wholeWord = false) => {
    dispatch({ type: 'BACKSPACE', wholeWord, time: performance.now() })
  }, [])

  return { state, now, testId, typeChar, backspace, restart, repeat }
}
