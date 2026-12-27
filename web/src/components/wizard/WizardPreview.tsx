import { useEffect, useState } from 'react';
import { WizardData, DEFAULT_DIMENSIONS, FIELD_DIMENSIONS, suggestCurvePattern } from '../../data/venuePresets';
import { calculateCapacity, metersToPxScale } from '../../data/wizardCalc';
import { getFieldSvg } from '../../data/sportsFieldsMap';
import {
  containerOutline, ringPath, rectPath, innerFraction, wedgePath, labelMid,
} from '../../data/zoneGeometry';

interface Props {
  data: WizardData;
  step: number;
}

const EXIT_COLORS: Record<string, string> = {
  main: '#3B82F6', emergency: '#EF4444', vip: '#8B5CF6', stage: '#F97316', accessible: '#22C55E',
};

const EXIT_ICON_MAP: Record<string, string> = {
  main: '/icons/exit.svg',
  emergency: '/icons/exit-emergency.svg',
  vip: '/icons/vip.svg',
  stage: '/icons/stage.svg',
  accessible: '/icons/accessible.svg',
};

export default function WizardPreview({ data, step }: Props) {
  const [showGrid, setShowGrid] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [showSeats, setShowSeats] = useState(true);
  const [fieldSvgPath, setFieldSvgPath] = useState<string | null>(null);

  const dims = data.container_dimensions || DEFAULT_DIMENSIONS[data.location_type || 'other'] || { width_m: 25, height_m: 20 };
  const W = dims.width_m;
  const H = dims.height_m;

  const VW = 460;
  const VH = 260;
  const padX = 40;
  const padY = 24;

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
  const isCenter = stagePos === 'center';

  useEffect(() => {
    if (!isSports) { setFieldSvgPath(null); return; }
    const ft = stage?.field_type || data.event_subtype || 'soccer';
    let active = true;
    getFieldSvg(ft).then((p) => { if (active) setFieldSvgPath(p); });
    return () => { active = false; };
  }, [isSports, stage?.field_type, data.event_subtype]);

  const report = calculateCapacity(data);

  // Stage dimensions (metros)
  let stageWM = stage?.width_m || 15;
  let stageDM = stage?.depth_m || 10;
  if (isSports) {
    const fd = FIELD_DIMENSIONS[stage?.field_type || data.event_subtype || 'soccer'] || FIELD_DIMENSIONS.other_sport;
    stageWM = fd.width_m;
    stageDM = fd.length_m;
  }

  // Stage rect en el viewbox (computed)
  const stageRect = (() => {
    if (isSports) {
      const ratio = stageWM / Math.max(stageDM, 1);
      let fw = Math.min(stageWM * scale, drawW * 0.55);
      let fh = fw / ratio;
      if (fh > drawH * 0.6) { fh = drawH * 0.6; fw = fh * ratio; }
      return { x: cx - fw / 2, y: cy - fh / 2, w: fw, h: fh };
    }
    const sw = Math.max(36, Math.min(stageWM * scale, drawW * 0.42));
    const sh = Math.max(12, Math.min(stageDM * scale, drawH * 0.22));
    let sx = cx - sw / 2;
    let sy = top + drawH * 0.06;
    if (stagePos === 'back') sy = top + drawH * 0.94 - sh;
    else if (isCenter) sy = cy - sh / 2;
    return { x: sx, y: sy, w: sw, h: sh };
  })();

  // Inner start fraction: justo fuera del stage
  const innerT = innerFraction(W, H, stageWM, stageDM);

  // Patrón dominante (usamos el primer patrón presente o el sugerido)
  const dominantPattern = (() => {
    const first = curves.find((c) => c.pattern)?.pattern;
    if (first) return first;
    return suggestCurvePattern(shape);
  })();

  const bbox = { x: left, y: top, w: drawW, h: drawH };
  const my = (m: number) => top + m * scale;

  // ─── Contenedor ────────────────────────────────────────────
  const renderContainer = () => {
    const stroke = report.fits ? '#3B82F6' : '#F87171';
    const fill = report.fits ? 'rgba(59, 130, 246, 0.04)' : 'rgba(248, 113, 113, 0.05)';
    const outline = containerOutline(shape, cx, cy, drawW, drawH);
    return <path d={outline} fill={fill} stroke={stroke} strokeWidth={2} strokeDasharray="6 4" />;
  };

  // ─── Zonas compatibles con la forma ────────────────────────
  const renderZones = () => {
    if (zones.length === 0) return null;

    const n = zones.length;
    const isRingPattern = dominantPattern === 'arcs' || dominantPattern === 'bowl_360';
    const isStraight = dominantPattern === 'straight';
    const isRadial = dominantPattern === 'radial_sectors';
    const isFan = dominantPattern === 'fan' || dominantPattern === 'fan_with_center';

    // ─ 1) RINGS siguiendo la forma del contenedor
    if (isRingPattern) {
      const available = 1 - innerT;
      const tPer = available / n;
      return zones.map((z, i) => {
        const t0 = innerT + i * tPer;
        const t1 = t0 + tPer * 0.94;
        const path = ringPath(shape, cx, cy, drawW, drawH, t0, t1);
        const midT = (t0 + t1) / 2;
        const labelR = (midT * Math.min(drawW, drawH)) / 2;
        const lp = { x: cx, y: cy - labelR * 0.55 };  // arriba del anillo para no tapar stage

        return (
          <g key={z.id}>
            <path d={path} fill={z.color} fillOpacity={0.32} fillRule="evenodd" stroke={z.color} strokeWidth={1.5} />
            {showLabels && (
              <>
                <rect x={lp.x - 24} y={lp.y - 7} width={48} height={13} rx={3} fill="rgba(0,0,0,0.82)" />
                <text x={lp.x} y={lp.y + 2.5} textAnchor="middle" fontSize={7.5} fill="#fff" fontWeight={600}>
                  {z.name.slice(0, 12)}
                </text>
              </>
            )}
          </g>
        );
      });
    }

    // ─ 2) BANDAS rectas (clipped a la forma)
    if (isStraight) {
      const bandH = drawH / n;
      return zones.map((z, i) => {
        const y0 = top + i * bandH;
        return (
          <g key={z.id}>
            <rect x={left} y={y0 + 1} width={drawW} height={bandH - 2} fill={z.color} fillOpacity={0.32} stroke={z.color} strokeWidth={1.5} />
            {showLabels && (
              <>
                <rect x={cx - 24} y={y0 + bandH / 2 - 7} width={48} height={13} rx={3} fill="rgba(0,0,0,0.82)" />
                <text x={cx} y={y0 + bandH / 2 + 2.5} textAnchor="middle" fontSize={7.5} fill="#fff" fontWeight={600}>
                  {z.name.slice(0, 12)}
                </text>
              </>
            )}
          </g>
        );
      });
    }

    // ─ 3) WEDGES (radial / fan) — se dibujan grandes, el clipPath del contenedor las recorta
    if (isRadial || isFan) {
      const totalDeg = isFan && !isCenter ? 180 : 360;
      const startBase = isFan && !isCenter ? 180 : 0;
      const secDeg = totalDeg / n;
      const rIn = innerT * Math.min(drawW, drawH) / 2;
      const rOut = Math.max(drawW, drawH) * 1.2;  // sobrepasa → clip recorta

      return zones.map((z, i) => {
        const a0 = startBase + i * secDeg + 1.5;
        const a1 = a0 + secDeg - 3;
        const d = wedgePath(cx, cy, rIn, rOut, a0, a1);
        const midDeg = (a0 + a1) / 2;
        const rMid = rIn + (Math.min(drawW, drawH) * 0.42 - rIn) / 2;
        const lp = labelMid(cx, cy, rMid, (midDeg * Math.PI) / 180);

        return (
          <g key={z.id}>
            <path d={d} fill={z.color} fillOpacity={0.34} stroke={z.color} strokeWidth={1.5} />
            {showLabels && (
              <>
                <rect x={lp.x - 24} y={lp.y - 7} width={48} height={13} rx={3} fill="rgba(0,0,0,0.82)" />
                <text x={lp.x} y={lp.y + 2.5} textAnchor="middle" fontSize={7.5} fill="#fff" fontWeight={600}>
                  {z.name.slice(0, 12)}
                </text>
              </>
            )}
          </g>
        );
      });
    }

    return null;
  };

  // ─── Escenario / Cancha (dibujado ÚLTIMO, opaco) ──────────
  const renderStage = () => {
    if (!stage && !isSports) return null;
    if (isSports) {
      const { x, y, w, h } = stageRect;
      if (fieldSvgPath) {
        const fieldSlug = stage?.field_type || data.event_subtype || 'soccer';
        const fieldPretty = fieldSlug.charAt(0).toUpperCase() + fieldSlug.slice(1).replace(/_/g, ' ');
        return (
          <g>
            <image href={fieldSvgPath} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid meet" />
            {showLabels && (
              <g>
                <rect x={cx - 32} y={cy - 7} width={64} height={14} rx={3} fill="rgba(0,0,0,0.78)" />
                <text x={cx} y={cy + 2.5} textAnchor="middle" fontSize={8} fill="#fff" fontWeight={700}>
                  {fieldPretty}
                </text>
              </g>
            )}
          </g>
        );
      }
      return (
        <g>
          <rect x={x} y={y} width={w} height={h} rx={4} fill="rgba(34,197,94,0.85)" stroke="#22C55E" strokeWidth={1.8} />
          <line x1={cx} y1={y} x2={cx} y2={y + h} stroke="#0a0a0a" strokeWidth={1} strokeDasharray="3 2" />
          <circle cx={cx} cy={cy} r={Math.min(w, h) * 0.14} fill="none" stroke="#0a0a0a" strokeWidth={1.2} />
          {showLabels && (
            <text x={cx} y={cy + 3} textAnchor="middle" fontSize={8} fill="#0a0a0a" fontWeight={800}>
              {stageWM}×{stageDM}m
            </text>
          )}
        </g>
      );
    }
    const { x, y, w, h } = stageRect;
    return (
      <g>
        <rect x={x} y={y} width={w} height={h} rx={4} fill="rgba(249,115,22,0.9)" stroke="#F97316" strokeWidth={1.8} />
        {stagePos === 'thrust' && (
          <rect x={cx - w * 0.22} y={y + h} width={w * 0.44} height={Math.max(10, drawH * 0.14)}
            fill="rgba(249,115,22,0.45)" stroke="#F97316" strokeWidth={1} strokeDasharray="3 2" />
        )}
        {showLabels && (
          <text x={cx} y={y + h / 2 + 3} textAnchor="middle" fontSize={8} fill="#0a0a0a" fontWeight={800}>
            ESCENARIO
          </text>
        )}
      </g>
    );
  };

  // ─── Salidas (dibujadas encima de todo, siempre visibles) ─
  const renderExits = () => {
    if (exits.length === 0) return null;
    return exits.map((ex, i) => {
      const exX = bbox.x + (ex.x_pct / 100) * bbox.w;
      const exY = bbox.y + (ex.y_pct / 100) * bbox.h;
      const color = EXIT_COLORS[ex.type] || '#fff';
      const icon = EXIT_ICON_MAP[ex.type];
      return (
        <g key={i}>
          {icon ? (
            <image href={icon} x={exX - 11} y={exY - 11} width={22} height={22} />
          ) : (
            <>
              <circle cx={exX} cy={exY} r={8} fill={color} stroke="#fff" strokeWidth={1.3} />
              <text x={exX} y={exY + 2.5} textAnchor="middle" fontSize={7.5} fill="#fff" fontWeight={800}>E</text>
            </>
          )}
          {showLabels && (
            <text x={exX} y={exY - 15} textAnchor="middle" fontSize={7} fill={color} fontWeight={600}>{ex.label.slice(0, 10)}</text>
          )}
        </g>
      );
    });
  };

  // ─── Asientos removibles ──────────────────────────────────
  const renderStageSeats = () => {
    if (stageSeats.length === 0 || step < 8) return null;
    const baseY = isSports ? stageRect.y + stageRect.h + 12 : (stagePos === 'back' ? stageRect.y - 26 : stageRect.y + stageRect.h + 10);
    return stageSeats.map((s, i) => (
      <g key={i}>
        <rect x={cx - 45 + i * 50} y={baseY} width={44} height={15} rx={3}
          fill="rgba(250,204,21,0.35)" stroke="#FACC15" strokeWidth={1} strokeDasharray="3 2" />
        {showLabels && (
          <text x={cx - 23 + i * 50} y={baseY + 11} textAnchor="middle" fontSize={7} fill="#fde047" fontWeight={600}>
            {s.type.slice(0, 6)}
          </text>
        )}
      </g>
    ));
  };

  const capacityLabel = report.fits
    ? `${report.configuredSeats} / ${report.maxSeats} personas`
    : `⚠ ${report.configuredSeats} / ${report.maxSeats}`;

  // ─── Render ──────────────────────────────────────────────
  const containerPath = containerOutline(shape, cx, cy, drawW, drawH);
  const stageClipPath = rectPath(stageRect.x, stageRect.y, stageRect.w, stageRect.h);

  return (
    <div className="w-full">
      {/* Toolbar */}
      <div className="flex items-center justify-between mb-1.5 px-1">
        <span className="text-[10px] uppercase tracking-widest text-gray-500">Vista previa en vivo</span>
        <div className="flex items-center gap-1">
          <button onClick={() => setShowGrid(!showGrid)}
            className={`text-[10px] px-2 py-0.5 rounded border transition ${showGrid ? 'bg-blue-900/40 border-blue-700 text-blue-200' : 'bg-white dark:bg-[#0a0a0a] border-gray-200 dark:border-[#222] text-gray-500'}`}>⊞ grid</button>
          <button onClick={() => setShowLabels(!showLabels)}
            className={`text-[10px] px-2 py-0.5 rounded border transition ${showLabels ? 'bg-blue-900/40 border-blue-700 text-blue-200' : 'bg-white dark:bg-[#0a0a0a] border-gray-200 dark:border-[#222] text-gray-500'}`}>🏷 labels</button>
          <button onClick={() => setShowSeats(!showSeats)}
            className={`text-[10px] px-2 py-0.5 rounded border transition ${showSeats ? 'bg-blue-900/40 border-blue-700 text-blue-200' : 'bg-white dark:bg-[#0a0a0a] border-gray-200 dark:border-[#222] text-gray-500'}`}>◉ asientos</button>
        </div>
      </div>

      <svg viewBox={`0 0 ${VW} ${VH}`} className="w-full h-auto max-h-[240px] rounded-lg bg-[#060910] border border-[#1e293b]">
        <defs>
          {showGrid && (
            <pattern id="wgrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#131c2e" strokeWidth="0.7" />
            </pattern>
          )}
          {/* Clip 1: contenedor (forma exacta) */}
          <clipPath id="container-clip">
            <path d={containerPath} />
          </clipPath>
          {/* Clip 2: contenedor menos escenario (evenodd) → zonas no pueden invadir stage */}
          <clipPath id="usable-clip">
            <path d={`${containerPath} ${stageClipPath}`} clipRule="evenodd" />
          </clipPath>
        </defs>

        {showGrid && <rect width={VW} height={VH} fill="url(#wgrid)" />}

        {/* Contenedor */}
        {renderContainer()}

        {/* Zonas: clip doble (contenedor ∩ ~stage) */}
        {(stage || isSports) ? (
          <g clipPath="url(#usable-clip)">{renderZones()}</g>
        ) : (
          <g clipPath="url(#container-clip)">{renderZones()}</g>
        )}

        {/* Escenario encima, opaco */}
        {renderStage()}

        {/* Removibles + salidas */}
        {renderStageSeats()}
        {renderExits()}

        {zones.length === 0 && !isSports && !stage && (
          <text x={cx} y={cy} textAnchor="middle" fontSize={10} fill="#475569">
            Elige opciones para ver la vista previa
          </text>
        )}
      </svg>

      <div className="flex items-center justify-between mt-1 px-1 text-[10px]">
        <span className="text-gray-500">
          {W}m × {H}m · {shape} · {zones.length} zona(s) · patrón: {dominantPattern} · 1m ≈ {scale.toFixed(1)}px
        </span>
        <span className={report.fits ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>
          {capacityLabel}
        </span>
      </div>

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
