import { pageById } from "../../../js/curriculum.js";

// Concept maps per unit. Titles and numbers come from the curriculum, so they cannot drift.
// Layout: columns = how far a subject is from the start (arrows run left to right); stacked boxes link downward.
const COL = 256; // node width 184 + 72 gutter for the arrows
const ROW = 108; // node height 76 + 32 gap

const node = (id, col, row) => {
  const p = pageById[id];
  if (!p) throw new Error(`unitMaps: unknown subject "${id}"`);
  return { id, label: p.title, sub: p.no, href: `#/${id}`, position: { x: col * COL, y: row * ROW } };
};
const edge = (source, target) => ({ id: `${source}>${target}`, source, target });

const u4 = {
  // Array order = Tab order = visual reading order: column by column (x), top to bottom (y).
  nodes: [
    node("u4-1-1", 0, 0.5),
    node("u4-1-2", 0, 1.5),
    node("u4-2-1", 1, 1.5),
    node("u4-2-2", 1, 2.5),
    node("u4-2-3", 2, 0),
    node("u4-2-4", 2, 1),
    node("u4-2-5", 2, 2),
    node("u4-3-1", 2, 3),
    node("u4-3-2", 2, 4),
    node("u4-3-3", 2, 5),
    node("u4-4-1", 3, 2.5),
    node("u4-4-2", 4, 2),
    node("u4-4-3", 4, 3),
  ],
  // A feeds B = B needs A. Reasons from each subject's theory text.
  edges: [
    edge("u4-1-1", "u4-1-2"), // recurrent limits motivate attention
    edge("u4-1-2", "u4-2-1"), // soft lookup becomes Q, K, V
    edge("u4-2-1", "u4-2-2"), // Q, K, V enter the scaled dot product
    edge("u4-2-2", "u4-2-3"), // a head is one attention run
    edge("u4-2-2", "u4-2-5"), // a map draws its weights
    edge("u4-2-2", "u4-3-1"), // mask is added to its scores
    edge("u4-3-1", "u4-3-2"), // causal = mask above the diagonal
    edge("u4-2-2", "u4-3-3"), // same formula, two sequences
    edge("u4-2-3", "u4-4-1"), // block holds multi-head attention
    edge("u4-2-4", "u4-4-1"), // block input = embedding + position
    edge("u4-3-2", "u4-4-1"), // decoder self-attention is causal
    edge("u4-3-3", "u4-4-1"), // decoder reads encoder by cross-attention
    edge("u4-4-1", "u4-4-2"), // families keep parts of the block
    edge("u4-4-1", "u4-4-3"), // advantages are of the block
  ],
};

const u1 = {
  // Array order = Tab order: column by column (x), top to bottom (y).
  nodes: [
    node("u1-1-1", 0, 0),
    node("u1-1-2", 0, 1),
    node("u1-2-1", 1, 1),
    node("u1-2-2", 2, 0),
    node("u1-2-3", 2, 1),
    node("u1-3-1", 2, 2),
    node("u1-3-2", 3, 1),
    node("u1-3-3", 3, 3),
    node("u1-4-1", 4, 3),
    node("u1-4-2", 5, 2),
    node("u1-4-3", 6, 2),
  ],
  edges: [
    edge("u1-1-1", "u1-1-2"), // era, tasks and ambiguity set what the pipeline must do
    edge("u1-1-2", "u1-2-1"), // the "cut into tokens" step, in full
    edge("u1-2-1", "u1-2-2"), // subword tokens are the reason for byte-pair merges
    edge("u1-2-1", "u1-2-3"), // stems and lemmas are made from tokens
    edge("u1-2-1", "u1-3-1"), // a tagger labels tokens
    edge("u1-3-1", "u1-3-2"), // the HMM tagger is decoded by Viterbi
    edge("u1-3-1", "u1-3-3"), // a parser builds on word tags
    edge("u1-3-1", "u1-4-2"), // NER is tagging with BIO tags
    edge("u1-3-3", "u1-4-1"), // compositional meaning follows the parse tree
    edge("u1-4-1", "u1-4-2"), // word senses are what WSD chooses between
    edge("u1-4-2", "u1-4-3"), // regexes and gazetteers are the rule-based NER
  ],
};

const u2 = {
  nodes: [
    node("u2-1-1", 0, 0),
    node("u2-1-2", 0, 1),
    node("u2-2-1", 1, 0),
    node("u2-3-1", 1, 2),
    node("u2-2-2", 2, 0),
    node("u2-3-2", 2, 2),
    node("u2-2-3", 3, 0),
    node("u2-3-3", 3, 2),
    node("u2-2-4", 4, 0),
    node("u2-4-1", 4, 2),
    node("u2-5-1", 4, 3),
    node("u2-4-2", 5, 2),
    node("u2-5-2", 5, 3),
    node("u2-4-3", 6, 1),
    node("u2-4-4", 6, 2),
    node("u2-4-5", 6, 3),
    node("u2-6-1", 7, 2),
    node("u2-6-2", 7, 3),
  ],
  edges: [
    edge("u2-1-1", "u2-1-2"), // the statistical view needs corpora, counts and probability
    edge("u2-1-2", "u2-2-1"), // counts and the Markov assumption become n-grams
    edge("u2-1-2", "u2-3-1"), // word counts in a document are term frequency
    edge("u2-2-1", "u2-2-2"), // an n-gram model is estimated by counting
    edge("u2-2-2", "u2-2-3"), // zero counts are what smoothing repairs
    edge("u2-2-3", "u2-2-4"), // perplexity needs smoothed, non-zero probabilities
    edge("u2-3-1", "u2-3-2"), // TF-IDF multiplies TF by IDF
    edge("u2-3-2", "u2-3-3"), // TF-IDF weights fill the document vectors
    edge("u2-3-3", "u2-4-1"), // sparse count vectors are what dense vectors replace
    edge("u2-3-3", "u2-5-1"), // vectors are compared by cosine
    edge("u2-4-1", "u2-4-2"), // Word2Vec learns the dense vectors
    edge("u2-4-2", "u2-4-3"), // negative sampling cheapens Word2Vec training
    edge("u2-4-2", "u2-4-4"), // GloVe is set against Word2Vec
    edge("u2-4-2", "u2-4-5"), // FastText extends skip-gram with word pieces
    edge("u2-4-2", "u2-5-2"), // analogies need learned embeddings
    edge("u2-5-1", "u2-5-2"), // similarity of meaning is read with cosine
    edge("u2-4-4", "u2-6-1"), // co-occurrence counts show the company a word keeps
    edge("u2-6-1", "u2-6-2"), // limits of the one vector per word
  ],
};

const u3 = {
  nodes: [
    node("u3-1-1", 0, 0.5),
    node("u3-1-2", 1, 0.5),
    node("u3-2-1", 2, 0.5),
    node("u3-2-2", 3, 0),
    node("u3-4-1", 3, 1),
    node("u3-3-1", 4, 0),
    node("u3-3-2", 5, 0),
    node("u3-3-3", 6, 0),
    node("u3-4-2", 6, 1),
  ],
  edges: [
    edge("u3-1-1", "u3-1-2"), // the overview leads to the basic network
    edge("u3-1-2", "u3-2-1"), // an RNN adds a loop to a feedforward network
    edge("u3-2-1", "u3-2-2"), // BPTT trains the unrolled RNN
    edge("u3-2-1", "u3-4-1"), // sequence models are built from recurrent steps
    edge("u3-2-2", "u3-3-1"), // long gaps in BPTT cause vanishing gradients
    edge("u3-3-1", "u3-3-2"), // the LSTM is the remedy
    edge("u3-3-2", "u3-3-3"), // the GRU is a lighter LSTM
    edge("u3-3-2", "u3-4-2"), // the encoder and decoder run LSTM cells
    edge("u3-4-1", "u3-4-2"), // encoder-decoder is the seq2seq design
  ],
};

const u5 = {
  // Array order = Tab order: column by column (x), top to bottom (y).
  nodes: [
    node("u5-1-1", 0, 1),
    node("u5-1-2", 1, 0),
    node("u5-1-3", 1, 2),
    node("u5-2-1", 2, 0),
    node("u5-2-2", 2, 1),
    node("u5-1-4", 2, 3),
    node("u5-2-3", 3, 0.5),
    node("u5-3-1", 3, 2),
    node("u5-3-3", 4, 0.5),
    node("u5-3-2", 4, 2),
  ],
  edges: [
    edge("u5-1-1", "u5-1-2"), // the objectives are what pretraining optimises
    edge("u5-1-1", "u5-1-3"), // reusing a checkpoint is transfer
    edge("u5-1-3", "u5-1-4"), // LoRA is a transfer route
    edge("u5-1-2", "u5-2-1"), // BERT trains with masked modelling
    edge("u5-1-2", "u5-2-2"), // GPT trains autoregressively
    edge("u5-2-1", "u5-2-3"), // T5 keeps the encoder
    edge("u5-2-2", "u5-2-3"), // T5 keeps the decoder, LLaMA is decoder-only
    edge("u5-2-2", "u5-3-1"), // a base model is what instruction tuning starts from
    edge("u5-1-4", "u5-3-1"), // instruction tuning is often done with LoRA
    edge("u5-3-1", "u5-3-2"), // alignment follows instruction tuning
    edge("u5-2-3", "u5-3-3"), // the families set the sizes that scaling compares
  ],
};

const u6 = {
  // Array order = Tab order: column by column (x), top to bottom (y).
  nodes: [
    node("u6-1-1", 0, 0.5),
    node("u6-1-2", 1, 0.5),
    node("u6-1-4", 1, 1.5),
    node("u6-1-3", 2, 0),
    node("u6-2-1", 2, 1),
    node("u6-2-2", 3, 0.5),
    node("u6-3-1", 4, 0),
    node("u6-2-3", 4, 1),
    node("u6-3-2", 5, 0),
  ],
  edges: [
    edge("u6-1-1", "u6-1-2"), // prompting conditions generation
    edge("u6-1-2", "u6-1-3"), // CoT is few-shot with reasoning
    edge("u6-1-2", "u6-1-4"), // few-shot is the input side of ICL
    edge("u6-2-1", "u6-2-2"), // retrieval feeds RAG
    edge("u6-1-2", "u6-2-2"), // the RAG prompt is a prompt
    edge("u6-2-2", "u6-2-3"), // the metrics score the retriever
    edge("u6-2-2", "u6-3-1"), // RAG reduces hallucination
    edge("u6-3-1", "u6-3-2"), // grounding is the mitigation
  ],
};

const u7 = {
  // Array order = Tab order: column by column (x), top to bottom (y).
  nodes: [
    node("u7-1-1", 0, 0),
    node("u7-1-2", 0, 1),
    node("u7-1-3", 0, 2.5),
    node("u7-1-5", 1, 1),
    node("u7-1-4", 1, 3),
    node("u7-2-3", 2, 2),
    node("u7-2-1", 3, 2),
    node("u7-2-2", 4, 0),
  ],
  edges: [
    edge("u7-1-1", "u7-1-5"), // intent detection is text classification
    edge("u7-1-2", "u7-1-5"), // assistants answer questions from retrieved facts
    edge("u7-1-3", "u7-1-4"), // abstractive summaries are generated like translations
    edge("u7-1-1", "u7-2-2"), // the transferred model is a sentiment classifier
    edge("u7-1-3", "u7-2-2"), // translate-train and translate-test use translation
    edge("u7-2-3", "u7-2-1"), // script coverage sets fertility in a shared vocabulary
    edge("u7-2-1", "u7-2-2"), // a shared space makes zero-shot transfer possible
  ],
};

const u8 = {
  // Array order = Tab order: column by column (x), top to bottom (y). No arrow runs upward.
  nodes: [
    node("u8-2-1", 0, 0),
    node("u8-1-1", 0, 1.5),
    node("u8-2-2", 1, 0),
    node("u8-2-3", 1, 1),
    node("u8-1-2", 1, 3),
    node("u8-1-3", 1, 4),
    node("u8-3-1", 2, 1.5),
    node("u8-3-2", 3, 2.5),
  ],
  edges: [
    edge("u8-1-1", "u8-1-2"), // BLEU is a clipped n-gram precision
    edge("u8-1-1", "u8-1-3"), // ROUGE reports recall, precision and F1 over n-grams
    edge("u8-1-2", "u8-1-3"), // the same clipping, divided by the reference instead
    edge("u8-1-1", "u8-3-1"), // slices report the same metrics per group
    edge("u8-3-1", "u8-3-2"), // a slice by group becomes a fairness comparison
    edge("u8-2-1", "u8-2-2"), // an attention map is one family of explanation
    edge("u8-2-1", "u8-2-3"), // attribution is another, checked by the deletion test
    edge("u8-2-3", "u8-3-1"), // attribution names the words a model leans on; 8.3.1 tests them by perturbing inputs and slicing errors
    edge("u8-1-1", "u8-3-2"), // fairness metrics are built on TPR, FPR and PPV
  ],
};

const u9 = {
  // Array order = Tab order: column by column (x), top to bottom (y).
  nodes: [
    node("u9-1-1", 0, 1),
    node("u9-1-2", 1, 0),
    node("u9-1-3", 1, 1),
    node("u9-2-1", 1, 2),
    node("u9-2-2", 1, 3),
    node("u9-3-2", 2, 2),
    node("u9-3-1", 2, 3),
    node("u9-3-3", 3, 1),
  ],
  edges: [
    edge("u9-1-1", "u9-1-2"), // bias is one of the four risks
    edge("u9-1-1", "u9-1-3"), // data leakage is one of the four risks
    edge("u9-1-1", "u9-2-1"), // hallucination is one of the four risks
    edge("u9-1-3", "u9-3-3"), // assistants must keep confidential data out of public tools
    edge("u9-2-1", "u9-3-2"), // an agent acts on generated text, so an unsupported claim becomes an action
    edge("u9-3-2", "u9-3-3"), // agents are the stronger case of assistants
    edge("u9-2-1", "u9-3-1"), // describing objects that are not in an image is the same failure
    edge("u9-2-2", "u9-3-1"), // mixture of experts runs a fraction of the parameters per token
  ],
};

/** Units that have a concept map; others keep the plain topic list. */
export const unitMaps = { u1, u2, u3, u4, u5, u6, u7, u8, u9 };
