import type { MusicSourceType } from '@/types/portfolio'

// Parsed embed info returned for YouTube, Google Drive, or direct audio links
export interface ResolvedMusicEmbed {
  kind: Exclude<MusicSourceType, 'upload'>
  embedUrl: string | null
  openUrl: string
  thumbnailUrl?: string
  label: string
  hint?: string
}

// Extract YouTube video ID or playlist ID from standard, short, music, or shorts URLs
export function parseYouTubeEmbed(rawUrl: string): { embedUrl: string; thumbnailUrl?: string; label: string } | null {
  try {
    const url = new URL(rawUrl.trim())
    const host = url.hostname.replace(/^www\.|^m\./, '').toLowerCase()
    const isYoutube = host === 'youtube.com' || host === 'music.youtube.com' || host === 'youtu.be' || host === 'youtube-nocookie.com'
    if (!isYoutube) return null

    let videoId: string | null = null
    const listId = url.searchParams.get('list')

    if (host === 'youtu.be') {
      videoId = url.pathname.split('/').filter(Boolean)[0] ?? null
    } else if (url.pathname.startsWith('/embed/')) {
      videoId = url.pathname.split('/embed/')[1]?.split('/')[0] ?? null
    } else if (url.pathname.startsWith('/shorts/')) {
      videoId = url.pathname.split('/shorts/')[1]?.split('/')[0] ?? null
    } else {
      videoId = url.searchParams.get('v')
    }

    if (videoId && /^[\w-]{6,20}$/.test(videoId)) {
      const listQuery = listId && /^[\w-]+$/.test(listId) ? `&list=${encodeURIComponent(listId)}` : ''
      return {
        embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?rel=0&modestbranding=1${listQuery}`,
        thumbnailUrl: `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`,
        label: 'YouTube Track',
      }
    }

    if (listId && /^[\w-]+$/.test(listId)) {
      return {
        embedUrl: `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(listId)}`,
        label: 'YouTube Playlist',
      }
    }
    return null
  } catch {
    return null
  }
}

// Extract Google Drive file ID from /file/d/<ID>, open?id=<ID>, or uc?id=<ID> URLs
export function parseDriveEmbed(rawUrl: string): { embedUrl: string; label: string } | null {
  try {
    const url = new URL(rawUrl.trim())
    const host = url.hostname.toLowerCase()
    if (!host.includes('drive.google.com') && !host.includes('docs.google.com')) return null

    const pathMatch = url.pathname.match(/\/file\/d\/([\w-]{10,})/)
    const fileId = pathMatch?.[1] ?? url.searchParams.get('id')
    if (!fileId || !/^[\w-]{10,}$/.test(fileId)) return null

    return {
      embedUrl: `https://drive.google.com/file/d/${encodeURIComponent(fileId)}/preview`,
      label: 'Google Drive Audio',
    }
  } catch {
    return null
  }
}

// Auto-detect source type from any pasted URL
export function detectMusicSource(rawUrl: string): Exclude<MusicSourceType, 'upload'> {
  if (parseYouTubeEmbed(rawUrl)) return 'youtube'
  if (parseDriveEmbed(rawUrl)) return 'drive'
  return 'url'
}

// Resolve a track URL into embed metadata used by both the public player and Admin preview
export function resolveMusicEmbed(rawUrl: string, preferred?: MusicSourceType): ResolvedMusicEmbed {
  const clean = rawUrl.trim()
  const yt = parseYouTubeEmbed(clean)
  if (yt && (preferred === 'youtube' || !preferred || preferred === 'url')) {
    return { kind: 'youtube', embedUrl: yt.embedUrl, openUrl: clean, thumbnailUrl: yt.thumbnailUrl, label: yt.label }
  }

  const drive = parseDriveEmbed(clean)
  if (drive && (preferred === 'drive' || !preferred || preferred === 'url')) {
    return {
      kind: 'drive',
      embedUrl: drive.embedUrl,
      openUrl: clean,
      label: drive.label,
      hint: 'Set Google Drive file access to "Anyone with the link" so visitors can play it.',
    }
  }

  if (preferred === 'youtube') {
    return { kind: 'youtube', embedUrl: null, openUrl: clean, label: 'Invalid YouTube link' }
  }
  if (preferred === 'drive') {
    return { kind: 'drive', embedUrl: null, openUrl: clean, label: 'Invalid Google Drive link' }
  }

  return { kind: 'url', embedUrl: clean || null, openUrl: clean, label: 'Direct Audio URL' }
}

// Format byte size into readable text (e.g. "3.4 MB")
export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

// Format playback time in m:ss
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${String(secs).padStart(2, '0')}`
}
