// Python bridge (NumPy first, PyTorch variant) and research depth (sampling, bias of self-marking, toy-scale caveats).
import { h } from "../../ui/dom.js";
import { bridges } from "./content.js";

const short = (v) => JSON.stringify(v, (_, x) => (typeof x === "number" ? +x.toFixed(6) : x));

export function buildPython(body, env) {
  const { collapsible } = env.ctx.sections;
  body.append(h("p", {}, "The snippet repeats the seeded draw of six modules from the same weights and prints one JSON line. The line below it is what this page computes; they match."));
  bridges.forEach((b) => {
    body.append(h("h3", {}, b.title), h("pre", { tabindex: "0" }, h("code", {}, b.numpy)));
    collapsible(body, "PyTorch version").append(h("pre", { tabindex: "0" }, h("code", {}, b.torch)));
    body.append(h("p", { class: "bridge-out" }, "This page: ", h("code", { "data-output": "" }, short(b.expect()))));
  });
}

export function buildResearch(body, env) {
  const { collapsible } = env.ctx.sections;
  collapsible(body, "Sampling without replacement and fairness").append(
    h("p", { html: "A weighted draw without replacement is a small version of what survey statisticians call probability-proportional-to-size sampling. Removing each pick changes the later chances, so the chance of a module appearing on a paper is not simply its weight times six. Over many papers the long-run share follows the weights, but the match is loose because later draws are renormalised." }),
    h("p", { html: "The draw weight uses weight × minimum problem count so that modules with a deep problem bank are not starved. A cleaner design would learn the weights from past papers; this site has one past paper, so it uses the syllabus hours." }),
  );
  collapsible(body, "Why self-marking is biased, and what to do about it").append(
    h("p", { html: "Students tend to over-credit their own answers, mostly by counting points they meant rather than wrote. A rubric with one point per box reduces this, and marking a day later reduces it more. Treat the weak-topic list as a prompt to look, not a measurement." }),
  );
  collapsible(body, "Toy-scale caveats").append(
    h(
      "ul",
      { class: "plain" },
      ...[
        "Questions come from this site's own problem bank, so a topic that has few problems is under-represented even if the real exam is likely to ask it.",
        "Numbers are marked by position within ±0.001. The real examiner reads working and may give partial credit this checker cannot see.",
        "Written answers are marked by you against one model answer. Several correct answers can exist; the scheme lists the points, not the only wording.",
        "The syllabus weights come from unit hours, with a boost for topics the sample paper asked. They are an estimate, not a statement of what the real paper will contain.",
      ].map((t) => h("li", {}, t)),
    ),
  );
}
