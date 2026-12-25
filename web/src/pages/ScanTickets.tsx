import { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { useAuthStore } from '../stores/authStore';

const API = import.meta.env.VITE_API_URL || 'https://idkfree.onrender.com';
type Res = { kind: 'idle' } | { kind: 'loading' } | { kind: 'ok'; ticket: any; msg: string } | { kind: 'error'; msg: string };

export default function ScanTickets() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [res, setRes] = useState<Res>({ kind: 'idle' });
  const [hist, setHist] = useState<Array<{ qr: string; ok: boolean; at: string }>>([]);
  const token = useAuthStore(s => s.token);
  const [scanning, setScanning] = useState(false);
  const lastRef = useRef<{ qr: string; at: number } | null>(null);

  const validate = async (qr: string) => {
    if (!token) return;
    setRes({ kind: 'loading' });
    try {
      const r = await fetch(`${API}/api/tickets/scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ qr_payload: qr }),
      });
      const d = await r.json();
      const ok = r.ok && (d.valid === true || d.ok === true || d.success === true);
      if (ok) {
        setRes({ kind: 'ok', ticket: d.ticket || d.data || d, msg: d.message || 'Válido' });
        setHist(h => [{ qr, ok: true, at: new Date().toLocaleTimeString() }, ...h].slice(0, 20));
      } else {
        setRes({ kind: 'error', msg: d.message || d.error || 'Ticket inválido' });
        setHist(h => [{ qr, ok: false, at: new Date().toLocaleTimeString() }, ...h].slice(0, 20));
      }
    } catch (e: any) {
      setRes({ kind: 'error', msg: e?.message || 'Error de red' });
    }
  };

  useEffect(() => {
    let stop: (() => void) | null = null;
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
      } catch (e: any) {
        setRes({ kind: 'error', msg: 'Cámara: ' + e?.message });
      }
    };
    start();
    return () => { stop?.(); setScanning(false); };
  }, []);

  return (
    <div className="min-h-screen bg-black text-white p-6">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Escanear tickets</h1>
        <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-black aspect-square max-w-md mx-auto">
          <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
          <div className="absolute inset-0 border-[3px] border-white/30 m-12 rounded-lg pointer-events-none" />
        </div>
        {!scanning && <p className="text-center text-white/50 text-sm mt-3">Iniciando cámara…</p>}

        <div className="mt-6">
          {res.kind === 'loading' && <div className="text-center text-white/60">Validando…</div>}
          {res.kind === 'ok' && (
            <div className="bg-green-500/20 border border-green-500 rounded-xl p-4">
              <p className="text-green-400 font-bold text-lg">✅ {res.msg}</p>
              {res.ticket?.event_name && (
                <div className="mt-2 text-sm text-white/80">
                  <div>{res.ticket.event_name}</div>
                  <div className="font-mono text-xs mt-1">{res.ticket.qr_payload}</div>
                </div>
              )}
            </div>
          )}
          {res.kind === 'error' && (
            <div className="bg-red-500/20 border border-red-500 rounded-xl p-4">
              <p className="text-red-400 font-bold text-lg">❌ {res.msg}</p>
            </div>
          )}
        </div>

        {hist.length > 0 && (
          <div className="mt-8">
            <h2 className="text-sm uppercase tracking-wider text-white/40 mb-2">Últimos</h2>
            <ul className="space-y-1 text-sm">
              {hist.map((h, i) => (
                <li key={i} className="flex items-center gap-2 text-white/60">
                  <span>{h.ok ? '✅' : '❌'}</span>
                  <span className="font-mono text-xs truncate flex-1">{h.qr}</span>
                  <span className="text-white/30 text-xs">{h.at}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
