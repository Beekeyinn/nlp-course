import { MathText } from "../math/MathText.jsx";

/** Boxed note. Visible tag word is the label; colour only tints. Not a landmark. */
export function Callout({ tag = "Pitfall", lead, text }) {
  const kind = tag === "Note" ? "note" : "pitfall";
  return (
    <div className={`callout callout-${kind}`}>
      <span className="callout-tag">{tag}</span>{" "}
      {lead ? <strong className="callout-lead"><MathText text={lead} /></strong> : null}{" "}
      <MathText text={text} />
    </div>
  );
}
