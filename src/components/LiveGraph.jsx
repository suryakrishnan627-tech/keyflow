import { Area, AreaChart, ResponsiveContainer, YAxis } from 'recharts'
import { useThemeColors } from '../hooks/useThemeColors'

/** Real-time WPM sparkline, updated once per second while typing. */
export default function LiveGraph({ samples }) {
  const c = useThemeColors()
  const data = samples.length ? samples : [{ second: 0, wpm: 0, raw: 0 }]
  return (
    <div className="h-16 w-full" aria-label="Live WPM graph">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="liveFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={c.main} stopOpacity={0.35} />
              <stop offset="100%" stopColor={c.main} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis hide domain={[0, (max) => Math.max(40, Math.ceil(max / 20) * 20)]} />
          <Area type="monotone" dataKey="raw" stroke={c.raw} strokeWidth={1} fill="none" isAnimationActive={false} dot={false} />
          <Area type="monotone" dataKey="wpm" stroke={c.main} strokeWidth={2} fill="url(#liveFill)" isAnimationActive={false} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
