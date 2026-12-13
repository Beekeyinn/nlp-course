// 6.3.1 Hallucination. Plain data, no DOM. Numbers: js/core/rag.js groundedness (word-overlap toy check), contentTokens.
const T = String.raw;

export const subject = {
  id: "u6-3-1",
  title: "Hallucination",
  theory: [
    {
      label: "What it is",
      points: [
        "A hallucination is a fluent claim that the evidence does not support.",
        "The model writes plausible text whether or not it knows the answer.",
        "The usual fixes are abstention, grounding checks and evaluation.",
      ],
      figure: "A smooth, well-formed answer sentence with a green fluency tick, and below it an evidence panel with no matching line; a red unsupported flag attaches to the sentence.",
      pitfalls: [
        {
          lead: "Fluent is not true",
          text: "A well-written, confident answer can be unsupported. Fluency measures how plausible the text sounds, never whether the facts are right.",
        },
      ],
    },
    {
      label: "Two kinds",
      points: [
        "Intrinsic hallucination contradicts the source it was given: the document says 10 days and the answer says 14.",
        "Extrinsic hallucination adds claims that the source neither supports nor contradicts, such as a made-up fee or citation.",
        "Both are fluent; both fail a faithfulness check.",
        "The split follows the standard survey literature.",
      ],
      figure: "Source card with 10 working days; one answer card contradicting it (intrinsic, red) and one adding a fee line not in the source (extrinsic, orange).",
      pitfalls: [
        {
          lead: "Name the kind",
          text: "Say intrinsic when the answer contradicts the given source and extrinsic when it adds unsupported claims. It shows you understand the failure.",
        },
      ],
    },
    {
      label: "Why it happens",
      points: [
        "AI predicts language patterns, not truth, and when training data is inadequate the gaps are filled with plausible text.",
        "Knowledge in the weights is frozen: missing for rare or private facts and stale for recent ones.",
        "A model rarely says I do not know.",
        "High-temperature sampling adds more variety, so more errors.",
      ],
      figure: "Probability bars for the next token where the true fact has a small bar and a fluent wrong word has the tall one; a temperature knob flattens the bars.",
    },
    {
      label: "A closed-book example",
      points: [
        "Ask a model without retrieval: “How long do I have to request an assessment review?”",
        "From general patterns it may say “Most universities allow a grade review within 14 days of the result.” The handbook says 10 working days.",
        "The answer is fluent, generic and wrong for this university, and it has no source to check.",
      ],
      figure: "Two answer cards for the same question: closed-book saying 14 days with no source, and grounded saying 10 working days with chunk id [C17].",
    },
    {
      label: "Detect it: a groundedness check",
      points: [
        "Split the answer into sentences and test each against the evidence.",
        "The toy check scores the share of a sentence's content words found in the best chunk; the threshold is 0.6.",
        "For three sentences the scores are 1.0, 0.75 and 0, so 2 of 3 are supported: 2/3 = 0.6667.",
        "The fee sentence is flagged.",
      ],
      formula: T`\text{support}(s)=\dfrac{\#\{\text{content words of }s\text{ in the chunk}\}}{\#\{\text{content words of }s\}},\qquad \text{fraction}=\dfrac{\#\{\text{support}\ge0.6\}}{\#\text{sentences}}`,
      inWords: "a sentence counts as supported when at least 60% of its content words appear in an evidence chunk; the fraction is how many sentences pass.",
      figure: "Answer split into three sentence rows, each with a support bar (1.0, 0.75, 0) and a threshold line at 0.6; the third row turns red and the summary reads 2 of 3.",
      pitfalls: [
        {
          lead: "Word overlap is a crude check",
          text: "A sentence can be a faithful paraphrase with low overlap, or wrong but made of overlapping words. Treat the score as a screen.",
        },
      ],
    },
    {
      label: "More ways to detect",
      points: [
        "Check that each cited chunk really supports the claim it is attached to.",
        "Sample several answers and compare: disagreement signals risk.",
        "Use stronger entailment models or human review for high-stakes text.",
        "Word overlap is only a first filter: a paraphrase can look unsupported and a wrong sentence made of right words can look supported.",
      ],
      figure: "Checklist of four detectors (citation check, answer agreement, entailment model, human review), each with a reliability and cost bar.",
    },
    {
      label: "Mitigate it",
      points: [
        "Retrieve evidence and instruct the model to answer only from it and to abstain when it is missing (RAG).",
        "Lower the temperature, constrain the output format, and use tools such as a calculator or database for facts and arithmetic.",
        "Add a verification step, show sources, and keep a person in the loop for risky decisions.",
      ],
      figure: "Layered shield diagram: retrieval, instructions, decoding limits, tools, verification, human review, with a hallucination arrow stopped at the outer layers.",
      pitfalls: [
        {
          lead: "RAG reduces hallucination, it does not remove it",
          text: "A wrong, old or misleading retrieved chunk can still produce a confident wrong answer. Check retrieval and grounding together.",
        },
        {
          lead: "Lower temperature is not a cure",
          text: "It makes the likely token more likely. If the likely token is wrong, the answer is repeatedly wrong. It reduces randomness, not ignorance.",
        },
      ],
    },
    {
      label: "Impact",
      points: [
        "The outputs are invented information, unsupported claims and fabricated references.",
        "If the output is not checked, they can lead to inaccurate decisions, communication or reporting.",
        "The risk grows with the stakes, so legal, medical and financial uses need citations, checks and a person who signs off.",
      ],
      figure: "Three output chips (invented information, unsupported claims, fabricated references) feeding a decision box; a check gate in front of the box turns the risk meter from red to green.",
    },
  ],
  exam: [
    {
      title: "Explain hallucination, its causes and mitigations",
      marks: 10,
      prompt: "Define hallucination in large language models, give three causes and three mitigations, and illustrate with an example.",
      parts: [
        {
          ask: "Define hallucination and give the two kinds.",
          marks: 2,
          answer: "A hallucination is a fluent claim not supported by the evidence or by fact. Intrinsic: it contradicts the source it was given. Extrinsic: it adds claims the source neither supports nor contradicts.",
        },
        {
          ask: "Give three causes.",
          marks: 3,
          answer: "The next-token objective rewards plausible text, not truth; parametric knowledge is frozen, missing or stale; the model almost never abstains and sampling randomness adds errors. Marks: 1 each.",
        },
        {
          ask: "Give three mitigations.",
          marks: 3,
          answer: "RAG with an instruction to answer only from the evidence, cite chunk ids and say when the context is insufficient; lower temperature and constrained formats; tools for facts and arithmetic plus a verification step and human review for high-stakes use. Marks: 1 each.",
        },
        {
          ask: "Give an example.",
          marks: 2,
          answer: "Without retrieval a model answers that reviews are allowed within 14 days, a generic guess; the handbook chunk says 10 working days. With retrieval the answer says 10 working days with a citation [C17], so the claim can be checked.",
        },
      ],
    },
    {
      title: "Groundedness by hand",
      marks: 5,
      prompt: "Evidence C1: Students may request a review within 10 working days of the result being released. Evidence C2: A review request must include the assessment identifier and a written rationale. An answer says: You have 10 working days to request a review. The request needs a written rationale. A fee of 500 rupees applies. Using content words only, score each sentence against the best chunk and apply a 0.6 threshold.",
      parts: [
        {
          ask: "Score sentence 1.",
          marks: 1,
          answer: "Content words: 10, working, days, request, review. All five are in C1, so support = 5/5 = 1.0.",
        },
        {
          ask: "Score sentence 2.",
          marks: 1,
          answer: "Content words: request, needs, written, rationale. Three of four are in C2 (needs is missing), so support = 3/4 = 0.75.",
        },
        {
          ask: "Score sentence 3.",
          marks: 1,
          answer: "Content words: fee, 500, rupees, applies. None appears in either chunk, so support = 0.",
        },
        {
          ask: "Give the fraction supported and name the failure.",
          marks: 2,
          answer: "Sentences 1 and 2 reach 0.6 and sentence 3 does not: 2 of 3 are supported, fraction 2/3 = 0.6667. Sentence 3 is an extrinsic hallucination: a fee that no evidence mentions.",
        },
      ],
    },
  ],
  trainer: {
    question: "Define hallucination in large language models, explain why it happens and how a RAG system reduces it, and say what RAG cannot fix. (10 marks, about 18 minutes)",
    marks: 10,
    parts: [
      {
        name: "Definition and kinds",
        marks: 2,
        answer: "A hallucination is a fluent claim that the evidence or facts do not support. Intrinsic: contradicts the given source. Extrinsic: adds an unsupported claim. Marks: 1 for the definition, 1 for the two kinds.",
      },
      {
        name: "Causes",
        marks: 3,
        answer: "The objective rewards plausible next tokens, not true ones; knowledge in the weights is frozen, missing or stale; models rarely say I do not know and sampling adds variety. Marks: 1 each.",
      },
      {
        name: "How RAG reduces it",
        marks: 3,
        answer: "RAG retrieves relevant, current chunks and puts them in the prompt with the rule answer only from the context, cite chunk ids and say the context is insufficient when the answer is missing. Claims can then be traced and checked, and updating knowledge means re-indexing, not retraining. Marks: 1 for evidence in the prompt, 1 for citations, 1 for abstention.",
      },
      {
        name: "What RAG cannot fix",
        marks: 2,
        answer: "If retrieval returns the wrong or an outdated chunk the model can still answer confidently from it, and a model can add claims beyond the chunks. So measure Recall@k, MRR and nDCG for retrieval and a groundedness check for the answer, such as a sentence-support fraction (2 of 3 supported in the toy example). Marks: 1 for the limit, 1 for the checks.",
      },
    ],
    mistakes: [
      "Treating a confident, well-written answer as evidence that it is true.",
      "Saying RAG eliminates hallucination.",
      "Naming causes with no link to the training objective or frozen knowledge.",
      "Listing mitigations without saying how they work.",
      "Giving no example, which loses the illustration marks.",
    ],
  },
  data: {
    closedBook: { question: "How long do I have to request an assessment review?", answer: "Most universities allow a grade review within 14 days of the result." },
    grounded: { answer: "10 working days from the release of the result [C17]." },
    chunks: [
      { id: "C1", text: "Students may request a review within 10 working days of the result being released." },
      { id: "C2", text: "A review request must include the assessment identifier and a written rationale." },
    ],
    answer: "You have 10 working days to request a review. The request needs a written rationale. A fee of 500 rupees applies.",
    threshold: 0.6,
    computed: {
      support1: "groundedness(answer, chunks).sentences[0].support = 1.0 (chunk C1)",
      support2: "groundedness(...).sentences[1].support = 0.75 (chunk C2, missing: needs)",
      support3: "groundedness(...).sentences[2].support = 0 (missing: fee, 500, rupees, applies)",
      fraction: "groundedness(...).fraction = 2/3 = 0.6667",
    },
  },
};
