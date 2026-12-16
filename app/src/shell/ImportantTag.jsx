/**
 * Static "Important" pill (gold fill, dark word) for exam-priority topics and subjects. Visible word, never a tab stop.
 * inName: the pill sits inside a link or button; a hidden ", " keeps the control's name natural ("TF-IDF, Important").
 */
export function ImportantTag({ inName = false }) {
  return (
    <span className="important-tag">
      {inName ? <span className="sr-only">, </span> : null}
      Important
    </span>
  );
}

/** Gold dot beside an important row or heading. Decorative: the word "Important" carries the meaning. */
export function ImportantDot() {
  return <span className="imp-dot" aria-hidden="true" />;
}

/** Heading plus its dot and pill on one wrapping row. Not important: children unchanged, no extra DOM. */
export function TitleRow({ important, dot = true, children }) {
  if (!important) return children;
  return (
    <div className="title-row">
      {dot ? <ImportantDot /> : null}
      {children}
      <ImportantTag />
    </div>
  );
}
