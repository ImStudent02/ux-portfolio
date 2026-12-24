import { useCallback, useEffect, useState } from 'react'

export type RouteName = 'home' | 'work' | 'case-study' | 'lab' | 'music' | 'about' | 'contact' | 'admin'

export interface ParsedRoute {
  name: RouteName
  projectId?: string
  raw: string
}

// Parses window.location.hash into a typed route object.
// Supports zero-config static hosting with bookmarkable URLs & browser back/forward.
export function parseHash(hash: string): ParsedRoute {
  const clean = hash.replace(/^#\/?/, '').trim()
  if (!clean) return { name: 'home', raw: '' }
  if (clean === 'admin') return { name: 'admin', raw: clean }
  if (clean === 'work') return { name: 'work', raw: clean }
  if (clean.startsWith('work/')) {
    const id = decodeURIComponent(clean.slice('work/'.length))
    return id ? { name: 'case-study', projectId: id, raw: clean } : { name: 'work', raw: 'work' }
  }
  if (clean === 'lab' || clean === 'playground') return { name: 'lab', raw: 'lab' }
  if (clean === 'music' || clean === 'sound') return { name: 'music', raw: 'music' }
  if (clean === 'about' || clean === 'skills' || clean === 'experience') return { name: 'about', raw: 'about' }
  if (clean === 'contact') return { name: 'contact', raw: 'contact' }
  return { name: 'home', raw: '' }
}

export function routeToHash(route: { name: RouteName; projectId?: string }): string {
  switch (route.name) {
    case 'home':
      return '#/'
    case 'work':
      return '#/work'
    case 'case-study':
      return `#/work/${encodeURIComponent(route.projectId ?? '')}`
    case 'lab':
      return '#/lab'
    case 'music':
      return '#/music'
    case 'about':
      return '#/about'
    case 'contact':
      return '#/contact'
    case 'admin':
      return '#/admin'
  }
}

export function useHashRoute() {
  const [route, setRoute] = useState<ParsedRoute>(() =>
    typeof window !== 'undefined' ? parseHash(window.location.hash) : { name: 'home', raw: '' },
  )

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash))
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const navigate = useCallback((next: { name: RouteName; projectId?: string }) => {
    const targetHash = routeToHash(next)
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash
    }
    setRoute(parseHash(targetHash))
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  return { route, navigate }
}
