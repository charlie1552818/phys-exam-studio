import { useId } from 'react';
import { RichInline } from '../RichExamContent';
import {
  FORMULA_ATLAS,
  type FormulaAtlasKind,
} from './formulaQuantityData';
import { renderEmQuantitySvg, type SvgMarkerIds } from './FormulaQuantitySvgEm';
import { renderModernQuantitySvg } from './FormulaQuantitySvgModern';

interface FormulaQuantityAtlasProps {
  kind: FormulaAtlasKind;
  showFormula?: boolean;
  compact?: boolean;
}

export function FormulaQuantityAtlas({
  kind,
  showFormula = false,
  compact = false,
}: FormulaQuantityAtlasProps) {
  const uid = useId().replace(/:/g, '');
  const entry = FORMULA_ATLAS[kind];
  if (!entry) return null;

  const markers: SvgMarkerIds = {
    a: `fqa-a-${uid}`,
    b: `fqa-b-${uid}`,
    c: `fqa-c-${uid}`,
    d: `fqa-d-${uid}`,
    ink: `fqa-ink-${uid}`,
  };

  const isModern =
    kind.startsWith('ch15_') ||
    kind.startsWith('ch16_') ||
    kind.startsWith('ch17_');

  return (
    <section
      className={compact ? 'fqa-block fqa-block--compact' : 'fqa-block'}
      data-capture-ignore="true"
      aria-label={entry.title}
    >
      <div className="fqa-head">
        <span className="fqa-head__title">{entry.title}</span>
      </div>

      {showFormula && (
        <div className="fqa-formula">
          <RichInline text={entry.formulaTex} />
        </div>
      )}

      <figure className="fqa-figure">
        <svg
          className="fqa-diagram"
          viewBox="0 0 420 192"
          role="img"
          aria-label={`物理量几何标注示意图：${entry.title}`}
        >
          <defs>
            <marker id={markers.a} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" className="fqa-fill-a" />
            </marker>
            <marker id={markers.b} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" className="fqa-fill-b" />
            </marker>
            <marker id={markers.c} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" className="fqa-fill-c" />
            </marker>
            <marker id={markers.d} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" className="fqa-fill-d" />
            </marker>
            <marker id={markers.ink} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" className="fqa-fill-ink" />
            </marker>
          </defs>
          {isModern
            ? renderModernQuantitySvg(kind, markers)
            : renderEmQuantitySvg(kind, markers)}
        </svg>
        <figcaption className="fqa-caption">{entry.diagramCaption}</figcaption>
      </figure>

      <dl className="fqa-legend" aria-label="公式物理量与图中颜色对照表">
        {entry.quantities.map((q) => (
          <div key={q.name} className={`fqa-item fqa-item--${q.tone}`}>
            <dt className="fqa-item__sym">
              <span className={`fqa-swatch fqa-swatch--${q.tone}`} aria-hidden="true" />
              <RichInline text={q.symbol} />
              <span className="fqa-item__name">{q.name}</span>
              <span className="fqa-item__unit">
                <RichInline text={q.unit} />
              </span>
            </dt>
            <dd className="fqa-item__desc">
              <RichInline text={q.meaning} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
