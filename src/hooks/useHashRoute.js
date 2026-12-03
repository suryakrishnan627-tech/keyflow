import { useCallback, useEffect, useState } from 'react'

const ROUTES = ['test', 'stats', 'daily']

function parse() {
  const r = window.location.hash.replace(/^#\/?/, '')
  return ROUTES.includes(r) ? r : 'test'
}

export function useHashRoute() {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const on = () => setRoute(parse())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const navigate = useCallback((r) => {
    window.location.hash = r === 'test' ? '/' : `/${r}`
  }, [])
  return [route, navigate]
}
