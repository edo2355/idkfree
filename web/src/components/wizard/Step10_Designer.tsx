import { useMemo, useState } from 'react';
import { VenueDesigner } from 'venuekit/react';
import type { PlaceTypeOption } from 'venuekit';
import { WizardData, API_BASE } from '../../data/venuePresets';
import { wizardToLayout } from '../../data/wizardToLayout';
import { useAuthStore } from '../../stores/authStore';

interface Props {
  data: WizardData;
  layoutId: string;
  eventName?: string;
  initialLayout?: any;
  onBack: () => void;
}

export default function Step10_Designer({ data, layoutId, eventName, initialLayout, onBack }: Props) {
  const token = useAuthStore((s) => s.token);
  const [layout, setLayout] = useState<any>(() => initialLayout || wizardToLayout(data, eventName || 'Mi recinto'));
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const placeTypes: PlaceTypeOption[] = useMemo(() => {
    return (data.zones || []).map((z) => ({
      ref: z.id,
      label: z.name,
      color: z.color,
      accepts: z.seating_type === 'table_whole' ? 'tableWhole'
        : z.seating_type === 'table_per_place' ? 'tablePerPlace'
        : z.seating_type === 'standing' ? 'zone'
        : 'seats',
    } as PlaceTypeOption));
  }, [data.zones]);

  const save = async () => {
    setSaving(true);
    setMsg('');
    setErr('');
    try {
      const res = await fetch(`${API_BASE}/venues/layouts/${layoutId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ layout_json: layout }),
      });
      const resp = await res.json();
      if (!res.ok) throw new Error(resp.error || 'Error guardando');
      setMsg('✅ Layout guardado');
    } catch (e: any) {
      setErr(e?.message || 'Error');
    } finally {
      setSaving(false);
    }
  };

  const totalElements = layout?.elements?.length || 0;
  const widthM = layout?.meta?.width ? Math.round(layout.meta.width / 100) : 0;
  const heightM = layout?.meta?.height ? Math.round(layout.meta.height / 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold mb-1">Editor visual del recinto</h2>
          <p className="text-gray-400 text-sm">
            Arrastra, ajusta y edita el mapa generado. Puedes volver atrás para cambiar parámetros.
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <span className="px-2.5 py-1 rounded-lg bg-[#0a0a0a] border border-[#222] text-gray-300">
            {widthM}m × {heightM}m
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#0a0a0a] border border-[#222] text-gray-300">
            {totalElements} elementos
          </span>
        </div>
      </div>

      <div className="bg-[#0a0a0a] border border-[#222] rounded-xl overflow-hidden relative" style={{ height: '72vh', minHeight: 420 }}>
        <div className="w-full h-full venuekit-dark-host">
          <VenueDesigner
            layout={layout}
            placeTypes={placeTypes}
            onChange={(next: any) => setLayout(next)}
          />
        </div>
      </div>

      {msg && <div className="text-sm text-green-400">{msg}</div>}
      {err && <div className="text-sm text-red-400">{err}</div>}

      <div className="flex gap-2">
        <button onClick={onBack} className="bg-[#222] hover:bg-[#333] px-4 py-2.5 rounded-lg text-sm font-medium">
          ← Volver a revisión
        </button>
        <button
          onClick={save}
          disabled={saving}
          className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2.5 rounded-lg font-medium text-sm"
        >
          {saving ? 'Guardando...' : 'Guardar layout'}
        </button>
      </div>
    </div>
  );
}
