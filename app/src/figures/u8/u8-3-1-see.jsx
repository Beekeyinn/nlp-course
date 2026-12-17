import { Matrix } from "../Matrix.jsx";
import { StageFlow } from "../StageFlow.jsx";
import ValueBars from "../u7/value-bars.jsx";
import { WORD } from "../../subjects/u8-shared.js";
import "./u8-3-1-intuition.css";

const LAST = 6;

// op = job; out = live result; lines = dialog values.
const STAGES = [
  { id: "clean", label: "Clean run", op: "score the test set", out: "accuracy {{n.drop.clean}}", lines: ["Accuracy on the clean test set: {{n.drop.clean}}"] },
  {
    id: "perturb",
    label: "Add typos",
    op: "edit the inputs",
    out: "{{t.edit.0}}",
    lines: ["Illustrative edits:", "{{typo.0.clean}} to {{typo.0.typo}}", "{{typo.1.clean}} to {{typo.1.typo}}"],
  },
  { id: "perturbed", label: "Perturbed run", op: "score again", out: "accuracy {{n.drop.perturbed}}", lines: ["Accuracy on the perturbed inputs: {{n.drop.perturbed}}"] },
  {
    id: "drop",
    label: "Drop",
    op: "subtract",
    out: "drop {{n.drop.absolute}}",
    lines: ["{{n.drop.clean}} - {{n.drop.perturbed}} = {{n.drop.absolute}}", "{{n.drop.absolute}} / {{n.drop.clean}} = {{f.drop.relative}}, or {{t.relative}}"],
  },
  {
    id: "slices",
    label: "Slices",
    op: "group the cases",
    out: "{{slices.0.cases}} and {{slices.1.cases}} cases",
    lines: ["A second test set, in two slices:", "{{slices.0.name}}: {{slices.0.cases}} cases at {{n.slices.0.accuracy}}", "{{slices.1.name}}: {{slices.1.cases}} cases at {{n.slices.1.accuracy}}"],
  },
  {
    id: "overall",
    label: "Overall",
    op: "weight by size",
    out: "accuracy {{n.overall}}",
    lines: ["{{slices.0.cases}} × {{n.slices.0.accuracy}} = {{correct.0}}", "{{slices.1.cases}} × {{n.slices.1.accuracy}} = {{correct.1}}", "({{correct.0}} + {{correct.1}}) / {{cases}} = {{n.overall}}"],
  },
  {
    id: "suite",
    label: "Regression suite",
    op: "keep the failures",
    out: "{{errTotal}} cases",
    lines: ["Errors: {{errors.0}} common, {{errors.1}} rare", "The rare slice is {{t.caseShare}} of the cases and {{t.errShare}} of the errors."],
  },
];

// Packet = what next box gets.
const PACKETS = ["clean inputs", "inputs with typos", "{{n.drop.clean}} and {{n.drop.perturbed}}", "the scored cases", "{{n.slices.0.accuracy}} and {{n.slices.1.accuracy}}", "{{errTotal}} failures"];

// One static panel per step.
function panels(v) {
  const { drop, slices, n, f, t, typo, errors, errTotal, cases, correct } = v;
  const clean = { label: "Clean test set", value: drop.clean, text: n.drop.clean };
  const pert = { label: "Perturbed test set", value: drop.perturbed, text: n.drop.perturbed };
  const both = [{ title: "Accuracy on the same inputs", bars: [clean, pert] }];
  return [
    <ValueBars key="clean" groups={[{ title: "Accuracy on the clean test set", bars: [clean] }]} max={1} label="Clean accuracy" />,
    <div key="perturb">
      <Matrix
        caption="Illustrative inputs before and after a harmless typo"
        corner="Input"
        columns={["Clean", "With a typo"]}
        rows={typo.map((x, i) => ({ label: `Example ${i + 1}`, cells: [x.clean, x.typo] }))}
      />
      <p>Words changed: {t.edit.join("; ")}.</p>
    </div>,
    <ValueBars key="perturbed" groups={both} max={1} label="Clean and perturbed accuracy" />,
    <ValueBars
      key="drop"
      groups={both}
      bracket={{ from: 0, to: 1, word: "drop", text: `${n.drop.absolute}, ${t.relative} of the clean score` }}
      max={1}
      label="The drop in accuracy"
    />,
    <ValueBars
      key="slices"
      groups={[
        {
          title: "A second test set, in two slices",
          bars: slices.map((s, i) => ({ label: `${s.name} slice, ${s.cases} cases`, value: s.accuracy, text: n.slices[i].accuracy })),
        },
      ]}
      max={1}
      label="Accuracy of the two slices"
    />,
    <ValueBars
      key="overall"
      groups={[
        {
          title: "Slices and the weighted overall accuracy",
          bars: [
            ...slices.map((s, i) => ({ label: `${s.name} slice, ${s.cases} cases`, value: s.accuracy, text: `${correct[i]} of ${s.cases} = ${n.slices[i].accuracy}` })),
            { label: "Overall", value: v.overall, text: `${correct[0] + correct[1]} of ${cases} = ${n.overall}`, mark: "overall" },
          ],
        },
      ]}
      max={1}
      label="Slice accuracies and the overall accuracy"
    />,
    <div key="suite">
      <ValueBars
        groups={[
          {
            title: `Failing cases kept as the regression suite: ${errTotal}`,
            bars: slices.map((s, i) => ({ label: `${s.name} slice errors`, value: errors[i], text: `${errors[i]} of ${s.cases} cases` })),
          },
        ]}
        max={errTotal}
        label="Failing cases by slice"
      />
      <p>
        The {slices[1].name} slice is {t.caseShare} of the cases and {t.errShare} of the errors ({errors[1]} / {errTotal} = {f.errShare}).
      </p>
    </div>,
  ];
}

/** See-it figure for 8.3.1: the worked test set through seven stages, with the accuracies, slices and failures drawn beneath the flow. */
export default function See831({ step = 0, values, animate = true }) {
  const at = Math.min(Math.max(step, 0), LAST);
  const list = panels(values);
  return (
    <div className="u831-see">
      <StageFlow stages={STAGES} packets={PACKETS} step={at} values={values} animate={animate} label={`Robustness check of the worked test set, ${WORD[STAGES.length]} stages`} />
      {/* One cell, tallest panel: controls stay put. */}
      <div className="u831-panels">
        {list.map((p, i) => (
          <div key={i} className="u831-panel" data-on={i === at ? "" : undefined} aria-hidden={i === at ? undefined : "true"}>
            {p}
          </div>
        ))}
      </div>
    </div>
  );
}
