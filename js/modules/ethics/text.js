// Prose sections: idea, core theory (formulas, limits table, governance, trends, derivations, notes), pitfalls.
import { co2Kg, fairnessGaps, impliedFpr, sampleStd, trainingEnergyKwh } from "../../core/ethics.js";
import { fmt } from "../../ui/format.js";
import { T, dfn, h } from "../../ui/dom.js";
import { ENERGY_DEFAULT, TABLE_EXAM, TABLE_PRESETS, weatModel } from "./data.js";
import { scrollRegion } from "../../ui/forms.js";

const bias = dfn("unfair bias", "bias");

export function buildIdea(body, env) {
  const { intuition, prose } = env.ctx.sections;
  intuition(
    body,
    `A word ${dfn("embedding")} is a map where each word has a place. If the training text keeps putting engineer next to he, the map learns that. A classifier can also treat two groups differently even when it is accurate overall. We measure such gaps with numbers, see that fixing one can break another, and add up the energy these models burn. Public AI tools are not private, and you are ${dfn("accountability", "accountable")} for what you publish.`,
  );
  prose(body, "Start with the lab: edit a number and every score, gap and CO₂e estimate follows.");
}

const LIMITS = [
  ["Demographic parity", "Do both groups get the positive decision equally often?", "Ignores the true labels. With different base rates it forces equal selection even when real need differs, which can cost accuracy."],
  ["Equal opportunity (TPR gap)", "Among people who truly are positive, are both groups found equally often?", "Needs trustworthy labels, which may be biased themselves. Says nothing about false positives."],
  ["Equalised odds", "Are both the TPR and the FPR equal?", "Stricter. With different base rates it conflicts with predictive parity unless the classifier is perfect."],
  ["Predictive parity (PPV)", "Is a positive decision right equally often in both groups?", "Can hold while error rates differ widely, as in the exam example."],
  ["Disparate impact (four-fifths rule)", "Is the lower selection rate at least 0.8 of the higher?", "A rule of thumb. Ignores accuracy and the true labels."],
  ["Association score (WEAT)", "Is a word closer to one attribute set than to another?", "Tests only the chosen words and one direction. Removing that direction hides bias but leaves neighbourhoods intact."],
];

export function buildTheory(body, env) {
  const { prose, source, collapsible } = env.ctx.sections;
  const { formula } = env.ctx.katex;

  prose(body, `Models learn patterns from text, so they inherit its stereotypes. A WEAT-style test measures this. The ${dfn("association score")} s(w, A, B) is how much closer a word sits to attribute set A than to set B, by ${dfn("cosine similarity")}.`);
  formula(
    body,
    T`s(w,A,B)=\dfrac1{|A|}\sum_{a\in A}\cos(\emb{w},a)-\dfrac1{|B|}\sum_{b\in B}\cos(\emb{w},b),\qquad d=\dfrac{\overline{s}_X-\overline{s}_Y}{\operatorname{std}_{w\in X\cup Y}\,s(w,A,B)}`,
    "average the cosines to set A, subtract the average to set B; the effect size d is the gap between the two occupation groups divided by the spread of all their scores.",
  );

  prose(body, `${dfn("debiasing", "Debiasing")} by projection subtracts the part of each word along the ${dfn("gender direction")}. The direct score falls, but words keep their old ${dfn("neighbourhood", "neighbours")}, so the ${bias} resurfaces in clusters and in later tasks.`);
  formula(
    body,
    T`\hat g=\dfrac{\overline{A}-\overline{B}}{\lVert\overline{A}-\overline{B}\rVert},\qquad \emb{w}'=\emb{w}-(\emb{w}\cdot\hat g)\,\hat g`,
    "point an arrow from the average female word to the average male word, then remove from each word its shadow along that arrow.",
  );

  prose(body, `${dfn("fairness metric", "Fairness metrics")} compare two groups on a ${dfn("confusion table")}. Each answers a different question, and each has a limitation (table below).`);
  formula(
    body,
    T`\mathrm{DP}=P(\hat Y{=}1\mid A)-P(\hat Y{=}1\mid B),\quad \mathrm{EO}=\mathrm{TPR}_A-\mathrm{TPR}_B,\quad \mathrm{TPR}=\dfrac{TP}{TP+FN},\ \mathrm{FPR}=\dfrac{FP}{FP+TN},\ \mathrm{PPV}=\dfrac{TP}{TP+FP}`,
    "demographic parity compares how often each group gets a yes; equal opportunity compares the true positive rates; equalised odds needs equal TPR and FPR; predictive parity needs equal PPV.",
  );
  body.append(
    scrollRegion(
      "Fairness measures and their limitations",
      h(
        "table",
        { class: "tr-table limits-table" },
        h("caption", { class: "sr-only" }, "Each fairness measure, the question it asks and its limitation"),
        h("thead", {}, h("tr", {}, ...["Measure", "It asks", "Limitation"].map((t) => h("th", { scope: "col" }, t)))),
        h("tbody", {}, ...LIMITS.map(([m, q, l]) => h("tr", {}, h("th", { scope: "row" }, m), h("td", {}, q), h("td", {}, l)))),
      ),
    ),
  );

  prose(body, `When ${dfn("base rate", "base rates")} differ, an imperfect classifier cannot equalise error rates and predictive value together. It follows from one identity, where p is the base rate.`);
  formula(
    body,
    T`\mathrm{FPR}=\dfrac{p}{1-p}\cdot\dfrac{1-\mathrm{PPV}}{\mathrm{PPV}}\cdot\mathrm{TPR}`,
    "if two groups share TPR and PPV but have different p, their FPR must differ, so equalised odds and predictive parity cannot both hold.",
  );

  prose(body, `The lecturer names four risks: ${dfn("hallucination")}, ${bias}, ${dfn("misinformation")} and ${dfn("data leakage")}. Public AI tools are not private, so never enter confidential data. You stay accountable for anything you publish.`);
  body.append(
    h("ul", { class: "plain facts-list" }, ...[
      "Public AI tools are not private: inputs are stored, may be exposed to third parties and may be kept for training.",
      "Share university data only as the data governance policy allows. If unsure, do not enter it.",
      "Use organisation-approved enterprise AI platforms for sensitive work.",
      "Keep AI agent instructions specific, and review the data and systems an agent can reach.",
      "Assess third-party vendors carefully: a partner can become the weakest link.",
      "Four principles: transparency and accountability; accuracy and integrity; avoiding misuse or plagiarism; respecting privacy and confidentiality.",
    ].map((t) => h("li", {}, t))),
  );

  prose(body, `Training cost grows with compute. ${dfn("energy", "Energy")} is GPUs × power × hours × ${dfn("PUE")}; emissions are energy × ${dfn("carbon intensity", "grid intensity")}, so one job emits far less on a hydro grid than on a coal one.`);
  formula(
    body,
    T`\text{FLOPs}\approx 6ND,\qquad E=\text{GPUs}\times P\times t\times\text{PUE},\qquad \mathrm{CO_2e}=E\times I_{\text{grid}}`,
    "compute is about 6 times parameters N times training tokens D; energy is GPU count times power times hours times the overhead factor; emissions are that energy times the grams of CO₂e per kWh on the grid.",
  );

  body.append(
    h("h3", {}, "Emerging trends"),
    h("ul", { class: "plain trends-list" }, ...[
      [`${dfn("multimodal")} LLMs`, "One model reads and writes text, images and audio (for example Gemini). Ethical angle: deepfakes, bias in image data, larger data and energy cost."],
      [dfn("agentic ai", "Agentic AI"), `Works towards a goal with little supervision: goal setting, plan and reason, use tools and systems, execute steps, review and adapt. Ethical angle: actions have side effects, so use specific instructions, limited access, ${dfn("guardrail", "guardrails")} and a ${dfn("human in the loop", "human approval step")}.`],
      ["AI assistants", "Chat or voice front-ends that combine an LLM with retrieval, tools and memory. Ethical angle: leakage through prompts, hallucination, over-trust; use grounding, citations and approved platforms."],
    ].map(([t, d]) => h("li", { html: `<strong>${t}.</strong> ${d}` }))),
  );

  source(
    body,
    "class_materials/Key_risk.jpg, bias.jpg, AI_Hallunication.jpg, misInformation.jpg, Data_leakage_risk.jpg, protecting_Data.jpg, Ethical_usecase.jpg, AI_SAFE_USe.jpg, Organization_approved_.jpg (NTU-branded risk and responsible-use slides, not KU material); class_materials/question_answer.jpg (matching quiz); class_materials/2_Statistical NLP Fundamentals.pdf p.14-17 and Limitation_of_distributional_semantics.pdf (bias as a limit of embeddings); class_materials/agentic_AI.jpg and Agentic_AI_Lecture_Presentation.pptx slides 13-14 (agentic AI, guardrails); class_materials/Transformer_GPT_Gemini_Lecture_Presentation.pptx slides 6-14 (Gemini, multimodal). Not covered in slides: WEAT scores, projection debiasing, fairness metrics, the impossibility identity, 6ND and the energy estimate (standard forms: Caliskan et al. 2017; Bolukbasi et al. 2016; Hardt et al. 2016; Kleinberg et al. 2016; Chouldechova 2017; Kaplan et al. 2020).",
  );

  const dv = collapsible(body, "Show derivation: the impossibility identity and 6ND");
  formula(
    dv,
    T`\mathrm{PPV}=\dfrac{TP}{TP+FP}=\dfrac{p\,\mathrm{TPR}}{p\,\mathrm{TPR}+(1-p)\,\mathrm{FPR}}\ \Rightarrow\ \mathrm{FPR}=\dfrac{p}{1-p}\cdot\dfrac{1-\mathrm{PPV}}{\mathrm{PPV}}\cdot\mathrm{TPR}`,
    "per person, a share p is positive and TPR of them are found (true positives); a share 1 − p is negative and FPR of them are wrongly flagged (false positives). Solve the precision equation for FPR.",
  );
  formula(
    dv,
    T`\text{FLOPs}\approx\underbrace{2ND}_{\text{forward}}+\underbrace{4ND}_{\text{backward}}=6ND`,
    "each parameter takes one multiply and one add per token going forward (2), and about twice that going backward (4), because the backward pass computes gradients for both the inputs and the weights.",
  );

  const vn = collapsible(body, "Variant notes: other conventions");
  vn.append(
    h("p", { html: "<strong>Variant note A.</strong> This module reports demographic parity as a difference of selection rates (A minus B). Some sources report the ratio (disparate impact) instead. A difference of 0 and a ratio of 1 mean the same thing." }),
    h("p", { html: "<strong>Variant note B.</strong> Equal opportunity (Hardt et al. 2016) means equal true positive rate. Some books use the name for equal false negative rate, which is the same condition (FNR = 1 − TPR)." }),
    h("p", { html: "<strong>Variant note C.</strong> The WEAT effect size here uses the sample standard deviation (divide by n − 1), as in the original code. A population standard deviation gives a slightly larger d." }),
    h("p", { html: "<strong>Variant note D.</strong> The risk and responsible-use slides are branded for another university (NTU) and cite its data governance policy. Read it as your own university's policy." }),
  );
}

export function buildPitfalls(body) {
  const m = weatModel();
  const g = fairnessGaps(TABLE_EXAM.A, TABLE_EXAM.B);
  const swapped = fairnessGaps(TABLE_EXAM.B, TABLE_EXAM.A);
  const perfect = TABLE_PRESETS.find((p) => p.id === "perfect").tables;
  const gp = fairnessGaps(perfect.A, perfect.B);
  const kwh = trainingEnergyKwh(ENERGY_DEFAULT);
  const P = { a: 0.3, b: 0.6, tpr: 0.8, ppv: 0.8 }; // givens of the impossibility example
  const items = [
    `<strong>Small score, same clusters.</strong> After projection the toy's test statistic S falls from ${fmt(m.before.stat, 3)} to ${fmt(m.after.stat, 3)}, yet neighbour purity is still ${fmt(m.purityAfter, 2)} (before: ${fmt(m.purityBefore, 2)}). Effect size d is a ratio, so it can stay large (${Number.isNaN(m.after.effect) ? "not defined" : fmt(m.after.effect, 2)}) while the raw scores shrink: read S and the neighbours too.`,
    `<strong>Effect size with no spread.</strong> If every score is equal the standard deviation is ${fmt(sampleStd([0, 0, 0, 0]), 4)} and d is not defined. Report the score gap as well.`,
    `<strong>Equal precision is not equal errors.</strong> In the exam table the predictive parity difference is ${fmt(g.predictiveParity, 4)}, yet the equal opportunity gap is ${fmt(g.equalOpportunity, 4)} and the FPR gap ${fmt(g.fprGap, 4)}.`,
    `<strong>A perfect classifier can fail demographic parity.</strong> With no errors at all, the gap is still ${fmt(gp.demographicParity, 4)} when base rates differ, because the groups genuinely differ.`,
    `<strong>Sign and order.</strong> Gaps are A minus B. Swap the groups and ${fmt(g.demographicParity, 4)} becomes ${fmt(swapped.demographicParity, 4)}. Say which group is first.`,
    `<strong>Forced error rates.</strong> With equal TPR ${fmt(P.tpr, 2)} and PPV ${fmt(P.ppv, 2)}, base rates ${fmt(P.a, 2)} and ${fmt(P.b, 2)} force FPRs of ${fmt(impliedFpr(P.a, P.tpr, P.ppv), 4)} and ${fmt(impliedFpr(P.b, P.tpr, P.ppv), 4)}. Choosing a fairness criterion is a decision about which error to accept.`,
    `<strong>The grid matters more than the cluster.</strong> The same ${fmt(kwh, 1)} kWh gives ${fmt(co2Kg(kwh, 30), 1)} kg on a hydro-heavy grid and ${fmt(co2Kg(kwh, 800), 1)} kg on a coal-heavy one (illustrative). Always state the intensity and PUE.`,
    "<strong>6ND is training only.</strong> It leaves out inference, failed runs and attention cost at long contexts.",
    "<strong>Public does not mean private.</strong> Deleting a chat later does not undo what the tool already stored or used. If unsure, do not enter it.",
    "<strong>Fluent is not true.</strong> A hallucination reads smoothly. Check citations and numbers against the source before you publish.",
  ];
  body.append(h("ul", { class: "plain" }, ...items.map((html) => h("li", { html }))));
}
