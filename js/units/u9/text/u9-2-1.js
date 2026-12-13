// 9.2.1 AI safety and hallucination risks. Focus topic. Numbers are plain arithmetic (no js/core function for faithfulness ratios).
const T = String.raw;

export const subject = {
  id: "u9-2-1",
  title: "AI safety and hallucination risks",
  theory: [
    {
      label: "What a hallucination is",
      points: [
        "A hallucination is generated text that sounds fluent but is not supported by facts or by the source it should rely on.",
        "Forms: invented information, unsupported claims, fabricated references.",
        "The model predicts language patterns, not truth, and fills gaps in its training data with plausible text.",
      ],
      figure: "A question and a confident answer with a fabricated citation; a stamp beside it reads fluent, not verified.",
      pitfalls: [
        { lead: "Fluent is not true.", text: "A confident, well-formed answer says nothing about correctness. Check it against a source." },
        { lead: "Do not trust a citation by its look.", text: "Models invent plausible references. Open the source and check that it exists and says that." },
      ],
    },
    {
      label: "Two types",
      points: [
        "An intrinsic hallucination contradicts its source, as when a summary says 1985 and the article says 1958.",
        "An extrinsic hallucination adds content the source neither supports nor contradicts: a quote the article never contained.",
        "Factuality asks if the text matches the world; faithfulness asks if it matches the given source.",
      ],
      figure: "A source passage and two summary lines, one contradicting a highlighted fact in red, one adding an unsupported sentence in orange.",
      pitfalls: [
        { lead: "Terms differ.", tag: "Note", text: "Some authors call the extrinsic type fabrication or confabulation and use hallucination only for text that contradicts the world. Here the word covers unsupported content of all kinds." },
      ],
    },
    {
      label: "Why it happens",
      points: [
        "Training predicts the next word, not whether it is true.",
        "Gaps in data or outdated facts leave nothing to ground an answer.",
        "Decoding by sampling can pick a plausible but wrong word.",
        "Prompts that ask for an answer discourage saying I do not know.",
        "These causes combine, so no single fix removes the problem.",
      ],
      figure: "Four cause icons around a model: next-word objective, data gaps, sampling, forced answers, each with an arrow to a wrong output.",
    },
    {
      label: "Measure claim by claim",
      points: [
        "Split an answer into atomic claims and check each against the source.",
        "If a summary has 5 claims and 4 are supported, faithfulness is 4/5 = 0.8 and the hallucination rate is 0.2.",
        "Judge claims, not the whole text, since one false claim hides inside many true ones.",
      ],
      formula: T`\text{faithfulness}=\dfrac{\#\text{supported claims}}{\#\text{claims}},\qquad \text{hallucination rate}=1-\text{faithfulness}`,
      inWords: "the share of the answer's statements that the source supports; the rest are unsupported.",
      figure: "An answer split into five claim chips, four ticked in green and one crossed in red, with 4/5 = 0.8 beneath.",
      pitfalls: [
        { lead: "Check claims, not the whole.", text: "A summary of 5 claims with 4 correct is 0.8 faithful, not accurate. Count the unsupported claim." },
      ],
    },
    {
      label: "A ladder of mitigations",
      points: [
        "Mitigations: better data and instructions; a prompt that says answer only from the supplied context; grounding with retrieval; lower temperature; abstaining when unsure.",
        "Self-consistency: 5 samples that agree 4 times give agreement 0.8.",
        "Human review before use is the last rung.",
        "Each rung lowers the rate; none guarantees truth.",
      ],
      figure: "A ladder with six rungs from data to human review, each rung labelled with the failure it reduces.",
      pitfalls: [
        { lead: "Agreement is not truth.", text: "Five samples that agree can all repeat the same error. Self-consistency catches random mistakes, not systematic ones." },
      ],
    },
    {
      label: "Grounding with retrieval (RAG)",
      points: [
        "Retrieve passages for the question, put them in the prompt, and instruct the model to answer only from them and cite the passage.",
        "The answer can then be traced and checked.",
        "A grounding check compares each claim with the retrieved text.",
        "The system abstains when the context lacks the answer.",
      ],
      figure: "A flow from question through a retriever, an augmented prompt and a generator to an answer with citations, plus a grounding check and an abstain branch.",
    },
    {
      label: "RAG is not a guarantee",
      points: [
        "Grounded generation reduces one failure mode but cannot guarantee truth if retrieval returns poor or incorrect sources.",
        "Retrieval finds a correct passage 0.90 of the time, and the model then stays faithful 0.95 of the time.",
        "The chain is right about 0.9 × 0.95 = 0.855 of the time, assuming independence.",
      ],
      formula: T`P(\text{faithful answer})\approx P(\text{good retrieval})\times P(\text{faithful}\mid\text{good retrieval})`,
      inWords: "the answer is only as reliable as the weakest stage, and the stage reliabilities multiply.",
      figure: "Two stage boxes with 0.90 and 0.95 on them, multiplied into a bar of 0.855, with a note that bad retrieval breaks the chain.",
      pitfalls: [
        { lead: "RAG reduces but does not remove hallucination.", text: "If retrieval returns the wrong passage the model can be faithfully wrong. Evaluate retrieval and generation separately." },
      ],
    },
    {
      label: "Safety beyond hallucination",
      points: [
        "Systems can be misused to create convincing phishing, fake quotes and deepfakes at scale.",
        "They can follow instructions hidden in retrieved text (prompt injection) and produce harmful content.",
        "AI is helpful but not risk-free: keep human review, limit what agents may do, and log what was produced.",
      ],
      figure: "A shield with four threats around it: misinformation, prompt injection, harmful output, data leakage, and a human reviewer at the gate.",
    },
  ],
  exam: [
    {
      prompt: "Explain hallucination in large language models, give two causes and three mitigations including retrieval-augmented generation. (10 marks)",
      parts: [
        { ask: "Define hallucination and give the two types.", marks: 3, answer: "A hallucination is fluent generated text that is not supported by facts or by the source it should rely on, such as invented information or fabricated references. Intrinsic: it contradicts the source. Extrinsic: it adds content the source neither supports nor contradicts." },
        { ask: "Give two causes.", marks: 2, answer: "The model predicts the next word and not truth, so it fills gaps with plausible text. Training data may have gaps or be out of date, and sampling can pick a plausible but wrong word." },
        { ask: "Give three mitigations and explain how RAG grounding works.", marks: 5, answer: "Mitigations: retrieval grounding, a prompt that restricts the answer to the supplied context, abstaining when unsure, self-consistency checks, human review. RAG: retrieve passages for the question, add them to the prompt, tell the model to answer only from them and cite, then check the claims against the passages. It reduces but cannot guarantee truth, because retrieval can return poor or incorrect sources." },
      ],
    },
    {
      prompt: "A summary has 5 factual claims. Checking against the article, 4 are supported and 1 is not. (4 marks)",
      parts: [
        { ask: "Compute faithfulness and the hallucination rate.", marks: 2, answer: "Faithfulness = 4/5 = 0.8. Hallucination rate = 1 - 0.8 = 0.2." },
        { ask: "Say whether the unsupported claim is intrinsic or extrinsic if the article never mentions it.", marks: 2, answer: "Extrinsic: the article neither supports nor contradicts it. An intrinsic one would contradict the article, such as a wrong date." },
      ],
    },
    {
      prompt: "A RAG system retrieves a correct passage 0.90 of the time, and when it does the generator stays faithful with probability 0.95. (6 marks)",
      parts: [
        { ask: "What fraction of answers are faithful from a correct passage, assuming independence?", marks: 3, answer: "0.90 × 0.95 = 0.855, so about 85.5 percent of answers come from a correct passage and stay faithful to it." },
        { ask: "Where is the weak point and how would you improve it?", marks: 3, answer: "Retrieval (0.90) is the weaker stage. Improve it with better chunking and embeddings, reranking, or a larger collection, and add a grounding check and an abstain option for answers without support. Evaluate retrieval and generation separately." },
      ],
    },
    {
      prompt: "Five sampled answers to one question: four give the same answer and one differs. (3 marks)",
      parts: [
        { ask: "Compute the agreement and say what it tells you.", marks: 3, answer: "Agreement = 4/5 = 0.8. High agreement suggests the model is stable on this answer, which is mild evidence it is right, but it is not proof, since a systematic error can be repeated." },
      ],
    },
  ],
  trainer: {
    question: "What is hallucination in large language models? Discuss its causes and the ways to reduce it, including retrieval-augmented generation. A summary has 5 claims, of which 4 are supported by the source. Compute its faithfulness. (10 marks)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "A hallucination is generated text that is fluent but not supported by facts or by the source it should rely on: invented information, unsupported claims or fabricated references. It is intrinsic if it contradicts the source and extrinsic if it adds unsupported content.",
        earn: "1 mark for fluent but unsupported. 1 mark for intrinsic against extrinsic.",
      },
      {
        name: "Formula",
        marks: 2,
        answer: "Claim-level faithfulness = supported claims / total claims. Hallucination rate = 1 - faithfulness. For a retrieval pipeline the chance of a faithful answer is about P(good retrieval) × P(faithful given good retrieval).",
        formula: T`\text{faithfulness}=\dfrac{\#\text{supported claims}}{\#\text{claims}}`,
        inWords: "the share of the answer's statements that the source supports.",
        earn: "1 mark for the faithfulness ratio. 1 mark for the rate or the retrieval product.",
      },
      {
        name: "Causes and mitigation",
        marks: 3,
        answer: "Causes: the training objective predicts the next word, not truth; gaps and outdated data are filled with plausible text; sampling can choose a plausible wrong word; prompts that force an answer discourage abstaining. Mitigation: grounding with retrieval (retrieve, add to the prompt, answer only from it, cite, check claims); lower temperature; abstain when the context lacks the answer; self-consistency; human review. RAG reduces one failure mode but cannot guarantee truth when retrieval returns poor or incorrect sources, so retrieval and generation must be evaluated separately.",
        earn: "1 mark for two causes. 1 mark for RAG grounding steps. 1 mark for a limit of RAG and another mitigation.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer: "Faithfulness = 4/5 = 0.8; hallucination rate = 0.2. If retrieval is right 0.90 of the time and generation faithful 0.95 of the time, the chain is faithful 0.90 × 0.95 = 0.855 of the time.",
        earn: "1 mark for 0.8. 1 mark for the 0.2 rate or the 0.855 chain, with the independence assumption stated.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Hallucination is a built-in risk of predicting plausible text. It can be reduced by grounding, abstaining and review, and measured claim by claim, but never fully removed, so outputs that matter need human checking.",
        earn: "1 mark for a conclusion that mentions reduction, not removal, and human review.",
      },
    ],
    mistakes: [
      "Saying hallucination is a bug that more training will fix. It comes from the objective and the data.",
      "Claiming RAG removes hallucination. It depends on retrieval quality.",
      "Defining only one type, or mixing up intrinsic and extrinsic.",
      "Measuring the whole answer as true or false instead of claim by claim.",
      "Treating agreement among samples as proof of truth.",
      "Leaving out human review.",
    ],
  },
  data: {
    claims: { total: 5, supported: 4 },
    rag: { retrieval: 0.9, faithfulGivenRetrieval: 0.95 },
    selfConsistency: { samples: 5, agree: 4 },
    steps: ["Define the claims", "Check each against the source", "Compute faithfulness", "Add retrieval grounding", "Compute the chain reliability"],
    computed: {
      "faithfulness": "supported / total = 4 / 5 = 0.8",
      "hallucinationRate": "1 - 0.8 = 0.2",
      "rag.chain": "0.90 * 0.95 = 0.855",
      "selfConsistency.agreement": "4 / 5 = 0.8",
    },
  },
};
