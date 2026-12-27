import { useEffect, useState } from 'react';
import {
  ZoneConfig, ZONE_SEATING_TYPES, TICKET_COLORS, getSuggestedZones,
} from '../../data/venuePresets';

interface Props {
  eventKind?: string;
  locationType?: string;
  initialZones?: ZoneConfig[];
  onComplete: (payload: { zones: ZoneConfig[] }) => void;
  onBack: () => void;
  onLiveUpdate?: (patch: any) => void;
}

function genId(): string {
  try { return crypto.randomUUID(); } catch { return 'z_' + Math.random().toString(36).slice(2, 10); }
}

export default function Step4_Zones({ eventKind, locationType, initialZones, onComplete, onBack, onLiveUpdate }: Props) {
  const [zones, setZones] = useState<ZoneConfig[]>(initialZones && initialZones.length > 0 ? initialZones : []);

  // Form state
  const [name, setName] = useState('');
  const [level, setLevel] = useState<number>(1);
  const [seatingType, setSeatingType] = useState<ZoneConfig['seating_type']>('fixed');
  const [color, setColor] = useState<string>(TICKET_COLORS[0]);
  const [capacity, setCapacity] = useState<string>('');
  const [error, setError] = useState('');


  useEffect(() => {
    onLiveUpdate?.({ zones });
  }, [zones]);

  const usedColors = new Set(zones.map((z) => z.color));
  const nextFreeColor = TICKET_COLORS.find((c) => !usedColors.has(c)) || TICKET_COLORS[zones.length % TICKET_COLORS.length];

  const addZone = () => {
    const trimmed = name.trim();
    if (!trimmed) { setError('Escribe un nombre para la zona'); return; }
    const opt = ZONE_SEATING_TYPES.find((s) => s.value === seatingType);
    const newZone: ZoneConfig = {
      id: genId(),
      level,
      name: trimmed,
      color,
      seating_type: seatingType,
      accepts: opt?.accepts === 'zone' ? undefined : opt?.accepts,
      capacity: capacity ? parseInt(capacity, 10) || undefined : undefined,
    };
    setZones((prev) => [...prev, newZone]);
    setName('');
    setCapacity('');
    setError('');
    // auto-suggest next color
    const newUsed = new Set([...usedColors, color]);
    const next = TICKET_COLORS.find((c) => !newUsed.has(c)) || color;
    setColor(next);
  };

  const removeZone = (id: string) => setZones((prev) => prev.filter((z) => z.id !== id));

  const applySuggestions = () => {
    const suggested = getSuggestedZones(eventKind, locationType).map((z) => ({ ...z, id: genId() }));
    setZones(suggested);
    setError('');
  };

  const handleContinue = () => {
    if (zones.length === 0) {
      setError('Agrega al menos una zona (o usa "Sugerir zonas típicas")');
      return;
    }
    onComplete({ zones });
  };

  const seatingMeta = (val: ZoneConfig['seating_type']) => ZONE_SEATING_TYPES.find((s) => s.value === val);

  return (
    <div>
      <div className="mb-5">
        <h2 className="text-2xl font-bold mb-1">Zonas, niveles y tipos de entrada</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm">
          Define las zonas (VIP, Platea, Pista...) con su color, nivel y capacidad objetivo.
        </p>
      </div>

      {/* Quick preset */}
      {zones.length === 0 && (
        <div className="mb-5 bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#222] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-medium text-gray-900 dark:text-white">¿Empezar con zonas típicas?</div>
            <div className="text-xs text-gray-500">Crea 3-4 zonas base según el tipo de lugar. Puedes editarlas después.</div>
          </div>
          <button
            onClick={applySuggestions}
            className="bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium px-4 py-2 rounded-lg whitespace-nowrap"
          >
            Sugerir zonas típicas
          </button>
        </div>
      )}

      {/* Zones list */}
      {zones.length > 0 && (
        <div className="mb-6 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-xs text-gray-600 dark:text-gray-400 uppercase tracking-wider">Zonas agregadas ({zones.length})</span>
            <button onClick={applySuggestions} className="text-xs text-blue-400 hover:text-blue-300">
              Restablecer sugeridas
            </button>
          </div>
          <div className="grid gap-2">
            {zones.map((z) => {
              const meta = seatingMeta(z.seating_type);
              return (
                <div key={z.id} className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#222] rounded-xl p-3 flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full flex-shrink-0 border border-white/20" style={{ backgroundColor: z.color }} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-gray-900 dark:text-white text-sm truncate">{z.name}</span>
                      <span className="text-[10px] px-2 py-0.5 bg-gray-100 dark:bg-[#1a1a1a] border border-gray-300 dark:border-[#333] rounded text-gray-700 dark:text-gray-300">
                        Nivel {z.level}
                      </span>
                      {z.capacity ? (
                        <span className="text-[10px] px-2 py-0.5 bg-blue-900/30 border border-blue-700/50 rounded text-blue-300">
                          {z.capacity} cupos
                        </span>
                      ) : null}
                    </div>
                    <div className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                      {meta?.icon} {meta?.label} — {meta?.description}
                    </div>
                  </div>
                  <button
                    onClick={() => removeZone(z.id)}
                    className="text-gray-500 hover:text-red-400 px-2 py-1 text-sm"
                    title="Eliminar zona"
                  >
                    ✕
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add zone form */}
      <div className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#222] rounded-xl p-4 mb-6 space-y-4">
        <div className="text-sm font-semibold text-gray-900 dark:text-white">+ Agregar nueva zona</div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1">Nombre de la zona</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej: Platea VIP, Upper Bowl, Pista..."
              className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-3 py-2 text-gray-900 dark:text-white text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1">Nivel / piso</label>
            <select
              value={level}
              onChange={(e) => setLevel(Number(e.target.value))}
              className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-3 py-2 text-gray-900 dark:text-white text-sm"
            >
              <option value={1}>Nivel 1 (Platea / Principal)</option>
              <option value={2}>Nivel 2 (Balcón / Upper)</option>
              <option value={3}>Nivel 3 (Tribuna alta)</option>
              <option value={4}>Nivel 4 (Extra)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs text-gray-600 dark:text-gray-400 block mb-2">Tipo de asiento / modalidad</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ZONE_SEATING_TYPES.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSeatingType(opt.value)}
                className={`text-left p-3 rounded-lg border transition ${
                  seatingType === opt.value
                    ? 'border-blue-500 bg-blue-900/20'
                    : 'border-gray-200 dark:border-[#222] bg-white dark:bg-black hover:border-gray-300 dark:hover:border-[#444]'
                }`}
              >
                <div className="text-sm font-medium text-gray-900 dark:text-white">{opt.icon} {opt.label}</div>
                <div className="text-xs text-gray-500">{opt.description}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
          <div>
            <label className="text-xs text-gray-600 dark:text-gray-400 block mb-2">Color de la zona / ticket</label>
            <div className="flex flex-wrap gap-2">
              {TICKET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full border-2 transition ${color === c ? 'border-white scale-110' : 'border-transparent opacity-80 hover:opacity-100'}`}
                  style={{ backgroundColor: c }}
                  aria-label={`Color ${c}`}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-gray-600 dark:text-gray-400 block mb-1">Capacidad objetivo (opcional)</label>
            <input
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder={`Ej: 200`}
              min={1}
              className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-3 py-2 text-gray-900 dark:text-white text-sm"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={addZone}
          className="w-full bg-gray-100 dark:bg-[#1a1a1a] hover:bg-[#252525] border border-gray-300 dark:border-[#333] text-gray-900 dark:text-white font-medium py-2.5 rounded-lg text-sm"
        >
          + Añadir zona a la lista
        </button>
      </div>

      {error && (
        <div className="mb-4 bg-red-900/30 border border-red-700 text-red-300 p-3 rounded-lg text-sm">
          {error}
        </div>
      )}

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
