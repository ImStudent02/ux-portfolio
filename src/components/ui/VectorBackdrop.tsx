// Fast, theme-reactive SVG vector backdrop sitting behind every page.
// Uses pure CSS radial gradients (no expensive filter: blur(100px) GPU passes!)
// so water-glass cards refract rich shapes & color smoothly at a locked 60fps.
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
            'radial-gradient(circle, color-mix(in srgb, var(--brand) 38%, transparent) 0%, color-mix(in srgb, var(--brand) 14%, transparent) 42%, transparent 72%)',
        }}
      />
      <div
        className="animate-drift-b absolute top-[22%] -right-40 h-[50vw] max-h-[640px] w-[50vw] max-w-[640px] rounded-full will-change-transform"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--brand-2) 34%, transparent) 0%, color-mix(in srgb, var(--brand-2) 12%, transparent) 44%, transparent 72%)',
        }}
      />
      <div
        className="absolute -bottom-44 left-[20%] h-[46vw] max-h-[580px] w-[46vw] max-w-[580px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, color-mix(in srgb, var(--brand) 22%, transparent) 0%, transparent 70%)',
        }}
      />

      {/* Crisp infinite-sharp SVG vector composition: flowing contours, geometric rings, dot grid */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full opacity-55"
      >
        <defs>
          <linearGradient id="vb-stroke-a" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--brand)" stopOpacity="0.65" />
            <stop offset="50%" stopColor="var(--brand-2)" stopOpacity="0.45" />
            <stop offset="100%" stopColor="var(--brand)" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="vb-stroke-b" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--brand-2)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--brand)" stopOpacity="0.08" />
          </linearGradient>
          <pattern id="vb-dots" width="44" height="44" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.2" fill="var(--foreground)" fillOpacity="0.11" />
          </pattern>
        </defs>

        <rect width="1440" height="900" fill="url(#vb-dots)" />

        {/* Flowing organic ribbon wave curves */}
        <path
          d="M-80 220 C 240 60, 520 390, 840 200 C 1100 45, 1280 260, 1520 140"
          fill="none"
          stroke="url(#vb-stroke-a)"
          strokeWidth="2.2"
        />
        <path
          d="M-80 280 C 260 120, 540 440, 860 260 C 1120 110, 1300 310, 1520 210"
          fill="none"
          stroke="url(#vb-stroke-a)"
          strokeWidth="1.2"
          strokeOpacity="0.65"
        />
        <path
          d="M-80 680 C 220 520, 520 840, 880 620 C 1160 440, 1320 680, 1520 560"
          fill="none"
          stroke="url(#vb-stroke-b)"
          strokeWidth="2.2"
        />
        <path
          d="M-80 740 C 250 580, 550 890, 910 680 C 1190 500, 1340 730, 1520 630"
          fill="none"
          stroke="url(#vb-stroke-b)"
          strokeWidth="1.1"
          strokeOpacity="0.55"
        />

        {/* Large concentric geometric lens rings */}
        <g fill="none" stroke="url(#vb-stroke-a)" strokeOpacity="0.5">
          <circle cx="1180" cy="240" r="190" strokeWidth="1.4" />
          <circle cx="1180" cy="240" r="260" strokeWidth="0.9" strokeDasharray="8 10" />
          <circle cx="240" cy="670" r="165" strokeWidth="1.3" />
          <circle cx="240" cy="670" r="235" strokeWidth="0.9" strokeDasharray="6 12" />
        </g>

        {/* Crisp faceted vector planes for visible refraction under cards */}
        <path
          d="M 1020 -40 L 1260 120 L 1140 360 L 900 200 Z"
          fill="var(--brand)"
          fillOpacity="0.09"
          stroke="url(#vb-stroke-a)"
          strokeWidth="1"
        />
        <path
          d="M 80 480 L 340 420 L 420 660 L 150 740 Z"
          fill="var(--brand-2)"
          fillOpacity="0.08"
          stroke="url(#vb-stroke-b)"
          strokeWidth="1"
        />

        <line x1="0" y1="900" x2="540" y2="0" stroke="var(--brand)" strokeOpacity="0.1" strokeWidth="1" />
        <line x1="920" y1="900" x2="1440" y2="120" stroke="var(--brand-2)" strokeOpacity="0.1" strokeWidth="1" />
      </svg>
    </div>
  )
}
