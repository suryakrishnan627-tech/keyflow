import { describe, it, expect } from 'vitest'
import { createInitialState, engineReducer, computeResult, countChars, calcWpm, liveStats } from '../src/lib/engine'
import { createGenerator, customTextToWords } from '../src/lib/words'
import { getDailyChallenge, computeStreak } from '../src/lib/daily'

const run = (state, actions) => actions.reduce(engineReducer, state)
const typeStr = (str, t0 = 0, step = 100) =>
  [...str].map((c, i) => ({ type: 'CHAR', char: c, time: t0 + i * step }))

describe('engine basics', () => {
  it('starts on first character, not on space', () => {
    let s = createInitialState(['hello', 'world'], { type: 'words' })
    s = engineReducer(s, { type: 'CHAR', char: ' ', time: 10 })
    expect(s.status).toBe('idle')
    s = engineReducer(s, { type: 'CHAR', char: 'h', time: 20 })
    expect(s.status).toBe('running')
    expect(s.startTime).toBe(20)
  })

  it('tracks correct and incorrect keystrokes, and corrections keep the error in accuracy', () => {
    let s = createInitialState(['cat', 'dog'], { type: 'words' })
    s = run(s, typeStr('cx'))
    expect(s.keystrokes).toEqual({ correct: 1, incorrect: 1 })
    s = engineReducer(s, { type: 'BACKSPACE' })
    expect(s.typed[0]).toBe('c')
    s = run(s, typeStr('at dog', 1000))
    expect(s.status).toBe('finished')
    const r = computeResult(s)
    expect(r.chars).toMatchObject({ correct: 6, incorrect: 0, extra: 0, missed: 0 })
    expect(r.accuracy).toBeCloseTo((7 / 8) * 100, 1)
  })

  it('does not allow going back into a correct previous word', () => {
    let s = createInitialState(['ab', 'cd', 'ef'], { type: 'words' })
    s = run(s, typeStr('ab '))
    s = engineReducer(s, { type: 'BACKSPACE' })
    expect(s.wordIndex).toBe(1)
  })

  it('allows going back into a wrong previous word', () => {
    let s = createInitialState(['ab', 'cd', 'ef'], { type: 'words' })
    s = run(s, typeStr('ax '))
    s = engineReducer(s, { type: 'BACKSPACE' })
    expect(s.wordIndex).toBe(0)
    expect(s.typed).toEqual(['ax'])
    s = engineReducer(s, { type: 'BACKSPACE', wholeWord: true })
    expect(s.typed).toEqual([''])
  })

  it('counts extra and missed characters', () => {
    let s = createInitialState(['abc', 'de', 'f'], { type: 'words' })
    s = run(s, typeStr('abcxx d f'))
    expect(s.status).toBe('finished')
    const r = computeResult(s)
    expect(r.chars.extra).toBe(2)
    expect(r.chars.missed).toBe(1)
    expect(r.chars.correct).toBe(5)
  })

  it('caps extra characters per word', () => {
    let s = createInitialState(['a', 'b'], { type: 'words' })
    s = run(s, typeStr('a' + 'z'.repeat(30)))
    expect(s.typed[0].length).toBe(11)
  })
})

describe('wpm math', () => {
  it('computes net wpm only from correctly typed words (+ spaces)', () => {
    // "hello world" typed perfectly in exactly 6 seconds => 11 chars => 22 wpm
    let s = createInitialState(['hello', 'world'], { type: 'words' })
    const actions = typeStr('hello world', 0, 600) // last char at 6000ms
    s = run(s, actions)
    const r = computeResult(s)
    expect(r.time).toBe(6)
    expect(r.wpm).toBeCloseTo(calcWpm(11, 6), 1) // 5 + space + 5
  })

  it('wrong words contribute nothing to net wpm but count toward raw', () => {
    const c = countChars(['one', 'two'], ['onx', 'two'], 1, true)
    expect(c.wpmChars).toBe(3)
  })

  it('timed test ends exactly at the limit and clamps elapsed time', () => {
    let s = createInitialState(['a', 'b', 'c'], { type: 'time', value: 15 })
    s = engineReducer(s, { type: 'CHAR', char: 'a', time: 1000 })
    s = engineReducer(s, { type: 'TICK', time: 1000 + 15200 })
    expect(s.status).toBe('finished')
    expect(s.endTime).toBe(16000)
    expect(computeResult(s).time).toBe(15)
    expect(s.samples.length).toBe(15)
  })

  it('late keystroke after time is up finishes instead of counting', () => {
    let s = createInitialState(['ab', 'cd'], { type: 'time', value: 15 })
    s = engineReducer(s, { type: 'CHAR', char: 'a', time: 0 })
    s = engineReducer(s, { type: 'CHAR', char: 'b', time: 15050 })
    expect(s.status).toBe('finished')
    expect(s.typed[0]).toBe('a')
  })

  it('live wpm is zero during the first second', () => {
    let s = createInitialState(['ab'], { type: 'time', value: 15 })
    s = engineReducer(s, { type: 'CHAR', char: 'a', time: 0 })
    expect(liveStats(s, 500).wpm).toBe(0)
  })
})

describe('generators', () => {
  it('seeded generator is deterministic', () => {
    const a = createGenerator({ difficulty: 'hard', punctuation: true, numbers: true, seed: 42 }).next(50)
    const b = createGenerator({ difficulty: 'hard', punctuation: true, numbers: true, seed: 42 }).next(50)
    expect(a).toEqual(b)
  })
  it('numbers mode injects digits', () => {
    const w = createGenerator({ numbers: true, seed: 7 }).next(200)
    expect(w.some((x) => /^\d+$/.test(x))).toBe(true)
  })
  it('custom text collapses whitespace', () => {
    expect(customTextToWords('  hi\n\nthere   you ')).toEqual(['hi', 'there', 'you'])
  })
  it('sentences come out as words with punctuation', () => {
    const w = createGenerator({ content: 'sentences', difficulty: 'easy', seed: 1 }).next(30)
    expect(w.join(' ')).toMatch(/[.!?]/)
  })
})

describe('daily', () => {
  it('is identical for the same date', () => {
    expect(getDailyChallenge('2026-12-03')).toEqual(getDailyChallenge('2026-12-03'))
  })
  it('streak counts consecutive completed days', () => {
    const now = new Date(2026, 11, 3)
    const daily = { '2026-12-03': { completed: true }, '2026-12-02': { completed: true }, '2026-11-30': { completed: true } }
    expect(computeStreak(daily, now)).toBe(2)
    expect(computeStreak({ '2026-12-02': { completed: true } }, now)).toBe(1)
  })
})

import { validateResult } from '../src/lib/engine'
describe('validation', () => {
  it('rejects sub-2s and superhuman results', () => {
    expect(validateResult({ time: 1, wpm: 50, raw: 50, totalTyped: 5 }).valid).toBe(false)
    expect(validateResult({ time: 30, wpm: 900, raw: 900, totalTyped: 500 }).valid).toBe(false)
    expect(validateResult({ time: 30, wpm: 80, raw: 85, totalTyped: 220 }).valid).toBe(true)
  })
})

import { buildSamples } from '../src/lib/engine'
describe('samples from timestamps', () => {
  it('are exact even when no ticks happened during typing', () => {
    // 10 chars per second for 3 seconds, no TICK actions at all
    let s = createInitialState(['aaaaaaaaa', 'bbbbbbbbb', 'ccccccccc'], { type: 'words' })
    s = run(s, typeStr('aaaaaaaaa bbbbbbbbb ccccccccc', 0, 100))
    expect(s.status).toBe('finished')
    const r = computeResult(s)
    expect(r.time).toBeCloseTo(2.8, 5)
    // buckets: 1s, 2s, then a 0.8s tail
    expect(r.samples.map((x) => x.second)).toEqual([1, 2, 2.8])
    expect(r.samples[0].raw).toBe(132) // 11 chars (t=0..1.0 inclusive) => 11/5*60
    expect(r.consistency).toBeGreaterThan(80)
  })
  it('handles an empty log', () => {
    expect(buildSamples([], 3, true).length).toBe(3)
  })
})
