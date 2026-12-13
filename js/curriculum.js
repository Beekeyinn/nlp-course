// Curriculum manifest: single source of order. Sidebar, Previous/Next, progress, landing, redirects all read it. No DOM: Node imports it.
// Ids are positional and slash-free: unit u1, topic u1-2, subject u1-2-2, Check page u1-2-check. Syllabus text: notes/syllabus-map.md.

import { focusGroups } from "./units/focus/text/topics.js";
import { papers } from "./units/focus/text/papers.js";

const ALL = "theory,dataflow,step,exam,trainer";
const TP = "theory";
const COMPUTE = "theory,step,exam,trainer";

// Unit [title, hours, built, topics]; built=true: js/pages/<id>.js exist, old module links redirect. Units 2-9: provisional, reshape when built.
// Topic [title, syllabus, legacy module, subjects]; subject: title | [title, parts, legacy override].
const RAW = [
  ["Foundations of NLP and Linguistics", 5, true, [
    ["Introduction and pipeline", "Introduction to NLP: history, evolution, and applications; NLP pipeline and text preprocessing", "preprocessing", [
      ["What NLP is: history and applications", TP],
      ["The NLP pipeline", "theory,dataflow"],
    ]],
    ["Morphology: words and tokens", "Morphology: tokenization, stemming, lemmatization", "preprocessing", [
      ["Tokenization", "theory,step,exam"],
      ["Byte-pair encoding", ALL],
      ["Stemming and lemmatization", "theory,step,exam,trainer"],
    ]],
    ["Syntax", "Syntax: POS tagging, constituency and dependency parsing", "preprocessing", [
      ["POS tagging", "theory,exam"],
      ["HMM tagging and Viterbi", ALL],
      ["Parsing: constituency and dependency", "theory,exam,trainer"],
    ]],
    ["Meaning and extraction", "Semantics and pragmatics; Named Entity Recognition (NER) and Word Sense Disambiguation (WSD); Rule-based NLP systems and limitations", "preprocessing", [
      ["Semantics and pragmatics", TP],
      ["NER and WSD", "theory,step,exam"],
      ["Rule-based systems and their limits", "theory,trainer"],
    ]],
  ]],
  ["Statistical NLP and Text Representation", 5, true, [
    ["Statistical NLP fundamentals", "Statistical NLP fundamentals", "tfidf-ngrams", [["The statistical view of language", TP], ["Corpora, counts and probability", "theory,step,exam"]]],
    ["N-grams and language models", "N-grams and language modeling (perplexity, shared with Unit 8)", "tfidf-ngrams", [["N-grams and the Markov assumption", "theory,step,exam"], ["Estimating probabilities", "theory,dataflow,exam,trainer"], ["Smoothing", "theory,step,exam"], ["Perplexity", ALL]]],
    ["TF-IDF and vector space models", "TF-IDF and vector space models", "tfidf-ngrams", [["Bag of words and term frequency", "theory,step"], ["TF-IDF", ALL], ["The vector space model", "theory,step,exam"]]],
    ["Word embeddings", "Word embeddings: Word2Vec, GloVe, FastText", "embeddings", [["From sparse to dense vectors", "theory,exam"], ["Word2Vec: CBOW and skip-gram", ALL], ["Negative sampling", "theory,step,exam"], ["GloVe", "theory,exam"], ["FastText", "theory,exam"]]],
    ["Similarity measures", "Similarity measures: cosine similarity and semantic similarity", "embeddings", [["Cosine similarity", ALL], ["Semantic similarity", "theory,step,exam"]]],
    ["Distributional semantics", "Distributional semantics and limitations", "embeddings", [["The distributional hypothesis", TP], ["Limits of static embeddings", TP]]],
  ]],
  ["Neural Networks for NLP", 5, true, [
    ["Neural network basics", "Introduction to deep learning for NLP; Feedforward neural networks", "lstm", [["Deep learning for NLP", TP], ["Feedforward networks", "theory,step,exam"]]],
    ["Recurrent networks", "Recurrent Neural Networks (RNNs); Backpropagation Through Time (BPTT)", "lstm", [["Recurrent neural networks", "theory,dataflow,step,exam"], ["Backpropagation through time", "theory,step,exam"]]],
    ["LSTM and GRU", "Long Short-Term Memory (LSTM) and GRU networks", "lstm", [["Vanishing gradients", "theory,step,exam,trainer"], ["The LSTM cell and its gates", ALL], ["GRU", "theory,step,exam"]]],
    ["Sequence models", "Sequence modeling and sequence-to-sequence learning; Encoder-decoder architectures", "lstm", [["Sequence modeling and seq2seq", "theory,step,exam"], ["Encoder-decoder architectures", "theory,dataflow,exam"]]],
  ]],
  ["Attention Mechanisms and Transformers", 6, true, [
    ["Why attention", "Limitations of recurrent architectures; Attention mechanisms", "attention", [["Limits of recurrent architectures", TP], ["The attention mechanism", TP]]],
    ["Self-attention", "Self-attention and scaled dot-product attention; Multi-head attention; Positional encoding", "attention", [
      ["Self-attention: query, key and value", COMPUTE],
      ["Scaled dot-product attention", COMPUTE],
      ["Multi-head attention", COMPUTE],
      ["Sinusoidal positional encoding", COMPUTE],
      ["Attention maps and heatmaps", COMPUTE, "heatmaps"],
    ]],
    ["Masked, causal and cross-attention", "Self-attention variants used by the Transformer decoder: masked, causal and cross-attention", "attention", [
      ["Masked attention", COMPUTE],
      ["Causal attention for autoregressive models", COMPUTE],
      ["Cross-attention", COMPUTE],
    ]],
    ["The Transformer", "Transformer architecture; Encoder-only, decoder-only, and encoder-decoder transformers; Computational advantages of transformers", "attention", [
      ["The Transformer block", ALL],
      ["Encoder-only, decoder-only and encoder-decoder", "theory,exam"],
      ["Computational advantages of transformers", "theory,exam"],
    ]],
  ]],
  ["Foundation Models and Large Language Models", 6, true, [
    ["Pretraining paradigms", "Pretraining and fine-tuning paradigms; Masked language modeling and autoregressive modeling; Transfer learning in NLP", "foundation-rag", [
      ["Pretraining and fine-tuning", TP],
      ["Masked and autoregressive modeling", "theory,exam,trainer"],
      ["Transfer learning", TP],
      ["Parameter-efficient fine-tuning and LoRA", "theory,exam"],
    ]],
    ["Model families", "BERT, RoBERTa, GPT, T5, and LLaMA architectures", "foundation-rag", [["BERT and RoBERTa", TP], ["GPT", TP], ["T5 and LLaMA", "theory,exam"]]],
    ["Instruction tuning and trends", "Instruction tuning and alignment; Emerging trends in foundation models", "foundation-rag", [["Instruction tuning", TP], ["Alignment", TP], ["Scaling and emerging trends", TP]]],
  ]],
  ["Generative AI, Prompt Engineering, and RAG", 6, true, [
    ["Generative AI and prompting", "Fundamentals of Generative AI; Prompt engineering techniques (zero-shot, few-shot, chain-of-thought); In-context learning", "foundation-rag", [
      ["Fundamentals of generative AI", "theory,exam"],
      ["Zero-shot and few-shot prompting", COMPUTE],
      ["Chain-of-thought prompting", COMPUTE],
      ["In-context learning", "theory,exam"],
    ]],
    ["Retrieval-augmented generation", "Retrieval-Augmented Generation (RAG); Vector databases and semantic search", "foundation-rag", [
      ["Vector databases and semantic search", "theory,dataflow,exam,trainer"],
      ["Retrieval-augmented generation", "theory,dataflow,exam,trainer"],
      ["Retrieval metrics", COMPUTE],
    ]],
    ["Hallucination and grounding", "Hallucination and grounding in LLMs; LLM applications in knowledge-intensive tasks", "foundation-rag", [
      ["Hallucination", "theory,exam,trainer"],
      ["Grounding and knowledge-intensive tasks", "theory,exam"],
    ]],
  ]],
  ["NLP Applications and Multilingual NLP", 5, true, [
    ["Core applications", "Text classification and sentiment analysis; Question answering systems; Machine translation; Text summarization; Dialogue systems", "foundation-rag", [
      ["Text classification and sentiment", TP],
      ["Question answering", TP],
      ["Machine translation", TP, "evaluation"],
      ["Text summarization", TP, "evaluation"],
      ["Dialogue systems", TP],
    ]],
    ["Multilingual NLP", "Multilingual transformers (mBERT, XLM-R); Cross-lingual transfer learning; Nepali and Indic language NLP case studies", "foundation-rag", [
      ["Multilingual transformers", TP],
      ["Cross-lingual transfer", TP],
      ["Nepali and Indic NLP: Devanagari tokenisation", "theory,step,exam", "preprocessing"],
    ]],
  ]],
  ["Evaluation, Explainability, and Responsible AI", 4, true, [
    ["Evaluation metrics", "Evaluation metrics (accuracy; precision, recall, F1; BLEU; ROUGE; perplexity, taught in Unit 2)", "evaluation", [["Accuracy, precision, recall and F1", "theory,exam,trainer"], ["BLEU", ALL], ["ROUGE", ALL]]],
    ["Explainability", "Explainable NLP; Attention visualization; Feature attribution methods", "heatmaps", [["Explainable NLP", ALL], ["Attention visualization", "theory,exam,trainer"], ["Feature attribution", "theory,exam,trainer"]]],
    ["Robustness and responsible AI", "Model robustness and debugging; Fairness and transparency", "ethics", [["Robustness and debugging", TP], ["Fairness and transparency", "theory,dataflow,exam,trainer"]]],
  ]],
  ["Ethics, Safety, and Emerging Trends", 3, true, [
    ["Ethics, bias and privacy", "Ethical issues in NLP and Generative AI; Bias and fairness in language models; Privacy and data governance", "ethics", [["Ethical issues in NLP and generative AI", "theory,exam"], ["Bias and fairness in language models", "theory,dataflow,exam,trainer"], ["Privacy and data governance", "theory,exam"]]],
    ["Safety and sustainability", "AI safety and hallucination risks; Environmental impact of large-scale model training", "ethics", [["AI safety and hallucination risks", "theory,dataflow,step,exam,trainer"], ["Environmental impact of training", "theory,exam"]]],
    ["Future directions", "Future directions (multimodal LLMs; agentic AI; AI assistants)", "foundation-rag", [["Multimodal LLMs", TP], ["Agentic AI", "theory,dataflow"], ["AI assistants", TP]]],
  ]],
];

/** Old module -> the unit that replaces it. A module redirects once that unit has built: true. mock-exam never moves. */
const MODULE_UNIT = {
  preprocessing: "u1",
  embeddings: "u2",
  "tfidf-ngrams": "u2",
  lstm: "u3",
  attention: "u4",
  "foundation-rag": "u5",
  evaluation: "u8",
  heatmaps: "u8",
  ethics: "u9",
};

/** Part ids in page order; part titles/labels live in js/ui/subject.js. */
export const PART_ORDER = ALL.split(",");

const unitList = [];
const topicList = [];
const pageList = []; // path order: subjects, then the topic's Check page

RAW.forEach(([title, hours, built, topics], u) => {
  const unit = { id: `u${u + 1}`, no: u + 1, title, hours, built, topicIds: [] };
  unitList.push(unit);
  topics.forEach(([tTitle, syllabus, legacy, subjects], t) => {
    const topic = { id: `${unit.id}-${t + 1}`, no: `${u + 1}.${t + 1}`, title: tTitle, syllabus, unitId: unit.id, subjectIds: [], checkId: `${unit.id}-${t + 1}-check` };
    unit.topicIds.push(topic.id);
    topicList.push(topic);
    subjects.forEach((s, k) => {
      const [sTitle, parts = "", own] = [].concat(s);
      const page = { id: `${topic.id}-${k + 1}`, kind: "subject", no: `${topic.no}.${k + 1}`, title: sTitle, unitId: unit.id, topicId: topic.id, parts: parts ? parts.split(",") : [], legacy: own || legacy };
      topic.subjectIds.push(page.id);
      pageList.push(page);
    });
    pageList.push({ id: topic.checkId, kind: "check", no: "", title: `Check: ${tTitle}`, unitId: unit.id, topicId: topic.id, parts: [], legacy: null });
  });
});

// Exam focus: closing section, not a unit. Absent from units, topics, subjectsOf: no progress count, no studied marks.
// Own built flag (self-contained). Its topics are page groups read through topicById; view picks the builder in js/pages/focus.js.
export const focusSection = { id: "focus", no: "focus", kind: "focus", title: "Exam focus", hours: 0, built: true, topicIds: [] };
const focusTopicList = [];
const focusPage = (id, view, title, topicId, extra = {}) => ({ id, kind: `focus-${view}`, view, no: "", title, unitId: "focus", topicId, parts: [], legacy: null, css: "focus", file: "focus", ...extra });
const focusTopic = (id, title, group, extra = {}) => {
  focusSection.topicIds.push(id);
  focusTopicList.push({ id, no: "", title, syllabus: "", unitId: "focus", subjectIds: group.map((p) => p.id), checkId: null, ...extra });
  pageList.push(...group);
};

/** Page id of a focus topic: ft-qkv -> focus-qkv. */
export const focusPageId = (topicId) => `focus-${topicId.replace(/^ft-/, "")}`;

focusTopic("focus-start", "Overview", [focusPage("focus", "overview", "Exam focus: what to prepare", "focus-start")], { crumb: false });
for (const g of focusGroups) {
  const pagesOfGroup = g.topics.map((t) => focusPage(focusPageId(t.id), "topic", t.title, `focus-${g.id}`, { focusTopic: t.id }));
  focusTopic(`focus-${g.id}`, g.title, pagesOfGroup, { groupId: g.id });
}
focusTopic("focus-papers", "Sample papers", papers.map((p, i) => focusPage(`focus-paper-${i + 1}`, "paper", p.title, "focus-papers", { paper: p.id })));

export const units = unitList;
export const topics = topicList;
/** Every page in teaching order. Previous/Next walk this array. */
export const pages = pageList;
// null prototype: a route like #/constructor must miss, not hit Object.prototype
const byId = (list) => Object.assign(Object.create(null), Object.fromEntries(list.map((x) => [x.id, x])));
export const pageById = byId(pageList);
export const unitById = byId([...unitList, focusSection]);
export const topicById = byId([...topicList, ...focusTopicList]);

/** Subjects only (Check pages excluded); progress counts these. */
export const subjectsOf = (unitId) => pageList.filter((p) => p.kind === "subject" && p.unitId === unitId);

/** { prev, next } pages around id along the whole path; null at the ends. */
export function neighbours(id) {
  const i = pageList.findIndex((p) => p.id === id);
  return { prev: pageList[i - 1] ?? null, next: pageList[i + 1] ?? null };
}

/** Page id an old module link should land on, or null while that module's unit is not rebuilt. First subject of its unit. */
export function redirectFor(moduleId) {
  const unit = Object.hasOwn(MODULE_UNIT, moduleId) ? unitById[MODULE_UNIT[moduleId]] : null;
  return unit?.built ? topicById[unit.topicIds[0]].subjectIds[0] : null;
}
