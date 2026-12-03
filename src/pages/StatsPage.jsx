import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Activity, Clock, Crown, Download, Flame, Gauge, Keyboard, Target, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import { Button, Card, Segmented, cx } from '../components/ui'
import { useData } from '../context/DataContext'
import { useThemeColors } from '../hooks/useThemeColors'
import { fmt, fmtDate, fmtDateTime, fmtDuration, todayKey } from '../lib/format'
import { computeStreak } from '../lib/daily'

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 't15', label: '15s' },
  { value: 't30', label: '30s' },
  { value: 't60', label: '60s' },
  { value: 't120', label: '120s' },
  { value: 'words', label: 'Count' },
  { value: 'custom', label: 'Custom' },
]

function matches(filter, e) {
  if (filter === 'all') return true
  if (filter === 'words') return e.mode === 'words'
  if (filter === 'custom') return e.mode === 'custom'
  return e.mode === 'time' && `t${e.duration}` === filter
}

const avg = (arr, key) => (arr.length ? arr.reduce((a, e) => a + e[key], 0) / arr.length : 0)

function Overview({ icon: Icon, label, value, sub }) {
  return (
    <Card className="st-item p-5">
      <div className="flex items-center gap-2 text-xs font-semibold tracking-wider text-sub uppercase">
        <Icon size={15} className="text-main" /> {label}
      </div>
      <div className="mt-2 font-mono text-3xl font-bold text-text tabular-nums">{value}</div>
      {sub && <div className="mt-1 text-xs text-sub">{sub}</div>}
    </Card>
  )
}

function describeEntry(e) {
  if (e.daily) return `daily ${e.duration}s`
  if (e.mode === 'time') return `${e.duration}s`
  if (e.mode === 'words') return `${e.wordCount} words`
  return 'custom'
}

function Heatmap({ history }) {
  const days = 7 * 15
  const counts = useMemo(() => {
    const m = {}
    for (const e of history) {
      const k = todayKey(new Date(e.timestamp))
      m[k] = (m[k] ?? 0) + 1
    }
    return m
  }, [history])
  const cells = []
  const end = new Date()
  const start = new Date(end)
  start.setDate(end.getDate() - (days - 1))
  start.setDate(start.getDate() - start.getDay()) // align columns to weeks (Sunday first)
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const k = todayKey(d)
    cells.push({ k, n: counts[k] ?? 0, label: fmtDate(d) })
  }
  const max = Math.max(1, ...cells.map((c) => c.n))
  return (
    <div className="overflow-x-auto pb-1">
      <div className="grid w-max grid-flow-col grid-rows-7 gap-[3px]">
        {cells.map((c) => (
          <div
            key={c.k}
            title={`${c.label}: ${c.n} test${c.n === 1 ? '' : 's'}`}
            className="h-3 w-3 rounded-[3px] sm:h-3.5 sm:w-3.5"
            style={{
              background: c.n ? `color-mix(in srgb, var(--main) ${25 + (c.n / max) * 75}%, var(--surface-2))` : 'var(--surface-2)',
            }}
          />
        ))}
      </div>
    </div>
  )
}

export default function StatsPage({ navigate }) {
  const { history, bests, meta, daily, deleteEntry } = useData()
  const c = useThemeColors()
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(0)
  const root = useRef(null)
  const PAGE = 12

  const filtered = useMemo(() => history.filter((e) => matches(filter, e)), [history, filter])
  const chrono = useMemo(() => {
    const arr = [...filtered].reverse()
    return arr.map((e, i) => {
      const win = arr.slice(Math.max(0, i - 9), i + 1)
      return { n: i + 1, wpm: Math.round(e.wpm), acc: Math.round(e.accuracy), avg10: Math.round(avg(win, 'wpm')), date: fmtDateTime(e.timestamp) }
    })
  }, [filtered])

  const distribution = useMemo(() => {
    if (!filtered.length) return []
    const buckets = {}
    for (const e of filtered) {
      const b = Math.floor(e.wpm / 10) * 10
      buckets[b] = (buckets[b] ?? 0) + 1
    }
    const keys = Object.keys(buckets).map(Number)
    const out = []
    for (let b = Math.min(...keys); b <= Math.max(...keys); b += 10) out.push({ range: `${b}-${b + 9}`, tests: buckets[b] ?? 0 })
    return out
  }, [filtered])

  const pbTable = useMemo(() => {
    const rows = []
    for (const [mode, lens] of [
      ['time', [15, 30, 60, 120]],
      ['words', [10, 25, 50, 100]],
    ]) {
      for (const len of lens) {
        const prefix = `${mode}-${len}-`
        const best = Object.entries(bests)
          .filter(([k]) => k.startsWith(prefix))
          .map(([k, v]) => ({ k, ...v }))
          .sort((a, b) => b.wpm - a.wpm)[0]
        rows.push({ mode, len, best })
      }
    }
    return rows
  }, [bests])

  const best = filtered.reduce((m, e) => (e.wpm > (m?.wpm ?? -1) ? e : m), null)
  const last10 = filtered.slice(0, 10)
  const streak = computeStreak(daily)
  const dailyDone = Object.values(daily).filter((d) => d.completed).length

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from('.st-item', { y: 18, opacity: 0, duration: 0.5, ease: 'power3.out', stagger: 0.04 })
    }, root)
    return () => ctx.revert()
  }, [])

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ history, bests, daily, meta }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `keyflow-stats-${todayKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  if (!history.length) {
    return (
      <div ref={root} className="mx-auto flex max-w-md flex-col items-center py-20 text-center">
        <div className="st-item grid h-16 w-16 place-items-center rounded-2xl bg-main-soft text-main">
          <Activity size={30} />
        </div>
        <h1 className="st-item mt-6 text-2xl font-bold">No statistics yet</h1>
        <p className="st-item mt-2 text-sub">Finish your first test and your speed, accuracy and progress will show up here.</p>
        <Button className="st-item mt-6" onClick={() => navigate('test')}>
          <Keyboard size={16} /> Take a test
        </Button>
      </div>
    )
  }

  const pageItems = filtered.slice(page * PAGE, page * PAGE + PAGE)
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const tooltipStyle = { background: c.surface2, border: `1px solid ${c.border}`, borderRadius: 12, fontSize: 12 }

  return (
    <div ref={root} className="mx-auto w-full max-w-6xl">
      <div className="st-item flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Statistics</h1>
          <p className="mt-1 text-sm text-sub">Every number here comes from tests you finished in this browser.</p>
        </div>
        <div className="flex items-center gap-2">
          <Segmented
            size="sm"
            options={FILTERS}
            value={filter}
            onChange={(v) => {
              setFilter(v)
              setPage(0)
            }}
          />
          <Button variant="secondary" className="px-3 py-2" onClick={exportData} title="Download your data as JSON">
            <Download size={15} />
          </Button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Overview
          icon={Keyboard}
          label="Tests"
          value={filtered.length}
          sub={filter === 'all' ? `${meta.testsStarted} started · ${meta.testsStarted ? Math.round((meta.testsCompleted / meta.testsStarted) * 100) : 0}% finished` : 'matching filter'}
        />
        <Overview icon={Clock} label="Time typing" value={fmtDuration(filtered.reduce((a, e) => a + e.time, 0))} sub={`${filtered.reduce((a, e) => a + e.totalTyped, 0).toLocaleString()} characters`} />
        <Overview icon={Gauge} label="Average wpm" value={fmt(avg(filtered, 'wpm'))} sub={`last 10: ${fmt(avg(last10, 'wpm'))}`} />
        <Overview icon={Crown} label="Highest wpm" value={fmt(best?.wpm)} sub={best ? `${describeEntry(best)} · ${fmtDate(best.timestamp)}` : ''} />
        <Overview icon={Target} label="Avg accuracy" value={`${fmt(avg(filtered, 'accuracy'))}%`} sub={`last 10: ${fmt(avg(last10, 'accuracy'))}%`} />
        <Overview icon={Activity} label="Consistency" value={`${fmt(avg(filtered, 'consistency'))}%`} sub="average across tests" />
        <Overview icon={Flame} label="Daily streak" value={streak} sub={`${dailyDone} challenge${dailyDone === 1 ? '' : 's'} completed`} />
        <Overview icon={Gauge} label="Avg raw" value={fmt(avg(filtered, 'raw'))} sub="before mistakes" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="st-item p-5">
          <h2 className="mb-2 text-sm font-semibold">WPM progression</h2>
          {chrono.length < 2 ? (
            <p className="py-16 text-center text-sm text-sub">Finish one more test to see a trend.</p>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chrono} margin={{ top: 8, right: 0, bottom: 0, left: -16 }}>
                  <defs>
                    <linearGradient id="progFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={c.main} stopOpacity={0.25} />
                      <stop offset="100%" stopColor={c.main} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={c.border} strokeDasharray="3 6" vertical={false} />
                  <XAxis dataKey="n" tick={{ fill: c.sub, fontSize: 11 }} tickLine={false} axisLine={{ stroke: c.border }} />
                  <YAxis yAxisId="w" tick={{ fill: c.sub, fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis yAxisId="a" orientation="right" domain={[0, 100]} hide />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(n) => chrono[n - 1]?.date ?? n} labelStyle={{ color: c.text }} />
                  <Legend verticalAlign="top" align="right" height={26} iconSize={10} wrapperStyle={{ fontSize: 12 }} />
                  <Area yAxisId="w" type="monotone" dataKey="wpm" name="wpm" stroke={c.main} strokeWidth={2} fill="url(#progFill)" dot={chrono.length < 40 ? { r: 2.5, fill: c.main } : false} />
                  <Line yAxisId="w" type="monotone" dataKey="avg10" name="avg of 10" stroke={c.text} strokeWidth={1.5} dot={false} />
                  <Line yAxisId="a" type="monotone" dataKey="acc" name="accuracy %" stroke={c.success} strokeWidth={1.2} strokeDasharray="4 4" dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
        <Card className="st-item p-5">
          <h2 className="mb-2 text-sm font-semibold">Speed distribution</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distribution} margin={{ top: 8, right: 0, bottom: 0, left: -24 }}>
                <CartesianGrid stroke={c.border} strokeDasharray="3 6" vertical={false} />
                <XAxis dataKey="range" tick={{ fill: c.sub, fontSize: 10 }} tickLine={false} axisLine={{ stroke: c.border }} />
                <YAxis allowDecimals={false} tick={{ fill: c.sub, fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: c.surface2, opacity: 0.5 }} labelStyle={{ color: c.text }} itemStyle={{ color: c.main }} />
                <Bar dataKey="tests" fill={c.main} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Card className="st-item p-5">
          <h2 className="mb-4 text-sm font-semibold">Personal bests</h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {pbTable.map(({ mode, len, best: b }) => (
              <div key={`${mode}${len}`} className="rounded-xl bg-surface-2/60 p-3">
                <div className="text-[11px] font-semibold tracking-wider text-sub uppercase">
                  {mode === 'time' ? `${len} sec` : `${len} words`}
                </div>
                <div className={cx('mt-1 font-mono text-2xl font-bold tabular-nums', b ? 'text-main' : 'text-faint')}>
                  {b ? Math.round(b.wpm) : '–'}
                </div>
                <div className="text-[11px] text-sub">{b ? `${Math.round(b.accuracy)}% · ${b.cfg?.difficulty ?? ''}` : 'no result'}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="st-item p-5">
          <h2 className="mb-4 text-sm font-semibold">Activity · last 15 weeks</h2>
          <Heatmap history={history} />
          <p className="mt-3 text-xs text-sub">Each square is a day; brighter means more tests.</p>
        </Card>
      </div>

      <Card className="st-item mt-5 overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <h2 className="text-sm font-semibold">History</h2>
          <span className="text-xs text-sub">{filtered.length} results</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-y border-border text-left text-[11px] tracking-wider text-sub uppercase">
                <th className="px-5 py-2.5 font-semibold">wpm</th>
                <th className="px-3 py-2.5 font-semibold">raw</th>
                <th className="px-3 py-2.5 font-semibold">accuracy</th>
                <th className="px-3 py-2.5 font-semibold">consistency</th>
                <th className="px-3 py-2.5 font-semibold">chars</th>
                <th className="px-3 py-2.5 font-semibold">test</th>
                <th className="px-3 py-2.5 font-semibold">date</th>
                <th className="px-3 py-2.5" />
              </tr>
            </thead>
            <tbody className="font-mono tabular-nums">
              {pageItems.map((e) => (
                <tr key={e.id} className="group border-b border-border/60 transition-colors last:border-0 hover:bg-surface-2/50">
                  <td className="px-5 py-2.5 font-bold text-text">
                    <span className="inline-flex items-center gap-1.5">
                      {fmt(e.wpm)}
                      {e.isPb && <Crown size={13} className="text-main" aria-label="personal best at the time" />}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-sub">{fmt(e.raw)}</td>
                  <td className="px-3 py-2.5">{fmt(e.accuracy)}%</td>
                  <td className="px-3 py-2.5 text-sub">{fmt(e.consistency)}%</td>
                  <td className="px-3 py-2.5 text-sub">
                    <span className="text-success">{e.chars.correct}</span>/<span className="text-error">{e.chars.incorrect}</span>/{e.chars.extra}/{e.chars.missed}
                  </td>
                  <td className="px-3 py-2.5 font-sans text-xs text-sub">
                    {describeEntry(e)}
                    {e.mode !== 'custom' && ` · ${e.difficulty}`}
                    {e.punctuation && ' · @'}
                    {e.numbers && ' · #'}
                  </td>
                  <td className="px-3 py-2.5 font-sans text-xs text-sub">{fmtDateTime(e.timestamp)}</td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => deleteEntry(e.id)}
                      aria-label="Delete result"
                      className="focus-ring rounded-lg p-1.5 text-sub opacity-60 transition hover:bg-error-soft hover:text-error group-hover:opacity-100"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3 text-xs text-sub">
            <span>
              Page {page + 1} of {pages}
            </span>
            <button type="button" className="focus-ring rounded-lg p-1.5 hover:bg-surface-2 disabled:opacity-30" disabled={page === 0} onClick={() => setPage((p) => p - 1)} aria-label="Previous page">
              <ChevronLeft size={16} />
            </button>
            <button type="button" className="focus-ring rounded-lg p-1.5 hover:bg-surface-2 disabled:opacity-30" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)} aria-label="Next page">
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </Card>
    </div>
  )
}
