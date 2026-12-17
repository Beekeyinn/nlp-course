import { useId, useState } from "react";
import { matchScore } from "../../../../js/core/ethics.js";
import { rate } from "../../../../js/core/safety.js";
import TallyList from "./tally-list.jsx";
import "./u9-1-1-intuition.css";
import { trim4 as show } from "../../subjects/u9-shared.js";

const VERDICTS = {
  hit: { word: "Match", style: "solid" },
  miss: { word: "Miss", style: "dashed" },
  open: { word: "No pick", style: "dashed" },
};

/** Pick the main risk of four cards; the tally prints match or miss per card and the matchScore. */
export default function Intuition911({ values }) {
  const uid = useId();
  const { cards, risks, count, t } = values;
  const [picks, setPicks] = useState(() => cards.map(() => null));
  const [last, setLast] = useState("");

  const keys = cards.map((c) => c.key);
  const hit = matchScore(picks, keys);
  const answered = picks.filter((p) => p !== null).length;
  const verdict = (p, k) => (p === null ? "open" : p === k ? "hit" : "miss");
  const nameOf = (p) => risks.find((r) => r.code === p).name;

  const choose = (i, raw) => {
    const p = raw === "" ? null : Number(raw);
    const next = picks.map((x, j) => (j === i ? p : x));
    setPicks(next);
    const was = p === null ? "pick cleared" : `${nameOf(p)}, ${VERDICTS[verdict(p, keys[i])].word.toLowerCase()}`;
    setLast(`Card ${cards[i].id}: ${was}. `);
  };

  const said = `${last}${hit} of ${count} cards match; ${answered} of ${count} picked.`;

  return (
    <div className="u911" role="group" aria-label={`Name the main risk of ${t.countWord} cases and compare with the key`}>
      <ul className="u911-cards" role="list">
        {cards.map((c, i) => (
          <li key={c.id} className="u911-card">
            <label className="u911-text" htmlFor={`${uid}-${c.id}`}>
              {`${c.id}. ${c.text}`}
            </label>
            <select id={`${uid}-${c.id}`} className="u911-select" value={picks[i] === null ? "" : String(picks[i])} onChange={(e) => choose(i, e.target.value)}>
              <option value="">Choose the main risk</option>
              {risks.map((r) => (
                <option key={r.code} value={String(r.code)}>
                  {r.name}
                </option>
              ))}
            </select>
          </li>
        ))}
      </ul>
      <TallyList
        label="Each card with its pick, marked match, miss or no pick"
        hitLabel="Matches"
        items={cards.map((c, i) => ({ text: `${c.id}. ${picks[i] === null ? "no risk chosen" : nameOf(picks[i])}`, verdict: verdict(picks[i], c.key) }))}
        verdicts={VERDICTS}
        counts={{ hit, total: count }}
        ratio={{ label: "Share of cards matched", text: show(rate(hit, count)) }}
      />
      <p className="u911-hint">{`The ${t.countWord} cases are illustrative.`}</p>
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {said}
      </p>
    </div>
  );
}
