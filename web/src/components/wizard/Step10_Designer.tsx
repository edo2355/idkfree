import { useMemo, useState, useEffect } from 'react';
import { VenueDesigner } from 'venuekit/react';
import VenueSection from './VenueSection';
import VenueEditor from './VenueEditor';
import { legacyToRowSegments, markersFromExits, rowSegmentsToLegacyRows } from '../../data/rowSegments';
import Step10_DataPanel from './Step10_DataPanel';
import type { PlaceTypeOption } from 'venuekit';
import { WizardData, API_BASE } from '../../data/venuePresets';
import { wizardToLayout, containerSvgDataUrl } from '../../data/wizardToLayout';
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
  const [editData, setEditData] = useState<any>(() => JSON.parse(JSON.stringify(data || {})));
  const [fullscreen, setFullscreen] = useState(false);
  const [lockedSeats, setLockedSeats] = useState<Set<string>>(new Set());
  const [layout, setLayout] = useState<any>(() => initialLayout || wizardToLayout(data, eventName || 'Mi recinto'));
  // ── Tema (claro/oscuro) sincronizado con la app ──
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document === 'undefined') return 'light';
    const isDark = document.documentElement.classList.contains('dark')
      || document.body.classList.contains('dark')
      || document.documentElement.getAttribute('data-theme') === 'dark'
      || document.body.getAttribute('data-theme') === 'dark';
    return isDark ? 'dark' : 'light';
  });
  useEffect(() => {
    const detect = () => {
      const isDark = document.documentElement.classList.contains('dark')
        || document.body.classList.contains('dark')
        || document.documentElement.getAttribute('data-theme') === 'dark'
        || document.body.getAttribute('data-theme') === 'dark';
      setTheme(isDark ? 'dark' : 'light');
    };
    detect();
    const obs = new MutationObserver(detect);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
    obs.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  

  return () => obs.disconnect();
  }, []);
  useEffect(() => {
    if (!editData.row_segments && (editData.zones?.length || 0) > 0) {
      setEditData((prev: any) => ({
        ...prev,
        row_segments: legacyToRowSegments(prev),
        markers: prev.markers || markersFromExits(prev.exits),
      }));
    }
  }, []);


  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [view, setView] = useState<'plan' | 'section'>('plan');
  const [editorMode, setEditorMode] = useState<'svg' | 'legacy'>('svg');
  const [showCirculation, setShowCirculation] = useState(false);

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

  useEffect(() => {
    if (!token || !layoutId) return;
    const mm = window.location.pathname.match(/wizard\/([a-f0-9-]{36})/);
    if (!mm) return;
    fetch(`${API_BASE}/events/${mm[1]}/locked-seats`, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.ok ? r.json() : null)
      .then(d => { if (d?.seat_labels) setLockedSeats(new Set(d.seat_labels)); })
      .catch(() => {});
  }, [token, layoutId]);

  const bgSrc = containerSvgDataUrl(
    data.container_shape || 'rectangular',
    layout?.meta?.width || 2500,
    layout?.meta?.height || 2000
  );

  return (
    <div className={`space-y-4 p-4 rounded-xl ${theme === 'dark' ? 'bg-[#0a0a0a] text-white' : 'bg-white text-gray-900'}`}>
      <div className="floating-toggle fixed top-24 right-4 z-40 rounded-lg border shadow-md flex" style={{ background: theme === 'dark' ? '#0a0a0a' : '#fff', borderColor: theme === 'dark' ? '#222' : '#e5e7eb' }}>
        <button onClick={() => setEditorMode('svg')} className={`px-3 py-1.5 text-xs font-medium rounded-l-lg ${editorMode === 'svg' ? 'bg-blue-600 text-white' : 'bg-transparent'}`}>SVG</button>
        <button onClick={() => setEditorMode('legacy')} className={`px-3 py-1.5 text-xs font-medium rounded-r-lg ${editorMode === 'legacy' ? 'bg-blue-600 text-white' : 'bg-transparent'}`}>Legacy</button>
      </div>
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold mb-1">Editor visual del recinto</h2>
          <p className={`text-sm ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
            Arrastra, ajusta y edita el mapa generado. Puedes volver atrás para cambiar parámetros.
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <span className={`px-2.5 py-1 rounded-lg border ${theme === 'dark' ? 'bg-[#0a0a0a] border-[#222] text-gray-300' : 'bg-gray-100 border-gray-200 text-gray-700'}`}>
            {widthM}m × {heightM}m
          </span>
          <span className={`px-2.5 py-1 rounded-lg border ${theme === 'dark' ? 'bg-[#0a0a0a] border-[#222] text-gray-300' : 'bg-gray-100 border-gray-200 text-gray-700'}`}>
            {totalElements} elementos
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2">
          <Step10_DataPanel data={editData} theme={theme} onRegenerate={(next) => { setEditData(next); setLayout(wizardToLayout(next, eventName || 'Mi recinto')); }} />

      <div className={`inline-flex p-0.5 rounded-lg ${theme === 'dark' ? 'bg-[#1a1a1f]' : 'bg-gray-100'}`}>
            <button
              onClick={() => setView('plan')}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${view === 'plan' ? (theme === 'dark' ? 'bg-white text-black' : 'bg-white text-gray-900 shadow-sm') : (theme === 'dark' ? 'text-gray-400' : 'text-gray-600')}`}
            >Planta</button>
            <button
              onClick={() => setView('section')}
              className={`px-3 py-1.5 text-sm rounded-md transition-colors ${view === 'section' ? (theme === 'dark' ? 'bg-white text-black' : 'bg-white text-gray-900 shadow-sm') : (theme === 'dark' ? 'text-gray-400' : 'text-gray-600')}`}
            >Corte</button>
          </div>
          <button onClick={() => setFullscreen(f => !f)} title="Pantalla completa" className={`px-2 py-1 text-sm rounded border ${theme === 'dark' ? 'border-[#333]' : 'border-gray-200'}`}>{fullscreen ? '✕' : '⛶'}</button>
        {view === 'section' && (
            <label className={`flex items-center gap-1.5 text-xs cursor-pointer ${theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}`}>
              <input type="checkbox" checked={showCirculation} onChange={(e) => setShowCirculation(e.target.checked)} className="accent-blue-600" />
              Circulación
            </label>
          )}
        </div>

        {view === 'plan' ? (
          <div className={`${theme === 'dark' ? 'bg-[#0a0a0a] border-[#222]' : 'bg-white border-gray-200'} border rounded-xl overflow-hidden relative`} style={fullscreen ? { position: 'fixed' as const, inset: 0, zIndex: 9999, background: theme === 'dark' ? '#0a0a0a' : '#fff', padding: 20 } : { height: '72vh', minHeight: 420 }}>
            <div className="w-full h-full">
              {editorMode === 'svg' ? (
            <VenueEditor
              data={editData}
              theme={theme}
              onChange={(patch: any) => {
                const next = { ...editData, ...patch };
                setEditData(next);
                setLayout(wizardToLayout(next, eventName || 'Mi recinto'));
              }}
            />
          ) : (
            <VenueDesigner
                layout={layout}
                theme={theme}
                placeTypes={[...placeTypes, { ref: '__container__', label: data.event_kind === 'sports' ? 'Cancha' : 'Recinto', color: data.event_kind === 'sports' ? '#10b981' : '#94a3b8', accepts: 'zone' } as PlaceTypeOption]}
                onChange={(next: any) => setLayout(next)}
            lockedUnitIds={lockedSeats}
            background={{
              onPick: async () => {
                return new Promise((resolve) => {
                  const inp = document.createElement('input');
                  inp.type = 'file'; inp.accept = 'image/*';
                  inp.onchange = () => {
                    const f = inp.files?.[0];
                    if (!f) { resolve(null); return; }
                    const r = new FileReader();
                    r.onload = async () => {
                      try {
                        const resp = await fetch(`${API_BASE}/upload/image`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                          body: JSON.stringify({ data_url: r.result, folder: `idkfree/editor/${layoutId}` }),
                        });
                        const d = await resp.json();
                        resolve(d.url || null);
                      } catch { resolve(null); }
                    };
                    r.readAsDataURL(f);
                  };
                  inp.click();
                });
              },
              suggestedSrc: bgSrc,
            }}
              />
          )}
            </div>
          </div>
        ) : (
          <div style={fullscreen ? { position: 'fixed' as const, inset: 0, zIndex: 9999, background: theme === 'dark' ? '#0a0a0a' : '#fff', padding: 20 } : { height: '72vh', minHeight: 420 }} className="overflow-auto">
            <VenueSection layout={layout} theme={theme} height={420} showCirculation={showCirculation} />
          </div>
        )}

      {msg && <div className="text-sm text-green-400">{msg}</div>}
      {err && <div className="text-sm text-red-400">{err}</div>}

      <div className="flex gap-2">
        <button onClick={onBack} className={`${theme === 'dark' ? 'bg-[#222] hover:bg-[#333] text-white' : 'bg-gray-100 hover:bg-gray-200 text-gray-800'} px-4 py-2.5 rounded-lg text-sm font-medium`}>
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
