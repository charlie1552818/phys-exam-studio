export function isCircuitOrFigureBlock(text: string): boolean {
  const t = text.trim();
  return t.startsWith('```figure') || t.startsWith('```circuit');
}

export function CircuitBlockView({ raw, compact }: { raw: string; compact?: boolean }) {
  const body = raw
    .replace(/^```(?:circuit|figure)\s*/i, '')
    .replace(/```\s*$/, '')
    .trim();
  return (
    <div className={compact ? 'figure-note-box figure-note-box--compact' : 'figure-note-box'}>
      <pre className="exam-code-block">
        <code>{body}</code>
      </pre>
    </div>
  );
}
