export default function LandingEditorialVisual() {
  return (
    <div className="relative w-full overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#070707] text-neutral-950 dark:text-neutral-50 transition-colors">
      {/* Barra editorial superior */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-neutral-200 dark:border-neutral-800 text-[10px] font-mono tracking-[0.2em] uppercase text-neutral-500 dark:text-neutral-400">
        <span>EST. 2026 · VOL. 01</span>
        <span className="hidden sm:inline">IDKMEDIA.OS // EL BONCHE</span>
        <span>NO. 001</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Columna izquierda: titular editorial + módulos */}
        <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-neutral-200 dark:border-neutral-800">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#E5482C] mb-3">
              INFRAESTRUCTURA DE EVENTOS
            </div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight leading-[0.95] uppercase">
              DEL PLANO
              <br />
              AL <span className="text-[#E5482C]">BONCHE</span>
              <br />
              EN VIVO.
            </h2>
            <p className="mt-4 text-xs sm:text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed max-w-xs">
              Diseño de recintos, venta de entradas con QR, sponsors, timeline social y control de acceso en una sola arquitectura.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-neutral-200 dark:border-neutral-800 grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] font-mono">
            {[
              ['01', 'TICKETING + QR'],
              ['02', 'VENUE DESIGNER'],
              ['03', 'SPONSORS V2'],
              ['04', 'SOCIAL TIMELINE'],
              ['05', 'WALLET + SCAN'],
              ['06', 'MAPAS / SEDES'],
            ].map(([n, t]) => (
              <div key={n} className="flex items-center gap-2">
                <span className="text-[#E5482C] font-bold">{n}</span>
                <span className="text-neutral-700 dark:text-neutral-300 truncate">{t}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Columna derecha: blueprint SVG adaptativo */}
        <div className="lg:col-span-7 relative min-h-[290px] sm:min-h-[340px] flex items-center justify-center p-4 sm:p-6 bg-neutral-50/70 dark:bg-[#0b0b0d]">
          {/* Retícula técnica de fondo */}
          <div
            className="absolute inset-0 opacity-[0.07] dark:opacity-[0.12] pointer-events-none"
            style={{
              backgroundImage:
                'linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)',
              backgroundSize: '28px 28px',
            }}
          />

          {/* Cruces de registro */}
          {[
            'top-3 left-3',
            'top-3 right-3',
            'bottom-3 left-3',
            'bottom-3 right-3',
          ].map((pos) => (
            <span
              key={pos}
              className={`absolute ${pos} font-mono text-xs text-neutral-400 dark:text-neutral-600 select-none`}
            >
              +
            </span>
          ))}

          <svg
            viewBox="0 0 560 380"
            className="relative z-10 w-full h-auto max-h-[340px]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Líneas guía horizontales/verticales */}
            <line x1="280" y1="12" x2="280" y2="368" stroke="currentColor" strokeOpacity="0.18" strokeDasharray="2 4" />
            <line x1="18" y1="190" x2="542" y2="190" stroke="currentColor" strokeOpacity="0.18" strokeDasharray="2 4" />

            {/* Anillos del estadio / bowl (estilo planta arquitectónica) */}
            <g transform="translate(280 190)">
              <ellipse cx="0" cy="0" rx="205" ry="132" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.85" />
              <ellipse cx="0" cy="0" rx="176" ry="112" stroke="#E5482C" strokeWidth="3" strokeDasharray="18 8 4 8" />
              <ellipse cx="0" cy="0" rx="146" ry="92" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.65" />
              <ellipse cx="0" cy="0" rx="114" ry="70" stroke="#E5482C" strokeWidth="1.5" strokeOpacity="0.9" />
              <ellipse cx="0" cy="0" rx="82" ry="48" stroke="currentColor" strokeWidth="1" strokeOpacity="0.5" />

              {/* Radios / sectores */}
              {Array.from({ length: 12 }).map((_, i) => {
                const a = (i * 30 * Math.PI) / 180;
                const x1 = Math.cos(a) * 82;
                const y1 = Math.sin(a) * 48;
                const x2 = Math.cos(a) * 205;
                const y2 = Math.sin(a) * 132;
                return (
                  <line
                    key={i}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="currentColor"
                    strokeOpacity={i % 2 === 0 ? 0.35 : 0.14}
                    strokeWidth="1"
                  />
                );
              })}

              {/* Cancha / escenario central */}
              <rect x="-42" y="-24" width="84" height="48" rx="2" stroke="#E5482C" strokeWidth="1.8" fill="#E5482C" fillOpacity="0.12" />
              <line x1="0" y1="-24" x2="0" y2="24" stroke="#E5482C" strokeWidth="1" />
              <circle cx="0" cy="0" r="8" stroke="#E5482C" strokeWidth="1" />

              {/* Puntos de asientos en tribuna */}
              {Array.from({ length: 18 }).map((_, idx) => {
                const angle = ((idx * 18 - 90) * Math.PI) / 180;
                const cx = Math.cos(angle) * 162;
                const cy = Math.sin(angle) * 102;
                return <circle key={idx} cx={cx} cy={cy} r="2.2" fill="#E5482C" />;
              })}
            </g>

            {/* Caja de datos superior izquierda */}
            <g transform="translate(18 20)">
              <rect x="0" y="0" width="112" height="44" stroke="currentColor" strokeOpacity="0.35" fill="none" />
              <text x="8" y="14" fontSize="7" fontFamily="monospace" fill="currentColor" fillOpacity="0.65">OCUPACIÓN // LIVE</text>
              <text x="8" y="31" fontSize="14" fontFamily="monospace" fontWeight="700" fill="currentColor">600 / 1,432</text>
              <rect x="8" y="36" width="96" height="3" fill="currentColor" fillOpacity="0.15" />
              <rect x="8" y="36" width="42" height="3" fill="#E5482C" />
            </g>

            {/* Caja QR / Wallet */}
            <g transform="translate(430 24)">
              <rect x="0" y="0" width="112" height="64" stroke="currentColor" strokeOpacity="0.35" fill="none" />
              <text x="8" y="13" fontSize="7" fontFamily="monospace" fill="currentColor" fillOpacity="0.65">ACCESS // QR</text>
              {/* Mini QR decorativo */}
              <g transform="translate(8 20)" fill="currentColor">
                <rect x="0" y="0" width="12" height="12" />
                <rect x="2" y="2" width="8" height="8" fill="var(--bg-box, transparent)" stroke="currentColor" strokeWidth="1.5" />
                <rect x="14" y="0" width="4" height="4" />
                <rect x="20" y="0" width="8" height="4" />
                <rect x="14" y="6" width="8" height="6" />
                <rect x="0" y="16" width="4" height="8" />
                <rect x="6" y="14" width="10" height="4" />
                <rect x="18" y="14" width="6" height="10" />
                <rect x="26" y="10" width="4" height="14" />
                <rect x="4" y="26" width="12" height="4" />
                <rect x="18" y="26" width="10" height="4" />
              </g>
              <text x="56" y="29" fontSize="8" fontFamily="monospace" fontWeight="700" fill="currentColor">TKT-9F3A</text>
              <text x="56" y="41" fontSize="6.5" fontFamily="monospace" fill="#E5482C">VÁLIDO</text>
            </g>

            {/* Caja Sponsors / Timeline */}
            <g transform="translate(18 292)">
              <rect x="0" y="0" width="128" height="54" stroke="currentColor" strokeOpacity="0.35" fill="none" />
              <text x="8" y="14" fontSize="7" fontFamily="monospace" fill="currentColor" fillOpacity="0.65">SPONSORS // SOCIAL</text>
              <text x="8" y="29" fontSize="9" fontFamily="monospace" fontWeight="700" fill="currentColor">7 PAQUETES · 1.2K</text>
              <text x="8" y="42" fontSize="7" fontFamily="monospace" fill="#E5482C">#IDKfreeUnderground</text>
            </g>

            {/* Caja coordenadas / Venue */}
            <g transform="translate(412 292)">
              <rect x="0" y="0" width="130" height="54" stroke="currentColor" strokeOpacity="0.35" fill="none" />
              <text x="8" y="14" fontSize="7" fontFamily="monospace" fill="currentColor" fillOpacity="0.65">VENUE // SECTOR</text>
              <text x="8" y="29" fontSize="9" fontFamily="monospace" fontWeight="700" fill="currentColor">23.1073° N, 82.4128° W</text>
              <text x="8" y="42" fontSize="7" fontFamily="monospace" fill="#E5482C">HABANA · CUBA</text>
            </g>

            {/* Etiquetas de plano */}
            <text x="286" y="46" fontSize="7.5" fontFamily="monospace" fill="currentColor" fillOpacity="0.55">
              PLANO 01 // BOWL + STAGE
            </text>
            <text x="286" y="358" fontSize="7.5" fontFamily="monospace" fill="#E5482C">
              SEATMAP ENGINE // VENUEKIT 0.15
            </text>
          </svg>
        </div>
      </div>

      {/* Pie editorial */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-t border-neutral-200 dark:border-neutral-800 text-[10px] font-mono uppercase tracking-[0.18em] text-neutral-500 dark:text-neutral-400">
        <span>EL BONCHE · ORGANIZA, PUBLICa, VENDE</span>
        <span className="text-[#E5482C]">● LIVE SYSTEM</span>
      </div>
    </div>
  );
}
