// Pure typing engine. All state transitions go through `engineReducer`,
// which makes the WPM / accuracy math deterministic and unit-testable.

export const MAX_EXTRA_CHARS = 10

export function createInitialState(words = [], limit = { type: 'time', value: 30 }) {
  return {
    status: 'idle', // idle | running | finished
    words,
    typed: [''],
    wordIndex: 0,
    limit, // { type: 'time', value: seconds } | { type: 'words' } (finish when text is done)
    startTime: null,
    endTime: null,
    keystrokes: { correct: 0, incorrect: 0 },
    totalTyped: 0, // every char/space keystroke that added input
    errorsTotal: 0,
    samples: [], // per-second { second, wpm, raw, errors, acc }, derived from keyLog
    keyLog: [],
  }
}

/** Counts character categories for the current input. */
export function countChars(words, typed, wordIndex, finished = false) {
  let correct = 0
  let incorrect = 0
  let extra = 0
  let missed = 0
  let spaces = 0
  let wpmChars = 0

  for (let i = 0; i <= wordIndex && i < words.length; i++) {
    const target = words[i]
    const input = typed[i] ?? ''
    const committed = i < wordIndex
    for (let j = 0; j < Math.max(target.length, input.length); j++) {
      if (j < input.length) {
        if (j < target.length) input[j] === target[j] ? correct++ : incorrect++
        else extra++
      } else if (committed || finished) {
        missed++
      }
    }
    if (committed) {
      spaces++
      if (input === target) wpmChars += target.length + 1
    } else if (input.length && target.startsWith(input)) {
      // word in progress: count it while every typed char is correct
      wpmChars += input.length
    }
  }
  return { correct, incorrect, extra, missed, spaces, wpmChars }
}

export function calcWpm(chars, seconds) {
  if (!seconds || seconds <= 0) return 0
  return (chars / 5) * (60 / seconds)
}

export function calcAccuracy(k) {
  const total = k.correct + k.incorrect
  return total === 0 ? 100 : (k.correct / total) * 100
}

export function calcConsistency(values) {
  const v = values.filter((x) => Number.isFinite(x))
  if (v.length < 2) return 100
  const mean = v.reduce((a, b) => a + b, 0) / v.length
  if (mean === 0) return 0
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length)
  return Math.max(0, Math.min(100, 100 * (1 - sd / mean)))
}

function elapsedSeconds(state, now) {
  if (state.startTime == null) return 0
  const end = state.endTime ?? now
  return Math.max(0, (end - state.startTime) / 1000)
}

/**
 * Builds per-second samples purely from keystroke timestamps, so the graph is
 * exact even if timer ticks were delayed (background tab, busy main thread).
 * log entries: { t: seconds since start, kind: 'char' | 'back', err, net, ok, bad }
 */
export function buildSamples(log, elapsed, final = false) {
  const whole = Math.floor(elapsed)
  const rem = elapsed - whole
  const buckets = []
  for (let s = 1; s <= whole; s++) buckets.push({ label: s, end: s, span: 1 })
  if (final) {
    if (rem >= 0.25 || whole === 0) buckets.push({ label: elapsed, end: elapsed, span: rem || elapsed })
    else if (buckets.length) buckets[buckets.length - 1].end = elapsed // fold a tiny tail into the last second
  }
  const out = []
  let i = 0
  let net = 0
  let ok = 0
  let bad = 0
  for (const b of buckets) {
    let typed = 0
    let errors = 0
    while (i < log.length && log[i].t <= b.end + 1e-9) {
      const e = log[i]
      if (e.kind === 'char') {
        typed++
        if (e.err) errors++
      }
      net = e.net
      ok = e.ok
      bad = e.bad
      i++
    }
    out.push({
      second: Math.round(b.label * 100) / 100,
      wpm: Math.round(calcWpm(net, b.label)),
      raw: Math.round(calcWpm(typed, b.span)),
      errors,
      acc: ok + bad ? Math.round((ok / (ok + bad)) * 100) : 100,
    })
  }
  return out
}

function addSamples(state, now, final = false) {
  if (state.startTime == null) return state
  const elapsed = elapsedSeconds(state, now)
  if (!final && Math.floor(elapsed) === state.samples.length) return state
  return { ...state, samples: buildSamples(state.keyLog, elapsed, final) }
}

function logKey(state, kind, err, time) {
  const net = countChars(state.words, state.typed, state.wordIndex).wpmChars
  const entry = {
    t: (time - state.startTime) / 1000,
    kind,
    err,
    net,
    ok: state.keystrokes.correct,
    bad: state.keystrokes.incorrect,
  }
  return { ...state, keyLog: [...state.keyLog, entry] }
}

function finish(state, time) {
  let endTime = time
  if (state.limit.type === 'time') {
    endTime = Math.min(time, state.startTime + state.limit.value * 1000)
  }
  const s = { ...state, status: 'finished', endTime }
  return addSamples(s, endTime, true)
}

function start(state, time) {
  if (state.status !== 'idle') return state
  return { ...state, status: 'running', startTime: time }
}

function typeChar(state, char, time) {
  if (char === ' ' && state.typed[state.wordIndex] === '') return state // never skip a word / start on space
  let s = start(state, time)
  const { words, wordIndex } = s
  const target = words[wordIndex]
  if (target == null) return s
  const current = s.typed[wordIndex]

  if (char === ' ') {
    if (current.length === 0) return s // never skip a word with an empty input
    const ok = current === target
    const isLast = wordIndex >= words.length - 1
    s = {
      ...s,
      keystrokes: {
        correct: s.keystrokes.correct + (ok ? 1 : 0),
        incorrect: s.keystrokes.incorrect + (ok ? 0 : 1),
      },
      errorsTotal: s.errorsTotal + (ok ? 0 : 1),
      totalTyped: s.totalTyped + 1,
    }
    if (isLast && s.limit.type === 'time') return s // generator should have appended; ignore
    s = logKey({ ...s, wordIndex: wordIndex + 1, typed: [...s.typed, ''] }, 'char', !ok, time)
    return isLast ? finish(s, time) : s
  }

  if (current.length >= target.length + MAX_EXTRA_CHARS) return s
  const ok = char === target[current.length]
  const typed = s.typed.slice()
  typed[wordIndex] = current + char
  s = {
    ...s,
    typed,
    keystrokes: {
      correct: s.keystrokes.correct + (ok ? 1 : 0),
      incorrect: s.keystrokes.incorrect + (ok ? 0 : 1),
    },
    errorsTotal: s.errorsTotal + (ok ? 0 : 1),
    totalTyped: s.totalTyped + 1,
  }
  s = logKey(s, 'char', !ok, time)
  // Untimed tests end the moment the final word is typed correctly.
  if (s.limit.type !== 'time' && wordIndex === words.length - 1 && typed[wordIndex] === target) {
    return finish(s, time)
  }
  return s
}

function backspace(state, wholeWord, time) {
  if (state.status !== 'running') return state
  const { wordIndex } = state
  const current = state.typed[wordIndex]
  if (current.length > 0) {
    const typed = state.typed.slice()
    typed[wordIndex] = wholeWord ? '' : current.slice(0, -1)
    return logKey({ ...state, typed }, 'back', false, time)
  }
  // Allow stepping back into the previous word only when it contains a mistake.
  if (wordIndex > 0 && state.typed[wordIndex - 1] !== state.words[wordIndex - 1]) {
    const typed = state.typed.slice(0, -1)
    if (wholeWord) typed[wordIndex - 1] = ''
    return logKey({ ...state, typed, wordIndex: wordIndex - 1 }, 'back', false, time)
  }
  return state
}

export function engineReducer(state, action) {
  switch (action.type) {
    case 'INIT':
      return createInitialState(action.words, action.limit)
    case 'APPEND':
      return { ...state, words: [...state.words, ...action.words] }
    case 'CHAR':
      if (state.status === 'finished') return state
      // A keystroke that lands after the clock ran out (before the next tick) ends the test instead.
      if (state.status === 'running' && state.limit.type === 'time' && action.time - state.startTime >= state.limit.value * 1000) {
        return finish(state, action.time)
      }
      return typeChar(state, action.char, action.time)
    case 'BACKSPACE':
      return backspace(state, !!action.wholeWord, action.time ?? state.startTime ?? 0)
    case 'TICK': {
      if (state.status !== 'running') return state
      if (state.limit.type === 'time' && action.time - state.startTime >= state.limit.value * 1000) {
        return finish(state, action.time)
      }
      return addSamples(state, action.time)
    }
    case 'FINISH':
      if (state.status !== 'running') return state
      return finish(state, action.time)
    default:
      return state
  }
}

/** Live numbers shown while typing. */
export function liveStats(state, now) {
  const elapsed = elapsedSeconds(state, now)
  const c = countChars(state.words, state.typed, state.wordIndex)
  return {
    elapsed,
    wpm: elapsed >= 1 ? calcWpm(c.wpmChars, elapsed) : 0,
    accuracy: calcAccuracy(state.keystrokes),
  }
}

/** Final result object, stored in history. */
export function computeResult(state) {
  const elapsed = elapsedSeconds(state, state.endTime)
  // When the last word was committed via space in a word-limited test, wordIndex is past the end.
  // Unfinished chars of the word in progress only count as "missed" for untimed tests.
  const c = countChars(
    state.words,
    state.typed,
    Math.min(state.wordIndex, state.words.length - 1),
    state.limit.type !== 'time',
  )
  const typedChars = c.correct + c.incorrect + c.extra + c.spaces
  const wpm = calcWpm(c.wpmChars, elapsed)
  const raw = calcWpm(typedChars, elapsed)
  const accuracy = calcAccuracy(state.keystrokes)
  const consistency = calcConsistency(state.samples.map((s) => s.raw))
  return {
    wpm: round2(wpm),
    raw: round2(raw),
    accuracy: round2(accuracy),
    consistency: round2(consistency),
    time: round2(elapsed),
    chars: { correct: c.correct, incorrect: c.incorrect, extra: c.extra, missed: c.missed, spaces: c.spaces },
    totalTyped: typedChars,
    keystrokes: { ...state.keystrokes },
    wordsTyped: Math.min(state.wordIndex, state.words.length),
    samples: state.samples,
  }
}

const round2 = (n) => Math.round(n * 100) / 100

export const MIN_VALID_SECONDS = 2
export const MAX_HUMAN_WPM = 350

/** Rejects results no human can produce (pasted / automated input, sub-2s tests). */
export function validateResult(r) {
  if (r.time < MIN_VALID_SECONDS) return { valid: false, reason: `Test too short (under ${MIN_VALID_SECONDS}s)` }
  if (r.wpm > MAX_HUMAN_WPM || r.raw > MAX_HUMAN_WPM * 1.2) return { valid: false, reason: 'Speed is beyond human limits' }
  if (r.totalTyped === 0) return { valid: false, reason: 'Nothing was typed' }
  return { valid: true, reason: null }
}
