import { useId, useState } from "react";
import { dateRule, goodRule, greetingRule, pluralRule } from "../../subjects/u1-4-3.js";
import { useDebouncedAnnounce } from "../useDebouncedAnnounce.js";
import "./u1-4-3-intuition.css";

const MAX_LEN = 80;
const wordsOf = (t) => t.match(/\p{L}+/gu) ?? [];

// Rules apply in this order. hit = what matched (string) or null; the detail line names it.
function run(text) {
  const plural = [...new Set(wordsOf(text).filter(pluralRule))];
  const greet = greetingRule(text);
  const date = dateRule(text);
  const mood = goodRule(text);
  return [
    { id: "plural", rule: "IF a word ends in s THEN call it plural", fires: plural.length > 0, detail: plural.length ? `Calls plural: ${plural.join(", ")}` : "No word ends in s." },
    { id: "greeting", rule: "IF the text has hello or hi THEN call it a greeting", fires: greet !== null, detail: greet !== null ? `Found: ${greet}` : "Neither word is there." },
    { id: "date", rule: "IF the text has four digits, a hyphen, two digits, a hyphen, two digits THEN call it a date", fires: date !== null, detail: date !== null ? `Found: ${date}` : "No such pattern." },
    { id: "good", rule: "IF the text has good THEN label it positive", fires: mood !== null, detail: mood !== null ? "Says: positive" : "Says nothing." },
  ];
}

/** Intuition figure: type text, see which hand-written rules fire, and where the sentiment rule is wrong. */
export default function Intuition143({ values }) {
  const uid = useId();
  const s = values?.s ?? { sentences: [], gold: [], said: [], verdict: [], presets: [] };
  const start = s.sentences[2] ?? "";
  const [text, setText] = useState(start);
  const { text: heard, speakNow, schedule } = useDebouncedAnnounce(650, start); // text the live region speaks

  const rules = run(text);
  const preset = s.presets.indexOf(text);
  const known = s.sentences.findIndex((x) => x.toLowerCase() === text.trim().toLowerCase());
  const empty = text.trim() === "";

  // One sentence for assistive tech: every rule, in order; reads the paused text.
  const goldOf = (t) => {
    const k = s.sentences.findIndex((x) => x.toLowerCase() === t.trim().toLowerCase());
    return k >= 0 ? `In the test stream this sentence is labelled ${s.gold[k]}. The sentiment rule says ${s.said[k]}, so it is ${s.verdict[k]}.` : null;
  };
  const goldLine = known >= 0 ? goldOf(text) : null;
  const heardSpoken = run(heard).map((r, i) => `Rule ${i + 1} ${r.fires ? "fires" : "is silent"}.`).join(" ");

  return (
    <div className="u143" role="group" aria-label="Hand-written rules on a sentence">
      <div className="u143-controls">
        <div className="u143-field">
          <label htmlFor={`${uid}-text`} className="u143-label">
            Sentence to test
          </label>
          <input
            id={`${uid}-text`}
            type="text"
            className="u143-input"
            value={text}
            maxLength={MAX_LEN}
            autoComplete="off"
            spellCheck="false"
            aria-describedby={`${uid}-hint`}
            onChange={(e) => {
              setText(e.target.value);
              schedule(e.target.value);
            }}
            onBlur={() => speakNow()}
            onKeyDown={(e) => {
              if (e.key === "Enter") speakNow();
            }}
          />
        </div>
        <div className="u143-field">
          <label htmlFor={`${uid}-pick`} className="u143-label">
            Or pick a sample
          </label>
          <select id={`${uid}-pick`} className="u143-input" value={preset >= 0 ? String(preset) : ""} onChange={(e) => {
              if (e.target.value === "") return;
              const t = s.presets[Number(e.target.value)];
              setText(t);
              speakNow(t);
            }}
          >
            <option value="">Your own text</option>
            {s.presets.map((p, i) => (
              <option key={p} value={i}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p id={`${uid}-hint`} className="u143-hint">
        {empty ? "Type a sentence to run the rules on it." : `Up to ${MAX_LEN} characters. The rules run as you type.`}
      </p>

      <ol className="u143-rules" aria-label="Rules, applied in order">
        {rules.map((r, i) => (
          <li key={r.id} className="u143-rule" data-fires={r.fires}>
            <span className="u143-rule-text">
              <span className="u143-no">Rule {i + 1}</span> {r.rule}
            </span>
            <span className="u143-flag">{r.fires ? "Fires" : "Silent"}</span>
            <span className="u143-detail">{r.detail}</span>
          </li>
        ))}
      </ol>

      {goldLine ? <p className="u143-gold">{goldLine}</p> : empty ? null : <p className="u143-hint">A text of your own has no stored correct label, so judge the sentiment answer yourself.</p>}

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {heard.trim() === "" ? "No text. All rules are silent." : `${heardSpoken} ${goldOf(heard) ?? ""}`}
      </p>
    </div>
  );
}
