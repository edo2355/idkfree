import { useState } from 'react';
import { WizardData, API_BASE } from '../../data/venuePresets';
import { wizardToLayout } from '../../data/wizardToLayout';
import { useAuthStore } from '../../stores/authStore';

interface Props {
  data: WizardData;
  layoutId: string;
  eventName?: string;
  onBack: () => void;
  onCompleted: (layout: any) => void;
}

export default function Step9_Review({ data, layoutId, eventName, onBack, onCompleted }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const token = useAuthStore((s) => s.token);

  const handleConfirm = async () => {
    setLoading(true);
    setError('');
    try {
      const layout = wizardToLayout(data, eventName || 'Mi recinto');
      const res = await fetch(`${API_BASE}/venues/layouts/${layoutId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ layout_json: layout }),
      });
      const resp = await res.json();
      if (!res.ok) throw new Error(resp.error || 'Error guardando layout');
      onCompleted(layout);
    } catch (e: any) {
      setError(e?.message || 'Error');
    } finally {
      setLoading(false);
    }
  };

  const zones = data.zones || [];
  const curves = data.curves || [];
  const rows = data.rows || [];
  const exits = data.exits || [];
  const stageSeats = data.stage_seats || [];

  return (
    <div>
      <div className="mb-5">
        <h2 className="text-2xl font-bold mb-1">Revisión final</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm">
          Verifica la configuración. Al confirmar generamos el mapa y abrimos el editor visual.
        </p>
      </div>

      <div className="space-y-3 mb-6">
        <ReviewCard title="Locación" items={[
          ['Tipo', data.location_type],
          ['Contenedor', data.container_shape],
          ['Dimensiones', data.container_dimensions ? `${data.container_dimensions.width_m}m × ${data.container_dimensions.height_m}m` : '—'],
          ['Evento', (data.event_kind || '—') + (data.event_subtype ? ' / ' + data.event_subtype : '')],
        ]} />

        {data.stage_config && (
          <ReviewCard title="Escenario / Cancha" items={[
            ['Posición', data.stage_config.position || '—'],
            ['Estilo / Cancha', data.stage_config.style || data.stage_config.field_type || '—'],
            ['Dimensiones', `${data.stage_config.width_m || '?'}m × ${data.stage_config.depth_m || '?'}m`],
          ]} />
        )}

        <ReviewCard title={`Zonas (${zones.length})`} items={zones.map((z, i) => [
          `#${i + 1} ${z.name}`,
          `N${z.level} · ${z.seating_type} · ${z.capacity || 'sin cap'}`,
        ])} />

        {curves.length > 0 && (
          <ReviewCard title={`Patrones (${curves.length})`} items={curves.map((c) => {
            const z = zones.find((zz) => zz.id === c.zone_id);
            return [
              z?.name || '—',
              c.pattern + (c.radius_m ? ` · R=${c.radius_m}m` : '') + (c.sectors ? ` · ${c.sectors} sect` : ''),
            ];
          })} />
        )}

        {rows.length > 0 && (
          <ReviewCard title={`Filas (${rows.length})`} items={rows.map((r) => {
            const z = zones.find((zz) => zz.id === r.zone_id);
            return [
              z?.name || '—',
              `${r.row_count}×${r.seats_per_row} = ${r.row_count * r.seats_per_row}`,
            ];
          })} />
        )}

        {exits.length > 0 && (
          <ReviewCard title={`Salidas (${exits.length})`} items={exits.map((e) => [
            e.label,
            `${e.type} (${e.x_pct}%,${e.y_pct}%)`,
          ])} />
        )}

        {stageSeats.length > 0 && (
          <ReviewCard title={`Removibles (${stageSeats.length})`} items={stageSeats.map((s) => [
            s.type,
            `${s.rows}×${s.seats_per_row}${s.removable ? ' · removible' : ''}`,
          ])} />
        )}
      </div>

      {error && (
        <div className="mb-4 bg-red-900/30 border border-red-700 text-red-300 p-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="flex gap-2">
        <button onClick={onBack} className="bg-gray-100 dark:bg-[#222] hover:bg-gray-200 dark:hover:bg-[#333] px-4 py-2 rounded-lg">← Atrás</button>
        <button
          onClick={handleConfirm}
          disabled={loading || zones.length === 0}
          className="flex-1 bg-green-600 hover:bg-green-700 disabled:opacity-50 px-4 py-2 rounded-lg font-medium"
        >
          {loading ? 'Generando mapa...' : '✓ Confirmar y abrir editor visual'}
        </button>
      </div>
    </div>
  );
}

function ReviewCard({ title, items }: { title: string; items: [string, string | undefined][] }) {
  if (items.length === 0) return null;
  return (
    <div className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#222] rounded-xl p-4">
      <div className="text-xs text-gray-600 dark:text-gray-400 uppercase tracking-wider mb-2">{title}</div>
      <div className="space-y-1">
        {items.map(([k, v], i) => (
          <div key={i} className="flex justify-between text-sm gap-3">
            <span className="text-gray-700 dark:text-gray-300 truncate">{k}</span>
            <span className="text-gray-900 dark:text-white font-mono truncate">{v || '—'}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
