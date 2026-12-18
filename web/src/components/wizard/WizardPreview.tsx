import { useState } from 'react';
import { WizardData, DEFAULT_DIMENSIONS, FIELD_DIMENSIONS } from '../../data/venuePresets';
import { calculateCapacity, metersToPxScale } from '../../data/wizardCalc';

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
  const [showGrid, setShowGrid] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showSeats, setShowSeats] = useState(true);

  const dims = data.container_dimensions || DEFAULT_DIMENSIONS[data.location_type || 'other'] || { width_m: 25, height_m: 20 };
  const W = dims.width_m;
  const H = dims.height_m;

  const VW = 460;
  const VH = 260;
  const padX = 40;
  const padY = 24;

  // Escala real: 1m = N px dentro del viewbox
  const scale = metersToPxScale(W, H, VW, VH, padX, padY);
  const drawW = W * scale;
  const drawH = H * scale;
  const cx = VW / 2;
  const cy = VH / 2;
  const left = cx - drawW / 2;
  const top = cy - drawH / 2;

  const shape = data.container_shape || 'rectangular';
  const zones = data.zones || [];
  const curves = data.curves || [];
  const rows = data.rows || [];
  const exits = data.exits || [];
  const stageSeats = data.stage_seats || [];
  const stage = data.stage_config;
  const isSports = data.event_kind === 'sports';
  const stagePos = stage?.position || 'front';

  const report = calculateCapacity(data);

  const bbox = { x: left, y: top, w: drawW, h: drawH };
  const mx = (m: number) => left + m * scale;
  const my = (m: number) => top + m * scale;

  // ─── Contenedor ───────────────────────────────────────────
  const renderContainer = () => {
    const stroke = report.fits ? '#3B82F6' : '#F87171';
    const fill = report.fits ? 'rgba(59, 130, 246, 0.04)' : 'rgba(248, 113, 113, 0.05)';
    if (shape === 'circular_bowl') {
      return <ellipse cx={cx} cy={cy} rx={drawW / 2} ry={drawH / 2} fill={fill} stroke={stroke} strokeWidth={2} strokeDasharray="6 4" />;
    }
    if (shape === 'horseshoe') {
      const R = drawH / 2;
      const straight = drawW / 2 - R * 0.7;
      const path = `M ${cx - straight},${my(H * 0.35)} A ${R},${R} 0 0,1 ${cx + straight},${my(H * 0.35)} L ${cx + straight},${my(H)} L ${cx - straight},${my(H)} Z`;
      return <path d={path} fill={fill} stroke={stroke} strokeWidth={2} strokeDasharray="6 4" />;
    }
    if (shape === 'octagonal') {
      const c = Math.min(drawW, drawH) * 0.15;
      const pts = [
        [left + c, top], [left + drawW - c, top],
        [left + drawW, top + c], [left + drawW, top + drawH - c],
        [left + drawW - c, top + drawH], [left + c, top + drawH],
        [left, top + drawH - c], [left, top + c],
      ].map((p) => p.join(',')).join(' ');
      return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={2} strokeDasharray="6 4" />;
    }
    return <rect x={left} y={top} width={drawW} height={drawH} rx={10} fill={fill} stroke={stroke} strokeWidth={2} strokeDasharray={shape === 'custom' ? '6 4' : '0'} />;
  };

  // ─── Escenario / Cancha (con mínimo visual) ───────────────
  const renderStage = () => {
    if (!stage && !isSports) return null;

    if (isSports) {
      const fd = FIELD_DIMENSIONS[stage?.field_type || data.event_subtype || 'soccer'] || FIELD_DIMENSIONS.other_sport;
      const fw = Math.max(30, fd.width_m * scale);   // mínimo 30px
      const fh = Math.max(20, fd.length_m * scale);  // mínimo 20px
      // Escala manteniendo ratio si excede
      const ratio = fd.width_m / Math.max(fd.length_m, 1);
      let fw2 = Math.min(fw, drawW * 0.62);
      let fh2 = fw2 / ratio;
      if (fh2 > drawH * 0.7) { fh2 = drawH * 0.7; fw2 = fh2 * ratio; }
      const fx = cx - fw2 / 2;
      const fy = cy - fh2 / 2;
      return (
        <g>
          <rect x={fx} y={fy} width={fw2} height={fh2} rx={4} fill="rgba(34,197,94,0.2)" stroke="#22C55E" strokeWidth={1.5} />
          <line x1={cx} y1={fy} x2={cx} y2={fy + fh2} stroke="#22C55E" strokeWidth={1} strokeDasharray="3 2" />
          <circle cx={cx} cy={cy} r={Math.min(fw2, fh2) * 0.14} fill="none" stroke="#22C55E" strokeWidth={1} />
          {showLabels && (
            <>
              <rect x={cx - 34} y={fy + fh2 + 3} width={68} height={13} rx={3} fill="rgba(0,0,0,0.85)" />
              <text x={cx} y={fy + fh2 + 12} textAnchor="middle" fontSize={8} fill="#86efac" fontWeight={600}>
                {fd.width_m}×{fd.length_m}m
              </text>
            </>
          )}
        </g>
      );
    }

    // Cultural: escenario (mínimo visual 40×14px)
    const swRaw = (stage?.width_m || 15) * scale;
    const shRaw = (stage?.depth_m || 10) * scale;
    const sw = Math.max(40, Math.min(swRaw, drawW * 0.5));
    const sh = Math.max(14, Math.min(shRaw, drawH * 0.25));

    let sx = cx - sw / 2;
    let sy = my(H * 0.06);
    if (stagePos === 'back') sy = my(H * 0.94) - sh;
    else if (stagePos === 'center') sy = cy - sh / 2;
    else if (stagePos === 'thrust') sy = my(H * 0.06);

    return (
      <g>
        <rect x={sx} y={sy} width={sw} height={sh} rx={4} fill="rgba(249,115,22,0.5)" stroke="#F97316" strokeWidth={1.8} />
        {stagePos === 'thrust' && (
          <rect x={cx - sw * 0.22} y={sy + sh} width={sw * 0.44} height={Math.max(10, drawH * 0.14)} fill="rgba(249,115,22,0.25)" stroke="#F97316" strokeWidth={1} strokeDasharray="3 2" />
        )}
        {stagePos === 'center' && (
          <ellipse cx={cx} cy={cy} rx={sw / 2 + 6} ry={sh / 2 + 6} fill="none" stroke="#F97316" strokeWidth={1} strokeDasharray="3 3" opacity={0.6} />
        )}
        {showLabels && (
          <text x={cx} y={sy + sh / 2 + 3} textAnchor="middle" fontSize={8} fill="#fff" fontWeight={700}>
            ESCENARIO
          </text>
        )}
      </g>
    );
  };

  // ─── Zonas: dibuja cada zona en el espacio que le corresponde ───
  const renderZones = () => {
    if (zones.length === 0) return null;

    const patterns = curves.map((c) => c.pattern).filter(Boolean);
    const dominant = patterns[0] || (shape === 'circular_bowl' ? 'arcs' : shape === 'horseshoe' ? 'fan' : 'straight');
    const isCurved = dominant !== 'straight';
    const isBowl = dominant === 'bowl_360';
    const isArcs = dominant === 'arcs';
    const isFan = dominant === 'fan' || dominant === 'fan_with_center';
    const isRadial = dominant === 'radial_sectors';
    const isCenter = stagePos === 'center' || stagePos === 'arena_360';

    // 1) Anillos concéntricos (arcs / bowl_360)
    if (isCurved && (isBowl || isArcs)) {
      const maxR = Math.min(drawW, drawH) * 0.42;
      const stageAreaM = isCenter
        ? Math.max((stage?.width_m || 15) / 2, (stage?.depth_m || 10) / 2) + 3
        : 6;
      const innerStart = stageAreaM * scale;
      const ringGap = 3;
      const totalAvail = maxR - innerStart;
      const ringW = Math.max(8, (totalAvail / Math.max(zones.length, 1)) - ringGap);

      return zones.map((z, idx) => {
        const rIn = innerStart + idx * (ringW + ringGap);
        const rOut = rIn + ringW;
        const rMid = (rIn + rOut) / 2;
        const startDeg = isBowl || isCenter ? 0 : 205;
        const endDeg = isBowl || isCenter ? 360 : 335;
        const sR = (startDeg * Math.PI) / 180;
        const eR = (endDeg * Math.PI) / 180;
        const x1 = cx + Math.cos(sR) * rIn;
        const y1 = cy + Math.sin(sR) * rIn;
        const x2 = cx + Math.cos(sR) * rOut;
        const y2 = cy + Math.sin(sR) * rOut;
        const x3 = cx + Math.cos(eR) * rOut;
        const y3 = cy + Math.sin(eR) * rOut;
        const x4 = cx + Math.cos(eR) * rIn;
        const y4 = cy + Math.sin(eR) * rIn;
        const large = endDeg - startDeg > 180 ? 1 : 0;
        const d = `M ${x1},${y1} L ${x2},${y2} A ${rOut},${rOut} 0 ${large},1 ${x3},${y3} L ${x4},${y4} A ${rIn},${rIn} 0 ${large},0 ${x1},${y1} Z`;
        const midR = (sR + eR) / 2;
        const lx = cx + Math.cos(midR) * rMid;
        const ly = cy + Math.sin(midR) * rMid;
        const rowC = rows.find((r) => r.zone_id === z.id);
        const drawDots = showSeats && step >= 6 && rowC && ringW > 10 && (rowC.seats_per_row * rowC.row_count) <= 200;

        return (
          <g key={z.id}>
            <path d={d} fill={z.color} fillOpacity={0.32} stroke={z.color} strokeWidth={1.5} />
            {drawDots && Array.from({ length: Math.min(rowC!.row_count, 6) }).map((_, r) => {
              const ang = sR + ((eR - sR) * (r + 1)) / (Math.min(rowC!.row_count, 6) + 1);
              const rr = rIn + (ringW * (r + 1)) / (Math.min(rowC!.row_count, 6) + 1);
              return Array.from({ length: Math.min(rowC!.seats_per_row, 12) }).map((_, c) => {
                const ccx = cx + Math.cos(ang) * rr + (c - 5) * 3;
                const ccy = cy + Math.sin(ang) * rr;
                return <circle key={`${r}-${c}`} cx={ccx} cy={ccy} r={1.4} fill={z.color} opacity={0.85} />;
              });
            })}
            {showLabels && (
              <>
                <rect x={lx - 24} y={ly - 7} width={48} height={13} rx={3} fill="rgba(0,0,0,0.75)" />
                <text x={lx} y={ly + 2.5} textAnchor="middle" fontSize={7.5} fill="#fff" fontWeight={600}>
                  {z.name.slice(0, 12)}
                </text>
              </>
            )}
          </g>
        );
      });
    }

    // 2) Cuñas (fan / fan_with_center / radial_sectors)
    if (isCurved && (isFan || isRadial)) {
      const totalDeg = isCenter ? 360 : 180;
      const startBase = isCenter ? 0 : 180;
      const secDeg = totalDeg / zones.length;
      const gapDeg = 3;
      const maxR = Math.min(drawW, drawH) * 0.42;
      const innerR = Math.max(14, (stagePos === 'front' || stagePos === 'back') ? 10 : 20);

      return zones.map((z, idx) => {
        const sd = startBase + idx * secDeg + gapDeg / 2;
        const ed = startBase + (idx + 1) * secDeg - gapDeg / 2;
        const sR = (sd * Math.PI) / 180;
        const eR = (ed * Math.PI) / 180;
        const x1 = cx + Math.cos(sR) * innerR;
        const y1 = cy + Math.sin(sR) * innerR;
        const x2 = cx + Math.cos(sR) * maxR;
        const y2 = cy + Math.sin(sR) * maxR;
        const x3 = cx + Math.cos(eR) * maxR;
        const y3 = cy + Math.sin(eR) * maxR;
        const x4 = cx + Math.cos(eR) * innerR;
        const y4 = cy + Math.sin(eR) * innerR;
        const large = ed - sd > 180 ? 1 : 0;
        const d = `M ${x1},${y1} L ${x2},${y2} A ${maxR},${maxR} 0 ${large},1 ${x3},${y3} L ${x4},${y4} A ${innerR},${innerR} 0 ${large},0 ${x1},${y1} Z`;
        const midR = (sR + eR) / 2;
        const rMid = (innerR + maxR) / 2;
        const lx = cx + Math.cos(midR) * rMid;
        const ly = cy + Math.sin(midR) * rMid;
        return (
          <g key={z.id}>
            <path d={d} fill={z.color} fillOpacity={0.34} stroke={z.color} strokeWidth={1.5} />
            {showLabels && (
              <>
                <rect x={lx - 24} y={ly - 7} width={48} height={13} rx={3} fill="rgba(0,0,0,0.75)" />
                <text x={lx} y={ly + 2.5} textAnchor="middle" fontSize={7.5} fill="#fff" fontWeight={600}>
                  {z.name.slice(0, 12)}
                </text>
              </>
            )}
          </g>
        );
      });
    }

    // 3) Grid rectangular (straight)
    const cols = Math.min(2, Math.max(1, Math.ceil(zones.length / 2)));
    const rowsN = Math.ceil(zones.length / cols);
    const areaTop = top + drawH * 0.28;
    const areaH = drawH * 0.68;
    const cellW = (drawW * 0.86) / cols;
    const cellH = areaH / Math.max(1, rowsN);
    const startX = left + drawW * 0.07;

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
      const dotCols = Math.min(seatCols, Math.max(2, Math.floor(bw / 7)));
      const dotRows = Math.min(seatRows, Math.max(2, Math.floor(bh / 7)));
      const tooTiny = bw < 30 || bh < 20;

      return (
        <g key={z.id}>
          <rect x={bx - bw / 2} y={by - bh / 2} width={bw} height={bh} rx={4}
            fill={z.color} fillOpacity={isStanding ? 0.28 : 0.18} stroke={z.color} strokeWidth={1.5}
            strokeDasharray={isStanding ? '3 2' : '0'} />
          {!isStanding && showSeats && !tooTiny && step >= 6 &&
            Array.from({ length: dotRows }).map((_, r) =>
              Array.from({ length: dotCols }).map((_, c) => {
                const dx = bx - bw / 2 + (bw / (dotCols + 1)) * (c + 1);
                const dy = by - bh / 2 + (bh / (dotRows + 1)) * (r + 1);
                return <circle key={`${r}-${c}`} cx={dx} cy={dy} r={1.6} fill={z.color} opacity={0.88} />;
              })
            )}
          {showLabels && !tooTiny && (
            <>
              <rect x={bx - 26} y={by - bh / 2 - 12} width={52} height={12} rx={3} fill="rgba(0,0,0,0.75)" />
              <text x={bx} y={by - bh / 2 - 3} textAnchor="middle" fontSize={7.5} fill="#fff" fontWeight={600}>
                {z.name.slice(0, 11)}
              </text>
            </>
          )}
        </g>
      );
    });
  };

  // ─── Salidas (mínimo 8px radio) ────────────────────────────
  const renderExits = () => {
    if (exits.length === 0) return null;
    return exits.map((ex, i) => {
      const exX = bbox.x + (ex.x_pct / 100) * bbox.w;
      const exY = bbox.y + (ex.y_pct / 100) * bbox.h;
      const color = EXIT_COLORS[ex.type] || '#fff';
      const r = Math.max(7, Math.min(10, scale * 1.2));
      return (
        <g key={i}>
          <circle cx={exX} cy={exY} r={r} fill={color} stroke="#fff" strokeWidth={1.2} />
          <text x={exX} y={exY + 2.5} textAnchor="middle" fontSize={7} fill="#fff" fontWeight={700}>E</text>
          {showLabels && (
            <text x={exX} y={exY - r - 3} textAnchor="middle" fontSize={7} fill={color}>{ex.label.slice(0, 9)}</text>
          )}
        </g>
      );
    });
  };

  // ─── Asientos removibles ──────────────────────────────────
  const renderStageSeats = () => {
    if (stageSeats.length === 0 || step < 8) return null;
    const baseY = isSports ? my(H * 0.85) : (stagePos === 'back' ? my(H * 0.7) : my(H * 0.28));
    return stageSeats.map((s, i) => (
      <g key={i}>
        <rect x={cx - 45 + i * 50} y={baseY} width={44} height={16} rx={3}
          fill="rgba(250,204,21,0.18)" stroke="#FACC15" strokeWidth={1} strokeDasharray="3 2" />
        {showLabels && (
          <text x={cx - 23 + i * 50} y={baseY + 11} textAnchor="middle" fontSize={7} fill="#fde047">
            {s.type.slice(0, 6)}
          </text>
        )}
      </g>
    ));
  };

  // ─── Header de estado ─────────────────────────────────────
  const capacityLabel = report.fits
    ? `${report.configuredSeats} / ${report.maxSeats} personas`
    : `⚠ ${report.configuredSeats} / ${report.maxSeats} (excedido)`;

  return (
    <div className="w-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-1.5 px-1">
        <span className="text-[10px] uppercase tracking-widest text-gray-500">Vista previa en vivo</span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setShowGrid(!showGrid)}
            className={`text-[10px] px-2 py-0.5 rounded border transition ${showGrid ? 'bg-blue-900/40 border-blue-700 text-blue-200' : 'bg-[#0a0a0a] border-[#222] text-gray-500'}`}
            title="Mostrar/ocultar grid"
          >⊞ grid</button>
          <button
            onClick={() => setShowLabels(!showLabels)}
            className={`text-[10px] px-2 py-0.5 rounded border transition ${showLabels ? 'bg-blue-900/40 border-blue-700 text-blue-200' : 'bg-[#0a0a0a] border-[#222] text-gray-500'}`}
            title="Mostrar/ocultar etiquetas"
          >🏷 labels</button>
          <button
            onClick={() => setShowSeats(!showSeats)}
            className={`text-[10px] px-2 py-0.5 rounded border transition ${showSeats ? 'bg-blue-900/40 border-blue-700 text-blue-200' : 'bg-[#0a0a0a] border-[#222] text-gray-500'}`}
            title="Mostrar/ocultar puntos de asiento"
          >◉ asientos</button>
        </div>
      </div>

      {/* SVG */}
      <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full h-auto max-h-[230px] rounded-lg bg-[#060910] border border-[#1e293b]">
        {showGrid && (
          <>
            <defs>
              <pattern id="wgrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#131c2e" strokeWidth="0.7" />
              </pattern>
            </defs>
            <rect width={VW} height={VH} fill="url(#wgrid)" />
          </>
        )}

        {renderContainer()}
        {renderZones()}
        {renderStage()}
        {renderStageSeats()}
        {renderExits()}

        {/* Hints */}
        {zones.length === 0 && !isSports && !stage && (
          <text x={cx} y={cy} textAnchor="middle" fontSize={10} fill="#475569">
            Elige opciones para ver la vista previa
          </text>
        )}
      </svg>

      {/* Footer con capacidad */}
      <div className="flex items-center justify-between mt-1 px-1 text-[10px]">
        <span className="text-gray-500">
          {W}m × {H}m · {shape} · {zones.length} zona(s) · 1m ≈ {scale.toFixed(1)}px
        </span>
        <span className={report.fits ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>
          {capacityLabel}
        </span>
      </div>

      {/* Warning + sugerencia */}
      {!report.fits && report.warning && (
        <div className="mt-1.5 bg-red-900/25 border border-red-700/60 rounded-lg px-2.5 py-1.5 text-[11px] text-red-300">
          {report.warning}
          {report.suggestedRows && (
            <span className="block text-red-200/70 mt-0.5">
              Sugerencia: ~{report.suggestedRows} filas × {report.suggestedSeatsPerRow} asientos por zona
            </span>
          )}
        </div>
      )}
    </div>
  );
}
