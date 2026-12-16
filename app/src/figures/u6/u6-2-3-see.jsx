import { fmt } from "../../../../js/ui/format.js";
import RankList from "./rank-list.jsx";
import "./u6-2-3-intuition.css";

const LAST = 6;
const show = (x) => (Number.isInteger(x) ? String(x) : fmt(x));
const COLS = [["gain"], ["gain", "discount"], ["gain", "discount", "term"]];

/** See-it figure for 6.2.3: the graded worked example stage by stage (gain, discount, term, DCG, ideal order, IDCG, nDCG). Static: no motion. */
export default function See623({ step = 0, values }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const { see, nd } = values;
  const ideal = at >= 4;
  const rows = ideal ? see.ideal : see.actual;
  const cols = ideal ? COLS[2] : COLS[Math.min(at, 2)];
  const label = ideal ? "Same chunks, best grade first" : "Ranked results with grades";

  return (
    <div className="u623-see">
      <RankList rows={rows} K={see.K} show={cols} label={label} />
      {at === 3 ? <p className="u623-total">{`DCG@${nd.K} = ${show(nd.dcg)}`}</p> : null}
      {at >= 5 ? <p className="u623-total">{`IDCG@${nd.K} = ${show(nd.idcg)}`}</p> : null}
      {at === LAST ? <p className="u623-total">{`nDCG@${nd.K} = ${show(nd.dcg)} / ${show(nd.idcg)} = ${show(nd.ndcg)}`}</p> : null}
    </div>
  );
}
