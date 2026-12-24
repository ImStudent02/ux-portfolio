// Fast, crisp architectural SVG backdrop sitting behind every page.
// Zero wavy squiggles and zero expensive CSS blur passes — just razor-sharp
// radial light fields, isometric grid ticks, concentric radar arcs, and hairline rails.
export function VectorBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Pure radial-gradient color orbs — zero blur pass, smooth 60fps on every GPU */}
      <div
        className="animate-drift-a absolute -top-40 -left-32 h-[54vw] max-h-[680px] w-[54vw] max-w-[680px] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--brand) 36%, transparent) 0%, color-mix(in srgb, var(--brand) 12%, transparent) 44%, transparent 72%)',
        }}
      />
      <div
        className="animate-drift-b absolute top-[24%] -right-40 h-[50vw] max-h-[640px] w-[50vw] max-w-[640px] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--brand-2) 32%, transparent) 0%, color-mix(in srgb, var(--brand-2) 10%, transparent) 46%, transparent 72%)',
        }}
      />
      <div
        className="absolute -bottom-44 left-[20%] h-[46vw] max-h-[580px] w-[46vw] max-w-[580px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--brand) 20%, transparent) 0%, transparent 70%)',
        }}
      />

      {/* Crisp engineered architectural SVG geometry */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full opacity-55"
      >
        <defs>
          <linearGradient id="vb-stroke-a" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.6" />
            <stop offset="55%" stopColor="var(--brand-2)" stopOpacity="0.38" />
            <stop offset="100%" stopColor="var(--brand)" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="vb-stroke-b" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--brand-2)" stopOpacity="0.52" />
            <stop offset="100%" stopColor="var(--brand)" stopOpacity="0.08" />
          </linearGradient>
          <pattern id="vb-dots" width="44" height="44" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.15" fill="var(--foreground)" fillOpacity="0.11" />
          </pattern>
        </defs>

        <rect width="1440" height="900" fill="url(#vb-dots)" />

        {/* Architectural precision horizon & diagonal trace rails */}
        <g stroke="url(#vb-stroke-a)" fill="none">
          <line x1="0" y1="220" x2="1440" y2="220" strokeWidth="0.9" strokeOpacity="0.38" strokeDasharray="10 14" />
          <line x1="0" y1="680" x2="1440" y2="680" strokeWidth="0.9" strokeOpacity="0.38" strokeDasharray="10 14" />
          <line x1="260" y1="0" x2="260" y2="900" strokeWidth="0.8" strokeOpacity="0.22" />
          <line x1="1180" y1="0" x2="1180" y2="900" strokeWidth="0.8" strokeOpacity="0.22" />
          <line x1="0" y1="900" x2="540" y2="0" strokeWidth="1.1" strokeOpacity="0.28" />
          <line x1="900" y1="900" x2="1440" y2="0" strokeWidth="1.1" strokeOpacity="0.28" />
        </g>

        {/* Precision radar / blueprint concentric rings */}
        <g fill="none" stroke="url(#vb-stroke-a)" strokeOpacity="0.48">
          <circle cx="1180" cy="220" r="185" strokeWidth="1.3" />
          <circle cx="1180" cy="220" r="255" strokeWidth="0.9" strokeDasharray="8 12" />
          <circle cx="260" cy="680" r="165" strokeWidth="1.3" />
          <circle cx="260" cy="680" r="235" strokeWidth="0.9" strokeDasharray="6 12" />
        </g>

        {/* Sharp faceted geometric planes for visible water-glass refraction */}
        <polygon
          points="1020,-20 1290,130 1160,360 890,210"
          fill="var(--brand)"
          fillOpacity="0.08"
          stroke="url(#vb-stroke-a)"
          strokeWidth="1.1"
        />
        <polygon
          points="80,490 350,410 420,660 150,740"
          fill="var(--brand-2)"
          fillOpacity="0.07"
          stroke="url(#vb-stroke-b)"
          strokeWidth="1.1"
        />
        {/* Crisp coordinate cross marks */}
        <g stroke="var(--brand)" strokeOpacity="0.45" strokeWidth="1.4">
          <path d="M250 220 H270 M260 210 V230" />
          <path d="M1170 680 H1190 M1180 670 V690" />
          <path d="M710 450 H730 M720 440 V460" />
        </g>
      </svg>
    </div>
  )
}
