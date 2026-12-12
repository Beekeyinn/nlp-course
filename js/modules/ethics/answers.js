// Model answers (10 marks: Definition 2, Formula 2, Why 3, Worked numeric 2, Conclusion 1). Numbers from js/core.
import { co2Kg, fairnessGaps, groupRates, trainingEnergyKwh } from "../../core/ethics.js";
import { fmt } from "../../ui/format.js";
import { TABLE_EXAM, weatModel } from "./data.js";
import { T, dfn } from "../../ui/dom.js";

/** Worked example for the issues essay: 16 GPUs, 400 W, 100 h, PUE 1.2, hydro-like 30 and coal-like 800 g/kWh. */
export const ENV_GIVEN = { gpus: 16, watts: 400, hours: 100, pue: 1.2, g1: 30, g2: 800 };

export function biasFairnessAnswer() {
  const { A, B } = TABLE_EXAM;
  const ra = groupRates(A);
  const rb = groupRates(B);
  const g = fairnessGaps(A, B);
  const m = weatModel();
  return {
    modelAnswer: [
      {
        part: "Definition",
        marks: 2,
        text: `${dfn("unfair bias", "Bias")} in a language model is a systematic, unfair skew in its outputs. It is inherited from the training data: if the text pairs engineer with he and nurse with she, the ${dfn("embedding", "embeddings")} and the generated text repeat the pattern. ${dfn("fairness")} asks that the model treats groups comparably under a stated criterion, such as equal selection rates or equal error rates.`,
        earn: "1 mark for bias as an unfair skew inherited from training data, with an example. 1 mark for fairness as comparable treatment of groups under a stated criterion.",
      },
      {
        part: "Formula",
        marks: 2,
        text: "Two common group metrics, with A and B the two groups and Ŷ the model's decision:",
        tex: T`\mathrm{DP}=P(\hat Y{=}1\mid A)-P(\hat Y{=}1\mid B),\qquad \mathrm{EO}=\mathrm{TPR}_A-\mathrm{TPR}_B=\dfrac{TP_A}{TP_A+FN_A}-\dfrac{TP_B}{TP_B+FN_B}`,
        inWords: "demographic parity compares how often each group gets the positive decision; equal opportunity compares how often truly positive people in each group are found. For embeddings, a WEAT score compares the cosine to two attribute sets.",
        earn: "1 mark for demographic parity (selection rate difference). 1 mark for a second metric (TPR gap, or a WEAT-style association score) with its formula.",
      },
      {
        part: "Why, and the limitation",
        marks: 3,
        text: `Bias enters through imbalanced or one-sided data, through labels written by people, and through use that feeds outputs back into new data. A metric turns the worry into a number, but each has a limitation. Demographic parity ignores the true labels, so with different ${dfn("base rate", "base rates")} it forces equal selection even when need differs. Equal opportunity needs trustworthy labels, and the labels may be biased too. No single metric is enough: when base rates differ, an imperfect classifier cannot equalise TPR, FPR and PPV together. Removing a gender direction from embeddings also hides bias rather than removing it, because words stay clustered by their old stereotype.`,
        earn: "1 mark for sources of bias. 1 mark for a stated limitation of the chosen metric with the reason. 1 mark for the trade-off between metrics or the limit of debiasing.",
      },
      {
        part: "Worked numeric",
        marks: 2,
        text: `Group A: TP ${A.tp}, FP ${A.fp}, FN ${A.fn}, TN ${A.tn}. Group B: TP ${B.tp}, FP ${B.fp}, FN ${B.fn}, TN ${B.tn}. Selection rates ${fmt(ra.selection, 4)} and ${fmt(rb.selection, 4)}, so DP = ${fmt(g.demographicParity, 4)}. TPR ${fmt(ra.tpr, 4)} and ${fmt(rb.tpr, 4)}, so EO = ${fmt(g.equalOpportunity, 4)}. PPV is ${fmt(ra.ppv, 4)} and ${fmt(rb.ppv, 4)} (gap ${fmt(g.predictiveParity, 4)}): predictive parity holds while the other two fail. In the embedding toy, the effect size falls from ${fmt(m.before.effect, 4)} to not defined after projection, yet neighbour purity stays ${fmt(m.purityAfter, 4)}.`,
        earn: "1 mark for DP. 1 mark for the TPR gap, with a comment on what the numbers mean.",
      },
      {
        part: "Conclusion",
        marks: 1,
        text: "Bias is inherited from data and shows up differently under different metrics. Pick the metric that matches the harm, report it by group, keep a human in the loop, and be open about what the metric cannot see.",
        earn: "1 mark for a one-line conclusion that names choice of metric and human oversight.",
      },
    ],
    mistakes: [
      "Defining bias only as statistical bias (the b in y = wx + b). Here it means unfair skew across groups.",
      "Giving a metric name without its formula or its limitation.",
      "Claiming one metric proves a model is fair. The impossibility result says some criteria conflict.",
      "Treating debiasing as a cure: projecting out one direction leaves neighbourhood bias.",
      "Forgetting that labels and base rates can themselves reflect past discrimination.",
      "Leaving out who is accountable: the people who deploy and publish the output.",
    ],
  };
}

export function issuesAnswer() {
  const e = ENV_GIVEN;
  const kwh = trainingEnergyKwh(e);
  return {
    modelAnswer: [
      {
        part: "Definition",
        marks: 2,
        text: `Ethical issues are the ways an NLP or ${dfn("generative AI")} system can harm people or institutions. The course names four risks: ${dfn("hallucination")} (incorrect information presented as fact), ${dfn("unfair bias", "bias")} (unfair or skewed outputs), ${dfn("misinformation")} (false or misleading content) and ${dfn("data leakage")} (exposure of sensitive information). Training also has an environmental cost, and the people who publish AI output stay accountable for it.`,
        earn: "1 mark for naming at least three risks with their meaning. 1 mark for accountability of the user, or the environmental cost.",
      },
      {
        part: "Formula",
        marks: 2,
        text: "The cost of training can be estimated from the hardware and the grid:",
        tex: T`E=\text{GPUs}\times P\times t\times\text{PUE}\ \ (\text{kWh}),\qquad \mathrm{CO_2e}=E\times I_{\text{grid}},\qquad \text{FLOPs}\approx 6ND`,
        inWords: "energy is the number of GPUs times each one's power times hours times the overhead factor PUE; emissions are that energy times the grams of CO₂e each kWh carries on the local grid; compute is about 6 times parameters times training tokens.",
        earn: "1 mark for the energy formula. 1 mark for carbon intensity (or 6ND) stated with its meaning.",
      },
      {
        part: "Why, and the controls",
        marks: 3,
        text: `Hallucinations happen because a model predicts language patterns, not truth, and fills gaps with plausible text: review output and ground it in sources. Bias comes from patterns in the data: audit outputs by group and keep human review. Misinformation is convincing content at scale, such as scam messages and deepfakes: verify through a second channel. ${dfn("data leakage", "Leakage")} happens because public AI tools may store, learn from or expose prompts: never enter confidential or personal data, and use organisation-approved platforms under the data governance policy. The principles are transparency and accountability, accuracy and integrity, avoiding misuse or plagiarism, and respecting privacy.`,
        earn: "1 mark for the cause of each risk. 1 mark for a control for each. 1 mark for the responsible-use principles or governance (accountability, privacy, approved tools).",
      },
      {
        part: "Worked numeric",
        marks: 2,
        text: `${e.gpus} GPUs at ${e.watts} W for ${e.hours} h with PUE ${e.pue}: E = ${fmt(kwh, 2)} kWh. On a hydro-heavy grid (about ${e.g1} g/kWh, illustrative) that is ${fmt(co2Kg(kwh, e.g1), 2)} kg CO₂e; on a coal-heavy grid (about ${e.g2} g/kWh, illustrative) it is ${fmt(co2Kg(kwh, e.g2), 2)} kg.`,
        earn: "1 mark for the energy. 1 mark for the emissions on the two grids.",
      },
      {
        part: "Conclusion",
        marks: 1,
        text: "Generative AI is fast and fluent but not risk-free. Responsible use needs human review, clear governance, approved tools and attention to the energy a model uses.",
        earn: "1 mark for a one-line conclusion that links benefits to oversight.",
      },
    ],
    mistakes: [
      "Listing risks with no cause: say why hallucination or leakage happens, not only its name.",
      "Saying public AI tools are private. They may store prompts and use them for training.",
      "Giving controls that depend only on the tool. The user stays accountable for what they publish.",
      "Quoting a carbon number without its assumptions: grid intensity, PUE and scope.",
      "Ignoring the environmental cost of training and the difference between grids.",
      "Writing a bullet list with no definition, formula or conclusion.",
    ],
  };
}
