import { useId, useState } from "react";
import "./u1-4-1-intuition.css";

// What the teacher adds next. state words + border style carry meaning; colour never does.
const ADDS = [
  { id: "nothing", label: () => "Nothing more" },
  { id: "all", label: (n) => `In fact, all ${n} of them did` },
  { id: "none", label: () => "In fact, none of them did" },
];

// One row per meaning of "Some students passed": a state word per follow-up.
const OUTCOME = {
  nothing: {
    implied: { word: "Heard", mark: "on" },
    entailed: { word: "Holds", mark: "on" },
    say: (n) => `The sentence says some of the ${n} students passed. You also hear that not all passed.`,
  },
  all: {
    implied: { word: "Cancelled, no clash", mark: "cancel" },
    entailed: { word: "Holds", mark: "on" },
    say: () => "No clash: not all passed was only implied, and an implied meaning can be cancelled.",
  },
  none: {
    implied: { word: "Still true", mark: "on" },
    entailed: { word: "Broken", mark: "broken" },
    say: () => "Clash: the sentence entails that at least one student passed, and an entailed meaning cannot be cancelled.",
  },
};

/** Intuition figure: pick what the speaker adds, see which meaning survives. */
export default function Intuition141({ values }) {
  const uid = useId();
  const n = Number.isInteger(values?.students) ? values.students : 3;
  const [add, setAdd] = useState("nothing");
  const out = OUTCOME[add];

  return (
    <div className="u141" role="group" aria-label="What survives when the speaker adds more">
      <p className="u141-said">
        <span className="u141-tag">Said</span> Some of the {n} students passed.
      </p>

      <fieldset className="u141-adds">
        <legend className="u141-legend">What does the speaker add next?</legend>
        {ADDS.map((a) => (
          <label key={a.id} className="u141-add">
            <input type="radio" name={`${uid}-add`} checked={add === a.id} onChange={() => setAdd(a.id)} />
            <span>{a.label(n)}</span>
          </label>
        ))}
      </fieldset>

      <ul className="u141-rows" aria-label="Meanings of the sentence">
        <li className="u141-row" data-mark={out.implied.mark}>
          <p className="u141-name">Not all passed</p>
          <p className="u141-kind">Implied meaning</p>
          <p className="u141-state">{out.implied.word}</p>
        </li>
        <li className="u141-row" data-mark={out.entailed.mark}>
          <p className="u141-name">At least one student passed</p>
          <p className="u141-kind">Entailed meaning</p>
          <p className="u141-state">{out.entailed.word}</p>
        </li>
      </ul>

      <p className="u141-verdict" aria-live="polite" aria-atomic="true">
        {out.say(n)}
      </p>
    </div>
  );
}
