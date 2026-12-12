// Python bridge (NumPy first, PyTorch variant) and research depth (truncated BPTT, sequential cost, toy-scale caveats).
import { cumProd, stepsToFall } from "../../core/lstm.js";
import { h, dfn, store } from "../../ui/dom.js";
import { renderValues } from "../../ui/stepper.js";
import { controls, rangeField } from "../../ui/forms.js";
import { fallText, fmtSci } from "./util.js";
import { bridges } from "./content.js";

const short = (v) => JSON.stringify(v, (_, x) => (typeof x === "number" ? +x.toFixed(6) : x));

export function buildPython(body, env) {
  const { collapsible } = env.ctx.sections;
  body.append(h("p", {}, "Each NumPy snippet prints one JSON line. The line below it is what this page computes from the same inputs; they match. The last three snippets rebuild the course notebook exercises with its own random seed."));
  bridges.forEach((b) => {
    body.append(h("h3", {}, b.title), h("pre", { tabindex: "0" }, h("code", {}, b.numpy)));
    const t = collapsible(body, "PyTorch version");
    t.append(h("pre", { tabindex: "0" }, h("code", {}, b.torch)));
    body.append(h("p", { class: "bridge-out" }, "This page: ", h("code", { "data-output": "" }, short(b.expect()))));
  });
}

export function buildResearch(body, env) {
  const { collapsible } = env.ctx.sections;
  const st = store({ f: 0.9, k: 20 });
  const fig = env.visual(body, "truncated-bptt", {
    title: "Truncated BPTT: how long a window is enough?",
    caption: `Training on a very long sequence cuts it into windows of k steps and sends the ${dfn("gradient")} back at most k steps. The gradient factor over a window is the product of the forget gates. Toy scale: one forget value, the same at every step.`,
  });
  const fF = rangeField("Forget gate f at every step", { min: 0.5, max: 1, step: 0.01, value: 0.9, show: (v) => v.toFixed(2) }, (f) => st.set({ f }));
  const kF = rangeField("Window length k", { min: 2, max: 100, step: 1, value: 20, show: String }, (k) => st.set({ k }));
  const dl = h("dl", { class: "st-values" });
  fig.append(controls(fF.el, kF.el), dl);
  function render({ f, k }) {
    const reach = stepsToFall(f);
    renderValues(
      dl,
      { "gradient factor across one window, f^k": fmtSci(cumProd(Array(k).fill(f)).at(-1)), "steps until the factor is below 1%": fallText(reach), "window reaches that far": k >= Math.ceil(reach) ? "yes" : "no" },
      ["gradient factor across one window, f^k"],
    );
  }
  st.on(render);
  render(st.get());

  const a = collapsible(body, "Sequential steps and why transformers took over");
  a.append(
    h("p", { html: "An LSTM needs h<sub>t-1</sub> before it can compute step t, so a sequence of n words takes n steps one after another, however many processors you have. Attention scores every pair of words at once, which fits GPUs well, at a cost of n × n scores. This is the main reason attention replaced recurrence at scale. Not covered in slides." }),
  );
  const b = collapsible(body, "Gradient clipping and exploding gradients");
  b.append(
    h("p", { html: "The forget gate stops the cell-state gradient from vanishing, but products of weights can still explode. The usual remedy is to rescale the whole gradient whenever its length exceeds a limit c, so the direction is kept and the step size is capped. Not covered in slides." }),
  );
  const c = collapsible(body, "Toy-scale caveats");
  c.append(
    h("ul", { class: "plain" }, ...[
      "The lab and exercises use one hidden unit and fixed weights. Real LSTMs have hundreds of units per layer and learn every matrix.",
      "A forget gate near 1 is learned, not given. The plots assume one constant value for every step.",
      "The product form of the gradient follows only the direct path along the cell state; the full derivative has smaller extra terms through the gates.",
      "The GRU comparison uses one of several published forms; the gate roles are swapped in some libraries.",
    ].map((t) => h("li", {}, t))),
  );
}
