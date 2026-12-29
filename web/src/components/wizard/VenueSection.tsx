import { useMemo } from 'react';

// Constantes de tu referencia CBC/ARENA (Instrução Técnica 12/2011)
const ROW_RISE_M = 0.22;     // contrahuella
const ROW_TREAD_M = 0.85;    // huella
const RAILING_M = 1.1;       // guarda-corpo min 1.10m
const YELLOW_STRIP_M = 0.06; // faixa amarela min 5cm

type Theme = 'light' | 'dark';

interface Props {
  layout: any;
  theme?: Theme;
  height?: number;
  showCirculation?: boolean;
  title?: string;
}

interface TierModel {
  levelId: string;
  name: string;
  baseElevation: number;
  rows: number;
  cols: number;
  width: number;
  height: number;
  topElevation: number;
  color: string;
  xStart: number;
}

export default function VenueSection({
  layout,
  theme = 'light',
  height = 360,
  showCirculation = false,
  title = 'Corte de sección',
}: Props) {
  const isDark = theme === 'dark';

  const model = useMemo(() => {
    if (!layout) return null;
    const levels: any[] = (layout.levels || []).slice().sort((a: any, b: any) => (a.elevation || 0) - (b.elevation || 0));
    const elements: any[] = layout.elements || [];

    const tiers: TierModel[] = [];
    for (const lvl of levels) {
      const blocks = elements.filter((e: any) => e.type === 'seatBlock' && e.levelId === lvl.id);
      if (!blocks.length) continue;
      const main = blocks.reduce((best: any, b: any) =>
        ((b.rows || 0) * (b.cols || 0)) > ((best.rows || 0) * (best.cols || 0)) ? b : best,
        blocks[0]
      );
      const rows = Math.max(1, Math.min(main.rows || 10, 25));
      const cols = main.cols || 0;
      const baseElevation = lvl.elevation || 0;
      const width = rows * ROW_TREAD_M;
      const heightT = rows * ROW_RISE_M;
      tiers.push({
        levelId: lvl.id,
        name: lvl.name || `Nivel ${(lvl.order || 0) + 1}`,
        baseElevation,
        rows,
        cols,
        width,
        height: heightT,
        topElevation: baseElevation + heightT,
        color: main.placeType?.color || '#3b82f6',
        xStart: 0,
      });
    }
    if (!tiers.length) return null;

    const STAGE_W = 4;
    const GAP_AFTER_STAGE = 1.5;
    let maxX = STAGE_W + GAP_AFTER_STAGE;
    for (const t of tiers) {
      t.xStart = STAGE_W + GAP_AFTER_STAGE;
      maxX = Math.max(maxX, t.xStart + t.width);
    }
    const totalWidth = maxX;
    const maxElevation = Math.max(...tiers.map(t => t.topElevation), 4);

    return {
      tiers,
      stage: { x: 0, width: STAGE_W, height: 1.6 },
      totalWidth,
      maxElevation,
    };
  }, [layout]);

  if (!model) {
    return (
      <div className={`rounded-xl border p-6 text-center text-sm ${isDark ? 'bg-[#0a0a0a] border-[#222] text-gray-400' : 'bg-white border-gray-200 text-gray-500'}`}>
        Sin datos para mostrar el corte de sección
      </div>
    );
  }

  const svgW = 900;
  const svgH = height;
  const mL = 44, mR = 16, mT = 26, mB = 26;
  const availW = svgW - mL - mR;
  const availH = svgH - mT - mB;
  const scale = Math.min(availW / model.totalWidth, availH / (model.maxElevation + 1.5));
  const yBase = svgH - mB;
  const X = (m: number) => mL + m * scale;
  const Y = (e: number) => yBase - e * scale;

  const bg = isDark ? '#0b0b0d' : '#ffffff';
  const fg = isDark ? '#f2f2f3' : '#111827';
  const muted = isDark ? '#a3a3aa' : '#6b7280';
  const line = isDark ? '#26262b' : '#e5e7eb';
  const ground = isDark ? '#1a1a1f' : '#f1f5f9';
  const rail = isDark ? '#6b7280' : '#94a3b8';
  const yellow = '#facc15';
  const stageFill = isDark ? '#1e293b' : '#cbd5e1';

  return (
    <div className="rounded-xl border overflow-hidden" style={{ background: bg, borderColor: line }}>
      <div className="flex items-center justify-between px-4 py-2 border-b flex-wrap gap-2" style={{ borderColor: line }}>
        <span className="text-sm font-medium" style={{ color: fg }}>{title}</span>
        <span className="text-[11px]" style={{ color: muted }}>
          {model.tiers.length} {model.tiers.length === 1 ? 'nivel' : 'niveles'} · huella {ROW_TREAD_M}m · contrahuella {ROW_RISE_M}m · baranda {RAILING_M}m
        </span>
      </div>

      <svg viewBox={`0 0 ${svgW} ${svgH}`} width="100%" height={svgH} style={{ display: 'block' }}>
        <rect x={0} y={yBase} width={svgW} height={mB} fill={ground} />
        <line x1={0} x2={svgW} y1={yBase} y2={yBase} stroke={fg} strokeWidth={1.2} />

        {Array.from({ length: Math.ceil(model.maxElevation) + 1 }, (_, i) => i)
          .filter(e => e > 0)
          .map(e => (
            <g key={`el-${e}`}>
              <line x1={mL} x2={svgW - mR} y1={Y(e)} y2={Y(e)} stroke={line} strokeDasharray="2 4" strokeWidth={0.5} />
              <text x={mL - 4} y={Y(e) + 3} textAnchor="end" fontSize={8} fill={muted}>{e}m</text>
            </g>
          ))}

        <rect x={X(0)} y={Y(model.stage.height)} width={model.stage.width * scale} height={model.stage.height * scale}
          fill={stageFill} stroke={fg} strokeWidth={1} rx={2} />
        <text x={X(model.stage.width / 2)} y={Y(model.stage.height) - 5} textAnchor="middle"
          fontSize={10} fill={fg} fontWeight={600}>Escenario</text>

        {model.tiers.map((t, i) => {
          const pts: string[] = [];
          pts.push(`M ${X(t.xStart)} ${Y(t.baseElevation)}`);
          for (let r = 0; r < t.rows; r++) {
            const rX = t.xStart + r * ROW_TREAD_M;
            const rY = t.baseElevation + (r + 1) * ROW_RISE_M;
            pts.push(`L ${X(rX)} ${Y(rY)}`);
            pts.push(`L ${X(rX + ROW_TREAD_M)} ${Y(rY)}`);
          }
          pts.push(`L ${X(t.xStart + t.rows * ROW_TREAD_M)} ${Y(t.baseElevation)}`);
          pts.push(`L ${X(t.xStart)} ${Y(t.baseElevation)}`);
          pts.push('Z');

          const backX = X(t.xStart + t.rows * ROW_TREAD_M);
          const backTopY = Y(t.topElevation + RAILING_M);
          const frontX = X(t.xStart);
          const frontTopY = Y(t.baseElevation + RAILING_M);

          return (
            <g key={t.levelId + '-' + i}>
              <path d={pts.join(' ')} fill={`${t.color}20`} stroke={t.color} strokeWidth={1.2} strokeLinejoin="round" />

              {Array.from({ length: t.rows }, (_, r) => {
                const rX = t.xStart + r * ROW_TREAD_M;
                const rY = t.baseElevation + (r + 1) * ROW_RISE_M;
                return (
                  <line key={`ys-${r}`}
                    x1={X(rX)} x2={X(rX + YELLOW_STRIP_M)}
                    y1={Y(rY)} y2={Y(rY)}
                    stroke={yellow} strokeWidth={2.5} />
                );
              })}

              <line x1={frontX} x2={frontX} y1={Y(t.baseElevation)} y2={frontTopY} stroke={rail} strokeWidth={1.2} />
              <line x1={frontX - 2} x2={frontX + 2} y1={frontTopY} y2={frontTopY} stroke={rail} strokeWidth={1.2} />
              <line x1={backX} x2={backX} y1={Y(t.topElevation)} y2={backTopY} stroke={rail} strokeWidth={1.2} />
              <line x1={backX - 2} x2={backX + 2} y1={backTopY} y2={backTopY} stroke={rail} strokeWidth={1.2} />

              <text x={X(t.xStart) + 2} y={backTopY - 8} fontSize={10} fill={fg} fontWeight={600}>{t.name}</text>
              <text x={X(t.xStart) + 2} y={backTopY + 2} fontSize={8} fill={muted}>
                {t.rows}×{t.cols} · base {t.baseElevation}m
              </text>

              {showCirculation && (
                <g opacity={0.85}>
                  <path
                    d={`M ${X(t.xStart - 0.7)} ${Y(t.baseElevation + 0.25)} L ${X(t.xStart - 0.2)} ${Y(t.baseElevation + 0.25)} L ${X(t.xStart + 0.4)} ${Y(t.baseElevation + 1.6)}`}
                    stroke={t.color}
                    strokeWidth={1.6}
                    fill="none"
                    strokeDasharray="4 2"
                    strokeLinecap="round"
                  />
                </g>
              )}
            </g>
          );
        })}
      
        {/* Person silhouettes for scale */}
        {model.tiers.map((t, i) => {
          const ph = 1.7 * scale;
          const pw = 0.42 * scale;
          const x = X(t.xStart) + 4;
          const y = Y(t.baseElevation);
          return (
            <g key={`p-${i}`} opacity={0.5}>
              <circle cx={x} cy={y - ph + pw * 0.55} r={pw * 0.42} fill={fg} />
              <rect x={x - pw * 0.4} y={y - ph + pw * 0.9} width={pw * 0.8} height={ph - pw * 0.9} rx={pw * 0.2} fill={fg} />
            </g>
          );
        })}
        {(() => {
          const ph = 1.7 * scale;
          const pw = 0.42 * scale;
          const x = X(model.stage.width / 2);
          const y = Y(model.stage.height);
          return (
            <g opacity={0.5}>
              <circle cx={x} cy={y - ph + pw * 0.55} r={pw * 0.42} fill={fg} />
              <rect x={x - pw * 0.4} y={y - ph + pw * 0.9} width={pw * 0.8} height={ph - pw * 0.9} rx={pw * 0.2} fill={fg} />
            </g>
          );
        })()}
</svg>
    </div>
  );
}
