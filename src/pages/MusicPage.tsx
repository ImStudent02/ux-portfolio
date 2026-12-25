import { ArrowLeft, Disc3, Settings2 } from 'lucide-react'
import { MyMusicSection } from '@/components/portfolio/MyMusicSection'
import { usePortfolio } from '@/store/portfolioStore'

interface MusicPageProps {
  onBackHome: (origin?: { x: number; y: number }) => void
  onOpenAdmin: (origin?: { x: number; y: number }) => void
}

// Dedicated #/music Sound Room page entered via the exclusive vinyl-soundwave transition.
// Hosts the redesigned spatial MyMusicSection listening room and respects section visibility settings.
export function MusicPage({ onBackHome, onOpenAdmin }: MusicPageProps) {
  const { data } = usePortfolio()
  const isVisible = data.sections.find((s) => s.id === 'music')?.visible !== false
  const totalVotes = data.music.reduce((sum, t) => sum + (t.votes ?? 0), 0)

  return (
    <div className="relative min-h-[82vh] pt-20 sm:pt-24">
      {/* Top sound-room utility strip */}
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 pt-3 sm:px-8">
        <button
          type="button"
          onClick={(e) => onBackHome({ x: e.clientX, y: e.clientY })}
          className="press-feedback inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-border bg-secondary/70 px-3.5 text-xs font-medium text-foreground transition-colors hover:border-[var(--brand)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back Home</span>
        </button>

        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-background/65 px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground tabular-nums">
          <Disc3 className="h-3.5 w-3.5 vinyl-spin" style={{ color: '#ec4899' }} aria-hidden="true" />
          <span>
            Sound Room · {data.music.length} Track{data.music.length === 1 ? '' : 's'}
            {totalVotes > 0 ? ` · ${totalVotes} Vote${totalVotes === 1 ? '' : 's'}` : ''}
          </span>
        </span>
      </div>

      {isVisible ? (
        <MyMusicSection headingTag="h1" onOpenAdmin={() => onOpenAdmin()} />
      ) : (
        <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-8">
          <div className="glass-surface card-luxury space-y-4 rounded-3xl p-8">
            <h1 className="font-heading text-2xl font-bold text-foreground">My Music is currently hidden</h1>
            <p className="text-sm text-muted-foreground">
              You turned off the <strong>My Music</strong> section in Admin Studio → Sections. Re-enable it anytime to show your playlist here.
            </p>
            <button
              type="button"
              onClick={(e) => onOpenAdmin({ x: e.clientX, y: e.clientY })}
              className="press-feedback inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full bg-primary px-5 text-xs font-semibold text-primary-foreground"
            >
              <Settings2 className="h-4 w-4" aria-hidden="true" />
              <span>Open Admin Studio</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
