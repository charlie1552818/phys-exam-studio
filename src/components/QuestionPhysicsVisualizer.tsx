import { useMemo, useState } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import type { MockQuestion } from '../types';
import {
  analyzeQuestionVisual,
  getFormulaVisualSpec,
  type QuestionVisualSpec,
} from '../utils/questionVisualMatcher';
import { RichInline } from './RichExamContent';
import { PhysLabStudio } from './physLab/PhysLabStudio';
import {
  resolveFormulaAtlasKind,
  type FormulaAtlasKind,
} from './formulaAtlas/formulaQuantityData';

function clampNum(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function resolveLabKindFromSpec(
  spec: QuestionVisualSpec,
  extraText = '',
): FormulaAtlasKind {
  if (spec.kind === 'ch17_laser_band') {
    if (spec.subMode === 'laser') return 'ch17_laser';
    if (spec.subMode === 'band') return 'ch17_band';
    return /激光|粒子数反转|受激辐射|谐振腔/.test(extraText) ? 'ch17_laser' : 'ch17_band';
  }
  return resolveFormulaAtlasKind(spec.kind, extraText);
}

export function specToInitialParams(
  spec: QuestionVisualSpec,
  atlasKind: FormulaAtlasKind,
  extraText = '',
): Record<string, number> {
  const out: Record<string, number> = {};
  const p = spec.params;
  if (atlasKind === 'ch11_gauss_radial' && spec.subMode === 'shell') {
    out.shellMode = 1;
  }
  if (atlasKind === 'ch12_conductor_shield' && /接地/.test(extraText)) {
    out.grounded = 1;
  }
  if (atlasKind === 'ch12_dielectric_cap') {
    if (spec.subMode === 'constU' || p.isConstantU) out.constU = 1;
    if (p.epsR != null && Number.isFinite(p.epsR)) out.epsR = clampNum(p.epsR, 1.0, 6.0);
  }
  if (atlasKind === 'ch13_ampere_loop' && spec.subMode === 'coaxial') {
    out.coaxReturn = 1;
  }
  if (atlasKind === 'ch13_hall_effect' && (spec.subMode === 'ptype' || /P\s*型|空穴/i.test(extraText))) {
    out.carrierType = 1;
  }
  if (atlasKind === 'ch13_ampere_force_media' && p.angleDeg != null && Number.isFinite(p.angleDeg)) {
    out.thetaDeg = clampNum(p.angleDeg, 0, 180);
  }
  if ((atlasKind === 'ch15_spacetime_lorentz' || atlasKind === 'ch15_energy_momentum') && p.beta != null && Number.isFinite(p.beta)) {
    out.beta = clampNum(p.beta, 0.05, 0.96);
  }
  if (atlasKind === 'ch15_vel_doppler' && p.beta != null && Number.isFinite(p.beta)) {
    out.v1 = clampNum(p.beta, -0.9, 0.9);
  }
  if (atlasKind === 'ch16_blackbody_photo' && spec.subMode === 'blackbody') {
    out.subTab = 1;
  }
  if (atlasKind === 'ch16_compton' && p.angleDeg != null && Number.isFinite(p.angleDeg)) {
    out.phiDeg = clampNum(p.angleDeg, 0, 180);
  }
  if (atlasKind === 'ch16_bohr_hydrogen' && p.nFrom != null && p.nTo != null) {
    const hi = clampNum(Math.round(Math.max(p.nFrom, p.nTo)), 2, 6);
    const lo = clampNum(Math.round(Math.min(p.nFrom, p.nTo)), 1, Math.max(1, hi - 1));
    out.nHigh = hi;
    out.nLow = lo;
  }
  if (atlasKind === 'ch16_well_tunnel_osc') {
    if (spec.subMode === 'well') out.wellMode = 1;
    if (p.nLevel != null && Number.isFinite(p.nLevel)) out.barWidth = clampNum(Math.round(p.nLevel), 1, 5);
  }
  if (atlasKind === 'ch16_operators_qnum') {
    const nq = p.nLevel != null && Number.isFinite(p.nLevel) ? clampNum(Math.round(p.nLevel), 1, 4) : 3;
    if (p.nLevel != null && Number.isFinite(p.nLevel)) out.nQ = nq;
    if (p.lQuantum != null && Number.isFinite(p.lQuantum)) out.lQ = clampNum(Math.round(p.lQuantum), 0, Math.max(0, nq - 1));
  }
  if (atlasKind === 'ch17_band') {
    if (/P\s*型|受主/i.test(extraText)) out.semiType = 2;
    else if (/本征/.test(extraText)) out.semiType = 0;
    else if (/N\s*型|施主/i.test(extraText)) out.semiType = 1;
  }
  return out;
}

/**
 * Crisp right-angle derivation flow box (no rounded corners, complete physical labels, orthogonal arrows).
 */
function FormulaDerivationFlow({ spec }: { spec: QuestionVisualSpec }) {
  const steps = [
    { tag: '已知物理对象', text: spec.flow.given },
    { tag: '核心物理模型', text: spec.flow.model },
    { tag: '主控解析方程', text: spec.flow.equation },
    { tag: '物理结果核对', text: spec.flow.check },
  ];

  return (
    <div className="qvis-flow" aria-label="公式推演结构图">
      {steps.map((st, idx) => (
        <div key={st.tag} className="qvis-flow__unit">
          <div className="qvis-flow__box">
            <span className="qvis-flow__tag">{st.tag}</span>
            <div className="qvis-flow__text">
              <RichInline text={st.text} />
            </div>
          </div>
          {idx < steps.length - 1 && (
            <svg viewBox="0 0 24 16" className="qvis-flow__arrow" aria-hidden="true">
              <line x1="2" y1="8" x2="18" y2="8" stroke="currentColor" strokeWidth="1.5" />
              <polygon points="22,8 15,4 15,12" fill="currentColor" />
            </svg>
          )}
        </div>
      ))}
    </div>
  );
}

export function QuestionPhysicsVisualizer({
  question,
  formulaId,
  chapterId,
  defaultOpen = true,
  showDerivationFlow = false,
  variant = 'card',
}: {
  question?: MockQuestion;
  formulaId?: string;
  chapterId?: string;
  defaultOpen?: boolean;
  showDerivationFlow?: boolean;
  variant?: 'card' | 'focus';
}) {
  const [open, setOpen] = useState(defaultOpen);

  const spec = useMemo<QuestionVisualSpec | null>(() => {
    if (question) return analyzeQuestionVisual(question);
    if (formulaId && chapterId) return getFormulaVisualSpec(formulaId, chapterId);
    return null;
  }, [question, formulaId, chapterId]);

  if (!spec) return null;

  const extraText = question
    ? `${question.stemMarkdown} ${(question.options ?? []).map((o) => o.text).join(' ')} ${question.answerMarkdown ?? ''}`
    : `${formulaId ?? ''} ${spec.sceneLabel}`;

  const atlasKind = resolveLabKindFromSpec(spec, extraText);
  const initialParams = specToInitialParams(spec, atlasKind, extraText);

  // In Minimal focus spread, PhysLabStudio sits immediately above; focus variant supplies the crisp 4-step derivation bar.
  if (variant === 'focus') {
    if (!showDerivationFlow) return null;
    return (
      <div
        className="qvis-focus"
        data-capture-ignore="true"
        aria-label={`公式推演步骤：${spec.title}`}
      >
        <FormulaDerivationFlow spec={spec} />
      </div>
    );
  }

  return (
    <section
      className="qvis-card"
      data-capture-ignore="true"
      aria-label={`交互物理实验台：${spec.title}`}
    >
      <div className="qvis-head">
        <div className="qvis-head__left">
          <SlidersHorizontal size={14} aria-hidden="true" className="qvis-head__icon" />
          <span className="qvis-head__title">{spec.title}</span>
          <span className="qvis-head__sub">{spec.sceneLabel}</span>
        </div>
        <button
          type="button"
          className="qvis-toggle-btn"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <span>{open ? '收起交互实验台' : '展开交互实验台'}</span>
          <ChevronDown
            size={14}
            aria-hidden="true"
            className={open ? 'qvis-toggle-btn__chev qvis-toggle-btn__chev--open' : 'qvis-toggle-btn__chev'}
          />
        </button>
      </div>

      {open && (
        <>
          <PhysLabStudio
            kind={atlasKind}
            initialParams={initialParams}
            showFormulaHeader
            compact
          />
          {showDerivationFlow && (
            <div className="qvis-derivation">
              <div className="qvis-derivation__formula">
                <span className="qvis-derivation__label">主控方程</span>
                <RichInline text={spec.coreFormula} />
              </div>
              <FormulaDerivationFlow spec={spec} />
            </div>
          )}
        </>
      )}
    </section>
  );
}
