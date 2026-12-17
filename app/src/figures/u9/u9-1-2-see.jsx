import { StageFlow } from "../StageFlow.jsx";
import "./u9-1-2-intuition.css";
import { trim4 as show, vec } from "../../subjects/u9-shared.js";

const LAST = 5;

// op = job before step; out = live result; lines = dialog maths.
const STAGES = [
  { id: "vec", label: "Vectors", width: 150, op: "take w, A and B", out: "w = {{s.w}}", lines: ["w = {{s.w}}", "A = {{s.A}}", "B = {{s.B}}"] },
  {
    id: "cos",
    label: "Cosines",
    width: 150,
    op: "w against each vector",
    out: "{{n.cosA.0}}, {{n.cosA.1}}, {{n.cosB.0}}, {{n.cosB.1}}",
    lines: ["|w| = {{t.wLen}} = {{n.wNorm}}", "{{t.cosA.0}}", "{{t.cosA.1}}", "{{t.cosB.0}}", "{{t.cosB.1}}"],
  },
  {
    id: "mean",
    label: "Means",
    width: 150,
    op: "average each set",
    out: "A {{n.meanA}}, B {{n.meanB}}",
    lines: ["mean to A = ({{t.sumA}}) / {{nA}} = {{n.meanA}}", "mean to B = ({{t.sumB}}) / {{nB}} = {{n.meanB}}"],
  },
  { id: "assoc", label: "Association", width: 150, op: "subtract the means", out: "s = {{n.assoc}}", lines: ["s = {{n.meanA}} − {{n.meanB}} = {{n.assoc}}"] },
  {
    id: "scores",
    label: "Group scores",
    width: 150,
    op: "a separate example",
    out: "X {{s.sX}}, Y {{s.sY}}",
    lines: ["A separate example of two target groups.", "X scores = {{s.sX}}", "Y scores = {{s.sY}}"],
  },
  {
    id: "effect",
    label: "Effect size",
    width: 150,
    op: "gap over spread",
    out: "d = {{n.effect.d}}",
    lines: [
      "mean X = {{n.effect.mX}}, mean Y = {{n.effect.mY}}",
      "sample standard deviation = {{n.effect.std}}",
      "d = ({{n.effect.mX}} − ({{n.effect.mY}})) / {{n.effect.std}}",
      "rounded spread: {{s.dHand}}; unrounded: {{n.effect.d}}",
    ],
  },
];

// Packet on arrow = values handed on.
const PACKETS = ["w, A, B", "cosines", "two means", "s per word", "X and Y scores"];

// Keeps space, not drawn until step reached.
function Later({ on, children }) {
  return (
    <span className={on ? undefined : "u912-later"} aria-hidden={on ? undefined : "true"}>
      {children}
    </span>
  );
}

/** See-it 9.1.2: worked association by stage, then separate effect-size example. */
export default function See912({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const v = values;
  const panel = at <= 3 ? 0 : 1;
  const rows = [
    ...v.A.map((a, i) => ({ set: "A", v: a, c: v.cosA[i] })),
    ...v.B.map((b, i) => ({ set: "B", v: b, c: v.cosB[i] })),
  ];

  return (
    <div className="u912-see">
      <StageFlow stages={STAGES} packets={PACKETS} step={at} values={values} animate={animate} label="Association and effect size of the worked examples, six stages" />
      {/* One cell holds both panels: controls never move. */}
      <div className="u912-panels">
        <div className="u912-panel" data-on={panel === 0 ? "" : undefined} aria-hidden={panel === 0 ? undefined : "true"}>
          <table className="u912-table">
            <caption>Word vector w against each vector of A and B (illustrative)</caption>
            <thead>
              <tr>
                <th scope="col">Set</th>
                <th scope="col">Vector</th>
                <th scope="col">Cosine with w</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <th scope="row">{r.set}</th>
                  <td>{vec(r.v)}</td>
                  <td>
                    <Later on={at >= 1}>{show(r.c)}</Later>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={2}>
                  Mean to A
                </th>
                <td>
                  <Later on={at >= 2}>{show(v.meanA)}</Later>
                </td>
              </tr>
              <tr>
                <th scope="row" colSpan={2}>
                  Mean to B
                </th>
                <td>
                  <Later on={at >= 2}>{show(v.meanB)}</Later>
                </td>
              </tr>
              <tr>
                <th scope="row" colSpan={2}>
                  Association s
                </th>
                <td>
                  <Later on={at >= 3}>{show(v.assoc)}</Later>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        <div className="u912-panel" data-on={panel === 1 ? "" : undefined} aria-hidden={panel === 1 ? undefined : "true"}>
          <p className="u912-note">A separate example, with illustrative scores.</p>
          <table className="u912-table">
            <caption>Association scores of two target groups</caption>
            <thead>
              <tr>
                <th scope="col">Group</th>
                <th scope="col">Scores</th>
                <th scope="col">Mean</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">X</th>
                <td>{vec(v.effect.sX)}</td>
                <td>
                  <Later on={at >= 5}>{show(v.effect.mX)}</Later>
                </td>
              </tr>
              <tr>
                <th scope="row">Y</th>
                <td>{vec(v.effect.sY)}</td>
                <td>
                  <Later on={at >= 5}>{show(v.effect.mY)}</Later>
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" colSpan={2}>
                  Sample standard deviation of all scores
                </th>
                <td>
                  <Later on={at >= 5}>{show(v.effect.std)}</Later>
                </td>
              </tr>
              <tr>
                <th scope="row" colSpan={2}>
                  Effect size d
                </th>
                <td>
                  <Later on={at >= 5}>{show(v.effect.d)}</Later>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
