import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { DEFAULT_PORTFOLIO } from '@/data/defaultPortfolio'
import { getThemeMeta } from '@/data/themes'
import { deleteAudioBlob } from '@/lib/audioDb'
import type {
  ExperienceItem,
  MotionSettings,
  MusicTrack,
  PlaygroundItem,
  PortfolioData,
  ProfileData,
  ProjectItem,
  SectionConfig,
  SectionId,
  SkillItem,
} from '@/types/portfolio'

const STORAGE_KEY = 'ux_portfolio_data_v1'
const VOTED_TRACKS_KEY = 'ux_portfolio_music_voted_v1'
const MAX_HISTORY = 15

// Load the list of track IDs this browser has already upvoted (prevents duplicate votes)
function loadVotedTrackIds(): string[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(VOTED_TRACKS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

// Safely load saved portfolio from localStorage, falling back to default data
function loadInitialData(): PortfolioData {
  if (typeof window === 'undefined') return DEFAULT_PORTFOLIO
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_PORTFOLIO
    const parsed = JSON.parse(raw) as Partial<PortfolioData>
    if (!parsed || typeof parsed !== 'object' || !parsed.profile || !Array.isArray(parsed.projects)) {
      return DEFAULT_PORTFOLIO
    }
    // Merge with defaults and backfill starter artwork paths so existing localStorage sessions get visuals immediately
    const defaultProjectsById = new Map(DEFAULT_PORTFOLIO.projects.map((p) => [p.id, p]))
    const hydratedProjects = parsed.projects.map((p) => {
      const match = defaultProjectsById.get(p.id)
      return match && !p.coverImage ? { ...p, coverImage: match.coverImage } : p
    })
    // Ensure newly introduced sections (e.g. My Music) appear for existing localStorage users
    const baseSections: SectionConfig[] = parsed.sections?.length ? [...parsed.sections] : [...DEFAULT_PORTFOLIO.sections]
    if (!baseSections.some((s) => s.id === 'music')) {
      const insertAt = Math.min(3, baseSections.length)
      baseSections.splice(insertAt, 0, { id: 'music', label: 'My Music', visible: true })
    }
    return {
      ...DEFAULT_PORTFOLIO,
      ...parsed,
      profile: {
        ...DEFAULT_PORTFOLIO.profile,
        ...parsed.profile,
        creatorImage: parsed.profile.creatorImage ?? DEFAULT_PORTFOLIO.profile.creatorImage,
      },
      motion: { ...DEFAULT_PORTFOLIO.motion, ...parsed.motion },
      sections: baseSections,
      projects: hydratedProjects,
      playground: parsed.playground ?? DEFAULT_PORTFOLIO.playground,
      skills: parsed.skills ?? DEFAULT_PORTFOLIO.skills,
      experience: parsed.experience ?? DEFAULT_PORTFOLIO.experience,
      music: Array.isArray(parsed.music) && parsed.music.length > 0 ? parsed.music : DEFAULT_PORTFOLIO.music,
    }
  } catch {
    return DEFAULT_PORTFOLIO
  }
}

// Helper to move an item up or down (accessible single-pointer reorder alternative to drag)
function moveItem<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const nextIndex = index + delta
  if (nextIndex < 0 || nextIndex >= list.length) return list
  const copy = [...list]
  const [item] = copy.splice(index, 1)
  copy.splice(nextIndex, 0, item)
  return copy
}

export interface PortfolioContextValue {
  data: PortfolioData
  canUndo: boolean
  updateProfile: (patch: Partial<ProfileData>) => void
  updateMotion: (patch: Partial<MotionSettings>) => void
  upsertProject: (project: ProjectItem) => void
  deleteProject: (id: string) => void
  duplicateProject: (id: string) => void
  moveProject: (id: string, delta: -1 | 1) => void
  upsertPlayground: (item: PlaygroundItem) => void
  deletePlayground: (id: string) => void
  upsertSkill: (item: SkillItem) => void
  deleteSkill: (id: string) => void
  upsertExperience: (item: ExperienceItem) => void
  deleteExperience: (id: string) => void
  moveExperience: (id: string, delta: -1 | 1) => void
  upsertMusicTrack: (track: MusicTrack) => void
  deleteMusicTrack: (id: string) => void
  moveMusicTrack: (id: string, delta: -1 | 1) => void
  votedTrackIds: string[]
  upvoteMusicTrack: (id: string) => boolean
  toggleSection: (id: SectionId) => void
  moveSection: (id: SectionId, delta: -1 | 1) => void
  importJson: (jsonText: string) => { ok: boolean; error?: string }
  exportJson: () => string
  undo: () => void
  resetDefaults: () => void
}

const PortfolioContext = createContext<PortfolioContextValue | null>(null)

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PortfolioData>(loadInitialData)
  const [history, setHistory] = useState<PortfolioData[]>([])
  const [votedTrackIds, setVotedTrackIds] = useState<string[]>(loadVotedTrackIds)

  // Persist browser upvote history separately (no downvotes, one upvote per track per browser)
  useEffect(() => {
    try {
      window.localStorage.setItem(VOTED_TRACKS_KEY, JSON.stringify(votedTrackIds))
    } catch {
      // Ignore storage errors gracefully
    }
  }, [votedTrackIds])

  // Persist every change to localStorage so edits survive refreshes
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [data])

  // Sync active theme attribute + browser theme-color meta with the store
  useEffect(() => {
    const theme = getThemeMeta(data.motion.theme)
    document.documentElement.setAttribute('data-theme', theme.id)
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme.bg)
  }, [data.motion.theme])

  // Central updater that saves a snapshot for Undo and bumps updatedAt
  const commit = useCallback((updater: (prev: PortfolioData) => PortfolioData) => {
    setData((prev) => {
      const next = updater(prev)
      if (next === prev) return prev
      setHistory((h) => [...h.slice(-(MAX_HISTORY - 1)), prev])
      return { ...next, updatedAt: new Date().toISOString() }
    })
  }, [])

  const updateProfile = useCallback(
    (patch: Partial<ProfileData>) => {
      commit((prev) => ({ ...prev, profile: { ...prev.profile, ...patch } }))
    },
    [commit],
  )

  const updateMotion = useCallback(
    (patch: Partial<MotionSettings>) => {
      commit((prev) => ({ ...prev, motion: { ...prev.motion, ...patch } }))
    },
    [commit],
  )

  const upsertProject = useCallback(
    (project: ProjectItem) => {
      commit((prev) => {
        const exists = prev.projects.some((p) => p.id === project.id)
        const projects = exists
          ? prev.projects.map((p) => (p.id === project.id ? project : p))
          : [project, ...prev.projects]
        return { ...prev, projects }
      })
    },
    [commit],
  )

  const deleteProject = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, projects: prev.projects.filter((p) => p.id !== id) }))
    },
    [commit],
  )

  const duplicateProject = useCallback(
    (id: string) => {
      commit((prev) => {
        const src = prev.projects.find((p) => p.id === id)
        if (!src) return prev
        const copy: ProjectItem = {
          ...src,
          id: `proj-${Date.now()}`,
          title: `${src.title} (Copy)`,
          featured: false,
        }
        return { ...prev, projects: [copy, ...prev.projects] }
      })
    },
    [commit],
  )

  const moveProject = useCallback(
    (id: string, delta: -1 | 1) => {
      commit((prev) => {
        const idx = prev.projects.findIndex((p) => p.id === id)
        if (idx === -1) return prev
        return { ...prev, projects: moveItem(prev.projects, idx, delta) }
      })
    },
    [commit],
  )

  const upsertPlayground = useCallback(
    (item: PlaygroundItem) => {
      commit((prev) => {
        const exists = prev.playground.some((p) => p.id === item.id)
        const playground = exists
          ? prev.playground.map((p) => (p.id === item.id ? item : p))
          : [...prev.playground, item]
        return { ...prev, playground }
      })
    },
    [commit],
  )

  const deletePlayground = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, playground: prev.playground.filter((p) => p.id !== id) }))
    },
    [commit],
  )

  const upsertSkill = useCallback(
    (item: SkillItem) => {
      commit((prev) => {
        const exists = prev.skills.some((s) => s.id === item.id)
        const skills = exists
          ? prev.skills.map((s) => (s.id === item.id ? item : s))
          : [...prev.skills, item]
        return { ...prev, skills }
      })
    },
    [commit],
  )

  const deleteSkill = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, skills: prev.skills.filter((s) => s.id !== id) }))
    },
    [commit],
  )

  const upsertExperience = useCallback(
    (item: ExperienceItem) => {
      commit((prev) => {
        const exists = prev.experience.some((e) => e.id === item.id)
        const experience = exists
          ? prev.experience.map((e) => (e.id === item.id ? item : e))
          : [item, ...prev.experience]
        return { ...prev, experience }
      })
    },
    [commit],
  )

  const deleteExperience = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, experience: prev.experience.filter((e) => e.id !== id) }))
    },
    [commit],
  )

  const moveExperience = useCallback(
    (id: string, delta: -1 | 1) => {
      commit((prev) => {
        const idx = prev.experience.findIndex((e) => e.id === id)
        if (idx === -1) return prev
        return { ...prev, experience: moveItem(prev.experience, idx, delta) }
      })
    },
    [commit],
  )

  const upsertMusicTrack = useCallback(
    (track: MusicTrack) => {
      commit((prev) => {
        const exists = prev.music.some((t) => t.id === track.id)
        const music = exists ? prev.music.map((t) => (t.id === track.id ? track : t)) : [track, ...prev.music]
        return { ...prev, music }
      })
    },
    [commit],
  )

  const deleteMusicTrack = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, music: prev.music.filter((t) => t.id !== id) }))
      void deleteAudioBlob(id)
    },
    [commit],
  )

  const moveMusicTrack = useCallback(
    (id: string, delta: -1 | 1) => {
      commit((prev) => {
        const idx = prev.music.findIndex((t) => t.id === id)
        if (idx === -1) return prev
        return { ...prev, music: moveItem(prev.music, idx, delta) }
      })
    },
    [commit],
  )

  // Upvote-only action: increments track votes once per browser (never decrements/downvotes)
  const upvoteMusicTrack = useCallback(
    (id: string): boolean => {
      if (votedTrackIds.includes(id)) return false
      setVotedTrackIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
      commit((prev) => ({
        ...prev,
        music: prev.music.map((t) => (t.id === id ? { ...t, votes: (t.votes ?? 0) + 1 } : t)),
      }))
      return true
    },
    [commit, votedTrackIds],
  )

  const toggleSection = useCallback(
    (id: SectionId) => {
      commit((prev) => ({
        ...prev,
        sections: prev.sections.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)),
      }))
    },
    [commit],
  )

  const moveSection = useCallback(
    (id: SectionId, delta: -1 | 1) => {
      commit((prev) => {
        const idx = prev.sections.findIndex((s) => s.id === id)
        if (idx === -1) return prev
        return { ...prev, sections: moveItem(prev.sections, idx, delta) }
      })
    },
    [commit],
  )

  const importJson = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<PortfolioData>
        if (!parsed || typeof parsed !== 'object' || !parsed.profile || !Array.isArray(parsed.projects)) {
          return { ok: false, error: 'JSON must include a valid "profile" object and "projects" array.' }
        }
        const safeProjects = parsed.projects
        const safeProfile = parsed.profile
        commit(() => ({
          ...DEFAULT_PORTFOLIO,
          ...parsed,
          profile: { ...DEFAULT_PORTFOLIO.profile, ...safeProfile },
          motion: { ...DEFAULT_PORTFOLIO.motion, ...parsed.motion },
          sections: parsed.sections?.length ? parsed.sections : DEFAULT_PORTFOLIO.sections,
          projects: safeProjects,
          playground: parsed.playground ?? DEFAULT_PORTFOLIO.playground,
          skills: parsed.skills ?? DEFAULT_PORTFOLIO.skills,
          experience: parsed.experience ?? DEFAULT_PORTFOLIO.experience,
          music: Array.isArray(parsed.music) ? parsed.music : DEFAULT_PORTFOLIO.music,
        }))
        return { ok: true }
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : 'Invalid JSON format.' }
      }
    },
    [commit],
  )

  const exportJson = useCallback(() => JSON.stringify(data, null, 2), [data])

  const undo = useCallback(() => {
    setHistory((h) => {
      if (!h.length) return h
      const previous = h[h.length - 1]
      setData(previous)
      return h.slice(0, -1)
    })
  }, [])

  const resetDefaults = useCallback(() => {
    commit(() => ({ ...DEFAULT_PORTFOLIO, updatedAt: new Date().toISOString() }))
  }, [commit])

  const value = useMemo<PortfolioContextValue>(
    () => ({
      data,
      canUndo: history.length > 0,
      updateProfile,
      updateMotion,
      upsertProject,
      deleteProject,
      duplicateProject,
      moveProject,
      upsertPlayground,
      deletePlayground,
      upsertSkill,
      deleteSkill,
      upsertExperience,
      deleteExperience,
      moveExperience,
      upsertMusicTrack,
      deleteMusicTrack,
      moveMusicTrack,
      votedTrackIds,
      upvoteMusicTrack,
      toggleSection,
      moveSection,
      importJson,
      exportJson,
      undo,
      resetDefaults,
    }),
    [
      data,
      history.length,
      updateProfile,
      updateMotion,
      upsertProject,
      deleteProject,
      duplicateProject,
      moveProject,
      upsertPlayground,
      deletePlayground,
      upsertSkill,
      deleteSkill,
      upsertExperience,
      deleteExperience,
      moveExperience,
      upsertMusicTrack,
      deleteMusicTrack,
      moveMusicTrack,
      votedTrackIds,
      upvoteMusicTrack,
      toggleSection,
      moveSection,
      importJson,
      exportJson,
      undo,
      resetDefaults,
    ],
  )

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>
}

export function usePortfolio(): PortfolioContextValue {
  const ctx = useContext(PortfolioContext)
  if (!ctx) throw new Error('usePortfolio must be used inside <PortfolioProvider>')
  return ctx
}
