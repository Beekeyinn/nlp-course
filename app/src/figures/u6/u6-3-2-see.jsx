import { fmt } from "../../../../js/ui/format.js";
import RagFlow from "./rag-flow.jsx";
import "./u6-3-2-intuition.css";

const RUN = 6; // stages in the query lane: query, embed, retrieve, prompt, generate, check

/** See-it figure for 6.3.2: the answerable question (steps 0-5), the unanswerable one that ends in the abstain loop (6-11), then the citation scores (12). */
export default function See632({ step = 0, values, animate = true }) {
  const { rag, quiet, pool, cite } = values;
  if (step >= 2 * RUN) {
    return (
      <div className="u632">
        <table className="u632-table">
          <caption>Citation scores for a longer answer</caption>
          <thead>
            <tr>
              <th scope="col">Chunk</th>
              <th scope="col">Cited</th>
              <th scope="col">Supports a claim</th>
              <th scope="col">Correct citation</th>
            </tr>
          </thead>
          <tbody>
            {pool.map((p) => (
              <tr key={p.id} className={p.cited && p.supports ? "u632-yes" : "u632-no"}>
                <th scope="row">{p.id}</th>
                <td>{p.cited ? "yes" : "no"}</td>
                <td>{p.supports ? "yes" : "no"}</td>
                <td>{p.cited && p.supports ? "yes" : "no"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <dl className="u632-read">
          <dt>Correct citations</dt>
          <dd>{cite.correct}</dd>
          <dt>Precision</dt>
          <dd>{fmt(cite.precision)}</dd>
          <dt>Recall</dt>
          <dd>{fmt(cite.recall)}</dd>
          <dt>F1</dt>
          <dd>{fmt(cite.f1)}</dd>
        </dl>
      </div>
    );
  }
  const second = step >= RUN;
  return <RagFlow data={second ? quiet : rag} lanes={["query"]} step={second ? step - RUN : step} animate={animate} label={second ? "Question the corpus cannot answer" : "Question the corpus can answer"} />;
}
