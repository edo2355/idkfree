interface Props {
  shape?: 'oval' | 'rect' | 'rectangular' | 'horseshoe' | 'circular' | 'capsule' | 'fan';
  className?: string;
  showLabels?: boolean;
}

export default function StadiumBlueprint({ shape = 'oval', className = '', showLabels = true }: Props) {
  const isRect = shape === 'rect' || shape === 'rectangular';
  const cx = 300, cy = 210;
  const rxOuter = 250, ryOuter = 165;
  const rxInner = 190, ryInner = 120;
  const pitchW = 190, pitchH = 110;
  const px = cx - pitchW / 2, py = cy - pitchH / 2;

  return (
    <svg viewBox="0 0 600 420" className={className} fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="bp-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="0.5" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="600" height="420" fill="url(#bp-grid)" />
      <line x1={cx} y1="10" x2={cx} y2="410" stroke="currentColor" strokeOpacity="0.12" strokeDasharray="2 5" />
      <line x1="10" y1={cy} x2="590" y2={cy} stroke="currentColor" strokeOpacity="0.12" strokeDasharray="2 5" />

      {isRect ? (
        <rect x={cx - rxOuter} y={cy - ryOuter} width={rxOuter * 2} height={ryOuter * 2} rx="18" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.85" />
      ) : (
        <ellipse cx={cx} cy={cy} rx={rxOuter} ry={ryOuter} stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.85" />
      )}

      <ellipse cx={cx} cy={cy} rx={rxOuter - 22} ry={ryOuter - 22} stroke="#E5482C" strokeWidth="2.2" strokeDasharray="14 8 4 8" strokeOpacity="0.9" />
      <ellipse cx={cx} cy={cy} rx={(rxOuter + rxInner) / 2} ry={(ryOuter + ryInner) / 2} stroke="currentColor" strokeWidth="1" strokeOpacity="0.35" />
      <ellipse cx={cx} cy={cy} rx={rxInner} ry={ryInner} stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.65" />

      {Array.from({ length: 16 }).map((_, i) => {
        const a = (i * 22.5 * Math.PI) / 180;
        return (
          <line
            key={i}
            x1={cx + Math.cos(a) * rxInner}
            y1={cy + Math.sin(a) * ryInner}
            x2={cx + Math.cos(a) * (rxOuter - 18)}
            y2={cy + Math.sin(a) * (ryOuter - 18)}
            stroke="currentColor"
            strokeOpacity={i % 2 === 0 ? 0.28 : 0.1}
            strokeWidth="0.8"
          />
        );
      })}

      {Array.from({ length: 6 }).map((_, row) => {
        const t = row / 5;
        const rx = rxInner + t * (rxOuter - rxInner - 30);
        const ry = ryInner + t * (ryOuter - ryInner - 30);
        return (
          <g key={row}>
            {Array.from({ length: 36 }).map((_, i) => {
              const a = (i * 10 * Math.PI) / 180;
              return (
                <circle
                  key={i}
                  cx={cx + Math.cos(a) * rx}
                  cy={cy + Math.sin(a) * ry}
                  r="1.6"
                  fill={row === 3 ? '#E5482C' : 'currentColor'}
                  fillOpacity={row === 3 ? 0.9 : 0.45}
                />
              );
            })}
          </g>
        );
      })}

      <rect x={px} y={py} width={pitchW} height={pitchH} rx="2" stroke="#E5482C" strokeWidth="1.8" fill="#E5482C" fillOpacity="0.08" />
      <line x1={cx} y1={py} x2={cx} y2={py + pitchH} stroke="#E5482C" strokeWidth="1" />
      <circle cx={cx} cy={cy} r="18" stroke="#E5482C" strokeWidth="1" />
      <circle cx={cx} cy={cy} r="2" fill="#E5482C" />
      <rect x={px} y={cy - 28} width="28" height="56" stroke="#E5482C" strokeWidth="1" />
      <rect x={px + pitchW - 28} y={cy - 28} width="28" height="56" stroke="#E5482C" strokeWidth="1" />
      <rect x={px - 6} y={cy - 12} width="6" height="24" stroke="#E5482C" strokeWidth="1.2" />
      <rect x={px + pitchW} y={cy - 12} width="6" height="24" stroke="#E5482C" strokeWidth="1.2" />

      {[
        { x: cx, y: cy - ryOuter - 12, label: 'N' },
        { x: cx, y: cy + ryOuter + 14, label: 'S' },
        { x: cx - rxOuter - 14, y: cy, label: 'O' },
        { x: cx + rxOuter + 14, y: cy, label: 'E' },
      ].map((p) => (
        <g key={p.label}>
          <circle cx={p.x} cy={p.y} r="7" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeOpacity="0.5" />
          <text x={p.x} y={p.y + 2.5} textAnchor="middle" fontSize="8" fontFamily="monospace" fill="currentColor" fontWeight="700">{p.label}</text>
        </g>
      ))}

      {showLabels && (
        <>
          <text x={cx} y="30" textAnchor="middle" fontSize="8" fontFamily="monospace" fill="currentColor" fillOpacity="0.55" letterSpacing="2">TRIBUNA NORTE · VIP</text>
          <text x={cx} y="400" textAnchor="middle" fontSize="8" fontFamily="monospace" fill="currentColor" fillOpacity="0.55" letterSpacing="2">TRIBUNA SUR · GENERAL</text>
          <text x="24" y={cy + 3} fontSize="8" fontFamily="monospace" fill="currentColor" fillOpacity="0.55" transform={`rotate(-90 24 ${cy})`} letterSpacing="2">TRIBUNA OESTE</text>
          <text x="584" y={cy + 3} fontSize="8" fontFamily="monospace" fill="currentColor" fillOpacity="0.55" transform={`rotate(90 584 ${cy})`} letterSpacing="2">TRIBUNA ESTE</text>
          <text x={cx} y={cy - 4} textAnchor="middle" fontSize="7" fontFamily="monospace" fill="#E5482C" fontWeight="700" letterSpacing="1">CANCHA</text>
        </>
      )}

      <g transform="translate(560 30)">
        <line x1="0" y1="14" x2="0" y2="-6" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1" />
        <polygon points="0,-10 -4,0 4,0" fill="currentColor" fillOpacity="0.7" />
        <text x="0" y="24" textAnchor="middle" fontSize="7" fontFamily="monospace" fill="currentColor" fillOpacity="0.6">N</text>
      </g>

      <g transform="translate(20 395)">
        <line x1="0" y1="0" x2="60" y2="0" stroke="currentColor" strokeOpacity="0.5" />
        <line x1="0" y1="-3" x2="0" y2="3" stroke="currentColor" strokeOpacity="0.5" />
        <line x1="30" y1="-3" x2="30" y2="3" stroke="currentColor" strokeOpacity="0.5" />
        <line x1="60" y1="-3" x2="60" y2="3" stroke="currentColor" strokeOpacity="0.5" />
        <text x="0" y="12" fontSize="7" fontFamily="monospace" fill="currentColor" fillOpacity="0.5">0</text>
        <text x="30" y="12" textAnchor="middle" fontSize="7" fontFamily="monospace" fill="currentColor" fillOpacity="0.5">25m</text>
        <text x="60" y="12" textAnchor="middle" fontSize="7" fontFamily="monospace" fill="currentColor" fillOpacity="0.5">50m</text>
      </g>
    </svg>
  );
}
