// 8.2.1 Explainable NLP. Focus topic: all parts. Deletion-test numbers are plain arithmetic.
const T = String.raw;

export const subject = {
  id: "u8-2-1",
  title: "Explainable NLP",
  theory: [
    {
      label: "Why we ask for explanations",
      points: [
        "A sentiment model reads The film was not good and answers negative with 0.91; which words made it say so?",
        "Explanations help debug a model, spot shortcuts such as relying on a name, trust a decision and check fairness.",
        "They also meet rules that require a reason.",
        "Accuracy alone cannot show any of this.",
      ],
      figure: "The sentence with a prediction bubble negative 0.91; a magnifier hovers over each word, with a question mark above the whole sentence.",
    },
    {
      label: "Two routes: by design or after the fact",
      points: [
        "A model can be interpretable by design, such as a linear classifier whose word weights you read, or a short rule list.",
        "A black box, such as a transformer, is explained after the fact.",
        "Explanations are local if they cover one prediction and global if they describe the whole model.",
      ],
      figure: "Two lanes: a linear model with readable word weights, and a deep network with a separate explainer box beside it; a local zoom-in on one sentence versus a global overview.",
    },
    {
      label: "The families of methods",
      points: [
        "Attention visualisation shows where weight went.",
        "Feature attribution scores each input word: gradients, occlusion, LIME, SHAP.",
        "Probing tests what a hidden layer knows.",
        "Counterfactuals ask which small change flips the answer.",
        "Example-based methods show similar training cases; a model can also write a rationale in words.",
      ],
      pitfalls: [
        { lead: "Methods can disagree.", text: "Attention, gradients and SHAP often rank words differently. Say which method you used, and do not present one ranking as the truth." },
        { lead: "Tokens are not words.", text: "Models read sub-word tokens, so a score on a piece such as un may need to be combined before you talk about the word." },
      ],
      figure: "A fan of six boxes leaving the model, one per family; the first two, attention and attribution, are linked to the next two subjects.",
    },
    {
      label: "Plausible is not faithful",
      points: [
        "A plausible explanation looks reasonable to a person.",
        "A faithful explanation reflects what actually drove the prediction.",
        "They can disagree: a fluent rationale may hide a shortcut.",
        "An exam answer should say which one a method claims, and how it was checked.",
      ],
      pitfalls: [
        { lead: "Plausible does not mean faithful.", text: "A neat written rationale can come from a model that used a shortcut. Faithfulness needs a test such as deletion." },
      ],
      figure: "A two-by-two grid of plausible against faithful; the corner plausible but not faithful is flagged as the dangerous one.",
    },
    {
      label: "Is attention an explanation?",
      points: [
        "Jain and Wallace (2019) found that attention weights often disagree with gradient importance and that very different weights can give the same prediction.",
        "Wiegreffe and Pinter (2019) replied that the answer depends on what we mean by explanation.",
        "Practical view: attention is a clue to inspect, not proof of a reason.",
      ],
      pitfalls: [
        { lead: "A bright word is not always the cause.", text: "Attention shows where weight went. Deleting that word may change nothing, so test it before you say it caused the answer." },
      ],
      figure: "Two attention maps over the same sentence with different bright cells and an equals sign between their identical outputs.",
    },
    {
      label: "Test faithfulness with deletion",
      points: [
        "Remove the word an explanation calls most important and see whether the prediction falls.",
        "With P(negative) = 0.92 on the full text and 0.40 without the top word, comprehensiveness is 0.92 - 0.40 = 0.52.",
        "Keep only the top word and get 0.85: sufficiency is 0.92 - 0.85 = 0.07, small, so that word nearly suffices.",
      ],
      formula: T`\text{comprehensiveness}=p(x)-p(x\setminus r),\qquad \text{sufficiency}=p(x)-p(r)`,
      inWords: "a faithful rationale r should, when removed, hurt the prediction a lot, and when kept alone, hurt it very little.",
      figure: "Three bars for one sentence: full text 0.92, text without the top word 0.40, only the top word 0.85; two brackets label the drops 0.52 and 0.07.",
    },
    {
      label: "Explaining large language models",
      points: [
        "An LLM can write a step-by-step explanation of its answer, but that text is another generated output.",
        "It is not guaranteed to match the computation, so treat self-explanations as plausible stories.",
        "Attribution, deletion tests and probing remain the way to check a claim against the model's behaviour.",
      ],
      figure: "A prompt, an answer and a written rationale; a dotted arrow from the rationale to the hidden computation carries a question mark.",
    },
    {
      label: "What a good explanation answers",
      points: [
        "State the audience, whether it is local or global, the method, and how you checked it.",
        "Then report its limits.",
        "For heatmaps and attribution, the next two subjects give the working: reading an attention map, then computing leave-one-out and Shapley scores by hand.",
      ],
      pitfalls: [
        { lead: "Explaining a wrong answer explains the wrong answer.", text: "An attribution describes why the model said what it said, even if that was a mistake. It does not show the right answer." },
      ],
      figure: "A checklist card with four ticks: audience, scope, method, check; a final box lists the limits.",
    },
  ],
  exam: [
    {
      prompt: "A sentiment model gives P(negative) = 0.92 for the review. An explanation method names one word as most important. Removing that word gives P(negative) = 0.40; keeping only that word gives 0.85. (10 marks)",
      parts: [
        { ask: "Compute comprehensiveness and sufficiency.", marks: 4, answer: "Comprehensiveness = 0.92 - 0.40 = 0.52. Sufficiency = 0.92 - 0.85 = 0.07." },
        { ask: "Interpret the two numbers.", marks: 3, answer: "A large comprehensiveness (0.52) means that removing the word hurts the prediction a lot, so the word matters. A small sufficiency (0.07) means that the word alone almost gives the same prediction. Together they support the claim that the explanation is faithful." },
        { ask: "Distinguish a faithful explanation from a plausible one.", marks: 3, answer: "A plausible explanation looks reasonable to a human. A faithful one reflects what really drove the model's prediction. A deletion test like this one checks faithfulness; human approval alone checks only plausibility." },
      ],
    },
    {
      prompt: "Discuss whether attention weights are an explanation of a transformer's prediction. (10 marks)",
      parts: [
        { ask: "State what an attention map shows.", marks: 3, answer: "Each row shows how a query token distributed its weight over the key tokens; the weights are positive and sum to 1. A bright cell shows where weight went, which is a clue about what information flowed." },
        { ask: "Give evidence against treating attention as explanation.", marks: 4, answer: "Jain and Wallace (2019) found that attention weights often disagree with gradient-based importance, and that quite different weights can give the same output. Example: with value rows A = [1, 0], B = [0, 1] and D = [0.5, 0.5], weights 0.5 on A and 0.5 on B give the output [0.5, 0.5], and weight 1 on D gives the same output. Later layers and many heads also mix information." },
        { ask: "Say how you would test or replace it.", marks: 3, answer: "Use deletion or perturbation tests (comprehensiveness and sufficiency), gradient or Shapley attribution, and counterfactual inputs. Wiegreffe and Pinter (2019) argue that attention can be a useful, plausible explanation under some definitions, so use it as a clue and confirm it." },
      ],
    },
  ],
  trainer: {
    question: "Explain explainable NLP: why it is needed, the main families of methods, and whether attention is an explanation. A model gives P(negative) = 0.92; removing the top-ranked word gives 0.40 and keeping only that word gives 0.85. Compute comprehensiveness and sufficiency. (10 marks)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "Explainable NLP is the set of methods that tell a person why a language model produced an output. Explanations are local when they cover one prediction and global when they describe the model, and they come from interpretable-by-design models or from post-hoc methods applied to a black box.",
        earn: "1 mark for explaining a prediction in human terms. 1 mark for local versus global or by-design versus post-hoc.",
      },
      {
        name: "Formula",
        marks: 2,
        answer: "Comprehensiveness = p(x) - p(x without r). Sufficiency = p(x) - p(r alone), where r is the explanation's rationale and p is the predicted probability of the original class.",
        formula: T`\text{comprehensiveness}=p(x)-p(x\setminus r),\qquad \text{sufficiency}=p(x)-p(r)`,
        inWords: "removing a faithful rationale should lower the prediction a lot; keeping only it should lower it very little.",
        earn: "1 mark for comprehensiveness. 1 mark for sufficiency.",
      },
      {
        name: "Why, families and the attention question",
        marks: 3,
        answer: "Explanations help with debugging, shortcut detection, trust, fairness checks and regulation. Families: attention visualisation, feature attribution (gradient, occlusion, LIME, SHAP), probing, counterfactuals, example-based methods and written rationales. Attention is a clue and not proof: Jain and Wallace (2019) show that different weights can give the same output, while Wiegreffe and Pinter (2019) argue it depends on the definition. A plausible explanation can be unfaithful, so test with deletion.",
        earn: "1 mark for a reason. 1 mark for at least three families. 1 mark for the attention debate with plausible versus faithful.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer: "Comprehensiveness = 0.92 - 0.40 = 0.52, large, so the word matters. Sufficiency = 0.92 - 0.85 = 0.07, small, so the word alone nearly gives the prediction.",
        earn: "1 mark for each value with a one-line reading.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Use explanation methods as evidence to be tested, not as proof, and report which method and which test were used.",
        earn: "1 mark for a conclusion that stresses checking faithfulness.",
      },
    ],
    mistakes: [
      "Calling attention weights the explanation without any caveat.",
      "Mixing up comprehensiveness (remove the rationale) and sufficiency (keep only the rationale).",
      "Treating a human-looking rationale as proof of the real reason.",
      "Listing methods with no one-line description of what each does.",
      "Ignoring the local versus global distinction.",
      "Reporting a number without saying which probability was used.",
    ],
  },
  data: {
    sentence: { text: "The film was not good", prediction: "negative", probability: 0.91 },
    deletion: { full: 0.92, withoutTop: 0.4, onlyTop: 0.85 },
    attentionDemo: { values: { A: [1, 0], B: [0, 1], D: [0.5, 0.5] }, weightsOne: { A: 0.5, B: 0.5, D: 0 }, weightsTwo: { A: 0, B: 0, D: 1 } },
    families: ["attention visualisation", "feature attribution", "probing", "counterfactuals", "example-based", "written rationales"],
    computed: {
      "deletion.comprehensiveness": "full - withoutTop = 0.92 - 0.40 = 0.52",
      "deletion.sufficiency": "full - onlyTop = 0.92 - 0.85 = 0.07",
      "attention.outputOne": "0.5 * A + 0.5 * B = [0.5, 0.5]",
      "attention.outputTwo": "1 * D = [0.5, 0.5]",
    },
  },
};
