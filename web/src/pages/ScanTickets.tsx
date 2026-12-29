import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { useParams } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

const API = import.meta.env.VITE_API_URL || 'https://idkfree.onrender.com/api';
const MKEY = (e: string) => `scan_manifest_${e}`;
const QKEY = 'scan_queue_offline';

export default function ScanTickets() {
  const { eventId } = useParams<{ eventId?: string }>();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [res, setRes] = useState<any>({ kind: 'idle' });
  const [hist, setHist] = useState<any[]>([]);
  const token = useAuthStore((s) => s.token);
  const [scanning, setScanning] = useState(false);
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [manifestCount, setManifestCount] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const lastRef = useRef<any>(null);
  const manifestRef = useRef<Map<string, any>>(new Map());

  const syncQueue = async () => {
    if (!token) return;
    try {
      const raw = localStorage.getItem(QKEY);
      const q: any[] = raw ? JSON.parse(raw) : [];
      if (!q.length) return;
      const r = await fetch(`${API}/tickets/scan-sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ items: q.map(x => ({ qrPayload: x.qrPayload, scanned_at_local: x.scanned_at_local })) }),
      });
      if (r.ok) { localStorage.removeItem(QKEY); setPendingCount(0); }
    } catch {}
  };

  useEffect(() => {
    const on = () => { setOnline(true); syncQueue(); };
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  useEffect(() => {
    if (!eventId || !token) return;
    (async () => {
      try {
        const r = await fetch(`${API}/tickets/scan-manifest?event_id=${eventId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (r.ok) {
          const d = await r.json();
          const m = new Map<string, any>();
          for (const t of d.tickets || []) m.set(t.qr_payload, t);
          manifestRef.current = m;
          setManifestCount(m.size);
          try { localStorage.setItem(MKEY(eventId), JSON.stringify(d.tickets || [])); } catch {}
        }
      } catch {}
      if (manifestRef.current.size === 0) {
        try {
          const raw = localStorage.getItem(MKEY(eventId));
          if (raw) {
            const arr = JSON.parse(raw);
            const m = new Map<string, any>();
            for (const t of arr) m.set(t.qr_payload, t);
            manifestRef.current = m;
            setManifestCount(m.size);
          }
        } catch {}
      }
      try {
        const raw = localStorage.getItem(QKEY);
        const q = raw ? JSON.parse(raw) : [];
        setPendingCount(q.length);
      } catch {}
    })();
  }, [eventId, token]);

  const validate = async (qr: string) => {
    if (!token) return;
    setRes({ kind: 'loading' });
    if (online) {
      try {
        const r = await fetch(`${API}/tickets/scan`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ qrPayload: qr }),
        });
        const d = await r.json();
        const ok = r.ok && (d.valid === true || d.status === 'valid');
        if (ok) {
          setRes({ kind: 'ok', ticket: d.ticket || d, msg: d.message || 'Válido' });
          setHist(h => [{ qr, ok: true, at: new Date().toLocaleTimeString() }, ...h].slice(0, 20));
        } else {
          setRes({ kind: 'error', msg: d.message || d.error || 'Inválido' });
          setHist(h => [{ qr, ok: false, at: new Date().toLocaleTimeString() }, ...h].slice(0, 20));
        }
        return;
      } catch {}
    }
    const idx = qr.indexOf(':');
    const base = idx >= 0 ? qr.slice(0, idx) : qr;
    const t = manifestRef.current.get(base);
    if (!t) {
      setRes({ kind: 'error', msg: 'No está en manifiesto offline' });
      setHist(h => [{ qr, ok: false, at: new Date().toLocaleTimeString(), offline: true }, ...h].slice(0, 20));
      return;
    }
    if (t.scanned_at) {
      setRes({ kind: 'error', msg: 'Ya escaneado' });
      setHist(h => [{ qr, ok: false, at: new Date().toLocaleTimeString(), offline: true }, ...h].slice(0, 20));
      return;
    }
    t.scanned_at = new Date().toISOString();
    try {
      localStorage.setItem(MKEY(eventId || 'x'), JSON.stringify(Array.from(manifestRef.current.values())));
      const raw = localStorage.getItem(QKEY);
      const q = raw ? JSON.parse(raw) : [];
      q.push({ qrPayload: qr, scanned_at_local: Date.now(), event_id: eventId || 'x' });
      localStorage.setItem(QKEY, JSON.stringify(q));
      setPendingCount(q.length);
    } catch {}
    setRes({ kind: 'ok', ticket: t, msg: 'Válido (offline, se sincroniza)', offline: true });
    setHist(h => [{ qr, ok: true, at: new Date().toLocaleTimeString(), offline: true }, ...h].slice(0, 20));
  };

  useEffect(() => {
    let stop: any = null;
    const start = async () => {
      if (!videoRef.current) return;
      const reader = new BrowserMultiFormatReader();
      try {
        const controls = await reader.decodeFromVideoDevice(undefined, videoRef.current, (r) => {
          if (!r) return;
          const text = r.getText();
          const now = Date.now();
          if (lastRef.current && lastRef.current.qr === text && now - lastRef.current.at < 2500) return;
          lastRef.current = { qr: text, at: now };
          validate(text);
        });
        stop = () => controls.stop();
        setScanning(true);
      } catch (e: any) { setRes({ kind: 'error', msg: 'Cámara: ' + (e?.message || 'error') }); }
    };
    start();
    return () => { stop?.(); setScanning(false); };
  }, [online]);

  return (
    <div className="min-h-screen bg-white dark:bg-black text-gray-900 dark:text-white p-4 sm:p-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-xl font-bold">Escanear tickets</h1>
          <div className="flex items-center gap-2 text-xs font-mono">
            <span className={`px-2 py-0.5 rounded-full border ${online ? 'border-green-500 text-green-600' : 'border-yellow-500 text-yellow-600'}`}>
              ● {online ? 'ONLINE' : 'OFFLINE'}
            </span>
            {eventId && <span className="text-gray-500">m:{manifestCount}</span>}
            {pendingCount > 0 && <button onClick={syncQueue} className="px-2 py-0.5 rounded-full bg-blue-600 text-white">sync {pendingCount}</button>}
          </div>
        </div>
        <div className="relative rounded-2xl overflow-hidden border border-gray-200 dark:border-white/10 bg-black aspect-square max-w-md mx-auto">
          <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
          <div className="absolute inset-0 border-[3px] border-white/30 m-12 rounded-lg pointer-events-none" />
        </div>
        {!scanning && <p className="text-center text-gray-500 text-sm mt-3">Iniciando cámara...</p>}
        <div className="mt-6">
          {res.kind === 'loading' && <div className="text-center text-gray-500">Validando...</div>}
          {res.kind === 'ok' && (
            <div className={`border rounded-xl p-4 ${res.offline ? 'bg-yellow-500/15 border-yellow-500' : 'bg-green-500/15 border-green-500'}`}>
              <p className={`font-bold ${res.offline ? 'text-yellow-600' : 'text-green-600'}`}>✅ {res.msg}</p>
              {res.ticket?.section_name && <div className="mt-2 text-sm text-gray-700 dark:text-gray-300">{res.ticket.section_name} · {res.ticket.row_name} · {res.ticket.seat_label}</div>}
            </div>
          )}
          {res.kind === 'error' && <div className="bg-red-500/15 border border-red-500 rounded-xl p-4"><p className="text-red-500 font-bold">❌ {res.msg}</p></div>}
        </div>
        {hist.length > 0 && (
          <div className="mt-6">
            <h2 className="text-xs uppercase text-gray-500 mb-2">Últimos</h2>
            <ul className="space-y-1 text-sm">
              {hist.map((h, i) => (
                <li key={i} className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                  <span>{h.ok ? '✅' : '❌'}</span>
                  {h.offline && <span className="text-[10px] bg-yellow-500/20 text-yellow-600 px-1 rounded">off</span>}
                  <span className="font-mono text-xs truncate flex-1">{h.qr}</span>
                  <span className="text-gray-400 text-xs">{h.at}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
