// 9.2.1 hallucination. Old fields feed js/pages/u9-2-1.js. New fields (intuition on) use {{x}} filled by app/src/subjects/u9-2-1.js.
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
      formula: T`\text{faithfulness}=\frac{\text{supported}}{\text{claims}}\qquad
\text{hallucination rate}=1-\text{faithfulness}\qquad
F=\dfrac{s}{n}\qquad h=1-F`,
      inWords: "the share of the answer's statements that the source supports; the rest are unsupported. In letters: F, s, n and h.",
      symbols: [
        { sym: "$\\text{faithfulness}$", means: "the share of the answer's claims that the source supports" },
        { sym: "$\\text{supported}$", means: "the number of claims the source supports" },
        { sym: "$\\text{claims}$", means: "the number of claims the answer makes in all" },
        { sym: "$\\text{hallucination rate}$", means: "the share of claims the source does not support, one minus faithfulness" },
        { sym: "$F$", means: "faithfulness, written as a letter: supported claims over all claims" },
        { sym: "$s$", means: "the number of claims the source supports" },
        { sym: "$n$", means: "the number of claims the answer makes in all" },
        { sym: "$h$", means: "the hallucination rate, written as a letter: one minus F" },
      ],
      figure: "An answer split into five claim chips, four ticked in green and one crossed in red, with 4/5 = 0.8 beneath.",
      pitfalls: [
        { lead: "Check claims, not the whole.", text: "A summary of 5 claims with 4 supported by the source is 0.8 faithful; a claim can be true yet unsupported, and still counts against faithfulness." },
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
      formula: T`a=\dfrac{n_{\text{agree}}}{n_{\text{samples}}}`,
      inWords: "the share of the sampled answers that agree with each other; it measures stability, not truth.",
      symbols: [
        { sym: "$a$", means: "the agreement: the share of the samples that agree" },
        { sym: "$n_{\\text{agree}}$", means: "the number of samples that agree with each other" },
        { sym: "$n_{\\text{samples}}$", means: "the number of answers sampled" },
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
      formula: T`P(\text{faithful answer})\approx P(\text{good retrieval})
\times P(\text{faithful}\mid\text{good retrieval})`,
      inWords: "the answer is never more reliable than its weakest stage, because the stage reliabilities multiply.",
      symbols: [
        { sym: "$P(\\text{faithful answer})$", means: "the chance that the final answer is faithful to the source" },
        { sym: "$\\approx$", means: "approximately equal: the product counts only answers that pass through a correct passage" },
        { sym: "$P(\\text{good retrieval})$", means: "the chance that retrieval returns a correct passage" },
        { sym: "$\\times$", means: "multiplied: both stages must succeed" },
        { sym: "$P(\\text{faithful}\\mid\\text{good retrieval})$", means: "the chance that the model stays faithful, given a correct passage" },
      ],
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
    {
      label: "Kinds of unsupported text compared",
      reactOnly: true,
      points: [
        "Two questions sort an unsupported statement: what is it compared with, and does it contradict or merely add?",
        "Treat the table as a guide: real answers can mix kinds.",
      ],
      table: {
        caption: "Intrinsic and extrinsic hallucination, factuality and faithfulness",
        cols: ["Kind", "Compared with", "Example", "How to catch it"],
        rows: [
          ["Intrinsic hallucination", "The source: does the claim contradict it?", "A summary gives a different year from the article", "Read the claim beside the matching sentence of the source"],
          ["Extrinsic hallucination", "The source: does the claim add what it never says?", "A quote that the article never contained", "Search the source for the claim and find no support"],
          ["Faithfulness", "The supplied source: does every claim match it?", "A summary that copies an error in the article is faithful", "Compare each claim with the supplied passage"],
          ["Factuality", "The real world: is the claim true?", "That same summary is faithful but not factual", "Look the claim up in a separate reliable reference"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "A hallucination is fluent text that the facts or the source do not support.",
        "Intrinsic contradicts the source; extrinsic adds what the source never says.",
        "Faithfulness is supported claims over all claims; the rate is one minus it.",
        "Stage reliabilities multiply, so a pipeline is weaker than its weakest stage.",
        "Agreement between samples is not truth; keep human review.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  exam: [
    {
      prompt: "Explain hallucination in large language models, give two causes and three mitigations including retrieval-augmented generation. (10 marks)",
      parts: [
        { ask: "Define hallucination and give the two types.", marks: 3, answer: "1 mark: a hallucination is fluent generated text that facts, or the source it should rely on, do not support, such as invented information or fabricated references. 1 mark: intrinsic means it contradicts the source. 1 mark: extrinsic means it adds content the source neither supports nor contradicts." },
        { ask: "Give two causes.", marks: 2, answer: "1 mark: the model predicts the next word and not truth, so it fills gaps with plausible text. 1 mark: training data may have gaps or be out of date, and sampling can pick a plausible but wrong word." },
        { ask: "Give three mitigations and explain how RAG grounding works.", marks: 5, answer: "1 mark: mitigation one, retrieval grounding. 1 mark: mitigation two, a prompt that restricts the answer to the supplied context. 1 mark: mitigation three, abstaining when unsure; self-consistency checks and human review also count. 1 mark: RAG retrieves passages for the question, adds them to the prompt, tells the model to answer only from them and cite, then checks the claims against the passages. 1 mark: it reduces but cannot guarantee truth, because retrieval can return poor or incorrect sources." },
      ],
    },
    {
      prompt: "A summary has 5 factual claims. Checking against the article, 4 are supported and 1 is not. (4 marks)",
      parts: [
        {
          ask: "Compute faithfulness and the hallucination rate.",
          marks: 2,
          answer: "1 mark: faithfulness = {{supported}}/{{total}} = {{n.faith}}. 1 mark: hallucination rate = 1 - {{n.faith}} = {{n.rate}}.",
          check: { label: "Faithfulness, then hallucination rate (2 numbers)", expectedKey: "exFaith", steps: ["Divide the supported claims by all the claims.", "The rate is 1 minus faithfulness."] },
        },
        { ask: "Say whether the unsupported claim is intrinsic or extrinsic if the article never mentions it.", marks: 2, answer: "1 mark: extrinsic, because the article neither supports nor contradicts the claim. 1 mark: an intrinsic one would contradict the article, such as a wrong date." },
      ],
    },
    {
      prompt: "A RAG system retrieves a correct passage 0.90 of the time, and when it does the generator stays faithful with probability 0.95. (6 marks)",
      parts: [
        {
          ask: "What fraction of answers are faithful from a correct passage, assuming independence?",
          marks: 3,
          answer: "1 mark: both stages must succeed, so the reliabilities multiply. 1 mark: {{n.rag.retrieval}} × {{n.rag.gen}} = {{n.rag.chain}}. 1 mark: about {{s.pct}} percent of answers come from a correct passage and stay faithful to it.",
          check: { label: "Chance of a faithful answer from a correct passage (1 number)", expectedKey: "exChain", tol: 5e-4, steps: ["Multiply the two stage reliabilities."] },
        },
        { ask: "Where is the weak point and how would you improve it?", marks: 3, answer: "1 mark: retrieval, at 0.90, is the weaker stage, so it limits the chain. 1 mark: improve it with better chunking and embeddings, reranking, or a larger collection. 1 mark: add a grounding check and an abstain option for answers without support, and evaluate retrieval and generation separately." },
      ],
    },
    {
      prompt: "Five sampled answers to one question: four give the same answer and one differs. (3 marks)",
      parts: [
        {
          ask: "Compute the agreement and say what it tells you.",
          marks: 3,
          answer: "1 mark: agreement = {{agree}}/{{samples}}. 1 mark: that is {{n.agreement}}. 1 mark: high agreement suggests the model is stable on this answer, which is mild evidence it is right, but it is not proof, since a systematic error can be repeated.",
          check: { label: "Agreement (1 number)", expectedKey: "exAgree", steps: ["Agreeing samples over all samples."] },
        },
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
  intuition: {
    text: "Judge an answer claim by claim, not as a whole. Here the answer makes {{n.total}} claims and the source supports {{n.supported}}, so faithfulness is {{n.faith}} and the hallucination rate is {{n.rate}}. In a retrieval pipeline the stages then multiply: a correct passage {{n.rag.retrieval}} of the time, then a faithful answer {{n.rag.gen}} of the time, gives {{n.rag.chain}}, lower than either stage.",
    figure: "Five claim checkboxes and a list of the claims with a printed verdict word and a solid or dashed border; supported count and faithfulness beneath. Then two sliders, retrieval and generation, and three bars: each stage and their product, with the weaker stage marked in words. A polite live line repeats the numbers.",
  },
  workItOut: {
    kind: "calc",
    question: T`A model answers "{{question}}" using a retrieved passage of {{sentences}} sentences. The passage and the {{total}} claims are given in step 1. Judge each claim against the passage, then find the faithfulness and the hallucination rate. A claim the passage does not support counts against faithfulness even if it is true. Two more parts follow.`,
    steps: [
      {
        label: "Read the passage and split the answer into claims",
        calc: T`passage: {{passage.0}} {{passage.1}} {{passage.2}}
claim 1: {{claims.0}}
claim 2: {{claims.1}}
claim 3: {{claims.2}}
claim 4: {{claims.3}}
claim 5: {{claims.4}}`,
        why: "A whole answer is not simply true or false: one wrong claim can hide among many right ones, so each claim is judged alone.",
      },
      {
        label: "Check each claim against the source",
        calc: T`claim 1: {{t.verdict.0}}
claim 2: {{t.verdict.1}}
claim 3: {{t.verdict.2}}
claim 4: {{t.verdict.3}}
claim 5: {{t.verdict.4}}`,
        why: "A claim the source contradicts is intrinsic; one the source neither supports nor contradicts is extrinsic. Both count as unsupported.",
      },
      {
        label: "Count the supported claims",
        calc: T`$s$ = {{supported}} supported, of $n$ = {{total}} claims`,
        why: "Faithfulness counts only what the source backs, so the unsupported claim is left out of the numerator.",
      },
      {
        label: "Divide to get faithfulness",
        formula: T`F=\dfrac{s}{n}`,
        inWords: "divide the supported claims by all the claims the answer makes.",
        calc: T`$F$ = {{supported}} / {{total}} = {{n.faith}}`,
        why: "A claim that is true but missing from the passage is still unsupported, so it lowers this ratio.",
      },
      {
        label: "Subtract from 1 to get the hallucination rate",
        formula: T`h=1-F`,
        inWords: "take the faithfulness away from one to get the share left unsupported.",
        calc: T`$h$ = 1 - {{n.faith}} = {{n.rate}}`,
        why: "Faithfulness and the rate always add to one, so a check is that the two figures sum to one.",
      },
      {
        ask: T`Part 2: retrieval finds a correct passage with probability {{n.rag.retrieval}}; the model then stays faithful with probability {{n.rag.gen}}. Find the chance of a faithful answer.`,
        label: "Multiply the stages of a retrieval pipeline",
        formula: T`P(\text{faithful answer})\approx
P(\text{good retrieval})\times
P(\text{faithful}\mid\text{good retrieval})`,
        inWords: "multiply the chance that retrieval succeeds by the chance that the model then stays faithful.",
        calc: T`retrieval succeeds: {{n.rag.retrieval}}; the model is then faithful: {{n.rag.gen}}
faithful answer: {{n.rag.retrieval}} × {{n.rag.gen}} = {{n.rag.chain}}`,
        why: "The chain is lower than either stage, and independent stages multiply. If retrieval returns the wrong passage the model can be faithfully wrong.",
      },
      {
        ask: T`Part 3: {{agree}} of {{samples}} sampled answers agree with each other. Find the agreement.`,
        label: "Measure agreement across samples",
        formula: T`a=\dfrac{n_{\text{agree}}}{n_{\text{samples}}}`,
        inWords: "divide the number of samples that agree by the number of samples drawn.",
        calc: T`$n_{\text{agree}}$ = {{agree}}, $n_{\text{samples}}$ = {{samples}}
$a$ = {{agree}} / {{samples}} = {{n.agreement}}`,
        why: "Agreement shows how stable the model is. It does not show truth: a systematic error can repeat in every sample.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Ask the question about {{topic}}: the worked example starts here." },
      { caption: "Retrieve a passage of {{sentences}} sentences that should hold the answer." },
      { caption: "Add the passage to the prompt, which now has {{promptWords}} words." },
      { caption: "The model writes an answer of {{answerWords}} words." },
      { caption: "Split the answer into {{total}} claims." },
      { caption: "Check each claim against the passage: {{supported}} of {{total}} are supported." },
      { caption: "Faithfulness is {{supported}} / {{total}} = {{n.faith}}, so the hallucination rate is {{n.rate}}." },
      { caption: "Zoom out to the whole pipeline: {{n.rag.retrieval}} × {{n.rag.gen}} = {{n.rag.chain}}, lower than either stage." },
    ],
  },
  check: [
    {
      q: "An answer makes {{total}} claims and the source supports {{supported}}. Why judge the claims one by one instead of marking the whole answer true or false?",
      options: [
        "A whole-answer verdict is cheaper, so claim counts only matter when time is short.",
        "Claims never overlap, so their separate scores can simply be added together.",
        "One false claim can hide among many true ones, and a count shows how many fail.",
        "Only the opening claim can be unsupported, so the others do not need a check.",
      ],
      answer: 2,
      why: [
        "Not correct: cost is not the reason. A single verdict hides which statement failed, and a count of {{supported}} of {{total}} shows it.",
        "Not correct: faithfulness is a share, supported over all claims, not a sum of separate scores. Overlap between claims is not the point.",
        "Correct: a smooth answer can contain {{supported}} true claims and {{missing}} unsupported one. Counting claims, {{supported}} / {{total}} = {{n.faith}}, shows the failure that a whole-answer verdict would hide.",
        "Not correct: any claim, at any position, can be unsupported. Here the unsupported claim is number {{badNo}}, not the first.",
      ],
    },
    {
      q: "A summary gives a different opening year from the one the article states. Which kind of hallucination is this?",
      options: [
        "Extrinsic: the summary adds a fact that the article never mentions.",
        "Intrinsic: the summary contradicts what the source says.",
        "Neither: a wrong year is a typing slip, not a hallucination.",
        "Extrinsic: every wrong date is a claim about the outside world.",
      ],
      answer: 1,
      why: [
        "Not correct: the article does state a year, so the summary is not adding something new. It is changing something the source says.",
        "Correct: the claim conflicts with the source. An extrinsic one would add content that the source neither supports nor contradicts.",
        "Not correct: fluent generated text that the source contradicts is a hallucination, whatever causes the wrong digits.",
        "Not correct: the type depends on the source, not the outside world. Extrinsic means the source is silent on the claim.",
      ],
    },
    {
      q: "A retrieval pipeline finds a correct passage {{input.retrieval}} of the time. When it does, the answer stays faithful {{input.faithful}} of the time. Assuming independence, how often is an answer faithful?",
      compute: true,
      options: [
        "Multiply the two reliabilities, since both stages must succeed",
        "Average the two reliabilities, since they are two measures of one system",
        "Take the weaker stage alone, since the stronger one adds nothing",
        "Take the chance that the answer fails, since that is the risk",
      ],
      answer: 0,
      why: [
        "Correct: both stages must work, so {{input.retrieval}} × {{input.faithful}} = {{f.alt.chain}}. The chain is lower than either stage.",
        "Not correct: this averages to {{f.alt.mean}}, which is higher than the true chain. Reliabilities of stages in a row multiply; they are not averaged.",
        "Not correct: the weaker stage alone is {{f.alt.weakest}}. The second stage can fail even after retrieval succeeds, which lowers the chance further.",
        "Not correct: {{f.alt.fail}} is the chance that the answer is not faithful, one minus the chain. The question asks how often it is faithful.",
      ],
    },
    {
      q: "A system retrieves a passage and the model cites it. Why can the answer still be wrong?",
      options: [
        "Retrieval removes the model's habit of predicting plausible text, so errors stop.",
        "A cited passage proves that the passage exists and says what the answer claims.",
        "Grounding replaces human review, because cited answers are always correct.",
        "If retrieval returns a poor passage, the model can be faithfully wrong.",
      ],
      answer: 3,
      why: [
        "Not correct: the model still predicts plausible text. Retrieval gives it a passage to stay close to, but does not stop the habit.",
        "Not correct: a citation can be fabricated or can fail to support the claim. Open the passage and check that it says that.",
        "Not correct: grounding reduces one failure mode, but outputs that matter still need a human check.",
        "Correct: a faithful answer to a wrong passage is still wrong. That is why retrieval and generation are checked separately, and the chain is {{n.rag.chain}}, not 1.",
      ],
    },
    {
      q: "Of {{samples}} sampled answers to one question, {{agree}} agree, so agreement is {{n.agreement}}. What does that show?",
      options: [
        "It proves the answer is true, because a wrong answer would differ every time.",
        "It shows the model is stable on this answer, not that the answer is correct.",
        "It shows the source supports the answer, so no claim check is needed.",
        "It cuts the hallucination rate to zero, since the samples vote on the answer.",
      ],
      answer: 1,
      why: [
        "Not correct: a systematic error can repeat in every sample, so agreement does not prove truth.",
        "Correct: {{agree}} / {{samples}} = {{n.agreement}} is mild evidence of stability. Self-consistency catches random slips, not an error the model makes every time.",
        "Not correct: agreement compares samples with each other, not with a source. Only a claim check against the source shows support.",
        "Not correct: the samples can agree on an unsupported claim, so the rate is not set to zero by a vote.",
      ],
    },
  ],
  data: {
    claims: { total: 5, supported: 4 },
    rag: { retrieval: 0.9, faithfulGivenRetrieval: 0.95 },
    selfConsistency: { samples: 5, agree: 4 },
    // Illustrative worked example, authored (not computed): the counts, rate and chain are.
    summary: {
      topic: "the Lakeside Library",
      question: "Tell me about the Lakeside Library.",
      passage: ["The Lakeside Library opened in 1958.", "It has three floors and a reading room with 120 seats.", "It is open every day."],
      claims: [
        { text: "The library opened in 1958.", supported: true },
        { text: "It has three floors.", supported: true },
        { text: "The reading room has 120 seats.", supported: true },
        { text: "It is open every day.", supported: true },
        { text: "A famous poet gave the opening speech.", supported: false, kind: "extrinsic" },
      ],
    },
    // Illustrative stage reliabilities for the Check compute question (not the worked 0.9 and 0.95).
    altRag: { retrieval: 0.85, faithful: 0.9 },
    steps: ["Define the claims", "Check each against the source", "Compute faithfulness", "Add retrieval grounding", "Compute the chain reliability"],
    computed: {
      "faithfulness": "supported / total = 4 / 5 = 0.8",
      "hallucinationRate": "1 - 0.8 = 0.2",
      "rag.chain": "0.90 * 0.95 = 0.855",
      "selfConsistency.agreement": "4 / 5 = 0.8",
    },
  },
};
