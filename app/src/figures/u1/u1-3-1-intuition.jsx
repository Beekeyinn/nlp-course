import { useId, useState } from "react";
import { CAN } from "../../subjects/u1-3-1.js";
import { Matrix } from "../Matrix.jsx";
import "./u1-3-1-intuition.css";

// Tag -> plain word, so a chip never rests on its code or its outline alone.
const KIND = { MD: "modal", VB: "verb", NN: "noun", PRP: "pronoun", DT: "determiner" };

// What decides each word, by position in Can you can the can?. Neighbours come from CAN.words, so the sentence stays in one place.
const WHY = [
  `It opens a question and the pronoun ${CAN.words[1]} follows, so it is a modal.`,
  "Only one tag fits this word, so there is nothing to choose.",
  `A pronoun, ${CAN.words[1]}, comes before it and a determiner, ${CAN.words[3]}, follows it, so it is a verb.`,
  "Only one tag fits this word, so there is nothing to choose.",
  `A determiner, ${CAN.words[3]}, comes before it, so it is a noun.`,
];

const candidates = (w) => CAN.options[w.toLowerCase()] ?? [];
const kind = (tag) => `${tag} (${KIND[tag] ?? tag})`;

/** Intuition figure: pick a word of Can you can the can? and see its candidate tags and the one its context chooses. */
export default function Intuition131() {
  const uid = useId();
  const [at, setAt] = useState(2); // starts on the verb can, the least obvious case
  const word = CAN.words[at];
  const cands = candidates(word);
  const chosen = CAN.tags[at];

  const line = `Word ${at + 1}, ${word}: ${cands.length} candidate ${cands.length === 1 ? "tag" : "tags"}, ${cands.join(", ")}. Chosen: ${kind(chosen)}. ${WHY[at]}`;

  return (
    <div className="u131" role="group" aria-label="Candidate and chosen tags for each word of Can you can the can">
      <fieldset className="u131-set">
        <legend className="u131-legend">Word of the sentence</legend>
        <div className="u131-opts">
          {CAN.words.map((w, i) => (
            <label key={i} className="u131-opt">
              <input type="radio" name={`${uid}-word`} checked={at === i} onChange={() => setAt(i)} />
              {`${i + 1} ${w}`}
            </label>
          ))}
        </div>
      </fieldset>

      <Matrix
        caption="Candidate tags and chosen tag for each word"
        columns={CAN.words.map((w, i) => `${i + 1} ${w}`)}
        rows={[
          { label: "Candidate tags", cells: CAN.words.map((w) => candidates(w).join(", ")) },
          { label: "Chosen tag", cells: CAN.tags },
        ]}
        highlight={{ row: 1, col: at }}
        corner="Row"
      />

      <ul className="u131-chips" role="list" aria-label={`Candidate tags of ${word}`}>
        {cands.map((tag) => (
          <li key={tag} className="u131-chip" data-chosen={tag === chosen || undefined}>
            <span className="u131-tag">{tag}</span> {KIND[tag]}
            <span className="sr-only">: </span>
            <span className="u131-state">{tag === chosen ? "chosen" : "not chosen"}</span>
          </li>
        ))}
      </ul>

      <p className="u131-live" aria-live="polite" aria-atomic="true">
        {line}
      </p>
      <p className="u131-hint">Use the arrow keys to move between words.</p>
    </div>
  );
}
