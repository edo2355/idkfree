import { useState, useEffect } from 'react';

const ROTATE_DJ = true;
const ROTATE_MS = 8000;

const DJ_CANDIDATES = [
  '/images/dj/dj-01.jpg',
  '/images/dj/dj-02.jpg',
  '/images/dj/dj-03.jpg',
  '/images/dj/dj-04.jpg',
];
const FALLBACK_LOCAL = [
  '/images/rave-editorial.jpg',
  '/images/rave-editorial-alt.jpg',
  '/images/rave-editorial-alt2.jpg',
];
const FALLBACK_REMOTE =
  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1400&q=80';

const ALL_CANDIDATES = [...DJ_CANDIDATES, ...FALLBACK_LOCAL, FALLBACK_REMOTE];

export default function LandingEditorialVisual() {
  const [idx, setIdx] = useState(0);

  const imgSrc = ALL_CANDIDATES[idx] || FALLBACK_REMOTE;

  const handleImgError = () => {
    setIdx((i) => (i < ALL_CANDIDATES.length - 1 ? i + 1 : i));
  };

  useEffect(() => {
    if (!ROTATE_DJ) return;
    if (idx >= DJ_CANDIDATES.length) return;
    const t = setInterval(() => {
      setIdx((i) => (i + 1) < DJ_CANDIDATES.length ? i + 1 : 0);
    }, ROTATE_MS);
    return () => clearInterval(t);
  }, [idx]);

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#070707] text-neutral-950 dark:text-neutral-50 transition-colors">
      {/* Barra editorial superior */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-neutral-200 dark:border-neutral-800 text-[10px] font-mono tracking-[0.2em] uppercase text-neutral-500 dark:text-neutral-400">
        <span>EST. 2026 · VOL. 01</span>
        <span className="hidden sm:inline">IDKMEDIA.OS // EL BONCHE</span>
        <span>NO. 001</span>
      </div>

      {/* ── BLOQUE PRINCIPAL: PORTADA EDITORIAL RAVE / TECHNO ── */}
      <div className="relative w-full h-[320px] sm:h-[400px] lg:h-[440px] overflow-hidden bg-neutral-950">
        <img
          key={imgSrc}
          src={imgSrc}
          onError={handleImgError}
          alt="Rave techno crowd el bonche"
          className="w-full h-full object-cover object-center grayscale contrast-125 brightness-95 dark:brightness-75 dark:contrast-110 select-none pointer-events-none"
          loading="lazy"
        />

        {/* Tinte editorial rojo/negro + degradados para contraste en light/dark */}
        <div className="absolute inset-0 bg-gradient-to-tr from-[#E5482C]/45 via-neutral-950/40 to-transparent mix-blend-multiply dark:mix-blend-normal dark:from-[#E5482C]/35 dark:via-black/55 dark:to-black/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-white via-white/20 to-transparent dark:from-[#070707] dark:via-black/30 dark:to-transparent opacity-90" />

        {/* Retícula técnica + scanlines */}
        <div
          className="absolute inset-0 opacity-20 dark:opacity-15 pointer-events-none mix-blend-overlay"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.35) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        {/* HUD superior sobre la foto */}
        <div className="absolute top-3 left-4 right-4 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.18em] text-white/90 dark:text-neutral-300">
          <span className="px-2 py-0.5 bg-black/60 backdrop-blur-sm border border-white/20 rounded">
            RAVE // UNDERGROUND FEST
          </span>
          <span className="flex items-center gap-1.5 px-2 py-0.5 bg-[#E5482C] text-white font-bold rounded">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            LIVE
          </span>
        </div>

        {/* Titular editorial gigante estilo revista UNSEEN */}
        <div className="absolute inset-x-4 bottom-4 sm:bottom-5 flex flex-col justify-end">
          <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#E5482C] dark:text-[#ff6b4a] mb-1">
            WHERE THE CROWD MEETS THE MAP
          </div>
          <h3 className="text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight leading-[0.88] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]">
            DEL PLANO
            <br />
            AL <span className="text-[#E5482C] dark:text-[#ff5a36]">BONCHE</span>
            <br />
            EN VIVO.
          </h3>
        </div>

        {/* Etiqueta lateral tipo UNSEEN */}
        <div className="absolute left-3 top-1/2 -translate-y-1/2 hidden sm:flex flex-col items-center gap-2 text-[9px] font-mono uppercase tracking-[0.25em] text-white/80">
          <span className="w-px h-8 bg-white/40" />
          <span className="[writing-mode:vertical-rl] rotate-180">23.1073° N · 82.4128° W</span>
          <span className="w-px h-8 bg-white/40" />
        </div>

        {/* Chip QR flotante */}
        <div className="absolute right-4 bottom-5 hidden md:flex items-center gap-2.5 px-2.5 py-2 bg-black/70 backdrop-blur-md border border-white/20 rounded-lg">
          <div className="grid grid-cols-3 gap-0.5 w-7 h-7 p-0.5 bg-white rounded-sm">
            {[1,0,1, 0,1,1, 1,1,0, 1,0,1, 0,1,0, 1,1,1, 0,0,1, 1,0,1, 0,1,0].map((v, i) => (
              <span key={i} className={`block ${v ? 'bg-black' : 'bg-transparent'}`} />
            ))}
          </div>
          <div className="font-mono leading-tight">
            <div className="text-[9px] text-white/60 uppercase tracking-wider">ACCESS // QR</div>
            <div className="text-[11px] font-bold text-white">TKT-9F3A</div>
            <div className="text-[9px] text-[#E5482C] font-bold">VÁLIDO</div>
          </div>
        </div>
      </div>

      {/* ── BLOQUE INFERIOR: MÓDULOS + BLUEPRINT ARQUITECTÓNICO ── */}
      <div className="grid grid-cols-1 md:grid-cols-12">
        {/* Izquierda: módulos + stats */}
        <div className="md:col-span-5 p-5 sm:p-6 flex flex-col justify-between border-b md:border-b-0 md:border-r border-neutral-200 dark:border-neutral-800">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-neutral-500 dark:text-neutral-400 mb-3">
              INFRAESTRUCTURA COMPLETA
            </div>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed mb-4">
              Diseño de recintos, venta de entradas con QR, sponsors, timeline social y control de acceso en una sola arquitectura.
            </p>

            <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-[11px] font-mono">
              {[
                ['01', 'TICKETING + QR'],
                ['02', 'VENUE DESIGNER'],
                ['03', 'SPONSORS V2'],
                ['04', 'SOCIAL TIMELINE'],
                ['05', 'WALLET + SCAN'],
                ['06', 'MAPAS / SEDES'],
              ].map(([n, t]) => (
                <div key={n} className="flex items-center gap-2 min-w-0">
                  <span className="text-[#E5482C] font-bold shrink-0">{n}</span>
                  <span className="text-neutral-800 dark:text-neutral-200 truncate">{t}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
            <span className="text-neutral-500 dark:text-neutral-400">OCUPACIÓN LIVE</span>
            <span className="font-bold text-neutral-900 dark:text-white">600 / 1,432</span>
          </div>
        </div>

        {/* Derecha: Blueprint SVG estadio */}
        <div className="md:col-span-7 relative min-h-[220px] flex items-center justify-center p-3 sm:p-4 bg-neutral-50/70 dark:bg-[#0b0b0d] overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.07] dark:opacity-[0.12] pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />

          <svg
            viewBox="0 0 560 320"
            className="relative z-10 w-full h-auto max-h-[260px]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <line x1="280" y1="10" x2="280" y2="310" stroke="currentColor" strokeOpacity="0.18" strokeDasharray="2 4" />
            <line x1="16" y1="160" x2="544" y2="160" stroke="currentColor" strokeOpacity="0.18" strokeDasharray="2 4" />

            <g transform="translate(280 160)">
              <ellipse cx="0" cy="0" rx="195" ry="120" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.85" />
              <ellipse cx="0" cy="0" rx="166" ry="100" stroke="#E5482C" strokeWidth="2.6" strokeDasharray="16 7 4 7" />
              <ellipse cx="0" cy="0" rx="136" ry="80" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.65" />
              <ellipse cx="0" cy="0" rx="104" ry="60" stroke="#E5482C" strokeWidth="1.4" strokeOpacity="0.9" />
              <ellipse cx="0" cy="0" rx="72" ry="40" stroke="currentColor" strokeWidth="1" strokeOpacity="0.5" />

              {Array.from({ length: 12 }).map((_, i) => {
                const a = (i * 30 * Math.PI) / 180;
                return (
                  <line
                    key={i}
                    x1={Math.cos(a) * 72}
                    y1={Math.sin(a) * 40}
                    x2={Math.cos(a) * 195}
                    y2={Math.sin(a) * 120}
                    stroke="currentColor"
                    strokeOpacity={i % 2 === 0 ? 0.32 : 0.12}
                    strokeWidth="1"
                  />
                );
              })}

              <rect x="-38" y="-20" width="76" height="40" rx="2" stroke="#E5482C" strokeWidth="1.8" fill="#E5482C" fillOpacity="0.14" />
              <line x1="0" y1="-20" x2="0" y2="20" stroke="#E5482C" strokeWidth="1" />
              <circle cx="0" cy="0" r="7" stroke="#E5482C" strokeWidth="1" />

              {Array.from({ length: 16 }).map((_, idx) => {
                const angle = ((idx * 20 - 90) * Math.PI) / 180;
                return (
                  <circle key={idx} cx={Math.cos(angle) * 152} cy={Math.sin(angle) * 92} r="2.2" fill="#E5482C" />
                );
              })}
            </g>

            <text x="20" y="24" fontSize="7.5" fontFamily="monospace" fill="currentColor" fillOpacity="0.6">
              PLANO 01 // BOWL + STAGE
            </text>
            <text x="410" y="302" fontSize="7.5" fontFamily="monospace" fill="#E5482C">
              VENUEKIT 0.15 // SEATMAP
            </text>
            <text x="20" y="302" fontSize="7.5" fontFamily="monospace" fill="currentColor" fillOpacity="0.55">
              #IDKfreeUnderground · CUBA
            </text>
          </svg>
        </div>
      </div>

      {/* Pie editorial */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-neutral-200 dark:border-neutral-800 text-[10px] font-mono uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400">
        <span>EL BONCHE · ORGANIZA, PUBLICa, VENDE</span>
        <span className="text-[#E5482C] font-bold">● LIVE SYSTEM</span>
      </div>
    </div>
  );
}
