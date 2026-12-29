import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

const API = import.meta.env.VITE_API_URL || 'https://idkfree.onrender.com/api';

interface Snap {
  event_id: string;
  event_name: string;
  event_date: string | null;
  status: string;
  capacity: number;
  sold: number;
  held: number;
  available: number;
  revenue: number;
  check_ins: number;
  occupancy_pct: number;
  check_in_pct: number;
  recent_scans: Array<any>;
  sales_timeline: Array<{ bucket: string; c: number; rev: number }>;
  ts: number;
}

export default function OrganizerLive() {
  const { eventId } = useParams<{ eventId: string }>();
  const token = useAuthStore((s) => s.token);
  const [snap, setSnap] = useState<Snap | null>(null);
  const [err, setErr] = useState('');
  const [mode, setMode] = useState<'sse' | 'polling' | 'connecting'>('connecting');
  const abortRef = useRef<AbortController | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!eventId || !token) return;
    let cancelled = false;
    let reconnectTimer: any;
    let pollTimer: any;
    let pollFallbackAt: any;

    const startPolling = () => {
      if (cancelled) return;
      setMode('polling');
      const poll = async () => {
        try {
          const r = await fetch(`${API}/organizer/events/${eventId}/kpis`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (r.ok) {
            const d = await r.json();
            if (!cancelled) setSnap(d);
          }
        } catch {}
      };
      poll();
      pollTimer = setInterval(poll, 5000);
    };

    const startSSE = async () => {
      if (cancelled) return;
      setMode('connecting');
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const resp = await fetch(`${API}/organizer/events/${eventId}/live`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: ctrl.signal,
        });
        if (!resp.ok || !resp.body) throw new Error(`HTTP ${resp.status}`);
        setMode('sse');
        const reader = resp.body.getReader();
        const dec = new TextDecoder();
        let buf = '';
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buf += dec.decode(value, { stream: true });
          const parts = buf.split('\n\n');
          buf = parts.pop() || '';
          for (const p of parts) {
            const line = p.trim();
            if (line.startsWith('data:')) {
              try {
                const d = JSON.parse(line.slice(5).trim());
                if (!cancelled) setSnap(d);
                if (pollFallbackAt) { clearTimeout(pollFallbackAt); pollFallbackAt = null; }
              } catch {}
            }
          }
        }
        if (!cancelled) {
          setMode('connecting');
          reconnectTimer = setTimeout(startSSE, 3000);
        }
      } catch (e: any) {
        if (cancelled) return;
        setMode('polling');
        if (!pollTimer) startPolling();
        reconnectTimer = setTimeout(() => {
          if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
          startSSE();
        }, 15000);
      }
    };

    startSSE();
    const ageIv = setInterval(() => setTick((t) => t + 1), 1000);

    return () => {
      cancelled = true;
      abortRef.current?.abort();
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pollTimer) clearInterval(pollTimer);
      if (pollFallbackAt) clearTimeout(pollFallbackAt);
      clearInterval(ageIv);
    };
  }, [eventId, token]);

  if (err) return <div className="p-6 text-red-500">{err}</div>;
  if (!eventId) return <div className="p-6">eventId requerido</div>;
  if (!snap) return (
    <div className="min-h-screen p-6 flex items-center justify-center">
      <div className="text-sm text-gray-500">Conectando al stream en vivo...</div>
    </div>
  );

  const ageSec = Math.round((Date.now() - snap.ts) / 1000);
  const maxSales = Math.max(1, ...snap.sales_timeline.map(x => Number(x.c)));
  const bars = snap.sales_timeline.length
    ? snap.sales_timeline
    : [{ bucket: '--:--', c: 0, rev: 0 }];

  return (
    <div className="min-h-screen p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to="/ticketera" className="text-xs text-blue-600 hover:underline">← Volver a ticketera</Link>
          <h1 className="text-2xl font-bold mt-1">{snap.event_name || 'Evento'}</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {snap.event_date || 'sin fecha'} · <span className="uppercase">{snap.status}</span>
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs font-mono">
          <span className={`px-2 py-1 rounded-full border ${
            mode === 'sse' ? 'border-green-500 text-green-600' :
            mode === 'polling' ? 'border-yellow-500 text-yellow-600' :
            'border-gray-400 text-gray-500'
          }`}>
            ● {mode === 'sse' ? 'EN VIVO' : mode === 'polling' ? 'POLLING 5s' : 'conectando...'}
          </span>
          <span className="text-gray-500">act {ageSec}s</span>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label="Ocupación" value={`${snap.occupancy_pct}%`} sub={`${snap.sold} / ${snap.capacity}`} accent />
        <Stat label="Ventas" value={`$${snap.revenue.toFixed(2)}`} sub={`${snap.sold} tickets`} />
        <Stat label="En hold" value={String(snap.held)} sub="reservados" />
        <Stat label="Check-ins" value={`${snap.check_ins}`} sub={`${snap.check_in_pct}% del vendido`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-gray-200 dark:border-[#222] bg-white dark:bg-[#0a0a0a] p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Ventas últimos 15 min</h2>
            <span className="text-xs text-gray-500 font-mono">{snap.sales_timeline.reduce((s,x)=>s+Number(x.c||0),0)} tickets</span>
          </div>
          <div className="flex items-end gap-1 h-32">
            {bars.map((b, i) => {
              const h = (Number(b.c) / maxSales) * 100;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                  <div className="w-full bg-blue-500/70 dark:bg-blue-500/80 rounded-t" style={{ height: `${Math.max(2, h)}%` }} />
                  <span className="text-[9px] text-gray-500 dark:text-gray-400 font-mono truncate">{b.bucket}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-[#222] bg-white dark:bg-[#0a0a0a] p-4">
          <h2 className="text-sm font-semibold mb-3">Últimos escaneos</h2>
          {snap.recent_scans.length === 0 ? (
            <p className="text-xs text-gray-500">Aún no hay check-ins</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {snap.recent_scans.slice(0, 6).map((s, i) => (
                <li key={i} className="flex items-center justify-between gap-2 border-b border-gray-100 dark:border-[#1a1a1a] pb-1.5">
                  <span className="font-mono truncate">
                    {s.section_name} · {s.row_name}{s.seat_label}
                    {s.scanned_offline_at ? ' (offline)' : ''}
                  </span>
                  <span className="text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    {String(s.scanned_at || '').slice(11, 19)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="text-[10px] text-gray-400 font-mono text-center pt-2">
        ts {new Date(snap.ts).toLocaleTimeString()}
      </div>
    </div>
  );
}

function Stat({ label, value, sub, accent }: { label: string; value: string; sub?: string; accent?: boolean }) {
  return (
    <div className={`rounded-xl border p-4 ${
      accent
        ? 'border-blue-500/50 bg-blue-50/50 dark:bg-blue-900/20'
        : 'border-gray-200 dark:border-[#222] bg-white dark:bg-[#0a0a0a]'
    }`}>
      <div className="text-[10px] uppercase tracking-wider text-gray-500 font-mono">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
      {sub && <div className="text-xs text-gray-500 mt-0.5">{sub}</div>}
    </div>
  );
}
