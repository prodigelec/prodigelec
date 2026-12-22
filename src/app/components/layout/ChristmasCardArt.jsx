// Illustration de la carte de Noël : ciel de nuit, neige, sapin habillé
// d'une guirlande lumineuse (clin d'œil au métier d'électricien).
const FLOCONS = [
  [18, 14, 1.6], [46, 30, 1.2], [72, 10, 1.4], [98, 38, 1], [124, 18, 1.6],
  [232, 16, 1.4], [258, 36, 1.1], [284, 12, 1.6], [306, 30, 1.2], [332, 20, 1.4],
  [30, 52, 1], [316, 56, 1], [150, 8, 1], [210, 6, 1.2],
];

const AMPOULES = [
  [164, 52], [178, 58], [190, 54],
  [154, 76], [168, 82], [184, 80], [198, 74],
  [146, 100], [162, 106], [180, 108], [198, 104], [212, 98],
];

export default function ChristmasCardArt() {
  return (
    <svg
      viewBox="0 0 360 140"
      className="block h-full w-full"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ciel-noel" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#14304d" />
          <stop offset="1" stopColor="#0b1a2a" />
        </linearGradient>
        <radialGradient id="halo-noel" cx="0.5" cy="0.45" r="0.5">
          <stop offset="0" stopColor="#ffc107" stopOpacity="0.28" />
          <stop offset="1" stopColor="#ffc107" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="360" height="140" fill="url(#ciel-noel)" />
      <circle cx="180" cy="72" r="80" fill="url(#halo-noel)" />

      {FLOCONS.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#ffffff" opacity="0.75" />
      ))}

      {/* Colline enneigée */}
      <path d="M0 128 Q90 112 180 124 T360 120 V140 H0 Z" fill="#e8eef5" opacity="0.92" />

      {/* Sapin */}
      <rect x="174" y="116" width="12" height="12" rx="2" fill="#6b4a2b" />
      <path d="M180 30 L206 66 H192 L218 96 H200 L228 120 H132 L160 96 H142 L168 66 H154 Z" fill="#1f5c3a" />
      <path d="M180 30 L206 66 H192 L218 96 H200 L228 120 H180 Z" fill="#174a2e" />

      {/* Guirlande */}
      <path
        d="M160 50 Q178 62 194 52 M148 74 Q172 88 202 72 M140 98 Q176 114 216 96"
        fill="none"
        stroke="#c9a227"
        strokeWidth="1.2"
        opacity="0.9"
      />
      {AMPOULES.map(([x, y], i) => (
        <circle
          key={`${x}-${y}`}
          cx={x}
          cy={y}
          r="2.6"
          fill={i % 3 === 0 ? "#ffc107" : i % 3 === 1 ? "#ffe8a3" : "#d4af37"}
          className="motion-safe:animate-pulse"
          style={{ animationDelay: `${(i % 4) * 0.4}s` }}
        />
      ))}

      {/* Étoile */}
      <path
        d="M180 16 L183.5 25 L193 25.5 L185.5 31 L188 40 L180 34.8 L172 40 L174.5 31 L167 25.5 L176.5 25 Z"
        fill="#ffc107"
      />
    </svg>
  );
}
