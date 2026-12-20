/**
 * Original isometric illustrations for the 3-step plan (in the spirit of the sample site's artwork).
 * Pure SVG: no image files needed.
 */
const SIZE = { w: 360, h: 280 };

function Platform() {
  // diamond slab: top (180,110) right (330,185) bottom (180,260) left (30,185)
  return (
    <g>
      <ellipse cx="190" cy="268" rx="150" ry="14" fill="#0F2250" opacity=".07" />
      <polygon points="30,185 180,260 180,276 30,201" fill="#CBD3E3" />
      <polygon points="330,185 180,260 180,276 330,201" fill="#B4BFD6" />
      <polygon points="180,110 330,185 180,260 30,185" fill="#F4F6FB" stroke="#E1E6F1" />
    </g>
  );
}

function Coin({ x, y, r = 20, h = 6 }: { x: number; y: number; r?: number; h?: number }) {
  return (
    <g>
      <ellipse cx={x} cy={y + h} rx={r} ry={r / 2} fill="#9A6F1C" />
      <rect x={x - r} y={y} width={r * 2} height={h} fill="#B98C34" />
      <ellipse cx={x} cy={y} rx={r} ry={r / 2} fill="#E0BC64" />
      <ellipse cx={x} cy={y} rx={r * 0.62} ry={r * 0.31} fill="none" stroke="#B98C34" strokeWidth="1.5" />
    </g>
  );
}

function CoinStack({ x, y, n, r = 20 }: { x: number; y: number; n: number; r?: number }) {
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => (
        <Coin key={i} x={x} y={y - i * 7} r={r} />
      ))}
    </g>
  );
}

function Cube({ cx, cy, s, h, top = '#2F4C95', left = '#1E3A78', right = '#0F2250' }: { cx: number; cy: number; s: number; h: number; top?: string; left?: string; right?: string }) {
  // (cx, cy) = centre of the cube's BASE diamond; s = half-width of diamond
  const t = cy - h;
  return (
    <g>
      <polygon points={`${cx - s},${cy} ${cx},${cy + s / 2} ${cx},${t + s / 2} ${cx - s},${t}`} fill={left} />
      <polygon points={`${cx + s},${cy} ${cx},${cy + s / 2} ${cx},${t + s / 2} ${cx + s},${t}`} fill={right} />
      <polygon points={`${cx},${t - s / 2} ${cx + s},${t} ${cx},${t + s / 2} ${cx - s},${t}`} fill={top} />
    </g>
  );
}

/** 1: Invest, coin stacks and a rising bar chart */
export function InvestIllustration() {
  return (
    <svg viewBox={`0 0 ${SIZE.w} ${SIZE.h}`} className="h-full w-full" role="img" aria-label="Coins and a growing bar chart">
      <Platform />
      <CoinStack x={105} y={196} n={5} />
      <CoinStack x={150} y={214} n={3} />
      <Cube cx={225} cy={196} s={16} h={26} top="#5A74B5" left="#2F4C95" right="#1E3A78" />
      <Cube cx={255} cy={212} s={16} h={48} top="#5A74B5" left="#2F4C95" right="#1E3A78" />
      <Cube cx={285} cy={196} s={16} h={74} top="#E0BC64" left="#B98C34" right="#9A6F1C" />
      <Coin x={190} y={86} r={16} />
      <Coin x={228} y={60} r={11} h={4} />
    </svg>
  );
}

/** 2: Track, a dashboard screen standing on the platform */
export function TrackIllustration() {
  return (
    <svg viewBox={`0 0 ${SIZE.w} ${SIZE.h}`} className="h-full w-full" role="img" aria-label="A dashboard screen">
      <Platform />
      {/* screen frame */}
      <polygon points="52,176 180,112 180,22 52,86" fill="#0F2250" />
      <g transform="matrix(116 -58 0 -80 60 172)">
        <rect x="0" y="0" width="1" height="1" fill="#162C5E" />
        <polyline points="0.08,0.2 0.28,0.38 0.46,0.3 0.68,0.62 0.92,0.82" fill="none" stroke="#E0BC64" strokeWidth="2.4" vectorEffect="non-scaling-stroke" />
        <rect x="0.08" y="0.06" width="0.3" height="0.07" fill="#5A74B5" />
        <rect x="0.08" y="0.86" width="0.16" height="0.06" fill="#2F4C95" />
        <rect x="0.3" y="0.86" width="0.16" height="0.06" fill="#2F4C95" />
      </g>
      <CoinStack x={236} y={206} n={4} r={22} />
      <Cube cx={284} cy={196} s={14} h={30} top="#E0BC64" left="#B98C34" right="#9A6F1C" />
      <Cube cx={140} cy={226} s={14} h={14} top="#5A74B5" left="#2F4C95" right="#1E3A78" />
    </svg>
  );
}

/** 3: Grow, a staircase rising to a golden coin */
export function GrowIllustration() {
  return (
    <svg viewBox={`0 0 ${SIZE.w} ${SIZE.h}`} className="h-full w-full" role="img" aria-label="A staircase rising to a golden coin">
      <Platform />
      <Cube cx={90} cy={206} s={20} h={18} top="#8FA3D3" left="#5A74B5" right="#2F4C95" />
      <Cube cx={130} cy={196} s={20} h={38} top="#8FA3D3" left="#5A74B5" right="#2F4C95" />
      <Cube cx={170} cy={186} s={20} h={58} top="#5A74B5" left="#2F4C95" right="#1E3A78" />
      <Cube cx={210} cy={176} s={20} h={80} top="#5A74B5" left="#2F4C95" right="#1E3A78" />
      <Cube cx={250} cy={166} s={20} h={104} top="#E0BC64" left="#B98C34" right="#9A6F1C" />
      <Coin x={250} y={50} r={20} />
      <path d="M96 150 L232 82" stroke="#D9B45B" strokeWidth="2" strokeDasharray="5 5" fill="none" />
      <polygon points="236,80 224,80 230,90" fill="#D9B45B" transform="rotate(-24 230 84)" />
    </svg>
  );
}
