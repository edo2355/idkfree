import { useState } from 'react';

interface Props { data: any; onRegenerate: (next: any) => void; theme: 'light'|'dark'; }

const SHAPES = ['rectangular','capsule','oval','circular','horseshoe','fan'];
const STAGE_POS = ['front','thrust','center','back'];

export default function Step10_DataPanel({ data, onRegenerate, theme }: Props) {
  const [open, setOpen] = useState(false);
  const [d, setD] = useState<any>(() => JSON.parse(JSON.stringify(data || {})));
  const isDark = theme === 'dark';
  const cls = isDark
    ? 'bg-[#0a0a0a] border-[#222] text-white'
    : 'bg-white border-gray-200 text-gray-900';
  const field = isDark
    ? 'bg-[#141418] border-[#222] text-white'
    : 'bg-white border-gray-200 text-gray-800';
  const label = isDark ? 'text-gray-400' : 'text-gray-600';

  const set = (patch: any) => setD((p: any) => ({ ...p, ...patch }));
  const setDim = (k: string, v: number) =>
    setD((p: any) => ({ ...p, container_dimensions: { ...(p.container_dimensions || {}), [k]: v } }));
  const setStage = (k: string, v: any) =>
    setD((p: any) => ({ ...p, stage_config: { ...(p.stage_config || {}), [k]: v } }));
  const setZone = (i: number, patch: any) =>
    setD((p: any) => {
      const zones = [...(p.zones || [])];
      zones[i] = { ...zones[i], ...patch };
      return { ...p, zones };
    });
  const addZone = () =>
    setD((p: any) => ({
      ...p,
      zones: [...(p.zones || []), {
        id: 'z_' + Math.random().toString(36).slice(2, 8),
        name: 'Nueva zona', level: 1, color: '#3B82F6', seating_type: 'fixed',
      }],
    }));
  const removeZone = (i: number) =>
    setD((p: any) => ({ ...p, zones: (p.zones || []).filter((_: any, k: number) => k !== i) }));

  return (
    <div className={`rounded-xl border ${cls}`}>
      <button
        onClick={() => setOpen(o => !o)}
        className={`w-full flex items-center justify-between px-4 py-2.5 text-sm font-medium`}
      >
        <span>⚙️ Datos del recinto</span>
        <span className="text-xs opacity-70">{open ? 'ocultar' : 'editar'}</span>
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <label className={`flex flex-col gap-1 ${label}`}>
              Forma del contenedor
              <select value={d.container_shape || 'rectangular'}
                onChange={(e) => set({ container_shape: e.target.value })}
                className={`border rounded-lg px-2 py-1.5 ${field}`}>
                {SHAPES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className={`flex flex-col gap-1 ${label}`}>
              Posición escenario
              <select value={d.stage_config?.position || 'front'}
                onChange={(e) => setStage('position', e.target.value)}
                className={`border rounded-lg px-2 py-1.5 ${field}`}>
                {STAGE_POS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </label>
            <label className={`flex flex-col gap-1 ${label}`}>
              Ancho (m)
              <input type="number" value={d.container_dimensions?.width_m ?? 60}
                onChange={(e) => setDim('width_m', Number(e.target.value))}
                className={`border rounded-lg px-2 py-1.5 ${field}`} />
            </label>
            <label className={`flex flex-col gap-1 ${label}`}>
              Alto (m)
              <input type="number" value={d.container_dimensions?.height_m ?? 40}
                onChange={(e) => setDim('height_m', Number(e.target.value))}
                className={`border rounded-lg px-2 py-1.5 ${field}`} />
            </label>
            <label className={`flex flex-col gap-1 ${label}`}>
              Escenario ancho (m)
              <input type="number" value={d.stage_config?.width_m ?? 15}
                onChange={(e) => setStage('width_m', Number(e.target.value))}
                className={`border rounded-lg px-2 py-1.5 ${field}`} />
            </label>
            <label className={`flex flex-col gap-1 ${label}`}>
              Escenario profundidad (m)
              <input type="number" value={d.stage_config?.depth_m ?? 10}
                onChange={(e) => setStage('depth_m', Number(e.target.value))}
                className={`border rounded-lg px-2 py-1.5 ${field}`} />
            </label>
          </div>

          <div>
            <div className={`text-xs font-semibold mb-2 ${label}`}>ZONAS ({(d.zones || []).length})</div>
            <div className="space-y-2">
              {(d.zones || []).map((z: any, i: number) => (
                <div key={z.id || i} className="flex items-center gap-2">
                  <input type="color" value={z.color || '#3B82F6'}
                    onChange={(e) => setZone(i, { color: e.target.value })}
                    className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent" />
                  <input type="text" value={z.name || ''}
                    onChange={(e) => setZone(i, { name: e.target.value })}
                    className={`flex-1 min-w-0 border rounded px-2 py-1 text-xs ${field}`} />
                  <input type="number" value={z.level || 1} min={1} max={10}
                    onChange={(e) => setZone(i, { level: Number(e.target.value) })}
                    className={`w-14 border rounded px-1 py-1 text-xs ${field}`} title="Nivel" />
                  <select value={z.seating_type || 'fixed'}
                    onChange={(e) => setZone(i, { seating_type: e.target.value })}
                    className={`border rounded px-1 py-1 text-xs ${field}`}>
                    <option value="fixed">Asientos</option>
                    <option value="standing">De pie</option>
                    <option value="table_whole">Mesa entera</option>
                    <option value="table_per_place">Silla en mesa</option>
                    <option value="removable">Removibles</option>
                  </select>
                  <button onClick={() => removeZone(i)} className="text-red-500 px-1.5" title="Eliminar">×</button>
                </div>
              ))}
            </div>
            <button onClick={addZone}
              className={`mt-2 text-xs px-3 py-1.5 rounded-lg border ${isDark ? 'border-[#333] hover:bg-[#1a1a1a]' : 'border-gray-300 hover:bg-gray-100'}`}>
              + Agregar zona
            </button>
          </div>

          <div className="flex gap-2 pt-2 border-t border-dashed" style={{ borderColor: isDark ? '#222' : '#e5e7eb' }}>
            <button onClick={() => onRegenerate(d)}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
              🔄 Regenerar plano
            </button>
            <button onClick={() => setD(JSON.parse(JSON.stringify(data || {})))}
              className={`px-4 py-2 rounded-lg text-sm ${isDark ? 'bg-[#222] hover:bg-[#333] text-gray-200' : 'bg-gray-100 hover:bg-gray-200 text-gray-800'}`}>
              Restablecer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
