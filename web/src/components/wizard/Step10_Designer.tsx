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

  return (
    <div>
      <div className="mb-4">
        <h2 className="text-2xl font-bold mb-1">Editor visual</h2>
        <p className="text-gray-400 text-sm">
          Arrastra, ajusta y edita el mapa. Los cambios se guardan al pulsar "Guardar".
        </p>
      </div>

      <div className="bg-black border border-[#222] rounded-xl overflow-hidden mb-4" style={{ height: '75vh' }}>
        <VenueDesigner
          layout={layout}
          placeTypes={placeTypes}
          onChange={(next: any) => setLayout(next)}
        />
      </div>

      {msg && <div className="mb-3 text-sm text-green-400">{msg}</div>}
      {err && <div className="mb-3 text-sm text-red-400">{err}</div>}

      <div className="flex gap-2">
        <button onClick={onBack} className="bg-[#222] hover:bg-[#333] px-4 py-2 rounded-lg">← Atrás</button>
        <button
          onClick={save}
          disabled={saving}
          className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 px-4 py-2 rounded-lg font-medium"
        >
          {saving ? 'Guardando...' : 'Guardar layout'}
        </button>
      </div>
    </div>
  );
}
