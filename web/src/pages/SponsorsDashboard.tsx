import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

const API_URL = 'https://idkfree.onrender.com/api';

interface Pkg { id: string; name: string; tier: number; price: number; currency: string; max_sponsors: number; slots_taken: number; deadline?: string; description?: string; is_active: number; }
interface Inquiry { id: string; package_id: string; sponsor_id: string; status: string; contact_name: string; contact_email: string; contact_phone?: string; message?: string; created_at: string; company_name?: string; package_name?: string; price?: number; }
interface Confirmed { id: string; sponsor_id: string; package_id?: string; status: string; amount?: number; company_name?: string; package_name?: string; tier?: number; }

const TIER: Record<number, string> = { 1: 'Platinum', 2: 'Gold', 3: 'Silver', 4: 'Bronze' };

export default function SponsorsDashboard() {
  const { eventId: paramId } = useParams<{ eventId?: string }>();
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);

  const [eventId, setEventId] = useState(paramId || '');
  const [idInput, setIdInput] = useState(paramId || '');
  const [tab, setTab] = useState<'packages' | 'inquiries' | 'confirmed'>('packages');
  const [packages, setPackages] = useState<Pkg[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [confirmed, setConfirmed] = useState<Confirmed[]>([]);
  const [benefits, setBenefits] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', tier: 1, price: '', description: '', max_sponsors: 1, deadline: '', benefits: [] as string[] });

  const headers = (): Record<string, string> => {
    const h: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) h['Authorization'] = 'Bearer ' + token;
    return h;
  };

  const load = async (url: string, key: string, setter: (v: any[]) => void) => {
    setLoading(true); setError('');
    try {
      const res = await fetch(API_URL + url, { headers: headers() });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Error');
      setter(d[key] || []);
    } catch (e: any) { setError(e?.message || 'Error'); } finally { setLoading(false); }
  };

  const loadBenefits = async () => {
    try {
      const res = await fetch(API_URL + '/sponsors/benefits-default', { headers: headers() });
      const d = await res.json();
      setBenefits(d.benefits || []);
    } catch {}
  };

  useEffect(() => { loadBenefits(); }, []);
  useEffect(() => { setEventId(paramId || ''); setIdInput(paramId || ''); }, [paramId]);
  useEffect(() => {
    if (!eventId || !token) return;
    if (tab === 'packages') load('/sponsors/packages/' + eventId, 'packages', setPackages);
    else if (tab === 'inquiries') load('/sponsors/inquiries/' + eventId, 'inquiries', setInquiries);
    else load('/sponsors/edition-sponsors/' + eventId, 'sponsors', setConfirmed);
  }, [tab, eventId, token]);

  const selectEvent = () => {
    const id = idInput.trim();
    if (!id) return;
    setEventId(id);
    navigate('/organizer/sponsors/' + id);
  };

  const toggleBenefit = (b: string) => setForm((f) => ({
    ...f, benefits: f.benefits.includes(b) ? f.benefits.filter((x) => x !== b) : [...f.benefits, b],
  }));

  const createPkg = async () => {
    if (!form.name || !form.price) { setError('name y price requeridos'); return; }
    setLoading(true); setError(''); setMsg('');
    try {
      const res = await fetch(API_URL + '/sponsors/packages', {
        method: 'POST', headers: headers(),
        body: JSON.stringify({
          event_id: eventId, name: form.name, tier: Number(form.tier), price: Number(form.price),
          description: form.description || undefined, benefits: form.benefits,
          max_sponsors: Number(form.max_sponsors), deadline: form.deadline || undefined,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Error');
      setMsg('Paquete creado');
      setShowCreate(false);
      setForm({ name: '', tier: 1, price: '', description: '', max_sponsors: 1, deadline: '', benefits: [] });
      load('/sponsors/packages/' + eventId, 'packages', setPackages);
    } catch (e: any) { setError(e?.message || 'Error'); } finally { setLoading(false); }
  };

  const deactivate = async (id: string) => {
    if (!confirm('¿Desactivar?')) return;
    setLoading(true); setError('');
    try {
      const res = await fetch(API_URL + '/sponsors/packages/' + id, { method: 'DELETE', headers: headers() });
      if (!res.ok) throw new Error('Error');
      load('/sponsors/packages/' + eventId, 'packages', setPackages);
    } catch (e: any) { setError(e?.message || 'Error'); } finally { setLoading(false); }
  };

  const approve = async (id: string) => {
    if (!confirm('¿Aprobar?')) return;
    setLoading(true); setError(''); setMsg('');
    try {
      const res = await fetch(API_URL + '/sponsors/inquiries/' + id + '/approve', { method: 'POST', headers: headers() });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Error');
      setMsg('Aprobada');
      load('/sponsors/inquiries/' + eventId, 'inquiries', setInquiries);
    } catch (e: any) { setError(e?.message || 'Error'); } finally { setLoading(false); }
  };

  return (
    <div className="p-6 max-w-6xl mx-auto text-white">
      <h1 className="text-2xl font-bold mb-1">Sponsors — Organizador</h1>
      <p className="text-gray-400 text-sm mb-6">Gestiona paquetes, solicitudes y sponsors confirmados</p>

      {!eventId && (
        <div className="bg-[#111] border border-[#222] rounded-xl p-4 mb-6">
          <label className="text-sm text-gray-400 block mb-2">Event ID</label>
          <div className="flex gap-2">
            <input value={idInput} onChange={(e) => setIdInput(e.target.value)} placeholder="pega el ID del evento" className="flex-1 bg-black border border-[#333] rounded-lg px-3 py-2 text-white" />
            <button onClick={selectEvent} className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg font-medium">Cargar</button>
          </div>
        </div>
      )}

      {eventId && (
        <>
          <div className="flex gap-2 mb-4 border-b border-[#222]">
            {(['packages', 'inquiries', 'confirmed'] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={'px-4 py-2 text-sm font-medium border-b-2 ' + (tab === t ? 'border-blue-500 text-blue-400' : 'border-transparent text-gray-400 hover:text-white')}>
                {t === 'packages' ? 'Paquetes (' + packages.length + ')' : t === 'inquiries' ? 'Solicitudes (' + inquiries.length + ')' : 'Confirmados (' + confirmed.length + ')'}
              </button>
            ))}
          </div>

          {error && <div className="bg-red-900/30 border border-red-700 text-red-300 p-3 rounded-lg mb-4 text-sm">{error}</div>}
          {msg && <div className="bg-green-900/30 border border-green-700 text-green-300 p-3 rounded-lg mb-4 text-sm">{msg}</div>}
          {loading && <div className="text-gray-400 text-sm mb-2">Cargando...</div>}

          {tab === 'packages' && (
            <div>
              <button onClick={() => setShowCreate(true)} className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg font-medium mb-4">+ Nuevo paquete</button>
              {packages.length === 0 && <p className="text-gray-500">Sin paquetes aún</p>}
              <div className="grid gap-3">
                {packages.map((p) => (
                  <div key={p.id} className="bg-[#111] border border-[#222] rounded-lg p-4 flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold">{p.name}</span>
                        <span className="text-xs px-2 py-0.5 bg-purple-900 text-purple-200 rounded">{TIER[p.tier] || 'Tier ' + p.tier}</span>
                      </div>
                      <div className="text-sm text-gray-400">{p.currency} {p.price} · {p.slots_taken}/{p.max_sponsors} cupos</div>
                      {p.description && <p className="text-sm text-gray-500 mt-1">{p.description}</p>}
                      {p.deadline && <p className="text-xs text-gray-500 mt-1">Deadline: {p.deadline}</p>}
                    </div>
                    <button onClick={() => deactivate(p.id)} className="text-xs text-red-400 hover:text-red-300">Desactivar</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'inquiries' && (
            <div>
              {inquiries.length === 0 && <p className="text-gray-500">Sin solicitudes aún</p>}
              <div className="grid gap-3">
                {inquiries.map((i) => (
                  <div key={i.id} className="bg-[#111] border border-[#222] rounded-lg p-4">
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex-1">
                        <div className="font-semibold">{i.company_name || i.contact_name}</div>
                        <div className="text-sm text-gray-400">{i.contact_email} · {i.contact_phone || 'sin tel'}</div>
                        <div className="text-sm text-gray-500 mt-1">Paquete: {i.package_name} ({i.price} USD)</div>
                        {i.message && <p className="text-sm text-gray-300 mt-2 bg-black/40 p-2 rounded">{i.message}</p>}
                        <div className="text-xs text-gray-500 mt-2">Estado: {i.status}</div>
                      </div>
                      {i.status === 'pending' && (
                        <button onClick={() => approve(i.id)} className="bg-green-600 hover:bg-green-700 px-3 py-1.5 text-sm rounded-lg font-medium">Aprobar</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'confirmed' && (
            <div>
              {confirmed.length === 0 && <p className="text-gray-500">Sin sponsors confirmados aún</p>}
              <div className="grid gap-3">
                {confirmed.map((c) => (
                  <div key={c.id} className="bg-[#111] border border-[#222] rounded-lg p-4 flex justify-between items-center">
                    <div>
                      <div className="font-semibold">{c.company_name}</div>
                      <div className="text-sm text-gray-400">{c.package_name} · {TIER[c.tier || 0] || 'Tier ' + c.tier} · {c.amount} USD</div>
                    </div>
                    <span className="text-xs px-2 py-0.5 bg-green-900 text-green-300 rounded">{c.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {showCreate && (
            <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
              <div className="bg-[#0a0a0a] border border-[#222] rounded-xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-lg font-bold">Nuevo paquete</h2>
                  <button onClick={() => setShowCreate(false)} className="text-gray-400 hover:text-white">✕</button>
                </div>
                <div className="grid gap-3">
                  <input placeholder="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="bg-black border border-[#333] rounded-lg px-3 py-2 text-white" />
                  <select value={form.tier} onChange={(e) => setForm({ ...form, tier: Number(e.target.value) })} className="bg-black border border-[#333] rounded-lg px-3 py-2 text-white">
                    <option value={1}>Platinum</option><option value={2}>Gold</option><option value={3}>Silver</option><option value={4}>Bronze</option>
                  </select>
                  <input placeholder="Precio USD" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="bg-black border border-[#333] rounded-lg px-3 py-2 text-white" />
                  <input placeholder="Max sponsors" type="number" value={form.max_sponsors} onChange={(e) => setForm({ ...form, max_sponsors: Number(e.target.value) })} className="bg-black border border-[#333] rounded-lg px-3 py-2 text-white" />
                  <input placeholder="Deadline (YYYY-MM-DD)" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="bg-black border border-[#333] rounded-lg px-3 py-2 text-white" />
                  <textarea placeholder="Descripción" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-black border border-[#333] rounded-lg px-3 py-2 text-white" rows={2} />
                  <div>
                    <div className="text-sm text-gray-400 mb-2">Beneficios</div>
                    <div className="flex flex-wrap gap-2">
                      {benefits.map((b) => (
                        <button key={b} onClick={() => toggleBenefit(b)} className={'text-xs px-2 py-1 rounded border ' + (form.benefits.includes(b) ? 'bg-blue-600 border-blue-500 text-white' : 'bg-[#111] border-[#333] text-gray-300')}>{b}</button>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => setShowCreate(false)} className="flex-1 bg-[#222] hover:bg-[#333] px-4 py-2 rounded-lg">Cancelar</button>
                    <button onClick={createPkg} disabled={loading} className="flex-1 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg font-medium">Crear</button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
