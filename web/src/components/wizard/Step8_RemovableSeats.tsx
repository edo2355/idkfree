import { useEffect, useState } from 'react';
import { StageSeatConfig } from '../../data/venuePresets';

const STAGE_SEAT_TYPES = [
  { value: 'chairs',     label: 'Sillas sueltas', icon: '🪑', description: 'Filas de sillas delante del escenario' },
  { value: 'pit',        label: 'Pit / Foso',     icon: '🎪', description: 'Zona premium de pie o sillas removibles' },
  { value: 'vip_tables', label: 'Mesas VIP',      icon: '🍽️', description: 'Mesas redondas/cuadradas junto al stage' },
  { value: 'standing',   label: 'Pista de pie',   icon: '🧍', description: 'Público de pie cerca del escenario' },
];

interface Props {
  eventKind?: string;
  initialStageSeats?: StageSeatConfig[];
  onComplete: (payload: { stage_seats: StageSeatConfig[] }) => void;
  onBack: () => void;
  onLiveUpdate?: (patch: any) => void;
}

export default function Step8_RemovableSeats({ eventKind, initialStageSeats, onComplete, onBack, onLiveUpdate }: Props) {
  const [seats, setSeats] = useState<StageSeatConfig[]>(initialStageSeats || []);
  const [type, setType] = useState<StageSeatConfig['type']>('chairs');
  const [rows, setRows] = useState('3');
  const [seatsPerRow, setSeatsPerRow] = useState('12');
  const [removable, setRemovable] = useState(true);
  const [error, setError] = useState('');


  useEffect(() => {
    onLiveUpdate?.({ stage_seats: seats });
  }, [seats]);

  const add = () => {
    const r = parseInt(rows, 10) || 0;
    const s = parseInt(seatsPerRow, 10) || 0;
    if (r < 1 || s < 1) { setError('Filas y asientos deben ser >= 1'); return; }
    setSeats((prev) => [...prev, { type, rows: r, seats_per_row: s, removable }]);
    setError('');
  };

  const remove = (idx: number) => setSeats((prev) => prev.filter((_, i) => i !== idx));
  const meta = (t: StageSeatConfig['type']) => STAGE_SEAT_TYPES.find((x) => x.value === t);
  const totalSeats = seats.reduce((sum, s) => sum + s.rows * s.seats_per_row, 0);

  return (
    <div>
      <div className="mb-5">
        <h2 className="text-2xl font-bold mb-1">Asientos removibles cerca del escenario</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm">
          Sillas, pit o mesas VIP que van pegadas al escenario/cancha. Casi siempre son removibles.
          Si no pondrás nada cerca del stage, simplemente continúa.
        </p>
      </div>

      {eventKind === 'sports' && (
        <div className="mb-4 bg-orange-900/20 border border-orange-700/50 rounded-xl p-3 text-sm text-orange-300">
          💡 En eventos deportivos esto suele ser el "field" con sillas removibles para público VIP.
        </div>
      )}

      {seats.length > 0 && (
        <div className="mb-5">
          <div className="flex justify-between items-center mb-2">
            <span className="text-xs text-gray-600 dark:text-gray-400 uppercase tracking-wider">Grupos ({seats.length})</span>
            <span className="text-xs text-gray-600 dark:text-gray-400">
              Total: <span className="text-gray-900 dark:text-white font-semibold">{totalSeats}</span> asientos
            </span>
          </div>
          <div className="grid gap-2">
            {seats.map((s, i) => {
              const m = meta(s.type);
              return (
                <div key={i} className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#222] rounded-lg p-3 flex items-center gap-3">
                  <div className="text-2xl">{m?.icon}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-gray-900 dark:text-white">{m?.label}</div>
                    <div className="text-xs text-gray-600 dark:text-gray-400">
                      {s.rows} filas × {s.seats_per_row} = {s.rows * s.seats_per_row}
                      {s.removable && (
                        <span className="ml-2 text-xs px-1.5 py-0.5 bg-yellow-900/40 border border-yellow-700/50 rounded text-yellow-300">
                          removible
                        </span>
                      )}
                    </div>
                  </div>
                  <button onClick={() => remove(i)} className="text-gray-500 hover:text-red-400 px-2 py-1">✕</button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#222] rounded-xl p-4 mb-6 space-y-4">
        <div className="text-sm font-semibold text-gray-900 dark:text-white">+ Agregar grupo</div>

        <div>
          <label className="text-xs text-gray-600 dark:text-gray-400 block mb-2">Tipo</label>
          <div className="grid grid-cols-2 gap-2">
            {STAGE_SEAT_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value as StageSeatConfig['type'])}
                className={`text-left p-3 rounded-lg border transition ${
                  type === t.value
                    ? 'border-blue-500 bg-blue-900/20'
                    : 'border-gray-200 dark:border-[#222] bg-white dark:bg-black hover:border-gray-300 dark:hover:border-[#444]'
                }`}
              >
                <div className="text-xl mb-1">{t.icon}</div>
                <div className="text-sm font-medium text-gray-900 dark:text-white">{t.label}</div>
                <div className="text-xs text-gray-500">{t.description}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1"># Filas</label>
            <input
              type="number" min={1} max={50}
              value={rows}
              onChange={(e) => setRows(e.target.value)}
              className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-3 py-2 text-gray-900 dark:text-white text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1">
              {type === 'vip_tables' ? 'Mesas/fila' : type === 'standing' ? 'Cupos/fila' : 'Asientos/fila'}
            </label>
            <input
              type="number" min={1} max={200}
              value={seatsPerRow}
              onChange={(e) => setSeatsPerRow(e.target.value)}
              className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-3 py-2 text-gray-900 dark:text-white text-sm"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="removable"
            checked={removable}
            onChange={(e) => setRemovable(e.target.checked)}
            className="w-4 h-4"
          />
          <label htmlFor="removable" className="text-sm text-gray-700 dark:text-gray-300">
            Son removibles (se pueden retirar)
          </label>
        </div>

        <button
          type="button"
          onClick={add}
          className="w-full bg-gray-100 dark:bg-[#1a1a1a] hover:bg-[#252525] border border-gray-300 dark:border-[#333] text-gray-900 dark:text-white font-medium py-2.5 rounded-lg text-sm"
        >
          + Añadir grupo
        </button>

        {error && <div className="text-xs text-red-400">{error}</div>}
      </div>

      <div className="flex gap-2">
        <button onClick={onBack} className="bg-gray-100 dark:bg-[#222] hover:bg-gray-200 dark:hover:bg-[#333] px-4 py-2 rounded-lg">← Atrás</button>
        <button onClick={() => onComplete({ stage_seats: seats })} className="flex-1 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg font-medium">
          Continuar →
        </button>
      </div>
    </div>
  );
}
