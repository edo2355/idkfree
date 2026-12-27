import { useEffect, useState } from 'react';
import {
  ZoneConfig, CurveConfig, CURVE_PATTERNS, CURVE_DEFAULTS,
  suggestCurvePattern,
} from '../../data/venuePresets';

interface Props {
  containerShape?: string;
  zones: ZoneConfig[];
  initialCurves?: CurveConfig[];
  onComplete: (payload: { curves: CurveConfig[] }) => void;
  onBack: () => void;
  onLiveUpdate?: (patch: any) => void;
}

export default function Step5_Curves({ containerShape, zones, initialCurves, onComplete, onBack, onLiveUpdate }: Props) {
  const [curvesMap, setCurvesMap] = useState<Record<string, CurveConfig>>(() => {
    const map: Record<string, CurveConfig> = {};
    const sug = suggestCurvePattern(containerShape);
    for (const z of zones) {
      const existing = initialCurves?.find((c) => c.zone_id === z.id);
      map[z.id] = existing || {
        zone_id: z.id,
        pattern: sug,
        radius_m: CURVE_DEFAULTS.radius_m,
        sectors: CURVE_DEFAULTS.sectors,
        angle_deg: CURVE_DEFAULTS.angle_deg,
        sector_gap_deg: CURVE_DEFAULTS.sector_gap_deg,
      };
    }
    return map;
  });


  useEffect(() => {
    const arr = zones.map((z) => curvesMap[z.id]).filter(Boolean);
    onLiveUpdate?.({ curves: arr });
  }, [curvesMap]);

  const recommended = suggestCurvePattern(containerShape);

  const update = (zoneId: string, patch: Partial<CurveConfig>) => {
    setCurvesMap((prev) => ({ ...prev, [zoneId]: { ...prev[zoneId], ...patch } }));
  };

  const applyAll = (pattern: CurveConfig['pattern']) => {
    setCurvesMap((prev) => {
      const out: Record<string, CurveConfig> = {};
      for (const z of zones) {
        out[z.id] = { ...prev[z.id], pattern };
      }
      return out;
    });
  };

  const handleContinue = () => {
    const arr = zones.map((z) => curvesMap[z.id]).filter(Boolean);
    onComplete({ curves: arr });
  };

  return (
    <div>
      <div className="mb-5">
        <h2 className="text-2xl font-bold mb-1">¿Cómo se organizan las filas?</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm">
          Elige el patrón por zona: recto, arcos concéntricos, cuñas radiales o anillo 360°.
        </p>
      </div>

      <div className="mb-4 bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#222] rounded-xl p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs text-gray-600 dark:text-gray-400">Aplicar a todas las zonas:</div>
          <button
            onClick={() => applyAll(recommended)}
            className="text-[11px] px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-medium"
            title="Aplicar el patrón natural de este contenedor"
          >
            ⭐ Recomendado ({recommended})
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {CURVE_PATTERNS.map((p) => (
            <button
              key={p.value}
              onClick={() => applyAll(p.value)}
              className="text-xs bg-gray-100 dark:bg-[#1a1a1a] hover:bg-[#252525] border border-gray-300 dark:border-[#333] rounded-lg px-3 py-1.5 text-gray-900 dark:text-white"
            >
              {p.icon} {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3 mb-6">
        {zones.map((zone) => {
          const c = curvesMap[zone.id];
          if (!c) return null;
          const meta = CURVE_PATTERNS.find((p) => p.value === c.pattern);
          const isCurved = meta?.curved;
          return (
            <div key={zone.id} className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#222] rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: zone.color }} />
                <span className="font-semibold text-gray-900 dark:text-white">{zone.name}</span>
                <span className="text-xs text-gray-500">Nivel {zone.level}</span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-3">
                {CURVE_PATTERNS.map((p) => (
                  <button
                    key={p.value}
                    onClick={() => update(zone.id, { pattern: p.value })}
                    className={`relative text-left p-2 rounded-lg border transition ${
                      c.pattern === p.value
                        ? 'border-blue-500 bg-blue-900/20'
                        : 'border-gray-200 dark:border-[#222] bg-white dark:bg-black hover:border-gray-300 dark:hover:border-[#444]'
                    }`}
                  >
                    {p.value === recommended && (
                      <span className="absolute -top-1.5 -right-1.5 text-[8px] px-1.5 py-0.5 rounded bg-blue-600 text-white font-semibold">⭐</span>
                    )}
                    <div className="text-xs font-medium text-gray-900 dark:text-white">{p.icon} {p.label}</div>
                    <div className="text-[10px] text-gray-500">{p.description}</div>
                  </button>
                ))}
              </div>

              {isCurved && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 border-t border-gray-200 dark:border-[#222]">
                  <div>
                    <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1">Radio (m)</label>
                    <input
                      type="number"
                      min={5}
                      max={200}
                      value={c.radius_m || 20}
                      onChange={(e) => update(zone.id, { radius_m: parseInt(e.target.value, 10) || 20 })}
                      className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-2 py-1.5 text-gray-900 dark:text-white text-sm"
                    />
                  </div>
                  {(c.pattern === 'radial_sectors' || c.pattern === 'fan' || c.pattern === 'fan_with_center') && (
                    <div>
                      <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1">Sectores</label>
                      <input
                        type="number"
                        min={2}
                        max={30}
                        value={c.sectors || 6}
                        onChange={(e) => update(zone.id, { sectors: parseInt(e.target.value, 10) || 6 })}
                        className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-2 py-1.5 text-gray-900 dark:text-white text-sm"
                      />
                    </div>
                  )}
                  {(c.pattern === 'arcs' || c.pattern === 'fan') && (
                    <div>
                      <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1">Ángulo (°)</label>
                      <input
                        type="number"
                        min={30}
                        max={360}
                        value={c.angle_deg || 180}
                        onChange={(e) => update(zone.id, { angle_deg: parseInt(e.target.value, 10) || 180 })}
                        className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-2 py-1.5 text-gray-900 dark:text-white text-sm"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex gap-2">
        <button onClick={onBack} className="bg-gray-100 dark:bg-[#222] hover:bg-gray-200 dark:hover:bg-[#333] px-4 py-2 rounded-lg">
          ← Atrás
        </button>
        <button onClick={handleContinue} className="flex-1 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg font-medium">
          Continuar →
        </button>
      </div>
    </div>
  );
}
