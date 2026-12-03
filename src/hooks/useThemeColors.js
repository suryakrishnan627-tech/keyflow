import { useEffect, useState } from 'react'
import { useSettings } from '../context/SettingsContext'

const VARS = ['main', 'text', 'sub', 'faint', 'error', 'success', 'raw', 'surface', 'surface-2', 'border', 'bg']

function read() {
  const cs = getComputedStyle(document.documentElement)
  return Object.fromEntries(VARS.map((v) => [v.replace('-2', '2'), cs.getPropertyValue(`--${v}`).trim()]))
}

/** Resolved theme colors for libraries (Recharts) that need literal color values. */
export function useThemeColors() {
  const { settings } = useSettings()
  const [colors, setColors] = useState(read)
  useEffect(() => {
    // wait a frame so the data-theme attribute has been applied
    const id = requestAnimationFrame(() => setColors(read()))
    return () => cancelAnimationFrame(id)
  }, [settings.theme])
  return colors
}
