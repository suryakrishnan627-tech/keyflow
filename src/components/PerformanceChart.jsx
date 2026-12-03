import { CartesianGrid, ComposedChart, Line, ResponsiveContainer, Scatter, Tooltip, XAxis, YAxis, Legend } from 'recharts'
import { useThemeColors } from '../hooks/useThemeColors'

function ChartTooltip({ active, payload, label, colors }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="rounded-xl border border-border bg-surface-2 px-3 py-2 text-xs shadow-lg">
      <div className="mb-1 font-semibold text-text">{label}s</div>
      <div style={{ color: colors.main }}>wpm: {p.wpm}</div>
      <div style={{ color: colors.raw }}>raw: {p.raw}</div>
      {p.errors > 0 && <div style={{ color: colors.error }}>errors: {p.errors}</div>}
    </div>
  )
}

/** WPM / raw progression with per-second error markers. */
export default function PerformanceChart({ samples, height = 240 }) {
  const c = useThemeColors()
  const data = samples.map((s) => ({ ...s, err: s.errors > 0 ? s.errors : null }))
  const maxErr = Math.max(1, ...samples.map((s) => s.errors))
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 4, bottom: 0, left: -12 }}>
          <CartesianGrid stroke={c.border} strokeDasharray="3 6" vertical={false} />
          <XAxis
            dataKey="second"
            type="number"
            domain={['dataMin', 'dataMax']}
            tick={{ fill: c.sub, fontSize: 11 }}
            tickLine={false}
            axisLine={{ stroke: c.border }}
            allowDecimals={false}
            tickFormatter={(v) => Math.round(v)}
          />
          <YAxis
            yAxisId="wpm"
            tick={{ fill: c.sub, fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            domain={[0, (max) => Math.max(20, Math.ceil(max / 20) * 20)]}
          />
          <YAxis yAxisId="err" orientation="right" hide domain={[0, maxErr * 1.5]} />
          <Tooltip content={<ChartTooltip colors={c} />} cursor={{ stroke: c.faint }} />
          <Legend
            verticalAlign="top"
            align="right"
            height={28}
            iconSize={10}
            wrapperStyle={{ fontSize: 12, color: c.sub }}
          />
          <Line
            yAxisId="wpm"
            name="raw"
            type="monotone"
            dataKey="raw"
            stroke={c.raw}
            strokeWidth={1.5}
            strokeDasharray="4 4"
            dot={false}
            animationDuration={900}
          />
          <Line
            yAxisId="wpm"
            name="wpm"
            type="monotone"
            dataKey="wpm"
            stroke={c.main}
            strokeWidth={3}
            dot={false}
            activeDot={{ r: 5, fill: c.main, stroke: c.surface, strokeWidth: 2 }}
            animationDuration={1100}
          />
          <Scatter yAxisId="err" name="errors" dataKey="err" fill={c.error} shape="cross" />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
