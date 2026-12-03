import { useLayoutEffect, useMemo, useRef } from 'react'
import gsap from 'gsap'
import { CalendarDays, CheckCircle2, Flame, Gauge, Hash, AtSign, Play, Target, Timer, Trophy } from 'lucide-react'
import { Button, Card, Kbd, cx } from '../components/ui'
import { useData } from '../context/DataContext'
import { computeStreak, getDailyChallenge } from '../lib/daily'
import { fmt, todayKey } from '../lib/format'

function longestStreak(daily) {
  const done = Object.keys(daily)
    .filter((k) => daily[k].completed)
    .sort()
  let best = 0
  let run = 0
  let prev = null
  for (const k of done) {
    const d = new Date(`${k}T12:00:00`)
    if (prev && Math.round((d - prev) / 86400000) === 1) run++
    else run = 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

export default function DailyPage({ onStart }) {
  const { daily } = useData()
  const root = useRef(null)
  const challenge = useMemo(() => getDailyChallenge(), [])
  const today = daily[challenge.date]
  const streak = computeStreak(daily)
  const longest = longestStreak(daily)

  const days = useMemo(() => {
    const out = []
    const d = new Date()
    for (let i = 27; i >= 0; i--) {
      const x = new Date(d)
      x.setDate(d.getDate() - i)
      const k = todayKey(x)
      out.push({ k, day: x.getDate(), weekday: x.toLocaleDateString(undefined, { weekday: 'narrow' }), rec: daily[k], isToday: i === 0 })
    }
    return out
  }, [daily])

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.dl-item', { y: 18, opacity: 0, duration: 0.5, ease: 'power3.out', stagger: 0.06 })
      gsap.from('.dl-flame', { scale: 0.4, rotate: -20, duration: 0.8, ease: 'elastic.out(1, 0.5)', delay: 0.2 })
    }, root)
    return () => ctx.revert()
  }, [])

  useLayoutEffect(() => {
    const onKey = (e) => {
      if (
        e.key === 'Enter' &&
        !e.defaultPrevented &&
        document.activeElement?.tagName !== 'BUTTON' &&
        !document.querySelector('[role=dialog]')
      ) {
        e.preventDefault()
        onStart(challenge)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [challenge, onStart])

  const chips = [
    { icon: Timer, label: `${challenge.duration} seconds` },
    { icon: Gauge, label: challenge.difficulty },
    challenge.punctuation && { icon: AtSign, label: 'punctuation' },
    challenge.numbers && { icon: Hash, label: 'numbers' },
  ].filter(Boolean)

  return (
    <div ref={root} className="mx-auto w-full max-w-5xl">
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card className="dl-item relative overflow-hidden p-7 sm:p-9">
          <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-main opacity-[0.08] blur-2xl" />
          <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-sub uppercase">
            <CalendarDays size={15} className="text-main" />
            {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </div>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">{challenge.title}</h1>
          <p className="mt-3 max-w-md text-sub">
            Same words for everyone today. Hit the goal to keep your streak alive — retries are unlimited.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            {chips.map(({ icon: Icon, label }) => (
              <span key={label} className="inline-flex items-center gap-1.5 rounded-lg bg-surface-2 px-3 py-1.5 text-sm font-medium text-text">
                <Icon size={14} className="text-main" /> {label}
              </span>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-6">
            <div>
              <div className="text-xs font-semibold tracking-wider text-sub uppercase">Goal</div>
              <div className="mt-1 font-mono text-2xl font-bold">
                {challenge.goalWpm} <span className="text-base text-sub">wpm</span> @ {challenge.goalAcc}
                <span className="text-base text-sub">%</span>
              </div>
            </div>
            {today?.completed && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1 text-sm font-semibold text-success">
                <CheckCircle2 size={16} /> Completed today
              </span>
            )}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button onClick={() => onStart(challenge)} className="px-6 py-3 text-base">
              <Play size={17} fill="currentColor" /> {today ? 'Try again' : 'Start challenge'}
            </Button>
            <span className="text-xs text-sub">
              or press <Kbd>enter</Kbd>
            </span>
          </div>
        </Card>

        <div className="grid gap-5">
          <Card className="dl-item flex items-center gap-5 p-6">
            <div className="dl-flame grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-main-soft">
              <Flame size={34} className={streak ? 'text-main' : 'text-faint'} fill={streak ? 'currentColor' : 'none'} />
            </div>
            <div>
              <div className="font-mono text-4xl font-extrabold tabular-nums">{streak}</div>
              <div className="text-sm text-sub">day streak · longest {longest}</div>
            </div>
          </Card>
          <Card className="dl-item grid grid-cols-3 gap-2 p-6 text-center">
            <div>
              <Trophy size={18} className="mx-auto text-main" />
              <div className="mt-2 font-mono text-2xl font-bold tabular-nums">{today ? fmt(today.bestWpm) : '–'}</div>
              <div className="text-xs text-sub">best wpm</div>
            </div>
            <div>
              <Target size={18} className="mx-auto text-main" />
              <div className="mt-2 font-mono text-2xl font-bold tabular-nums">{today ? `${fmt(today.bestAcc)}%` : '–'}</div>
              <div className="text-xs text-sub">accuracy</div>
            </div>
            <div>
              <Play size={18} className="mx-auto text-main" />
              <div className="mt-2 font-mono text-2xl font-bold tabular-nums">{today?.attempts ?? 0}</div>
              <div className="text-xs text-sub">attempts</div>
            </div>
          </Card>
        </div>
      </div>

      <Card className="dl-item mt-5 p-6">
        <h2 className="mb-4 text-sm font-semibold">Last 4 weeks</h2>
        <div className="grid grid-cols-7 gap-2 sm:grid-cols-14">
          {days.map((d) => (
            <div
              key={d.k}
              title={d.rec ? `${d.k}: best ${fmt(d.rec.bestWpm)} wpm, ${d.rec.attempts} attempt(s)` : `${d.k}: not attempted`}
              className={cx(
                'flex aspect-square flex-col items-center justify-center rounded-xl text-xs font-semibold transition-colors',
                d.rec?.completed ? 'bg-main text-on-main' : d.rec ? 'bg-main-soft text-main' : 'bg-surface-2 text-sub',
                d.isToday && 'ring-2 ring-main ring-offset-2 ring-offset-surface',
              )}
            >
              <span className="text-[10px] opacity-70">{d.weekday}</span>
              {d.day}
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap gap-4 text-xs text-sub">
          <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-main" /> goal reached</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-main-soft" /> attempted</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-3 w-3 rounded bg-surface-2" /> missed</span>
        </div>
      </Card>
    </div>
  )
}
