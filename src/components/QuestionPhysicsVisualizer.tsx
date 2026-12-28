import { useMemo, useState } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import type { MockQuestion } from '../types';
import {
  analyzeQuestionVisual,
  getFormulaVisualSpec,
  type QuestionVisualSpec,
} from '../utils/questionVisualMatcher';
import { RichInline } from './RichExamContent';
import { FormulaQuantityAtlas } from './formulaAtlas/FormulaQuantityAtlas';
import { resolveFormulaAtlasKind } from './formulaAtlas/formulaQuantityData';
import { renderEmVisual } from './visuals/EmVisuals';
import { renderModernVisual } from './visuals/ModernVisuals';

/**
 * Crisp right-angle derivation flow box (no rounded corners, short noun labels, orthogonal arrows).
 */
function FormulaDerivationFlow({ spec }: { spec: QuestionVisualSpec }) {
  const steps = [
    { tag: '已知对象', text: spec.flow.given },
    { tag: '物理模型', text: spec.flow.model },
    { tag: '核心方程', text: spec.flow.equation },
    { tag: '结果核对', text: spec.flow.check },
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

  const isModern =
    spec.kind.startsWith('ch15_') ||
    spec.kind.startsWith('ch16_') ||
    spec.kind.startsWith('ch17_');

  if (variant === 'focus') {
    return (
      <div
        className="qvis-focus"
        data-capture-ignore="true"
        aria-label={`物理可视化：${spec.title}`}
      >
        <div
          className="qvis-focus__canvas"
          key={`${question?.id ?? formulaId ?? spec.kind}-${spec.subMode}`}
        >
          {isModern ? renderModernVisual(spec) : renderEmVisual(spec)}
        </div>
        {showDerivationFlow && <FormulaDerivationFlow spec={spec} />}
      </div>
    );
  }

  return (
    <section
      className="qvis-card"
      data-capture-ignore="true"
      aria-label={`物理可视化：${spec.title}`}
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
          <span>{open ? '收起图解' : '展开图解'}</span>
          <ChevronDown
            size={14}
            aria-hidden="true"
            className={open ? 'qvis-toggle-btn__chev qvis-toggle-btn__chev--open' : 'qvis-toggle-btn__chev'}
          />
        </button>
      </div>

      {open && (
        <>
          <FormulaQuantityAtlas
            kind={resolveFormulaAtlasKind(
              spec.kind,
              `${question?.stemMarkdown ?? ''} ${spec.title}`,
            )}
            compact
          />
          <div className="qvis-canvas-wrap" key={`${question?.id ?? formulaId ?? spec.kind}-${spec.subMode}`}>
            {isModern ? renderModernVisual(spec) : renderEmVisual(spec)}
          </div>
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
