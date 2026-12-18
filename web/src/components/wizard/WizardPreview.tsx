import { WizardData, DEFAULT_DIMENSIONS, FIELD_DIMENSIONS } from '../../data/venuePresets';

interface Props {
  data: WizardData;
  step: number;
}

const EXIT_COLORS: Record<string, string> = {
  main: '#3B82F6',
  emergency: '#EF4444',
  vip: '#8B5CF6',
  stage: '#F97316',
  accessible: '#22C55E',
};

export default function WizardPreview({ data, step }: Props) {
  const dims = data.container_dimensions || DEFAULT_DIMENSIONS[data.location_type || 'other'] || { width_m: 25, height_m: 20 };
  const W = dims.width_m;
  const H = dims.height_m;
  const ratio = W / Math.max(H, 1);

  // ViewBox fijo con área útil de contenedor
  const VW = 400;
  const VH = 240;
  const padX = 45;
  const padY = 30;
  const boxW = VW - padX * 2;
  const boxH = VH - padY * 2;
  const cx = VW / 2;
  const cy = VH / 2;

  const shape = data.container_shape || 'rectangular';
  const zones = data.zones || [];
  const curves = data.curves || [];
  const rows = data.rows || [];
  const exits = data.exits || [];
  const stageSeats = data.stage_seats || [];
  const stage = data.stage_config;

  // Posición del escenario / cancha
  const isSports = data.event_kind === 'sports';
  const stagePos = stage?.position || 'front';

  // Bounding box para mapear salidas x_pct / y_pct
  const bbox = { x: padX, y: padY, w: boxW, h: boxH };

  // Render del contenedor
  const renderContainer = () => {
    const stroke = '#3B82F6';
    const fill = 'rgba(59, 130, 246, 0.04)';
    if (shape === 'circular_bowl') {
      return <ellipse cx={cx} cy={cy} rx={boxW / 2} ry={boxH / 2} fill={fill} stroke={stroke} strokeWidth={2} strokeDasharray="6 4" />;
    }
    if (shape === 'horseshoe') {
      const d = `M ${padX + 15},${cy} A ${boxW / 2 - 15},${boxH / 2 - 10} 0 0,1 ${VW - padX - 15},${cy} L ${VW - padX - 15},${padY + boxH} L ${VW - padX - 55},${padY + boxH} L ${VW - padX - 55},${cy + 25} A ${boxW / 2 - 55},${boxH / 2 - 40} 0 0,0 ${padX + 55},${cy + 25} L ${padX + 55},${padY + boxH} L ${padX + 15},${padY + boxH} Z`;
      return <path d={d} fill={fill} stroke={stroke} strokeWidth={2} strokeDasharray="6 4" />;
    }
    if (shape === 'octagonal') {
      const pts = [
        [padX + 40, padY],
        [VW - padX - 40, padY],
        [VW - padX, padY + 40],
        [VW - padX, padY + boxH - 40],
        [VW - padX - 40, padY + boxH],
        [padX + 40, padY + boxH],
        [padX, padY + boxH - 40],
        [padX, padY + 40],
      ].map((p) => p.join(',')).join(' ');
      return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={2} strokeDasharray="6 4" />;
    }
    // rectangular / custom
    return <rect x={padX} y={padY} width={boxW} height={boxH} rx={12} fill={fill} stroke={stroke} strokeWidth={2} strokeDasharray={shape === 'custom' ? '6 4' : '0'} />;
  };

  // Render escenario / cancha
  const renderStage = () => {
    if (!stage && !isSports) return null;

    if (isSports) {
      const fd = FIELD_DIMENSIONS[stage?.field_type || data.event_subtype || 'soccer'] || FIELD_DIMENSIONS.other_sport;
      const fRatio = fd.width_m / Math.max(fd.length_m, 1);
      let fw = boxW * 0.55;
      let fh = fw / fRatio;
      if (fh > boxH * 0.6) { fh = boxH * 0.6; fw = fh * fRatio; }
      const fx = cx - fw / 2;
      const fy = cy - fh / 2;
      return (
        <g>
          <rect x={fx} y={fy} width={fw} height={fh} rx={4} fill="rgba(34,197,94,0.18)" stroke="#22C55E" strokeWidth={1.5} />
          <line x1={cx} y1={fy} x2={cx} y2={fy + fh} stroke="#22C55E" strokeWidth={1} strokeDasharray="3 2" />
          <circle cx={cx} cy={cy} r={Math.min(fw, fh) * 0.14} fill="none" stroke="#22C55E" strokeWidth={1} />
          <text x={cx} y={fy + fh + 12} textAnchor="middle" fontSize={9} fill="#86efac">
            {fd.width_m}×{fd.length_m}m
          </text>
        </g>
      );
    }

    // Cultural
    const sw = boxW * 0.32;
    const sh = boxH * 0.12;
    let sx = cx - sw / 2;
    let sy = padY + 6;
    if (stagePos === 'back') sy = padY + boxH - sh - 6;
    else if (stagePos === 'center') { sy = cy - sh / 2; sx = cx - sw / 2; }
    else if (stagePos === 'thrust') { sy = padY + 6; }

    return (
      <g>
        <rect x={sx} y={sy} width={sw} height={sh} rx={3} fill="rgba(249,115,22,0.35)" stroke="#F97316" strokeWidth={1.5} />
        {stagePos === 'thrust' && (
          <rect x={cx - sw * 0.25} y={sy + sh} width={sw * 0.5} height={boxH * 0.18} fill="rgba(249,115,22,0.25)" stroke="#F97316" strokeWidth={1} strokeDasharray="3 2" />
        )}
        {stagePos === 'center' && (
          <circle cx={cx} cy={cy} r={Math.min(boxW, boxH) * 0.42} fill="none" stroke="#F97316" strokeWidth={1} strokeDasharray="3 4" opacity={0.5} />
        )}
        <text x={cx} y={sy - 4} textAnchor="middle" fontSize={9} fill="#fdba74">Escenario ({stagePos})</text>
      </g>
    );
  };

  // Render zonas + curvas + filas
  const renderZones = () => {
    if (zones.length === 0) return null;

    // Si las curvas indican patrón radial/arcos, dibujamos sectores alrededor del centro/escenario
    const hasCurved = curves.some((c) => c.pattern && c.pattern !== 'straight');
    const cols = Math.min(3, Math.max(1, zones.length));
    const rowsN = Math.ceil(zones.length / cols);
    const cellW = (boxW * 0.78) / cols;
    const cellH = (boxH * 0.68) / Math.max(1, rowsN);
    const startX = padX + boxW * 0.11;
    const startY = padY + boxH * 0.2;

    return zones.map((z, idx) => {
      const curve = curves.find((c) => c.zone_id === z.id);
      const row = rows.find((r) => r.zone_id === z.id);
      const col = idx % cols;
      const rowIdx = Math.floor(idx / cols);
      const bx = startX + col * cellW + cellW / 2;
      const by = startY + rowIdx * cellH + cellH / 2;
      const bw = cellW * 0.86;
      const bh = cellH * 0.84;
      const isCurved = curve && curve.pattern !== 'straight';
      const isStanding = z.seating_type === 'standing';

      if (isCurved && hasCurved) {
        // Dibujar arco / cuña según patrón
        const rOuter = Math.min(boxW, boxH) * (0.22 + idx * 0.06);
        const rInner = rOuter * 0.55;
        const secCount = curve?.sectors || 4;
        const startAngle = (idx * (360 / Math.max(zones.length, 1))) * (Math.PI / 180);
        const endAngle = startAngle + (2 * Math.PI) / Math.max(zones.length, 1) * 0.85;
        const x1 = cx + Math.cos(startAngle) * rInner;
        const y1 = cy + Math.sin(startAngle) * rInner;
        const x2 = cx + Math.cos(startAngle) * rOuter;
        const y2 = cy + Math.sin(startAngle) * rOuter;
        const x3 = cx + Math.cos(endAngle) * rOuter;
        const y3 = cy + Math.sin(endAngle) * rOuter;
        const x4 = cx + Math.cos(endAngle) * rInner;
        const y4 = cy + Math.sin(endAngle) * rInner;
        const d = `M ${x1},${y1} L ${x2},${y2} A ${rOuter},${rOuter} 0 0,1 ${x3},${y3} L ${x4},${y4} A ${rInner},${rInner} 0 0,0 ${x1},${y1} Z`;
        return (
          <g key={z.id}>
            <path d={d} fill={z.color} fillOpacity={0.35} stroke={z.color} strokeWidth={1.5} />
            <text x={(x2 + x3) / 2} y={(y2 + y3) / 2} textAnchor="middle" fontSize={8} fill="#fff" fontWeight={600}>
              {z.name.slice(0, 10)}
            </text>
          </g>
        );
      }

      // Bloque rectangular con asientos (puntos) si hay filas
      const seatCols = row?.seats_per_row || 10;
      const seatRows = row?.row_count || 4;
      const dotCols = Math.min(seatCols, 10);
      const dotRows = Math.min(seatRows, 6);

      return (
        <g key={z.id}>
          <rect
            x={bx - bw / 2}
            y={by - bh / 2}
            width={bw}
            height={bh}
            rx={4}
            fill={z.color}
            fillOpacity={isStanding ? 0.28 : 0.18}
            stroke={z.color}
            strokeWidth={1.5}
            strokeDasharray={isStanding ? '3 2' : '0'}
          />
          {!isStanding && step >= 5 && (
            <>
              {Array.from({ length: dotRows }).map((_, r) => (
                Array.from({ length: dotCols }).map((_, c) => {
                  const dx = bx - bw / 2 + (bw / (dotCols + 1)) * (c + 1);
                  const dy = by - bh / 2 + (bh / (dotRows + 1)) * (r + 1);
                  return <circle key={`${r}-${c}`} cx={dx} cy={dy} r={1.8} fill={z.color} opacity={0.85} />;
                })
              ))}
            </>
          )}
          <text x={bx} y={by - bh / 2 - 3} textAnchor="middle" fontSize={8} fill="#e5e7eb" fontWeight={600}>
            {z.name.slice(0, 12)}{z.capacity ? ` (${z.capacity})` : ''}
          </text>
        </g>
      );
    });
  };

  // Salidas
  const renderExits = () => {
    if (exits.length === 0) return null;
    return exits.map((ex, i) => {
      const exX = bbox.x + (ex.x_pct / 100) * bbox.w;
      const exY = bbox.y + (ex.y_pct / 100) * bbox.h;
      const color = EXIT_COLORS[ex.type] || '#fff';
      return (
        <g key={i}>
          <circle cx={exX} cy={exY} r={7} fill={color} stroke="#fff" strokeWidth={1.2} />
          <text x={exX} y={exY + 2.5} textAnchor="middle" fontSize={7} fill="#fff" fontWeight={700}>E</text>
          <text x={exX} y={exY - 10} textAnchor="middle" fontSize={7} fill={color}>{ex.label.slice(0, 10)}</text>
        </g>
      );
    });
  };

  // Asientos removibles cerca del stage
  const renderStageSeats = () => {
    if (stageSeats.length === 0 || step < 8) return null;
    const baseY = isSports ? cy + boxH * 0.28 : (stagePos === 'back' ? padY + boxH * 0.65 : padY + boxH * 0.25);
    return stageSeats.map((s, i) => (
      <g key={i}>
        <rect
          x={cx - 45 + i * 50}
          y={baseY}
          width={40}
          height={16}
          rx={3}
          fill="rgba(250,204,21,0.15)"
          stroke="#FACC15"
          strokeWidth={1}
          strokeDasharray="3 2"
        />
        <text x={cx - 25 + i * 50} y={baseY + 10} textAnchor="middle" fontSize={7} fill="#fde047">
          {s.type}
        </text>
      </g>
    ));
  };

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full h-auto max-h-[210px] rounded-lg bg-[#060910] border border-[#1e293b]">
        {/* Grid de fondo */}
        <defs>
          <pattern id="wgrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#131c2e" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width={VW} height={VH} fill="url(#wgrid)" />

        {/* Contenedor */}
        {renderContainer()}

        {/* Etiqueta de dimensión */}
        <text x={padX} y={VH - 6} fontSize={8} fill="#64748b">
          {W}m × {H}m · {shape} · {zones.length} zona(s)
        </text>

        {/* Escenario / cancha */}
        {renderStage()}

        {/* Zonas / curvas / filas */}
        {renderZones()}

        {/* Asientos removibles */}
        {renderStageSeats()}

        {/* Salidas */}
        {renderExits()}

        {/* Hint si está vacío */}
        {zones.length === 0 && !isSports && !stage && (
          <text x={cx} y={cy} textAnchor="middle" fontSize={10} fill="#475569">
            Elige opciones para ver la vista previa
          </text>
        )}
      </svg>
    </div>
  );
}
