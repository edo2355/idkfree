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

  const VW = 420;
  const VH = 250;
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
  const isSports = data.event_kind === 'sports';
  const stagePos = stage?.position || 'front';

  const bbox = { x: padX, y: padY, w: boxW, h: boxH };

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
    return <rect x={padX} y={padY} width={boxW} height={boxH} rx={12} fill={fill} stroke={stroke} strokeWidth={2} strokeDasharray={shape === 'custom' ? '6 4' : '0'} />;
  };

  const renderStage = () => {
    if (!stage && !isSports) return null;

    if (isSports) {
      const fd = FIELD_DIMENSIONS[stage?.field_type || data.event_subtype || 'soccer'] || FIELD_DIMENSIONS.other_sport;
      const fRatio = fd.width_m / Math.max(fd.length_m, 1);
      let fw = boxW * 0.5;
      let fh = fw / fRatio;
      if (fh > boxH * 0.55) { fh = boxH * 0.55; fw = fh * fRatio; }
      const fx = cx - fw / 2;
      const fy = cy - fh / 2;
      return (
        <g>
          <rect x={fx} y={fy} width={fw} height={fh} rx={4} fill="rgba(34,197,94,0.18)" stroke="#22C55E" strokeWidth={1.5} />
          <line x1={cx} y1={fy} x2={cx} y2={fy + fh} stroke="#22C55E" strokeWidth={1} strokeDasharray="3 2" />
          <circle cx={cx} cy={cy} r={Math.min(fw, fh) * 0.14} fill="none" stroke="#22C55E" strokeWidth={1} />
          <rect x={cx - 32} y={fy + fh + 4} width={64} height={13} rx={3} fill="rgba(0,0,0,0.75)" />
          <text x={cx} y={fy + fh + 13} textAnchor="middle" fontSize={8} fill="#86efac">
            {fd.width_m}×{fd.length_m}m
          </text>
        </g>
      );
    }

    const isCenter = stagePos === 'center';
    const sw = isCenter ? boxW * 0.22 : boxW * 0.32;
    const sh = isCenter ? boxH * 0.15 : boxH * 0.12;
    let sx = cx - sw / 2;
    let sy = padY + 6;
    if (stagePos === 'back') sy = padY + boxH - sh - 6;
    else if (isCenter) sy = cy - sh / 2;

    return (
      <g>
        <rect x={sx} y={sy} width={sw} height={sh} rx={4} fill="rgba(249,115,22,0.45)" stroke="#F97316" strokeWidth={1.8} />
        {stagePos === 'thrust' && (
          <rect x={cx - sw * 0.22} y={sy + sh} width={sw * 0.44} height={boxH * 0.16} fill="rgba(249,115,22,0.25)" stroke="#F97316" strokeWidth={1} strokeDasharray="3 2" />
        )}
        {isCenter && (
          <ellipse cx={cx} cy={cy} rx={sw / 2 + 4} ry={sh / 2 + 4} fill="none" stroke="#F97316" strokeWidth={1} strokeDasharray="3 3" opacity={0.6} />
        )}
        <text x={cx} y={sy + sh / 2 + 3} textAnchor="middle" fontSize={8} fill="#fff" fontWeight={700}>
          ESCENARIO
        </text>
      </g>
    );
  };

  const renderCurvedZones = () => {
    const n = zones.length;
    if (n === 0) return null;

    // Decidir patrón dominante desde la primera curva o el contenedor
    const patterns = curves.map((c) => c.pattern).filter(Boolean);
    const dominant = patterns[0] || (shape === 'circular_bowl' ? 'arcs' : 'straight');
    const isBowl = patterns.includes('bowl_360') || dominant === 'bowl_360';
    const isArcs = dominant === 'arcs';
    const isFan = dominant === 'fan' || dominant === 'fan_with_center';
    const isRadial = dominant === 'radial_sectors';

    const stageIsCenter = stagePos === 'center';

    // Base radius: si el escenario está al centro, empezamos afuera del escenario; si está al frente, hacia atrás
    const maxR = Math.min(boxW, boxH) * 0.44;
    const baseInnerR = stageIsCenter ? Math.min(boxW * 0.14, boxH * 0.15) + 8 : 14;

    if (isBowl || isArcs) {
      // Anillos concéntricos: cada zona ocupa un anillo (o arcos concéntricos)
      const ringGap = 5;
      const totalAvail = maxR - baseInnerR;
      const ringW = Math.max(12, (totalAvail / Math.max(n, 1)) - ringGap);

      return zones.map((z, idx) => {
        const rInner = baseInnerR + idx * (ringW + ringGap);
        const rOuter = rInner + ringW;
        const rMid = (rInner + rOuter) / 2;

        // Si no es bowl 360, dibujamos un arco de ~300° (abierto hacia el escenario si no es center)
        const startDeg = isBowl ? 0 : (stageIsCenter ? 0 : 205);
        const endDeg = isBowl ? 360 : (stageIsCenter ? 360 : 335);
        const startRad = (startDeg * Math.PI) / 180;
        const endRad = (endDeg * Math.PI) / 180;

        const x1 = cx + Math.cos(startRad) * rInner;
        const y1 = cy + Math.sin(startRad) * rInner;
        const x2 = cx + Math.cos(startRad) * rOuter;
        const y2 = cy + Math.sin(startRad) * rOuter;
        const x3 = cx + Math.cos(endRad) * rOuter;
        const y3 = cy + Math.sin(endRad) * rOuter;
        const x4 = cx + Math.cos(endRad) * rInner;
        const y4 = cy + Math.sin(endRad) * rInner;
        const largeArc = endDeg - startDeg > 180 ? 1 : 0;
        const d = `M ${x1},${y1} L ${x2},${y2} A ${rOuter},${rOuter} 0 ${largeArc},1 ${x3},${y3} L ${x4},${y4} A ${rInner},${rInner} 0 ${largeArc},0 ${x1},${y1} Z`;

        // Posición de etiqueta en el punto medio angular
        const midRad = (startRad + endRad) / 2;
        const lx = cx + Math.cos(midRad) * rMid;
        const ly = cy + Math.sin(midRad) * rMid;

        return (
          <g key={z.id}>
            <path d={d} fill={z.color} fillOpacity={0.32} stroke={z.color} strokeWidth={1.5} />
            <rect x={lx - 24} y={ly - 7} width={48} height={13} rx={3} fill="rgba(0,0,0,0.75)" />
            <text x={lx} y={ly + 2.5} textAnchor="middle" fontSize={7.5} fill="#fff" fontWeight={600}>
              {z.name.slice(0, 12)}
            </text>
          </g>
        );
      });
    }

    if (isFan || isRadial) {
      // Sectores alrededor del escenario
      const totalDeg = stageIsCenter ? 360 : 180;
      const startBase = stageIsCenter ? 0 : 180;
      const gapDeg = 3;
      const secDeg = totalDeg / n;

      return zones.map((z, idx) => {
        const startDeg = startBase + idx * secDeg + gapDeg / 2;
        const endDeg = startBase + (idx + 1) * secDeg - gapDeg / 2;
        const startRad = (startDeg * Math.PI) / 180;
        const endRad = (endDeg * Math.PI) / 180;

        const rInner = baseInnerR;
        const rOuter = maxR * (idx % 2 === 0 ? 1 : 0.75); // ligera variación visual

        const x1 = cx + Math.cos(startRad) * rInner;
        const y1 = cy + Math.sin(startRad) * rInner;
        const x2 = cx + Math.cos(startRad) * rOuter;
        const y2 = cy + Math.sin(startRad) * rOuter;
        const x3 = cx + Math.cos(endRad) * rOuter;
        const y3 = cy + Math.sin(endRad) * rOuter;
        const x4 = cx + Math.cos(endRad) * rInner;
        const y4 = cy + Math.sin(endRad) * rInner;
        const largeArc = endDeg - startDeg > 180 ? 1 : 0;
        const d = `M ${x1},${y1} L ${x2},${y2} A ${rOuter},${rOuter} 0 ${largeArc},1 ${x3},${y3} L ${x4},${y4} A ${rInner},${rInner} 0 ${largeArc},0 ${x1},${y1} Z`;

        const midRad = (startRad + endRad) / 2;
        const rMid = (rInner + rOuter) / 2;
        const lx = cx + Math.cos(midRad) * rMid;
        const ly = cy + Math.sin(midRad) * rMid;

        return (
          <g key={z.id}>
            <path d={d} fill={z.color} fillOpacity={0.34} stroke={z.color} strokeWidth={1.5} />
            <rect x={lx - 24} y={ly - 7} width={48} height={13} rx={3} fill="rgba(0,0,0,0.75)" />
            <text x={lx} y={ly + 2.5} textAnchor="middle" fontSize={7.5} fill="#fff" fontWeight={600}>
              {z.name.slice(0, 12)}
            </text>
          </g>
        );
      });
    }

    return null; // straight → cae al grid rectangular
  };

  const renderStraightZones = () => {
    if (zones.length === 0) return null;

    const cols = Math.min(2, Math.max(1, Math.ceil(zones.length / 2)));
    const rowsN = Math.ceil(zones.length / cols);
    const areaTop = padY + boxH * 0.28;
    const areaH = boxH * 0.66;
    const cellW = (boxW * 0.84) / cols;
    const cellH = areaH / Math.max(1, rowsN);
    const startX = padX + boxW * 0.08;

    return zones.map((z, idx) => {
      const row = rows.find((r) => r.zone_id === z.id);
      const col = idx % cols;
      const rowIdx = Math.floor(idx / cols);
      const bx = startX + col * cellW + cellW / 2;
      const by = areaTop + rowIdx * cellH + cellH / 2;
      const bw = cellW * 0.86;
      const bh = cellH * 0.78;
      const isStanding = z.seating_type === 'standing';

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
              {Array.from({ length: dotRows }).map((_, r) =>
                Array.from({ length: dotCols }).map((_, c) => {
                  const dx = bx - bw / 2 + (bw / (dotCols + 1)) * (c + 1);
                  const dy = by - bh / 2 + (bh / (dotRows + 1)) * (r + 1);
                  return <circle key={`${r}-${c}`} cx={dx} cy={dy} r={1.7} fill={z.color} opacity={0.9} />;
                })
              )}
            </>
          )}
          <rect x={bx - 26} y={by - bh / 2 - 12} width={52} height={12} rx={3} fill="rgba(0,0,0,0.75)" />
          <text x={bx} y={by - bh / 2 - 3} textAnchor="middle" fontSize={7.5} fill="#fff" fontWeight={600}>
            {z.name.slice(0, 11)}
          </text>
        </g>
      );
    });
  };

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

  const renderStageSeats = () => {
    if (stageSeats.length === 0 || step < 8) return null;
    const baseY = isSports ? cy + boxH * 0.26 : (stagePos === 'back' ? padY + boxH * 0.65 : padY + boxH * 0.25);
    return stageSeats.map((s, i) => (
      <g key={i}>
        <rect
          x={cx - 45 + i * 50}
          y={baseY}
          width={40}
          height={15}
          rx={3}
          fill="rgba(250,204,21,0.18)"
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

  const curvedRendered = renderCurvedZones();

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full h-auto max-h-[220px] rounded-lg bg-[#060910] border border-[#1e293b]">
        <defs>
          <pattern id="wgrid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#131c2e" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width={VW} height={VH} fill="url(#wgrid)" />

        {renderContainer()}

        <text x={padX} y={VH - 6} fontSize={8} fill="#64748b">
          {W}m × {H}m · {shape} · {zones.length} zona(s)
        </text>

        {curvedRendered ? curvedRendered : renderStraightZones()}

        {renderStage()}
        {renderStageSeats()}
        {renderExits()}

        {zones.length === 0 && !isSports && !stage && (
          <text x={cx} y={cy} textAnchor="middle" fontSize={10} fill="#475569">
            Elige opciones para ver la vista previa
          </text>
        )}
      </svg>
    </div>
  );
}
