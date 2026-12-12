// Lab 7: prompting is conditioning. Toy next-token distribution that shifts as examples are added. Math: js/core/lm.js. No weight changes.
import { PROMPT_CLASSES, DEMO_REVIEWS, buildPrompt, promptLogits } from "../../core/lm.js";
import { dfn, h, store } from "../../ui/dom.js";
import { fmt } from "../../ui/format.js";
import { checkField, controls, rangeField, selectField, textField } from "../../ui/forms.js";
import { renderValues } from "../../ui/stepper.js";

const MAXD = 4;

export function buildPromptLab(body, env) {
  const { ctx } = env;
  const st = store({ query: "The battery died after one hour.", shots: 2, demos: [0, 1, 0, 2], cot: false });
  const fig = env.visual(body, "prompting", {
    title: "Prompting is conditioning (toy)",
    caption: `A prompt changes the model's next-word probabilities without changing any weight. Add examples (${dfn("few-shot prompting")}) or ask for steps (${dfn("chain-of-thought")}) and watch the bars move. ${dfn("in-context learning")} is this effect. This is a hand-made toy distribution, not a real model.`,
  });
  const query = textField("Review to classify", st.get().query, (v) => st.set({ query: v }), { wide: true, maxLength: 200 });
  const shots = rangeField("Examples shown (0 = zero-shot)", { min: 0, max: MAXD, step: 1, value: 2 }, (v) => st.set({ shots: v }));
  const cot = checkField("Ask for step-by-step reasoning", false, (v) => st.set({ cot: v }));
  const labels = PROMPT_CLASSES.slice(0, 3).map((c, i) => [i, c]);
  const demoSel = Array.from({ length: MAXD }, (_, i) =>
    selectField(`Example ${i + 1} label: “${DEMO_REVIEWS[i]}”`, labels, st.get().demos[i], (v) => st.set({ demos: st.get().demos.map((x, j) => (j === i ? Number(v) : x)) })),
  );
  const barEl = h("div", { class: "plot-slot" });
  const tbl = h("table", { class: "mt" });
  const promptPre = h("pre", { class: "prompt", tabindex: "0", "data-output": "" });
  const dl = h("dl", { class: "st-values" });
  fig.append(
    controls(query.el, shots.el, cot.el),
    controls(...demoSel.map((d) => d.el)),
    h("div", { class: "lab-grid" }, h("div", {}, h("p", { class: "mini-h" }, "Next-token probability by answer type"), barEl), h("div", {}, h("p", { class: "mini-h" }, "The prompt that is sent"), promptPre)),
    h("div", { class: "grid-wrap" }, tbl),
    dl,
  );
  const bar = ctx.plots.barChart(barEl, [0, 0, 0, 0], { labels: PROMPT_CLASSES, colorVar: "--ink", domain: [0, 1], title: "Next-token probability" });

  function render(s) {
    const demos = s.demos.slice(0, s.shots);
    const r = promptLogits(s.query, { demos, cot: s.cot });
    const base = promptLogits(s.query, { demos: [], cot: false });
    demoSel.forEach((d, i) => {
      d.el.hidden = i >= s.shots;
      d.sync(s.demos[i]);
    });
    bar.update(r.probs);
    promptPre.textContent = buildPrompt(s.query, { demos, cot: s.cot });
    tbl.replaceChildren(
      h("thead", {}, h("tr", {}, ...["Answer type", "Prior", "Cue words", "Format learned", "Example labels", "Logit", "Probability"].map((x) => h("th", { scope: "col" }, x)))),
      h(
        "tbody",
        {},
        ...PROMPT_CLASSES.map((c, i) =>
          h("tr", {}, h("th", { scope: "row" }, c), ...[r.prior[i], r.cue[i], r.format[i], r.demo[i], r.logits[i], r.probs[i]].map((v) => h("td", { "data-output": "" }, fmt(v, 3)))),
        ),
      ),
    );
    const f = r.counts.found;
    const found = [["positive", f.pos], ["negative", f.neg], ["neutral", f.neu]].filter(([, w]) => w.length).map(([n, w]) => `${n}: ${w.join(", ")}`);
    const best = PROMPT_CLASSES[r.probs.indexOf(Math.max(...r.probs))];
    renderValues(
      dl,
      {
        "review words": r.counts.tokens.join(" "),
        "cue words found": found.join("; ") || "none",
        "examples shown": String(demos.length),
        "format learned s/(s+1)": r.fmt,
        "probabilities now": r.probs,
        "probabilities with no examples, no steps": base.probs,
        "most likely answer": best,
        "reasoning scaffold (toy)": s.cot ? `Cue words → ${found.join("; ") || "none"}. So the label follows the cue words.` : "off",
      },
      ["probabilities now", "most likely answer"],
    );
  }
  env.track(st.on(render));
  render(st.get());
}
