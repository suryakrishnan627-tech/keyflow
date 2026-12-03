import { createRng, hashString } from './words'
import { todayKey } from './format'

const NAMES = {
  easy: ['Warm-up Run', 'Easy Breeze', 'Steady Start'],
  medium: ['Midweek Mix', 'Rhythm Builder', 'Flow State'],
  hard: ['Vocabulary Gauntlet', 'Brain Burner', 'Iron Fingers'],
}

/** Deterministic challenge for a given day — identical for every visitor. */
export function getDailyChallenge(dateKey = todayKey()) {
  const seed = hashString(`keyflow-daily-${dateKey}`)
  const rng = createRng(seed)
  const difficulty = ['easy', 'medium', 'medium', 'hard'][Math.floor(rng() * 4)]
  const duration = [30, 30, 60][Math.floor(rng() * 3)]
  const punctuation = rng() < 0.45
  const numbers = rng() < 0.25
  let goalWpm = { easy: 55, medium: 45, hard: 35 }[difficulty]
  if (punctuation) goalWpm -= 5
  if (numbers) goalWpm -= 5
  const goalAcc = difficulty === 'hard' ? 92 : 95
  const pool = NAMES[difficulty]
  return {
    date: dateKey,
    seed,
    title: pool[Math.floor(rng() * pool.length)],
    duration,
    difficulty,
    punctuation,
    numbers,
    content: 'words',
    goalWpm,
    goalAcc,
  }
}

export function goalMet(challenge, result) {
  return result.wpm >= challenge.goalWpm && result.accuracy >= challenge.goalAcc
}

/** Consecutive days with a completed goal, ending today (or yesterday if today isn't done yet). */
export function computeStreak(daily, now = new Date()) {
  let streak = 0
  const d = new Date(now)
  if (!daily[todayKey(d)]?.completed) d.setDate(d.getDate() - 1)
  while (daily[todayKey(d)]?.completed) {
    streak++
    d.setDate(d.getDate() - 1)
  }
  return streak
}
