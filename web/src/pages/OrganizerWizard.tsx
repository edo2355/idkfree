import { lazy, Suspense, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';
import {
  WizardData, FALLBACK_LOCATION_TYPES, FALLBACK_CONTAINER_SHAPES, FALLBACK_STAGE_STYLES, FALLBACK_SPORT_FIELDS,
  DEFAULT_DIMENSIONS, API_BASE, fetchTaxonomy, createLayoutDraft, updateLayoutDraft, getLayout,
} from '../data/venuePresets';
import Step3_StageOrField from '../components/wizard/Step3_StageOrField';
import Step4_Zones from '../components/wizard/Step4_Zones';
import Step6_Rows from '../components/wizard/Step6_Rows';
import Step8_RemovableSeats from '../components/wizard/Step8_RemovableSeats';
const Step10_Designer = lazy(() => import('../components/wizard/Step10_Designer'));
import Step9_Review from '../components/wizard/Step9_Review';
import Step7_Exits from '../components/wizard/Step7_Exits';
import Step5_Curves from '../components/wizard/Step5_Curves';
import WizardPreview from '../components/wizard/WizardPreview';

const STEP_LABELS = [
  'Inicio', 'Locación', 'Contenedor', 'Escenario/Cancha', 'Zonas',
  'Curvas', 'Filas', 'Salidas', 'Removibles', 'Revisión', 'Editor',
];

export default function OrganizerWizard() {
  const { eventId, layoutId: paramLayoutId } = useParams<{ eventId?: string; layoutId?: string }>();
  const navigate = useNavigate();
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);

  const [layoutId, setLayoutId] = useState<string | null>(paramLayoutId || null);
  const [step, setStep] = useState(0);
  const [data, setData] = useState<WizardData>({ version: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [generatedLayout, setGeneratedLayout] = useState<any>(null);

  // === Load or create draft ===
  useEffect(() => {
    if (!token) { navigate('/login'); return; }
    (async () => {
      setLoading(true);
      try {
        if (layoutId) {
          const existing = await getLayout(token, layoutId);
          if (existing) {
            const rawStep = existing.wizard_step || 0;
            const clampedStep = rawStep >= 10 ? 10 : rawStep;
            setStep(clampedStep);
            if (existing.data) setData(existing.data);
            if (existing.layout) setGeneratedLayout(existing.layout);
            setLoading(false);
            return;
          }
        }
        // create new draft
        if (eventId) {
        try {
          const _r = await fetch(`${API_BASE}/venues/layouts/by-event/${eventId}`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (_r.ok) {
            const found = await _r.json();
            if (found && found.id) {
              setLayoutId(found.id);
              const _rs = found.wizard_step || 0;
              const _cs = _rs >= 10 ? 10 : _rs;
              setStep(_cs);
              if (found.data) setData(found.data);
              if (found.layout) setGeneratedLayout(found.layout);
              setLoading(false);
              navigate(`/organizer/wizard/${eventId}/${found.id}`, { replace: true });
              return;
            }
          }
        } catch {}
      }
      const created = await createLayoutDraft(token, { event_id: eventId });
        if (!created) {
          setError('No se pudo crear el layout. Intenta de nuevo.');
          setLoading(false);
          return;
        }
        setLayoutId(created.id);
        navigate(`/organizer/wizard/${eventId || 'none'}/${created.id}`, { replace: true });
      } catch (e: any) {
        setError(e?.message || 'Error cargando');
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line
  }, [token]);

  // === Save helper (PUT each step) ===
  const save = async (patch: Partial<WizardData>, nextStep: number) => {
    if (!token || !layoutId) return;
    setSaving(true);
    const merged = { ...data, ...patch };
    setData(merged);
    setStep(nextStep);
    await updateLayoutDraft(token, layoutId, {
      wizard_step: nextStep,
      data_json: merged,
      location_type: merged.location_type,
      container_shape: merged.container_shape,
      event_kind: merged.event_kind,
      event_subtype: merged.event_subtype,
    });
    setSaving(false);
  };

    const updateLive = (patch: Partial<WizardData>) => {
    setData((prev) => ({ ...prev, ...patch }));
  };

const goBack = () => { if (step > 0) setStep(step - 1); };

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#050505] text-gray-900 dark:text-white flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Preparando tu editor de recinto...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#050505] text-gray-900 dark:text-white flex items-center justify-center p-6">
        <div className="max-w-md bg-red-900/30 border border-red-700 rounded-xl p-6">
          <p className="text-red-300 mb-4">{error}</p>
          <button onClick={() => navigate('/dashboard')} className="bg-white text-black px-4 py-2 rounded-lg font-medium">
            Volver al dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white dark:bg-[#050505] text-gray-900 dark:text-white">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-[#1a1a1a] p-4 md:p-6">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <div>
            <h1 className="text-lg md:text-xl font-bold">El Bonche · Organiza tu recinto</h1>
            <p className="text-sm text-gray-500">Evento {eventId || '(sin evento)'} · Layout {layoutId?.slice(0, 8) || '—'}</p>
          </div>
          {saving && <span className="text-xs text-blue-400">Guardando...</span>}
        </div>

        {/* Progress bar */}
        <div className="max-w-5xl mx-auto mt-4">
          <div className="flex gap-1 mb-2">
            {STEP_LABELS.map((_, i) => (
              <div key={i} className={`flex-1 h-1 rounded ${i <= step ? 'bg-blue-500' : 'bg-gray-100 dark:bg-[#222]'}`} />
            ))}
          </div>
          <div className="flex justify-between text-xs text-gray-500">
            <span>Paso {step + 1} de {STEP_LABELS.length}</span>
            <span>{STEP_LABELS[step]}</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto p-4 md:p-6">
        {step > 0 && step < 10 && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1 px-1">
              <span className="text-[10px] uppercase tracking-widest text-gray-500">Vista previa en vivo</span>
              <span className="text-[10px] text-blue-400">{STEP_LABELS[step]}</span>
            </div>
            <WizardPreview data={data} step={step} />
          </div>
        )}
        {step === 0 && <Step0_Tutorial onYes={() => save({}, 1)} onSkip={() => save({}, 9)} />}
        {step === 1 && (
          <Step1_Location
            value={data.location_type}
            onPick={(loc) => save({ location_type: loc }, 2)}
            onBack={goBack}
          />
        )}
        {step === 2 && (
          <Step2_Container
            locationType={data.location_type}
            value={data.container_shape}
            onPick={(shape) => {
              const dims = DEFAULT_DIMENSIONS[data.location_type || 'other'] || DEFAULT_DIMENSIONS.other;
              save({ container_shape: shape, container_dimensions: dims }, 3);
            }}
            onBack={goBack}
          />
        )}
        {step === 3 && (
          <Step3_StageOrField
            locationType={data.location_type}
            initialKind={data.event_kind}
            initialSubtype={data.event_subtype}
            initialStage={data.stage_config}
            onComplete={(payload) => save(payload, 4)}
            onLiveUpdate={updateLive}
            onBack={goBack}
          />
        )}
        {step === 4 && (
          <Step4_Zones
            eventKind={data.event_kind}
            locationType={data.location_type}
            initialZones={data.zones}
            onComplete={(payload) => save(payload, 5)}
            onLiveUpdate={updateLive}
            onBack={goBack}
          />
        )}
        {step === 5 && (
          <Step5_Curves
            containerShape={data.container_shape}
            zones={data.zones || []}
            initialCurves={data.curves}
            onComplete={(payload) => save(payload, 6)}
            onLiveUpdate={updateLive}
            onBack={goBack}
          />
        )}
        {step === 6 && (
          <Step6_Rows
            zones={data.zones || []}
            curves={data.curves || []}
            initialRows={data.rows}
            fullData={data}
            onComplete={(payload) => save(payload, 7)}
            onLiveUpdate={updateLive}
            onBack={goBack}
          />
        )}
        {step === 7 && (
          <Step7_Exits
            containerShape={data.container_shape}
            initialExits={data.exits}
            onComplete={(payload) => save(payload, 8)}
            onLiveUpdate={updateLive}
            onBack={goBack}
          />
        )}
        {step === 8 && (
          <Step8_RemovableSeats
            eventKind={data.event_kind}
            initialStageSeats={data.stage_seats}
            onComplete={(payload) => save(payload, 9)}
            onLiveUpdate={updateLive}
            onBack={goBack}
          />
        )}
        {step === 9 && layoutId && (
          <Step9_Review
            data={data}
            layoutId={layoutId}
            eventName={data.event_subtype || data.event_kind || 'Mi recinto'}
            onBack={goBack}
            onCompleted={async (layout) => {
              try {
                if (layoutId) {
                  const saved = await getLayout(token, layoutId);
                  if (saved && saved.layout && (saved.layout.elements?.length || 0) > 0 && (saved.wizard_step || 0) >= 10) {
                    const regen = window.confirm('Ya existe un plano editado. Regenerar desde cuestionario?

OK = regenerar (borra cambios)
Cancelar = mantener actual');
                    if (!regen) { setGeneratedLayout(saved.layout); setStep(10); return; }
                  }
                }
              } catch {}
              setGeneratedLayout(layout);
              setStep(10);
            }}
          />
        )}
        {step === 10 && layoutId && (
          <Suspense fallback={<div className="text-center py-12 text-gray-600 dark:text-gray-400">Cargando editor visual...</div>}>
            <Step10_Designer
              data={data}
              layoutId={layoutId}
              eventName={data.event_subtype || data.event_kind || 'Mi recinto'}
              initialLayout={generatedLayout}
              onBack={goBack}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}

// ============================================================
// Step 0 — Tutorial
// ============================================================
function Step0_Tutorial({ onYes, onSkip }: { onYes: () => void; onSkip: () => void }) {
  return (
    <div className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-[#222] rounded-2xl p-8 max-w-2xl mx-auto">
      <div className="text-center mb-6">
        <div className="text-5xl mb-4">🎉</div>
        <h2 className="text-2xl font-bold mb-2">¡Tu evento está listo!</h2>
        <p className="text-gray-600 dark:text-gray-400">
          ¿Te ayudamos a organizar tu <span className="text-gray-900 dark:text-white font-semibold">evento</span> o <span className="text-gray-900 dark:text-white font-semibold">bonche</span>?
        </p>
      </div>
      <p className="text-sm text-gray-500 text-center mb-8">
        Te haremos 9 preguntas rápidas para armar el mapa de asientos perfecto.
        Puedes salir en cualquier momento y retomar después.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <button
          onClick={onYes}
          className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 py-3 px-6 rounded-lg font-bold text-white transition-all"
        >
          Sí, guíame paso a paso
        </button>
        <button
          onClick={onSkip}
          className="flex-1 bg-gray-100 dark:bg-[#222] hover:bg-gray-200 dark:hover:bg-[#333] py-3 px-6 rounded-lg text-gray-700 dark:text-gray-300"
        >
          No, ir directo al editor
        </button>
      </div>
    </div>
  );
}

// ============================================================
// Step 1 — Location type
// ============================================================
function Step1_Location({ value, onPick, onBack }: {
  value?: string;
  onPick: (slug: string) => void;
  onBack: () => void;
}) {
  const [options, setOptions] = useState<Array<{ slug: string; label: string; icon?: string }>>(FALLBACK_LOCATION_TYPES);

  useEffect(() => {
    (async () => {
      const items = await fetchTaxonomy('location_type');
      if (items.length > 0) {
        const mapped = items.map((it) => {
          const fb = FALLBACK_LOCATION_TYPES.find((f) => f.slug === it.slug);
          return { slug: it.slug, label: it.label, icon: fb?.icon || '📍' };
        });
        setOptions(mapped);
      }
    })();
  }, []);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">¿Dónde harás tu evento o bonche?</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm">Elige el tipo de lugar. Puedes cambiarlo después.</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
        {options.map((opt) => (
          <button
            key={opt.slug}
            onClick={() => onPick(opt.slug)}
            className={`bg-white dark:bg-[#0a0a0a] border rounded-xl p-4 text-left transition-all hover:border-blue-500 ${
              value === opt.slug ? 'border-blue-500 bg-blue-900/20' : 'border-gray-200 dark:border-[#222]'
            }`}
          >
            <div className="text-3xl mb-2">{opt.icon}</div>
            <div className="font-semibold text-gray-900 dark:text-white">{opt.label}</div>
          </button>
        ))}
      </div>
      <button onClick={onBack} className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white text-sm">
        ← Atrás
      </button>
    </div>
  );
}

// ============================================================
// Step 2 — Container shape
// ============================================================
function Step2_Container({ locationType, value, onPick, onBack }: {
  locationType?: string;
  value?: string;
  onPick: (slug: string) => void;
  onBack: () => void;
}) {
  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">¿Qué forma tiene el recinto?</h2>
        <p className="text-gray-600 dark:text-gray-400 text-sm">
          La forma exterior del lugar ({locationType || 'recinto'}). No la organización interna de los asientos.
        </p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
        {FALLBACK_CONTAINER_SHAPES.map((opt) => (
          <button
            key={opt.slug}
            onClick={() => onPick(opt.slug)}
            className={`bg-white dark:bg-[#0a0a0a] border rounded-xl p-4 text-left transition-all hover:border-blue-500 ${
              value === opt.slug ? 'border-blue-500 bg-blue-900/20' : 'border-gray-200 dark:border-[#222]'
            }`}
          >
            <div className="text-3xl mb-2">{opt.icon}</div>
            <div className="font-semibold text-gray-900 dark:text-white mb-1">{opt.label}</div>
            <div className="text-xs text-gray-500">{opt.description}</div>
          </button>
        ))}
      </div>
      <button onClick={onBack} className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white text-sm">
        ← Atrás
      </button>
    </div>
  );
}
