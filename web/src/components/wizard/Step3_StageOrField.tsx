import { useEffect, useState } from 'react';
import {
  StageConfig, FALLBACK_STAGE_STYLES, FALLBACK_SPORT_FIELDS,
  fetchTaxonomy, FIELD_DIMENSIONS, STAGE_POSITIONS, STAGE_ORIENTATIONS,
  STAGE_DIMENSIONS_DEFAULT, suggestEventKind,
} from '../../data/venuePresets';
import { calculateCapacity } from '../../data/wizardCalc';

interface Props {
  locationType?: string;
  initialKind?: string;
  initialSubtype?: string;
  initialStage?: StageConfig;
  onComplete: (payload: { event_kind: string; event_subtype: string; stage_config: StageConfig }) => void;
  onBack: () => void;
  onLiveUpdate?: (patch: any) => void;
}

export default function Step3_StageOrField({ locationType, initialKind, initialSubtype, initialStage, onComplete, onBack, onLiveUpdate }: Props) {
  const [kind, setKind] = useState<'cultural' | 'sports'>(() => {
    if (initialKind === 'cultural' || initialKind === 'sports') return initialKind;
    return suggestEventKind(locationType);
  });

  const [subtype, setSubtype] = useState<string>(initialSubtype || (kind === 'sports' ? 'soccer' : 'concert'));
  const [position, setPosition] = useState<string>(initialStage?.position || 'front');
  const [orientation, setOrientation] = useState<string>(initialStage?.orientation || 'north');
  const [style, setStyle] = useState<string>(initialStage?.style || 'proscenium');

  const [widthM, setWidthM] = useState<number>(initialStage?.width_m || STAGE_DIMENSIONS_DEFAULT.width_m);
  const [depthM, setDepthM] = useState<number>(initialStage?.depth_m || STAGE_DIMENSIONS_DEFAULT.depth_m);
  const [heightM, setHeightM] = useState<number>(initialStage?.height_m || STAGE_DIMENSIONS_DEFAULT.height_m);

  const [sportsOptions, setSportsOptions] = useState(FALLBACK_SPORT_FIELDS);
  const [stageStyleOptions, setStageStyleOptions] = useState(FALLBACK_STAGE_STYLES);

  useEffect(() => {
    (async () => {
      const sports = await fetchTaxonomy('event_subtype', { parent_id: 'tax_ek_sports' });
      if (sports.length > 0) setSportsOptions(sports.map(s => ({ slug: s.slug, label: s.label })));
      const styles = await fetchTaxonomy('style');
      if (styles.length > 0) setStageStyleOptions(styles.map(s => ({ slug: s.slug, label: s.label, description: s.description })));
    })();
  }, []);

  useEffect(() => {
    if (kind === 'sports') {
      const dims = FIELD_DIMENSIONS[subtype] || FIELD_DIMENSIONS.soccer;
      setWidthM(dims.width_m);
      setDepthM(dims.length_m);
    } else {
      setWidthM(STAGE_DIMENSIONS_DEFAULT.width_m);
      setDepthM(STAGE_DIMENSIONS_DEFAULT.depth_m);
      setHeightM(STAGE_DIMENSIONS_DEFAULT.height_m);
    }
    // eslint-disable-next-line
  }, [kind]);

  const handleSportsField = (slug: string) => {
    setSubtype(slug);
    const dims = FIELD_DIMENSIONS[slug] || FIELD_DIMENSIONS.other_sport;
    setWidthM(dims.width_m);
    setDepthM(dims.length_m);
  };

  const handleSubmit = () => {
    const config: StageConfig = {
      position: kind === 'cultural' ? (position as any) : undefined,
      orientation: kind === 'cultural' ? (orientation as any) : undefined,
      style: kind === 'cultural' ? style : undefined,
      field_type: kind === 'sports' ? subtype : undefined,
      width_m: widthM,
      depth_m: depthM,
      height_m: kind === 'cultural' ? heightM : undefined,
    };
    onComplete({ event_kind: kind, event_subtype: subtype, stage_config: config });
  };


  useEffect(() => {
    onLiveUpdate?.({
      event_kind: kind,
      event_subtype: subtype,
      stage_config: {
        position: kind === 'cultural' ? position : undefined,
        orientation: kind === 'cultural' ? orientation : undefined,
        style: kind === 'cultural' ? style : undefined,
        field_type: kind === 'sports' ? subtype : undefined,
        width_m: widthM,
        depth_m: depthM,
        height_m: kind === 'cultural' ? heightM : undefined,
      },
    });
    // eslint-disable-next-line
  }, [kind, subtype, position, orientation, style, widthM, depthM, heightM]);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">
          {kind === 'sports' ? '¿Qué cancha se usará?' : '¿Dónde estará el escenario?'}
        </h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm">Tipo de evento, ubicación del escenario o tipo de cancha.</p>
      </div>

      <div className="flex gap-2 mb-6">
        <button onClick={() => setKind('cultural')} className={`flex-1 py-3 px-4 rounded-lg border-2 transition text-left ${kind === 'cultural' ? 'border-blue-500 bg-blue-900/20' : 'border-gray-200 dark:border-[#222] bg-white dark:bg-[#0a0a0a]'}`}>
          <div className="text-xl mb-1">🎭</div>
          <div className="font-semibold">Cultural</div>
          <div className="text-xs text-gray-500">Concierto, teatro, danza</div>
        </button>
        <button onClick={() => setKind('sports')} className={`flex-1 py-3 px-4 rounded-lg border-2 transition text-left ${kind === 'sports' ? 'border-blue-500 bg-blue-900/20' : 'border-gray-200 dark:border-[#222] bg-white dark:bg-[#0a0a0a]'}`}>
          <div className="text-xl mb-1">⚽</div>
          <div className="font-semibold">Deportivo</div>
          <div className="text-xs text-gray-500">Fútbol, basket, etc.</div>
        </button>
      </div>

      {kind === 'cultural' ? (
        <>
          <div className="mb-6">
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Posición del escenario</div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {STAGE_POSITIONS.map(opt => (
                <button key={opt.slug} onClick={() => setPosition(opt.slug)} className={`bg-white dark:bg-[#0a0a0a] border rounded-lg p-3 text-left transition ${position === opt.slug ? 'border-blue-500 bg-blue-900/20' : 'border-gray-200 dark:border-[#222]'}`}>
                  <div className="text-2xl mb-1">{opt.icon}</div>
                  <div className="font-semibold text-sm">{opt.label}</div>
                  <div className="text-xs text-gray-500">{opt.description}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Estilo de escenario</div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {stageStyleOptions.map(opt => (
                <button key={opt.slug} onClick={() => setStyle(opt.slug)} className={`bg-white dark:bg-[#0a0a0a] border rounded-lg p-3 text-left transition ${style === opt.slug ? 'border-blue-500 bg-blue-900/20' : 'border-gray-200 dark:border-[#222]'}`}>
                  <div className="font-semibold text-sm">{opt.label}</div>
                  {(opt as any).description && <div className="text-xs text-gray-500">{(opt as any).description}</div>}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">¿Hacia dónde se orienta el escenario?</div>
            <div className="grid grid-cols-4 gap-2">
              {STAGE_ORIENTATIONS.map(opt => (
                <button key={opt.slug} onClick={() => setOrientation(opt.slug)} className={`bg-white dark:bg-[#0a0a0a] border rounded-lg p-3 text-center transition ${orientation === opt.slug ? 'border-blue-500 bg-blue-900/20' : 'border-gray-200 dark:border-[#222]'}`}>
                  <div className="text-2xl">{opt.arrow}</div>
                  <div className="text-sm font-semibold">{opt.label}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Dimensiones del escenario (metros)</div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs text-gray-500 block mb-1">Ancho</label>
                <input type="number" value={widthM} onChange={(e) => setWidthM(parseFloat(e.target.value) || 0)} className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-3 py-2 text-gray-900 dark:text-white" min={3} max={100} />
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Profundidad</label>
                <input type="number" value={depthM} onChange={(e) => setDepthM(parseFloat(e.target.value) || 0)} className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-3 py-2 text-gray-900 dark:text-white" min={3} max={50} />
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Altura</label>
                <input type="number" value={heightM} onChange={(e) => setHeightM(parseFloat(e.target.value) || 0)} className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-3 py-2 text-gray-900 dark:text-white" min={2} max={30} />
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="mb-6">
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">Tipo de cancha</div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {sportsOptions.map(opt => (
                <button key={opt.slug} onClick={() => handleSportsField(opt.slug)} className={`bg-white dark:bg-[#0a0a0a] border rounded-lg p-3 text-left transition ${subtype === opt.slug ? 'border-blue-500 bg-blue-900/20' : 'border-gray-200 dark:border-[#222]'}`}>
                  <div className="font-semibold text-sm">{opt.label}</div>
                  {FIELD_DIMENSIONS[opt.slug] && (
                    <div className="text-xs text-gray-500">{FIELD_DIMENSIONS[opt.slug].width_m}×{FIELD_DIMENSIONS[opt.slug].length_m}m</div>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
              Dimensiones de la cancha (metros)
              {FIELD_DIMENSIONS[subtype] && <span className="text-gray-600 ml-2">— {FIELD_DIMENSIONS[subtype].description}</span>}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-gray-500 block mb-1">Ancho</label>
                <input type="number" value={widthM} onChange={(e) => setWidthM(parseFloat(e.target.value) || 0)} className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-3 py-2 text-gray-900 dark:text-white" min={3} max={200} />
              </div>
              <div>
                <label className="text-xs text-gray-500 block mb-1">Largo</label>
                <input type="number" value={depthM} onChange={(e) => setDepthM(parseFloat(e.target.value) || 0)} className="w-full bg-white dark:bg-black border border-gray-300 dark:border-[#333] rounded-lg px-3 py-2 text-gray-900 dark:text-white" min={3} max={200} />
              </div>
            </div>
          </div>
        </>
      )}

      <div className="flex gap-2">
        <button onClick={onBack} className="bg-gray-100 dark:bg-[#222] hover:bg-gray-200 dark:hover:bg-[#333] px-4 py-2 rounded-lg">← Atrás</button>
        <button onClick={handleSubmit} className="flex-1 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg font-medium">
          Continuar →
        </button>
      </div>
    </div>
  );
}
