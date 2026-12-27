import { useEffect, useState } from 'react';
import {
  ZoneConfig, CurveConfig, RowConfig, ROW_DEFAULTS, suggestRowPattern,
} from '../../data/venuePresets';
import { autoFitRows, calculateCapacity } from '../../data/wizardCalc';

interface Props {
  zones: ZoneConfig[];
  curves: CurveConfig[];
  initialRows?: RowConfig[];
  onComplete: (payload: { rows: RowConfig[] }) => void;
  onBack: () => void;
  onLiveUpdate?: (patch: any) => void;
  fullData?: any;
}

function defaultRowFor(zoneId: string, curvePattern?: CurveConfig['pattern']): RowConfig {
  return {
    zone_id: zoneId,
    pattern: suggestRowPattern(curvePattern),
    row_count: ROW_DEFAULTS.row_count,
    seats_per_row: ROW_DEFAULTS.seats_per_row,
    aisle_after: [],
    start_label: ROW_DEFAULTS.start_label,
    direction: ROW_DEFAULTS.direction,
    spacing: { ...ROW_DEFAULTS.spacing },
  };
}

export default function Step6_Rows({ zones, curves, initialRows, onComplete, onBack, onLiveUpdate, fullData }: Props) {
  const [rowsMap, setRowsMap] = useState<Record<string, RowConfig>>(() => {
    const map: Record<string, RowConfig> = {};
    for (const z of zones) {
      const existing = initialRows?.find((r) => r.zone_id === z.id);
      const curve = curves.find((c) => c.zone_id === z.id);
      map[z.id] = existing || defaultRowFor(z.id, curve?.pattern);
    }
    return map;
  });


  useEffect(() => {
    const arr = zones.map((z) => rowsMap[z.id]).filter(Boolean);
    onLiveUpdate?.({ rows: arr });
  }, [rowsMap]);

  const update = (zoneId: string, patch: Partial<RowConfig>) => {
    setRowsMap((prev) => ({ ...prev, [zoneId]: { ...prev[zoneId], ...patch } }));
  };

  const totalCapacity = Object.values(rowsMap).reduce(
    (s, r) => s + (r.row_count || 0) * (r.seats_per_row || 0),
    0
  );

  const handleAutoFit = () => {
    if (!fullData) return;
    const suggestion = autoFitRows(fullData);
    setRowsMap((prev) => {
      const out: Record<string, RowConfig> = { ...prev };
      for (const s of suggestion) {
        if (out[s.zone_id]) {
          out[s.zone_id] = { ...out[s.zone_id], row_count: s.row_count, seats_per_row: s.seats_per_row };
        }
      }
      return out;
    });
  };

  const capacityReport = fullData ? calculateCapacity(fullData) : null;

  const handleContinue = () => {
    const arr = zones.map((z) => rowsMap[z.id]).filter(Boolean);
    onComplete({ rows: arr });
  };

  return (
    <div>
      <div className="mb-5">
        <h2 className="text-2xl font-bold mb-1">Filas y butacas por zona</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm">
          Configura cuántas filas y cuántas butacas por fila tiene cada zona.
        </p>
      </div>

      <div className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#222] rounded-xl p-3 mb-4 sticky top-0 z-10">
        <div className="flex justify-between items-center">
          <div>
            <span className="text-sm text-gray-600 dark:text-gray-400">Capacidad total configurada</span>
            {capacityReport && (
              <div className={`text-[11px] mt-0.5 ${capacityReport.fits ? 'text-emerald-400' : 'text-red-400'}`}>
                {capacityReport.fits
                  ? `cabe en el contenedor (~${capacityReport.maxSeats} máx)`
                  : `excede en ${capacityReport.configuredSeats - capacityReport.maxSeats} (máx ${capacityReport.maxSeats})`}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold text-blue-400">{totalCapacity.toLocaleString()}</span>
            <button
              type="button"
              onClick={handleAutoFit}
              className="text-[11px] bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1 rounded-lg font-medium"
              title="Ajustar filas/butacas automáticamente para caber en el contenedor"
            >
              Ajustar auto
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-3 mb-6">
        {zones.map((zone) => {
          const r = rowsMap[zone.id];
          if (!r) return null;
          const zoneTotal = r.row_count * r.seats_per_row;
          const over = zone.capacity ? zoneTotal - zone.capacity : 0;
          return (
            <div key={zone.id} className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#222] rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: zone.color }} />
                <span className="font-semibold text-gray-900 dark:text-white">{zone.name}</span>
                {zone.capacity && (
                  <span className="text-xs text-gray-500">objetivo: {zone.capacity}</span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1"># Filas</label>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={r.row_count}
                    onChange={(e) =>
                      update(zone.id, { row_count: Math.max(1, parseInt(e.target.value, 10) || 1) })
                    }
                    className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-2 py-1.5 text-gray-900 dark:text-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1"># Butacas/fila</label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={r.seats_per_row}
                    onChange={(e) =>
                      update(zone.id, { seats_per_row: Math.max(1, parseInt(e.target.value, 10) || 1) })
                    }
                    className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-2 py-1.5 text-gray-900 dark:text-white text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1">Inicio</label>
                  <select
                    value={r.start_label}
                    onChange={(e) => update(zone.id, { start_label: e.target.value })}
                    className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-2 py-1.5 text-gray-900 dark:text-white text-sm"
                  >
                    <option value="A">A, B, C…</option>
                    <option value="1">1, 2, 3…</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1">Dirección</label>
                  <select
                    value={r.direction}
                    onChange={(e) => update(zone.id, { direction: e.target.value as 'ltr' | 'rtl' })}
                    className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-2 py-1.5 text-gray-900 dark:text-white text-sm"
                  >
                    <option value="ltr">Izq → Der</option>
                    <option value="rtl">Der → Izq</option>
                  </select>
                </div>
              </div>

              <div className="mt-3 text-xs text-gray-500">
                Capacidad de esta zona: <span className="text-gray-900 dark:text-white font-semibold">{zoneTotal}</span> asientos
                {over > 0 && (
                  <span className="text-red-400 ml-2">⚠ excede objetivo en {over}</span>
                )}
              </div>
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
