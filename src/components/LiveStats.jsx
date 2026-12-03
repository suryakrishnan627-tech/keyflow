import { Timer, Gauge, Target, ListOrdered } from 'lucide-react'
import { liveStats } from '../lib/engine'
import { cx } from './ui'

function StatPill({ icon: Icon, label, value, accent, hidden }) {
  if (hidden) return null
  return (
    <div className="flex items-center gap-2.5 rounded-xl border border-border bg-surface px-3.5 py-2">
      <Icon size={16} className={accent ? 'text-main' : 'text-sub'} />
      <div className="leading-none">
        <div className="text-[10px] font-semibold tracking-wider text-sub uppercase">{label}</div>
        <div className={cx('mt-1 font-mono text-lg font-bold tabular-nums', accent ? 'text-main' : 'text-text')}>{value}</div>
      </div>
    </div>
  )
}

/** Timer + live WPM / accuracy cards shown above the words. */
export default function LiveStats({ state, now, config, settings }) {
  const running = state.status === 'running'
  const s = liveStats(state, now)
  const isTime = state.limit.type === 'time'
  const remaining = isTime ? Math.max(0, Math.ceil(state.limit.value - s.elapsed)) : 0
  const timeLabel = isTime
    ? running
      ? remaining
      : state.limit.value
    : `${Math.floor(s.elapsed)}s`
  const progress = isTime
    ? Math.min(1, s.elapsed / state.limit.value)
    : Math.min(1, state.wordIndex / Math.max(1, state.words.length))

  return (
    <div className="mb-6">
      <div className={cx('flex flex-wrap items-center gap-2.5 transition-opacity duration-300', !running && 'opacity-60')}>
        <StatPill icon={Timer} label={isTime ? 'Time left' : 'Elapsed'} value={timeLabel} accent />
        {!isTime && (
          <StatPill
            icon={ListOrdered}
            label="Words"
            value={`${Math.min(state.wordIndex, state.words.length)}/${state.words.length}`}
          />
        )}
        <StatPill icon={Gauge} label="WPM" value={running ? Math.round(s.wpm) : '–'} hidden={!settings.liveWpm} />
        <StatPill
          icon={Target}
          label="Accuracy"
          value={running ? `${Math.round(s.accuracy)}%` : '–'}
          hidden={!settings.liveAcc}
        />
        {config.label && (
          <span className="ml-auto hidden text-xs font-medium text-sub sm:block">{config.label}</span>
        )}
      </div>
      <div className="mt-4 h-[3px] w-full overflow-hidden rounded-full bg-surface-2">
        <div
          className="h-full rounded-full bg-main transition-[width] duration-150 ease-linear"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  )
}
