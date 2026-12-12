// Model answers with marking schemes. Numbers come from js/core; used by the trainer and the problems export. No DOM, Node-safe.
import { visiblePairs } from "../../core/attention.js";
import { LM_CORPUS, maskDemo, trainBigram } from "../../core/lm.js";
import { deadlineCheck, chunkCount, groundedness } from "../../core/rag.js";
import { fmt } from "../../ui/format.js";
import { DEFAULT_QUERY, createRag, derive } from "./rag-state.js";
import { T, dfn } from "../../ui/dom.js";

const f4 = (x) => fmt(x, 4);
const f2 = (x) => fmt(x, 2);

export function ragAnswer() {
  const D = derive(createRag().get());
  const top = D.r.top[0];
  const g = groundedness(D.closed.text, D.evidence);
  const gg = groundedness(D.answer.text, D.evidence);
  return {
    modelAnswer: [
      { part: "Definition", marks: 2, text: `${dfn("retrieval-augmented generation")} (RAG) answers a question in two steps. First it retrieves the most relevant ${dfn("chunk", "chunks")} from an external document collection. Then a language model generates the answer conditioned on those chunks and cites them.`, earn: "1 mark for retrieving from an external collection. 1 mark for generating an answer conditioned on the retrieved text." },
      { part: "Formula", marks: 2, text: "", tex: T`\cos(\q{q},c_i)=\dfrac{\q{q}\cdot c_i}{\lVert \q{q}\rVert\,\lVert c_i\rVert},\qquad \hat a=\mathrm{LM}\bigl(\text{instructions},\,c_{(1)},\dots,c_{(k)},\,\q{q}\bigr)`, inWords: "rank every chunk by the angle between its vector and the question's vector, then give the best k chunks to the model with the question.", earn: "1 mark for a similarity score (cosine). 1 mark for generation conditioned on the top-k chunks." },
      {
        part: "Why it reduces hallucination",
        marks: 3,
        text: `A model's knowledge is frozen at training time and can be old or missing. When it does not know, it still writes a fluent answer: a ${dfn("hallucination")}. RAG puts current, relevant evidence into the prompt and tells the model to answer only from it and to cite chunk ids, so each claim can be checked, and to say so when the evidence is missing. Updating knowledge means re-indexing documents, not retraining. It does not remove hallucination: if retrieval returns the wrong chunk, the answer is wrong, so the system also measures retrieval (Recall@k, MRR, nDCG) and ${dfn("groundedness check", "groundedness")}.`,
        earn: "1 mark for frozen or stale parametric knowledge causing guesses. 1 mark for evidence in the prompt with citations and abstention. 1 mark for the limit: bad retrieval still gives bad answers.",
      },
      { part: "Worked numeric", marks: 2, text: `Question: "${DEFAULT_QUERY}" The toy index has ${D.chunks.length} chunks. The best match is ${top.id} with cosine ${f4(top.score)}. The grounded answer is "${D.answer.text}" Its groundedness is ${f2(gg.fraction)}. Without retrieval the toy model says "${D.closed.text}" and only ${f2(g.fraction)} of its sentences are supported by the evidence.`, earn: "1 mark for the retrieval step with a cosine score. 1 mark for contrasting the cited answer with the unsupported one." },
      { part: "Conclusion", marks: 1, text: "RAG reduces hallucination by grounding answers in retrieved, citable evidence, but its quality is only as good as its retrieval.", earn: "1 mark for a conclusion that names both the benefit and the dependence on retrieval." },
    ],
    mistakes: [
      "Saying RAG retrains or fine-tunes the model. The weights do not change; only the prompt does.",
      "Claiming RAG removes hallucination. It reduces it; wrong or missing chunks still cause errors.",
      "Describing retrieval but not the generation step that cites the chunks.",
      "Forgetting to name the similarity measure (cosine) or what is compared (question vector against chunk vectors).",
      "No mention of how to check the system: Recall@k, MRR, nDCG for retrieval, groundedness for answers.",
    ],
  };
}

export function mlmAnswer() {
  const model = trainBigram(LM_CORPUS);
  const toks = ["the", "bank", "approved", "the", "loan", "."];
  const d = maskDemo(model, toks, 1, 0.1);
  const n = 4;
  return {
    modelAnswer: [
      { part: "Definition", marks: 2, text: `${dfn("masked language model", "Masked language modelling")} (BERT) hides some words and predicts them from the words on both sides. ${dfn("autoregressive", "Autoregressive")} modelling (GPT) predicts each word from the words before it only. Both pretrain on unlabelled text.`, earn: "1 mark for MLM: hidden words, both sides. 1 mark for autoregressive: next word, left context only." },
      { part: "Formula", marks: 2, text: "", tex: T`\mathcal{L}_{\text{MLM}}=-\sum_{t\in\mathcal{M}}\ln p(x_t\mid x_{\setminus\mathcal{M}}),\qquad \mathcal{L}_{\text{AR}}=-\sum_{t}\ln p(x_t\mid x_{<t})`, inWords: "MLM sums surprise over the hidden words only, given all visible words; autoregressive sums it over every word, given the words before.", earn: "1 mark for each loss with the correct conditioning." },
      {
        part: "Why they differ",
        marks: 3,
        text: `The difference is the attention ${dfn("mask")}. BERT uses full attention, so every word reads both sides: strong for understanding tasks such as classification, tagging and question answering, but it learns from only about 15% of positions per pass and cannot generate text naturally. The [MASK] symbol also never appears in downstream tasks. GPT uses a ${dfn("causal mask")}: each word reads the past only, every position gives a training signal, and generating one word after another is exactly what it was trained to do, which is why it supports prompting and ${dfn("in-context learning")}.`,
        earn: "1 mark for bidirectional versus left-to-right attention. 1 mark for the consequence: understanding versus generation. 1 mark for a further point (training signal per position, [MASK] mismatch or in-context learning).",
      },
      { part: "Worked numeric", marks: 2, text: `For a ${n}-word sentence the masked model lets ${visiblePairs(n, "full")} reader-word pairs see each other; the causal model only ${visiblePairs(n, "causal")}. In the toy bigram model, hiding "${d.truth}" in "the bank approved the loan." gives it probability ${f4(d.pMLM)} with both sides (loss ${f4(d.lossMLM)}) but ${f4(d.pAR)} with the left side only (loss ${f4(d.lossAR)}). Extra context helps prediction; it costs the ability to generate.`, earn: "1 mark for the visibility counts. 1 mark for a numeric contrast of the two predictions." },
      { part: "Conclusion", marks: 1, text: "Pick masked language modelling when you must understand a whole text, and autoregressive modelling when you must generate it.", earn: "1 mark for a conclusion that links each objective to its use." },
    ],
    mistakes: [
      "Saying BERT predicts the next word. It predicts masked words.",
      "Saying GPT cannot use context. It uses all earlier words, just not later ones.",
      "Describing the objectives without naming the attention mask (full versus causal).",
      "Claiming BERT is better because it sees more context, ignoring that it cannot generate text.",
      "Forgetting that only the masked words (about 15%) carry the BERT training loss.",
    ],
  };
}

export function agentAnswer() {
  const a = deadlineCheck({ release: 12, today: 20, window: 10, threshold: 3 });
  return {
    modelAnswer: [
      { part: "Definition", marks: 2, text: `An ${dfn("agentic ai", "agent")} works towards a goal with little supervision by looping through goal setting, planning, using tools, executing steps and reviewing the result. An ${dfn("approval gate")} stops a risky action, such as sending an email, until a person approves.`, earn: "1 mark for the goal-driven loop. 1 mark for the approval gate." },
      { part: "Trace", marks: 4, text: `1) Split the goal into: find the policy window, find the release date, compute the deadline, branch on days left. 2) Retrieve with RAG: the policy says a review may be requested within 10 days. 3) Read the release date (day 12) and today (day 20). 4) Compute deadline = 12 + 10 = ${a.deadline} and days left = ${a.deadline} − 20 = ${a.remaining}. 5) Branch: ${a.remaining} is at most the threshold of 3, so draft the email. 6) Show the draft and wait for approval before sending. 7) Trace every step with the cited policy chunk.`, earn: "1 mark for retrieval with a citation. 1 mark for the deadline. 1 mark for the branch. 1 mark for approval before sending." },
      { part: "Why a gate", marks: 3, text: "Sending an email cannot be undone and may be wrong if the retrieved policy was out of date. The arithmetic is done by code, not guessed by the model, and a person confirms the one irreversible step. This keeps the agent useful but safe.", earn: "1 mark for irreversibility. 1 mark for code doing the arithmetic. 1 mark for human oversight." },
      { part: "Conclusion", marks: 1, text: "An agent is a loop of plan, act and observe, and it is safest when its irreversible actions need approval.", earn: "1 mark." },
    ],
    mistakes: ["Letting the agent send the email without approval.", "Forgetting to retrieve the policy window and assuming it.", "Computing days left as today − deadline (the sign is reversed).", "Not stating the branch rule (3 or fewer days)."],
  };
}

export function designAnswer() {
  const per = chunkCount(1000, 200, 50);
  return {
    modelAnswer: [
      { part: "Chunking and metadata", marks: 3, text: `Chunk by section or paragraph, around 200 words with 50 words of overlap. A 1,000-word document gives ${per} chunks, so 300 such documents give ${300 * per} chunks. Store metadata per chunk: document id, title, section, date, author and access level, so results can be filtered and cited.`, earn: "1 mark for chunk size and overlap. 1 mark for the count. 1 mark for metadata fields." },
      { part: "Retrieval design", marks: 3, text: "Use dense (embedding) search for meaning and keyword search such as TF-IDF or BM25 for exact terms like course codes, then combine and rerank. Start with top-k of about 3 to 5 chunks.", earn: "1 mark for dense search. 1 mark for when keyword search helps. 1 mark for a starting top-k." },
      { part: "Answering and safety", marks: 2, text: "Answer only from the chunks, cite chunk ids, and say that the context is insufficient when nothing relevant is found.", earn: "1 mark for citations. 1 mark for the missing-evidence behaviour." },
      { part: "Evaluation and upkeep", marks: 2, text: "Measure retrieval with Recall@k, MRR and nDCG on a set of test questions, and answers with a groundedness check. Detect stale documents with modified dates and re-index when they change.", earn: "1 mark for retrieval metrics. 1 mark for stale-document detection." },
    ],
    mistakes: ["Naming a vector database but giving no chunking choice.", "No citation or missing-evidence behaviour.", "No way to evaluate retrieval or detect stale documents."],
  };
}

export function promptAnswer() {
  return {
    modelAnswer: [
      { part: "Pass 1: zero-shot", marks: 2, text: `Give the task and constraints only: "Summarise the abstract in exactly 3 bullets and keep every number." This shows the model's baseline; the ${dfn("zero-shot prompting", "zero-shot")} answer often drops a number.`, earn: "1 mark for the instruction. 1 mark for the constraints (3 bullets, all numbers)." },
      { part: "Pass 2: few-shot", marks: 3, text: `Add one or two worked examples of abstract and 3-bullet summary. The examples fix the format and show what keeping numbers looks like (${dfn("few-shot prompting")}).`, earn: "1 mark for adding examples. 1 mark for format control. 1 mark for naming the benefit." },
      { part: "Pass 3: reasoning scaffold", marks: 3, text: `Ask the model to list every number in the abstract, write the bullets, then check that each listed number appears in a bullet and fix any missing one (${dfn("chain-of-thought", "reasoning scaffold")} with a numeric-fidelity check).`, earn: "1 mark for listing numbers. 1 mark for the check. 1 mark for the correction step." },
      { part: "Comparison", marks: 2, text: "Compare the three outputs for bullet count and for the numbers kept. Prompts condition the model; no weights change.", earn: "1 mark for the comparison criteria. 1 mark for noting that prompting does not train the model." },
    ],
    mistakes: ["Saying few-shot prompting retrains the model.", "A third pass with no verification step.", "Not stating the exact-3-bullets constraint."],
  };
}

export function stagesAnswer() {
  return {
    modelAnswer: [
      { part: "The five stages", marks: 5, text: `1) Goal setting. 2) Plan and reason. 3) Use tools and systems. 4) Execute steps. 5) Review and adapt, then loop back to planning. The image describes agentic AI as a system that can work towards a goal with little human supervision and keeps adapting.`, earn: "1 mark for each stage in the right order." },
      { part: "Meaning of the loop", marks: 3, text: "The review stage feeds back into planning, so the agent changes its plan when a result is wrong or a tool fails.", earn: "1 mark for the feedback arrow. 1 mark for adaptation. 1 mark for the example." },
      { part: "Safety", marks: 2, text: "Irreversible actions need human approval.", earn: "2 marks for a safeguard with a reason." },
    ],
    mistakes: ["Listing the stages in the wrong order.", "Leaving out the review and adapt loop-back.", "Treating an agent as a single model call."],
  };
}
