// Crisp, theme-reactive SVG vector backdrop sitting behind every page.
// Gives translucent water-glass cards, navbars, and docks rich shapes & color waves
// to visibly refract and blur underneath with near-zero CPU/memory cost.
export function VectorBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Slow-drifting vibrant ambient light orbs matching the active theme */}
      <div
        className="animate-drift-a absolute -top-32 -left-24 h-[46vw] max-h-[620px] w-[46vw] max-w-[620px] rounded-full opacity-45 blur-[85px]"
        style={{ background: 'var(--brand)' }}
      />
      <div
        className="animate-drift-b absolute top-[28%] -right-32 h-[42vw] max-h-[560px] w-[42vw] max-w-[560px] rounded-full opacity-38 blur-[95px]"
        style={{ background: 'var(--brand-2)' }}
      />
      <div
        className="animate-drift-a absolute -bottom-40 left-[22%] h-[40vw] max-h-[520px] w-[40vw] max-w-[520px] rounded-full opacity-28 blur-[100px]"
        style={{
          background: 'linear-gradient(135deg, var(--brand), var(--brand-2))',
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

        {/* Subtle architectural dot matrix */}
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

        {/* Crisp faceted vector ribbons for dramatic glass refraction underneath cards */}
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

        {/* Diagonal architectural precision hairlines */}
        <line x1="0" y1="900" x2="540" y2="0" stroke="var(--brand)" strokeOpacity="0.1" strokeWidth="1" />
        <line x1="920" y1="900" x2="1440" y2="120" stroke="var(--brand-2)" strokeOpacity="0.1" strokeWidth="1" />
      </svg>
    </div>
  )
}
