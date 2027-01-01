import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import katex from 'katex';
import { Check, Eye, RotateCcw, Sparkles } from 'lucide-react';
import {
  FORMULA_ATLAS,
  type FormulaAtlasKind,
} from '../formulaAtlas/formulaQuantityData';
import { PHYS_LAB_CATALOG, type LabPalette } from './labCatalog';

const ThreePhysicsViewport = lazy(() => import('./ThreePhysicsViewport'));
const CanvasPhysicsViewport = lazy(() => import('./CanvasPhysicsViewport'));
const PlotlyScientificChart = lazy(() => import('./PlotlyScientificChart'));

const LAB_PREF_KEY = 'phys_lab_shell_state_v1';

interface LabShellPersistedState {
  skipVeilByDefault: boolean;
  unlockedKinds: Record<string, boolean>;
  predictionStats: { total: number; correct: number };
  notesByKind: Record<string, string>;
}

const EMPTY_LAB_STATE: LabShellPersistedState = {
  skipVeilByDefault: false,
  unlockedKinds: {},
  predictionStats: { total: 0, correct: 0 },
  notesByKind: {},
};

function loadLabState(): LabShellPersistedState {
  try {
    const raw = window.localStorage.getItem(LAB_PREF_KEY);
    if (!raw) return { ...EMPTY_LAB_STATE };
    const parsed = JSON.parse(raw) as Partial<LabShellPersistedState>;
    return {
      skipVeilByDefault: Boolean(parsed.skipVeilByDefault),
      unlockedKinds: parsed.unlockedKinds ?? {},
      predictionStats: parsed.predictionStats ?? { total: 0, correct: 0 },
      notesByKind: parsed.notesByKind ?? {},
    };
  } catch {
    return { ...EMPTY_LAB_STATE };
  }
}

function saveLabState(next: LabShellPersistedState): void {
  try {
    window.localStorage.setItem(LAB_PREF_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderInlineKatex(text: string): string {
  if (!text) return '';
  const stash: string[] = [];
  let s = text.replace(/(?<!\\)\$(?!\$)([^\n$]+?)(?<!\\)\$/g, (_m, expr: string) => {
    try {
      const html = katex.renderToString(expr.trim(), {
        displayMode: false,
        throwOnError: false,
        strict: false,
      });
      const idx = stash.length;
      stash.push(html);
      return `\u0000M${idx}\u0000`;
    } catch {
      return escapeHtml(expr);
    }
  });
  s = escapeHtml(s);
  return s.replace(/\u0000M(\d+)\u0000/g, (_m, i: string) => stash[Number(i)] ?? '');
}

function renderDisplayKatex(tex: string): string {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode: true,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return `<code>${escapeHtml(tex)}</code>`;
  }
}

function useEngineeringPalette(): LabPalette {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false;
    const t = document.documentElement.getAttribute('data-theme') ?? '';
    return t.includes('dark');
  });

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const check = () => {
      const t = document.documentElement.getAttribute('data-theme') ?? '';
      setDarkMode(t.includes('dark'));
    };
    const obs = new MutationObserver(check);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, []);

  return useMemo<LabPalette>(() => {
    if (darkMode) {
      return {
        ink: '#F2F0EB',
        muted: '#A6AAB5',
        grid: '#2E323D',
        paper: '#17191E',
        a: '#F59E0B',
        b: '#60A5FA',
        c: '#F87171',
        d: '#4ADE80',
      };
    }
    return {
      ink: '#1C1B18',
      muted: '#57534E',
      grid: '#DCD7CC',
      paper: '#F8F6F1',
      a: '#9A6B16',
      b: '#265C8F',
      c: '#B84A27',
      d: '#2E6F40',
    };
  }, [darkMode]);
}

interface PhysLabStudioProps {
  kind: FormulaAtlasKind;
  showFormulaHeader?: boolean;
  compact?: boolean;
  bypassPredictionGate?: boolean;
  initialParams?: Record<string, number>;
  collapsible?: boolean;
  defaultExpanded?: boolean;
}

export function PhysLabStudio({
  kind,
  showFormulaHeader = false,
  compact = false,
  bypassPredictionGate = false,
  initialParams,
  collapsible = false,
  defaultExpanded = true,
}: PhysLabStudioProps) {
  const spec = PHYS_LAB_CATALOG[kind] ?? PHYS_LAB_CATALOG.ch11_gauss_radial;
  const atlas = FORMULA_ATLAS[kind] ?? FORMULA_ATLAS.ch11_gauss_radial;
  const palette = useEngineeringPalette();

  const [labState, setLabState] = useState<LabShellPersistedState>(() => loadLabState());
  const [pickedPred, setPickedPred] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<boolean>(collapsible ? defaultExpanded : true);

  const initialParamsKey = initialParams ? JSON.stringify(initialParams) : '';

  const buildDefaults = () => {
    const map: Record<string, number> = {};
    for (const sl of spec.sliders) map[sl.key] = sl.defaultValue;
    if (spec.toggle) map[spec.toggle.key] = spec.toggle.defaultValue;
    if (initialParams) {
      for (const [k, v] of Object.entries(initialParams)) {
        if (Number.isFinite(v)) map[k] = v;
      }
    }
    return map;
  };

  const [params, setParams] = useState<Record<string, number>>(buildDefaults);

  useEffect(() => {
    setParams(buildDefaults());
    setPickedPred(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, initialParamsKey]);

  useEffect(() => {
    setExpanded(collapsible ? defaultExpanded : true);
  }, [collapsible, defaultExpanded]);

  const updateLabState = (updater: (prev: LabShellPersistedState) => LabShellPersistedState) => {
    setLabState((prev) => {
      const next = updater(prev);
      saveLabState(next);
      return next;
    });
  };

  const isUnlocked =
    bypassPredictionGate ||
    compact ||
    labState.skipVeilByDefault ||
    Boolean(labState.unlockedKinds[kind]);

  const computed = useMemo(() => spec.compute(params, palette), [spec, params, palette]);
  const liveEqHtml = useMemo(
    () => renderDisplayKatex(computed.liveEquationTex),
    [computed.liveEquationTex],
  );
  const formulaHeaderHtml = useMemo(
    () => renderInlineKatex(atlas.formulaTex),
    [atlas.formulaTex],
  );

  const handleAnswerPrediction = (idx: number) => {
    setPickedPred(idx);
    const isRight = idx === spec.prediction.answerIdx;
    updateLabState((prev) => ({
      ...prev,
      unlockedKinds: { ...prev.unlockedKinds, [kind]: true },
      predictionStats: {
        total: prev.predictionStats.total + 1,
        correct: prev.predictionStats.correct + (isRight ? 1 : 0),
      },
    }));
  };

  const handleSkipPrediction = () => {
    updateLabState((prev) => ({
      ...prev,
      unlockedKinds: { ...prev.unlockedKinds, [kind]: true },
    }));
  };

  const handleToggleAutoSkip = () => {
    updateLabState((prev) => ({
      ...prev,
      skipVeilByDefault: !prev.skipVeilByDefault,
    }));
  };

  const noteText = labState.notesByKind[kind] ?? '';

  if (collapsible && !expanded) {
    return (
      <section
        className={compact ? 'physlab-shell physlab-shell--compact' : 'physlab-shell'}
        data-capture-ignore="true"
        aria-label={spec.title}
      >
        <header className="physlab-head">
          <div className="physlab-head__info">
            <h4 className="physlab-head__title">{spec.title}</h4>
            <p className="physlab-head__sub">{spec.subtitle}</p>
          </div>
          <div className="physlab-head__actions">
            <button
              type="button"
              className="physlab-btn"
              aria-expanded={false}
              onClick={() => setExpanded(true)}
            >
              <Sparkles size={13} aria-hidden="true" />
              <span>展开交互物理实验台</span>
            </button>
          </div>
        </header>
      </section>
    );
  }

  return (
    <section
      className={compact ? 'physlab-shell physlab-shell--compact' : 'physlab-shell'}
      data-capture-ignore="true"
      aria-label={spec.title}
    >
      <header className="physlab-head">
        <div className="physlab-head__info">
          <h4 className="physlab-head__title">{spec.title}</h4>
          <p className="physlab-head__sub">{spec.subtitle}</p>
        </div>
        <div className="physlab-head__actions">
          <span className="physlab-engine-tag">
            <Sparkles size={13} aria-hidden="true" />
            <span>{spec.engine === 'three' ? 'Three.js 三维实验台' : '数值仿真与 Plotly 曲线'}</span>
          </span>
          <button
            type="button"
            className="physlab-btn"
            onClick={() => setParams(buildDefaults())}
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>重置参数</span>
          </button>
          {collapsible && (
            <button
              type="button"
              className="physlab-btn"
              aria-expanded={true}
              onClick={() => setExpanded(false)}
            >
              <span>收起实验台</span>
            </button>
          )}
        </div>
      </header>

      {showFormulaHeader && (
        <div
          className="physlab-formula-lead"
          dangerouslySetInnerHTML={{ __html: formulaHeaderHtml }}
        />
      )}

      {/* Stage 2 Main Interactive Stage with Optional Stage 1 Prediction Veil */}
      <div className="physlab-stage-wrap">
        {/* Parameter Controls */}
        <div className="physlab-controls">
          {spec.toggle && (
            <div className="physlab-toggle-group" role="group" aria-label={spec.toggle.label}>
              <span className="physlab-ctrl-label">{spec.toggle.label}</span>
              <div className="physlab-toggle-btns">
                {spec.toggle.options.map((opt) => {
                  const active = (params[spec.toggle!.key] ?? spec.toggle!.defaultValue) === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      className={active ? 'physlab-seg physlab-seg--on' : 'physlab-seg'}
                      onClick={() =>
                        setParams((prev) => ({ ...prev, [spec.toggle!.key]: opt.value }))
                      }
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="physlab-sliders">
            {spec.sliders.map((sl) => {
              const val = params[sl.key] ?? sl.defaultValue;
              return (
                <label key={sl.key} className="physlab-slider-item">
                  <span className="physlab-slider-top">
                    <span className="physlab-ctrl-label">{sl.label}</span>
                    <strong className="physlab-slider-val">
                      {Number.isInteger(sl.step) ? val.toFixed(0) : val.toFixed(2)} {sl.unit}
                    </strong>
                  </span>
                  <input
                    type="range"
                    min={sl.min}
                    max={sl.max}
                    step={sl.step}
                    value={val}
                    onChange={(e) => {
                      const nextVal = Number(e.target.value);
                      setParams((prev) => {
                        const updated = { ...prev, [sl.key]: nextVal };
                        if (kind === 'ch16_bohr_hydrogen') {
                          if (sl.key === 'nHigh' && (updated.nLow ?? 2) >= nextVal) {
                            updated.nLow = Math.max(1, nextVal - 1);
                          } else if (sl.key === 'nLow' && nextVal >= (updated.nHigh ?? 4)) {
                            updated.nHigh = Math.min(6, nextVal + 1);
                          }
                        } else if (kind === 'ch16_operators_qnum') {
                          if (sl.key === 'nQ' && (updated.lQ ?? 2) >= nextVal) {
                            updated.lQ = Math.max(0, nextVal - 1);
                          } else if (sl.key === 'lQ' && nextVal >= (updated.nQ ?? 3)) {
                            updated.nQ = Math.min(4, nextVal + 1);
                          }
                        }
                        return updated;
                      });
                    }}
                  />
                </label>
              );
            })}
          </div>
        </div>

        {/* Dual-Pane Scientific Viewports: Left 3D WebGL / Numerical Canvas + Right Plotly Interactive Chart */}
        <div className={compact ? 'physlab-dual physlab-dual--compact' : 'physlab-dual'}>
          <Suspense
            fallback={
              <div className="physlab-loading">正在加载三维物理引擎与数值求解模块</div>
            }
          >
            {spec.engine === 'three' ? (
              <ThreePhysicsViewport kind={kind} params={params} palette={palette} />
            ) : (
              <CanvasPhysicsViewport kind={kind} params={params} palette={palette} />
            )}
          </Suspense>

          <Suspense
            fallback={
              <div className="physlab-loading">正在加载 Plotly 科学曲线图表</div>
            }
          >
            <PlotlyScientificChart
              title={computed.chartTitle}
              xAxisTitle={computed.xAxisTitle}
              yAxisTitle={computed.yAxisTitle}
              traces={computed.traces}
              barmode={computed.barmode}
              annotations={computed.annotations}
              palette={palette}
            />
          </Suspense>
        </div>

        {/* Live Dual-Coded KaTeX Equation Panel + Status Readout */}
        <div className="lab-eq-panel">
          <div className="lab-eq-panel__head">
            <span>实时参数联动方程</span>
            {labState.predictionStats.total > 0 && (
              <span className="lab-eq-panel__stat">
                概念预测累计答对 {labState.predictionStats.correct} / {labState.predictionStats.total} 题
              </span>
            )}
          </div>
          <div
            className="lab-eq-panel__math"
            dangerouslySetInnerHTML={{ __html: liveEqHtml }}
          />
          <p className="lab-eq-panel__status" role="status" aria-live="polite">
            {computed.statusLine}
          </p>
        </div>

        {/* Stage 1 Prediction Gate Veil */}
        {!isUnlocked && (
          <div className="lab-stage__veil" role="dialog" aria-label="阶段一概念预测解锁">
            <div className="lab-veil-card">
              <div className="lab-veil-card__top">
                <span className="lab-veil-card__title">概念预测解锁实验台</span>
                <button
                  type="button"
                  className="physlab-btn"
                  onClick={handleSkipPrediction}
                >
                  <Eye size={13} aria-hidden="true" />
                  <span>已熟悉，直接探索</span>
                </button>
              </div>
              <p
                className="lab-veil-card__prompt"
                dangerouslySetInnerHTML={{ __html: renderInlineKatex(spec.prediction.prompt) }}
              />
              <div className="lab-veil-opts">
                {spec.prediction.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="lab-veil-opt"
                    onClick={() => handleAnswerPrediction(idx)}
                  >
                    <span className="lab-veil-opt__key">{String.fromCharCode(65 + idx)}.</span>
                    <span
                      dangerouslySetInnerHTML={{ __html: renderInlineKatex(opt) }}
                    />
                  </button>
                ))}
              </div>
              <label className="lab-veil-pref">
                <input
                  type="checkbox"
                  checked={labState.skipVeilByDefault}
                  onChange={handleToggleAutoSkip}
                />
                <span>后续实验默认直接展开，跳过概念预测遮罩</span>
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Feedback Banner right after answering Stage 1 Prediction */}
      {pickedPred !== null && (
        <div
          className={
            pickedPred === spec.prediction.answerIdx
              ? 'physlab-pred-feedback physlab-pred-feedback--ok'
              : 'physlab-pred-feedback physlab-pred-feedback--note'
          }
        >
          <Check size={15} aria-hidden="true" />
          <span
            dangerouslySetInnerHTML={{
              __html:
                (pickedPred === spec.prediction.answerIdx
                  ? '预测正确：'
                  : `参考结论为选项 ${String.fromCharCode(65 + spec.prediction.answerIdx)}：`) +
                renderInlineKatex(spec.prediction.explanation),
            }}
          />
        </div>
      )}

      {/* Color-Coded Physical Quantity Legend Tied Directly to Formula & 3D/2D Scene */}
      <div className="physlab-legend-wrap">
        <div className="physlab-legend-head">公式物理量与图中颜色位置完整对照</div>
        <dl className="fqa-legend" aria-label="公式物理量与图中颜色对照表">
          {atlas.quantities.map((q) => (
            <div key={q.name} className={`fqa-item fqa-item--${q.tone}`}>
              <dt className="fqa-item__sym">
                <span className={`fqa-swatch fqa-swatch--${q.tone}`} aria-hidden="true" />
                <span dangerouslySetInnerHTML={{ __html: renderInlineKatex(q.symbol) }} />
                <span className="fqa-item__name">{q.name}</span>
                <span
                  className="fqa-item__unit"
                  dangerouslySetInnerHTML={{ __html: renderInlineKatex(q.unit) }}
                />
              </dt>
              <dd
                className="fqa-item__desc"
                dangerouslySetInnerHTML={{ __html: renderInlineKatex(q.meaning) }}
              />
            </div>
          ))}
        </dl>
      </div>

      {/* Stage 3 Local Takeaway Note */}
      {!compact && (
        <div className="physlab-note-row">
          <label className="physlab-ctrl-label" htmlFor={`lab-note-${kind}`}>
            一句话物理规律笔记，自动保存在当前设备浏览器缓存
          </label>
          <input
            id={`lab-note-${kind}`}
            type="text"
            className="physlab-note-input"
            value={noteText}
            onChange={(e) => {
              const val = e.target.value;
              updateLabState((prev) => ({
                ...prev,
                notesByKind: { ...prev.notesByKind, [kind]: val },
              }));
            }}
            placeholder="记录该模型最关键的适用条件、正负号判据或易错结论"
          />
        </div>
      )}
    </section>
  );
}
