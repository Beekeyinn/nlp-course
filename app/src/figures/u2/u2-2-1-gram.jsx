import { Fragment } from "react";
import { BOS, EOS } from "../../../../js/core/ngram.js";

// Markers read as words for a screen reader; angle-bracket form is visual only.
export function Tok({ t }) {
  if (t !== BOS && t !== EOS) return t;
  return (
    <>
      <span aria-hidden="true">{t}</span>
      <span className="sr-only">{t === BOS ? "start marker" : "end marker"}</span>
    </>
  );
}

/** One n-gram as space-joined tokens. */
export const Gram = ({ g }) =>
  g.map((t, i) => (
    <Fragment key={i}>
      {i ? " " : null}
      <Tok t={t} />
    </Fragment>
  ));

/** Text with <s> and </s> inside: markers get a spoken name, the rest stays as is. */
export function Marked({ text }) {
  return String(text)
    .split(/(<\/s>|<s>)/)
    .map((part, i) => (part === BOS || part === EOS ? <Tok key={i} t={part} /> : part || null));
}
