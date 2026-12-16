import "./exam.css";

/** "1 mark" / "10 marks". */
export const plural = (n) => `${n} mark${n === 1 ? "" : "s"}`;

/** Marks pill: visible text only, no extra aria. */
export function MarksPill({ n }) {
  return <span className="marks-pill">{plural(n)}</span>;
}
