import { useEffect, useState } from 'react';
import { ExitConfig } from '../../data/venuePresets';

const EXIT_TYPES = [
  { value: 'main',       label: 'Principal',  icon: '🚪', color: '#3B82F6' },
  { value: 'emergency',  label: 'Emergencia', icon: '🚨', color: '#EF4444' },
  { value: 'vip',        label: 'VIP',        icon: '⭐', color: '#8B5CF6' },
  { value: 'stage',      label: 'Escenario',  icon: '🎭', color: '#F97316' },
  { value: 'accessible', label: 'Accesible',  icon: '♿', color: '#22C55E' },
];

const POSITION_PRESETS = [
  { label: 'Arriba centro', x: 50, y: 0 },
  { label: 'Arriba izq',    x: 0,  y: 0 },
  { label: 'Arriba der',    x: 100, y: 0 },
  { label: 'Centro izq',    x: 0,  y: 50 },
  { label: 'Centro der',    x: 100, y: 50 },
  { label: 'Abajo centro',  x: 50, y: 100 },
  { label: 'Abajo izq',     x: 0,  y: 100 },
  { label: 'Abajo der',     x: 100, y: 100 },
];

interface Props {
  containerShape?: string;
  initialExits?: ExitConfig[];
  onComplete: (payload: { exits: ExitConfig[] }) => void;
  onBack: () => void;
  onLiveUpdate?: (patch: any) => void;
}

export default function Step7_Exits({ initialExits, onComplete, onBack, onLiveUpdate }: Props) {
  const [exits, setExits] = useState<ExitConfig[]>(initialExits || []);
  const [type, setType] = useState<ExitConfig['type']>('main');
  const [label, setLabel] = useState('');
  const [pos, setPos] = useState({ x_pct: 50, y_pct: 100 });


  useEffect(() => {
    onLiveUpdate?.({ exits });
  }, [exits]);

  const addExit = () => {
    const meta = EXIT_TYPES.find((e) => e.value === type);
    const newExit: ExitConfig = {
      type,
      label: label.trim() || `${meta?.label || 'Salida'} ${exits.length + 1}`,
      x_pct: pos.x_pct,
      y_pct: pos.y_pct,
    };
    setExits((prev) => [...prev, newExit]);
    setLabel('');
  };

  const removeExit = (idx: number) => setExits((prev) => prev.filter((_, i) => i !== idx));
  const exitMeta = (t: ExitConfig['type']) => EXIT_TYPES.find((e) => e.value === t);

  return (
    <div>
      <div className="mb-5">
        <h2 className="text-2xl font-bold mb-1">Salidas y entradas</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm">
          Marca dónde están las puertas principales, emergencias, accesos VIP y accesibles.
          El cliente verá qué tan cerca está su asiento de una salida.
        </p>
      </div>

      {/* Preview box */}
      <div className="mb-5 bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#222] rounded-xl p-4">
        <div className="text-xs text-gray-600 dark:text-gray-400 mb-3 uppercase tracking-wider">Vista previa del recinto</div>
        <div className="relative w-full max-w-md mx-auto" style={{ aspectRatio: '3/2' }}>
          <div className="absolute inset-0 border border-gray-300 dark:border-[#333] rounded-lg bg-white dark:bg-black">
            {exits.map((e, i) => {
              const meta = exitMeta(e.type);
              return (
                <div
                  key={i}
                  className="absolute text-xs flex flex-col items-center gap-1"
                  style={{ left: `${e.x_pct}%`, top: `${e.y_pct}%`, transform: 'translate(-50%, -50%)' }}
                >
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] border border-white/40"
                    style={{ backgroundColor: meta?.color || '#555' }}
                  >
                    {meta?.icon}
                  </div>
                  <span className="text-[8px] text-gray-900 dark:text-white bg-white/70 dark:bg-black/70 px-1 rounded whitespace-nowrap">
                    {e.label}
                  </span>
                </div>
              );
            })}
            {POSITION_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setPos({ x_pct: p.x, y_pct: p.y })}
                className={`absolute w-4 h-4 rounded-full border ${
                  pos.x_pct === p.x && pos.y_pct === p.y
                    ? 'bg-blue-500 border-white'
                    : 'bg-gray-200 dark:bg-[#333] border-gray-400 dark:border-[#555] hover:bg-[#444]'
                }`}
                style={{ left: `${p.x}%`, top: `${p.y}%`, transform: 'translate(-50%, -50%)' }}
                title={p.label}
              />
            ))}
          </div>
        </div>
        <div className="text-center text-xs text-gray-500 mt-2">
          Click en un punto para seleccionar posición · {exits.length} salida(s)
        </div>
      </div>

      {exits.length > 0 && (
        <div className="mb-5 space-y-2">
          <div className="text-xs text-gray-600 dark:text-gray-400 uppercase tracking-wider">Salidas ({exits.length})</div>
          <div className="grid gap-2">
            {exits.map((e, i) => {
              const meta = exitMeta(e.type);
              return (
                <div key={i} className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#222] rounded-lg p-3 flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs flex-shrink-0"
                    style={{ backgroundColor: meta?.color || '#555' }}>
                    {meta?.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-gray-900 dark:text-white truncate">{e.label}</div>
                    <div className="text-xs text-gray-500">
                      {meta?.label} · ({e.x_pct}%, {e.y_pct}%)
                    </div>
                  </div>
                  <button onClick={() => removeExit(i)} className="text-gray-500 hover:text-red-400 px-2 py-1">✕</button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add exit form */}
      <div className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#222] rounded-xl p-4 mb-6 space-y-4">
        <div className="text-sm font-semibold text-gray-900 dark:text-white">+ Nueva salida</div>

        <div>
          <label className="text-xs text-gray-600 dark:text-gray-400 block mb-2">Tipo</label>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {EXIT_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value as ExitConfig['type'])}
                className={`text-left p-2 rounded-lg border transition ${
                  type === t.value
                    ? 'border-blue-500 bg-blue-900/20'
                    : 'border-gray-200 dark:border-[#222] bg-white dark:bg-black hover:border-gray-300 dark:hover:border-[#444]'
                }`}
              >
                <div className="text-lg">{t.icon}</div>
                <div className="text-xs font-medium text-gray-900 dark:text-white">{t.label}</div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1">Nombre (opcional)</label>
          <input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Ej: Entrada Principal Norte"
            className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-3 py-2 text-gray-900 dark:text-white text-sm"
          />
        </div>

        <div className="text-xs text-gray-500">
          Posición: <span className="text-gray-900 dark:text-white font-mono">({pos.x_pct}%, {pos.y_pct}%)</span>
        </div>

        <button
          type="button"
          onClick={addExit}
          className="w-full bg-gray-100 dark:bg-[#1a1a1a] hover:bg-[#252525] border border-gray-300 dark:border-[#333] text-gray-900 dark:text-white font-medium py-2.5 rounded-lg text-sm"
        >
          + Añadir salida
        </button>
      </div>

      <div className="flex gap-2">
        <button onClick={onBack} className="bg-gray-100 dark:bg-[#222] hover:bg-gray-200 dark:hover:bg-[#333] px-4 py-2 rounded-lg">← Atrás</button>
        <button onClick={() => onComplete({ exits })} className="flex-1 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg font-medium">
          Continuar →
        </button>
      </div>
    </div>
  );
}
