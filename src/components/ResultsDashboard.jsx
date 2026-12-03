import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis } from 'recharts'
import {
  ArrowRight,
  Award,
  ChartColumn,
  CheckCircle2,
  Crown,
  Minus,
  Repeat,
  TrendingDown,
  TrendingUp,
  XCircle,
} from 'lucide-react'
import CountUp from './CountUp'
import PerformanceChart from './PerformanceChart'
import { Button, Card, Kbd, cx } from './ui'
import { useThemeColors } from '../hooks/useThemeColors'
import { fmt } from '../lib/format'

function Delta({ value, suffix = '' }) {
  if (value == null) return <span className="text-sub">—</span>
  const v = Math.round(value * 10) / 10
  const Icon = v > 0 ? TrendingUp : v < 0 ? TrendingDown : Minus
  return (
    <span className={cx('inline-flex items-center gap-1 font-semibold', v > 0 ? 'text-success' : v < 0 ? 'text-error' : 'text-sub')}>
      <Icon size={15} />
      {v > 0 ? '+' : ''}
      {v}
      {suffix}
    </span>
  )
}

function Stat({ label, children, hint }) {
  return (
    <div className="rv-item rounded-xl bg-surface-2/60 px-4 py-3" title={hint}>
      <div className="text-[11px] font-semibold tracking-wider text-sub uppercase">{label}</div>
      <div className="mt-1 font-mono text-xl font-bold text-text tabular-nums">{children}</div>
    </div>
  )
}

function describe(cfg) {
  if (cfg.daily) return `daily · ${cfg.duration}s · ${cfg.difficulty}`
  const parts = []
  if (cfg.mode === 'time') parts.push(`time ${cfg.duration}s`)
  else if (cfg.mode === 'words') parts.push(`${cfg.wordCount} words`)
  else parts.push('custom text')
  if (cfg.mode !== 'custom') {
    parts.push(cfg.content, cfg.difficulty)
    if (cfg.punctuation) parts.push('punctuation')
    if (cfg.numbers) parts.push('numbers')
  }
  return parts.join(' · ')
}

/** Post-test dashboard: headline numbers, chart, breakdown and comparisons. */
export default function ResultsDashboard({ view, onNext, onRepeat, onStats }) {
  const { result, comparison, config, challenge, validity } = view
  const root = useRef(null)
  const c = useThemeColors()
  const { isPb, previousBest, previous, recentAvg, recent, dailyOutcome } = comparison

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.rv-hero', { y: 24, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.08 })
      gsap.from('.rv-item', { y: 16, opacity: 0, duration: 0.45, ease: 'power2.out', stagger: 0.035, delay: 0.25 })
      gsap.from('.rv-badge', { scale: 0.6, opacity: 0, duration: 0.6, ease: 'back.out(2)', delay: 0.7 })
    }, root)
    return () => ctx.revert()
  }, [view])

  const history = [...recent].reverse().map((h, i) => ({ name: `#${i + 1}`, wpm: Math.round(h.wpm), current: false }))
  history.push({ name: 'now', wpm: Math.round(result.wpm), current: true })

  const ch = result.chars
  return (
    <div ref={root} className="mx-auto w-full max-w-5xl">
      <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
        {/* Headline */}
        <Card className="rv-hero flex flex-row gap-6 p-6 lg:flex-col lg:justify-center">
          <div>
            <div className="text-sm font-semibold tracking-wider text-sub uppercase">wpm</div>
            <CountUp value={result.wpm} className="block font-mono text-6xl font-extrabold text-main tabular-nums lg:text-7xl" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-wider text-sub uppercase">accuracy</div>
            <CountUp
              value={result.accuracy}
              suffix="%"
              delay={0.1}
              className="block font-mono text-5xl font-extrabold text-text tabular-nums lg:text-6xl"
            />
          </div>
          <div className="flex flex-col items-start gap-2">
            {!validity.valid && (
              <span className="rv-badge inline-flex items-center gap-1.5 rounded-full bg-error-soft px-3 py-1 text-xs font-bold text-error">
                <XCircle size={14} /> Invalid · not saved — {validity.reason}
              </span>
            )}
            {isPb && (
              <span className="rv-badge inline-flex items-center gap-1.5 rounded-full bg-main px-3 py-1 text-xs font-bold text-on-main">
                <Crown size={14} /> New personal best
              </span>
            )}
            {dailyOutcome && (
              <span
                className={cx(
                  'rv-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold',
                  dailyOutcome.met ? 'bg-success/15 text-success' : 'bg-error-soft text-error',
                )}
              >
                {dailyOutcome.met ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                {dailyOutcome.met ? 'Daily goal reached' : `Goal: ${challenge.goalWpm} wpm @ ${challenge.goalAcc}%`}
              </span>
            )}
          </div>
        </Card>

        {/* Chart */}
        <Card className="rv-hero p-4 sm:p-5">
          <div className="mb-1 flex items-center justify-between px-1">
            <h3 className="text-sm font-semibold text-text">Performance</h3>
            <span className="text-xs text-sub">{describe({ ...config, daily: !!challenge })}</span>
          </div>
          <PerformanceChart samples={result.samples} />
        </Card>
      </div>

      {/* Breakdown */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Stat label="raw" hint="All typed characters per minute, ignoring mistakes">
          {fmt(result.raw)}
        </Stat>
        <Stat label="consistency" hint="How steady your speed was second to second">
          {fmt(result.consistency)}%
        </Stat>
        <Stat label="time" hint="Test duration">
          {fmt(result.time, result.time < 10 ? 1 : 0)}s
        </Stat>
        <Stat label="total typed" hint="Characters in your final input, including spaces">
          {result.totalTyped}
        </Stat>
        <Stat label="correct" hint="Correct characters">
          <span className="text-success">{ch.correct}</span>
        </Stat>
        <Stat label="incorrect" hint="Incorrect / extra / missed characters">
          <span className="text-error">{ch.incorrect}</span>
          <span className="text-base text-sub">
            {' '}
            / {ch.extra} / {ch.missed}
          </span>
        </Stat>
      </div>

      {/* Comparison */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.3fr]">
        <Card className="rv-item p-5">
          <h3 className="mb-4 text-sm font-semibold text-text">Compared to</h3>
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-sub">Previous attempt {previous && <span className="text-faint">({fmt(previous.wpm)} wpm)</span>}</dt>
              <dd>
                <Delta value={previous ? result.wpm - previous.wpm : null} suffix=" wpm" />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-sub">Last {recent.length || 10} average {recentAvg != null && <span className="text-faint">({fmt(recentAvg)} wpm)</span>}</dt>
              <dd>
                <Delta value={recentAvg != null ? result.wpm - recentAvg : null} suffix=" wpm" />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-sub">
                Personal best (this setup) {previousBest && <span className="text-faint">({fmt(previousBest.wpm)} wpm)</span>}
              </dt>
              <dd>
                {previousBest ? (
                  <Delta value={result.wpm - previousBest.wpm} suffix=" wpm" />
                ) : (
                  <span className="inline-flex items-center gap-1 font-semibold text-main">
                    <Award size={15} /> first run
                  </span>
                )}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-sub">Accuracy vs previous</dt>
              <dd>
                <Delta value={previous ? result.accuracy - previous.accuracy : null} suffix="%" />
              </dd>
            </div>
          </dl>
        </Card>
        <Card className="rv-item p-5">
          <h3 className="mb-2 text-sm font-semibold text-text">Recent attempts</h3>
          <div className="h-36">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={history} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
                <XAxis dataKey="name" tick={{ fill: c.sub, fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: c.surface2, opacity: 0.5 }}
                  contentStyle={{ background: c.surface2, border: `1px solid ${c.border}`, borderRadius: 12, fontSize: 12 }}
                  labelStyle={{ color: c.text }}
                  itemStyle={{ color: c.main }}
                />
                <Bar dataKey="wpm" radius={[6, 6, 0, 0]} animationDuration={800}>
                  {history.map((h, i) => (
                    <Cell key={i} fill={h.current ? c.main : c.faint} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Actions */}
      <div className="rv-item mt-7 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={onNext}>
          Next test <ArrowRight size={16} />
        </Button>
        <Button variant="secondary" onClick={onRepeat}>
          <Repeat size={16} /> Repeat text
        </Button>
        <Button variant="ghost" onClick={onStats}>
          <ChartColumn size={16} /> All statistics
        </Button>
      </div>
      <p className="mt-4 text-center text-xs text-sub">
        <Kbd>tab</Kbd> or <Kbd>enter</Kbd> next test
      </p>
    </div>
  )
}
