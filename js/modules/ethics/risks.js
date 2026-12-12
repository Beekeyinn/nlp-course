// Lab 4: scenario matching (lecturer's quiz, original scenarios) + four-risk reference table.
import { matchScore } from "../../core/ethics.js";
import { dfn, h, uid } from "../../ui/dom.js";
import { scrollRegion, selectField } from "../../ui/forms.js";
import { RISKS, SCENARIOS } from "./data.js";

// Slide wording: Key_risk.jpg (meaning), bias / hallucination / misinformation / data-leakage slides (how, impact), Ethical_usecase / Organization_approved_ / AI_SAFE_USe (control).
export const RISK_TABLE = [
  { risk: "Hallucination", meaning: "Incorrect information presented as fact.", how: "Invented information, unsupported claims, fabricated references.", impact: "Inaccurate decisions, communication or reporting if the output is not checked.", control: "Review all content before publication." },
  { risk: "Bias", meaning: "Unfair or skewed outputs.", how: "Imbalance in wording or examples; one-sided views; unfair patterns across ethnicity, gender or minority groups.", impact: "Fairness, clarity and quality of communication suffer.", control: "Do not use output that is inaccurate, misleading, fabricated or discriminatory." },
  { risk: "Misinformation", meaning: "False or misleading content.", how: "Phishing or scam messages, deepfake images, audio or video, fabricated quotes, articles or screenshots.", impact: "Misleads staff, raises security risk, undermines trust.", control: "Human review, judgement and care; clear attribution and records." },
  { risk: "Data leakage", meaning: "Exposure of sensitive information.", how: "Sensitive information shared with AI tools; prompts used for training; data exposed beyond its intended context.", impact: "Confidential, personal or institutional data exposed, with reputational, legal and compliance consequences.", control: "Never enter confidential, personal or proprietary information into public AI tools; use organisation-approved platforms." },
];

/** Matching exercise. Each row: scenario text, select, verdict + one-line why once answered. */
export function buildRisks(body, env) {
  const fig = env.visual(body, "risk-match", {
    title: "Match each scenario to its risk",
    caption: `The lecturer's quiz (${dfn("hallucination")}, ${dfn("unfair bias", "bias")}, ${dfn("misinformation")}, ${dfn("data leakage")}). Choose a risk for each scenario; the verdict appears as you choose.`,
  });
  const key = SCENARIOS.map((s) => s.risk);
  const chosen = SCENARIOS.map(() => null);
  const score = h("dd", { "data-output": "" }, `0 of ${SCENARIOS.length} matched`);
  const rows = SCENARIOS.map((s, i) => {
    const id = uid("sc");
    const sel = selectField(
      `Risk for scenario ${s.id}`,
      [["", "Choose a risk"], ...RISKS.map((r, k) => [String(k), r])],
      "",
      (v) => {
        chosen[i] = v === "" ? null : Number(v);
        verdict();
      },
    );
    sel.select.setAttribute("aria-describedby", `${id}-v`);
    const out = h("p", { class: "ck-result", id: `${id}-v`, role: "status", "data-output": "" }, "Not answered");
    function verdict() {
      if (chosen[i] === null) {
        out.className = "ck-result";
        out.textContent = "Not answered";
      } else if (chosen[i] === s.risk) {
        out.className = "ck-result is-ok";
        out.textContent = `Correct: ${RISKS[s.risk]}. ${s.why}`;
      } else {
        out.className = "ck-result is-bad";
        out.textContent = `Not yet: this is not ${RISKS[chosen[i]].toLowerCase()}. Think about what actually went wrong.`;
      }
      score.textContent = `${matchScore(chosen, key)} of ${SCENARIOS.length} matched`;
    }
    return h("li", { class: "sc-item" }, h("p", { class: "sc-text" }, h("strong", {}, `${s.id}. `), s.text), sel.el, out);
  });
  fig.append(h("ul", { class: "sc-list" }, ...rows), h("dl", { class: "st-values" }, h("div", { class: "kv is-hl" }, h("dt", {}, "score"), score)));

  const ref = h(
    "details",
    { class: "collapsible" },
    h("summary", {}, "The four risks at a glance (from the slides)"),
    h(
      "div",
      { class: "sec-body" },
      scrollRegion(
        "The four risks table",
        h(
          "table",
          { class: "tr-table risk-table" },
          h("caption", { class: "sr-only" }, "Four AI risks: meaning, how it appears, impact, control"),
          h("thead", {}, h("tr", {}, ...["Risk", "Meaning", "How it appears", "Impact", "Control"].map((t) => h("th", { scope: "col" }, t)))),
          h("tbody", {}, ...RISK_TABLE.map((r) => h("tr", {}, h("th", { scope: "row" }, r.risk), h("td", {}, r.meaning), h("td", {}, r.how), h("td", {}, r.impact), h("td", {}, r.control)))),
        ),
      ),
      h("p", { class: "cs-note" }, "Source: class_materials/Key_risk.jpg, bias.jpg, AI_Hallunication.jpg, misInformation.jpg, Data_leakage_risk.jpg, Ethical_usecase.jpg, AI_SAFE_USe.jpg, Organization_approved_.jpg (NTU-branded slides, not KU material)."),
    ),
  );
  fig.append(ref);
}
