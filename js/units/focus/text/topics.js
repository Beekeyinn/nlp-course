// Focus topics, syllabus order. Plain data.

const s = (id, title) => ({ id, title });

export const focusGroups = [
  {
    id: "fg-u1",
    unitId: "u1",
    title: "Unit 1: Foundations of NLP and Linguistics",
    topics: [
      {
        id: "ft-tokenization",
        title: "Tokenization, stemming and lemmatization",
        why: "The standard opening essay of any NLP paper: define the three steps, compare stemming with lemmatization, and justify subword tokens.",
        subjects: [s("u1-2-1", "Tokenization"), s("u1-2-2", "Byte-pair encoding"), s("u1-2-3", "Stemming and lemmatization")],
        skills: [
          "Define tokenization, stemming and lemmatization and give one example output for each",
          "Explain why a lemmatizer needs the part of speech and why a stem can be a non-word",
          "Name over-stemming and under-stemming with an example of each",
          "Run the first merges of byte-pair encoding on a small word-count corpus and encode a new word",
          "Argue for subword tokens over whole-word vocabularies (unknown words, vocabulary size)",
        ],
      },
      {
        id: "ft-pos",
        title: "POS tagging",
        why: "Short numeric (Viterbi on two or three words) or a compare-the-methods essay; also the base for parsing and NER.",
        subjects: [s("u1-3-1", "Part-of-speech tagging"), s("u1-3-2", "The Viterbi algorithm")],
        skills: [
          "Explain why tagging is ambiguous and what a tagset such as the Penn Treebank records",
          "State the two HMM assumptions (tag depends on the previous tag; word depends on its tag)",
          "Fill a Viterbi table by hand for a three-word sentence and read off the best tag path",
          "Compare rule-based, HMM and neural taggers",
          "Compute tagging accuracy and say why a most-frequent-tag baseline matters",
        ],
      },
    ],
  },
  {
    id: "fg-u2",
    unitId: "u2",
    title: "Unit 2: Statistical NLP and Text Representation",
    topics: [
      {
        id: "ft-ngram",
        title: "N-grams and perplexity",
        why: "A hand-sized bigram calculation (probability, smoothing, perplexity) is the most predictable numeric question outside attention.",
        subjects: [s("u2-2-1", "N-grams and the Markov assumption"), s("u2-2-2", "Estimating probabilities"), s("u2-2-3", "Smoothing"), s("u2-2-4", "Perplexity")],
        skills: [
          "Write the chain rule and the bigram Markov approximation",
          "Compute maximum-likelihood bigram probabilities from a small corpus with <s> and </s>",
          "Apply add-one (add-k) smoothing and say where the probability mass comes from",
          "Compute sentence probability and perplexity, counting </s> in N",
          "Interpret perplexity as an average branching factor",
        ],
      },
      {
        id: "ft-tfidf",
        title: "TF-IDF",
        why: "Three small documents, a log table and a cosine: quick marks if you keep the standard form (log10, count / length) straight.",
        subjects: [s("u2-3-1", "Bag of words and term frequency"), s("u2-3-2", "TF-IDF"), s("u2-3-3", "The vector space model")],
        skills: [
          "Compute TF = count / length and IDF = log10(N / df) and multiply them",
          "Explain why a word in every document gets weight 0",
          "Compare TF-IDF vectors of two documents with cosine similarity",
          "State the scikit-learn differences (smoothed IDF, raw counts, L2 normalisation)",
          "Name two limitations (no order, no meaning) and the fix (embeddings)",
        ],
      },
      {
        id: "ft-word2vec",
        title: "Word2Vec",
        why: "A frequent long question: define embeddings, explain skip-gram with negative sampling, and do one tiny update.",
        subjects: [s("u2-4-1", "From sparse to dense vectors"), s("u2-4-2", "Word2Vec: CBOW and skip-gram"), s("u2-4-3", "Negative sampling")],
        skills: [
          "Explain the distributional hypothesis and why dense vectors beat one-hot vectors",
          "Contrast skip-gram with CBOW and list the (centre, context) pairs for a window",
          "Compute the scores, sigmoid probabilities and loss of one negative-sampling step",
          "Do one gradient update of the centre vector",
          "Name two limitations of static embeddings (one vector per word, unseen words)",
        ],
      },
      {
        id: "ft-cosine",
        title: "Cosine similarity",
        why: "A frequent long question, half of it: why the angle, not the length, measures meaning, plus a cosine on small vectors.",
        subjects: [s("u2-5-1", "Cosine similarity"), s("u2-5-2", "Semantic similarity")],
        skills: [
          "Write cos = a·b / (|a||b|) and compute it for 3 or 4 dimensions",
          "Explain why cosine ignores vector length and Euclidean distance does not",
          "Convert a cosine to an angle and read the extremes (1, 0, -1)",
          "Define an embedding in one precise sentence",
          "State one limitation (antonyms, frequency effects, polysemy)",
        ],
      },
    ],
  },
  {
    id: "fg-u3",
    unitId: "u3",
    title: "Unit 3: Neural Networks for NLP",
    topics: [
      {
        id: "ft-lstm",
        title: "LSTM (mathematical concepts and numerical problems)",
        why: "A classic long question: gates, equations and the long-term dependency argument; a one-step numeric is the likely variation.",
        subjects: [s("u3-2-1", "Recurrent neural networks"), s("u3-2-2", "Backpropagation through time"), s("u3-3-1", "Vanishing gradients"), s("u3-3-2", "The LSTM cell and its gates"), s("u3-3-3", "Gated recurrent units")],
        skills: [
          "Write the six LSTM equations (f, i, C-tilde, C, o, h) and say what each gate controls",
          "Compute one scalar LSTM step with sigmoid and tanh to 4 decimals",
          "Explain vanishing gradients as a product of factors below 1 and how the cell state avoids it",
          "Count parameters of an RNN, LSTM and GRU layer",
          "Compare the LSTM with the GRU",
        ],
      },
    ],
  },
  {
    id: "fg-u4",
    unitId: "u4",
    title: "Unit 4: Attention Mechanisms and Transformers",
    topics: [
      {
        id: "ft-qkv",
        title: "Query, key, value, self-attention and scaled dot-product attention",
        why: "The most likely numeric question: scores, scaling by the square root of $d_k$, softmax, weighted values.",
        subjects: [s("u4-1-2", "The attention mechanism"), s("u4-2-1", "Self-attention: query, key and value"), s("u4-2-2", "Scaled dot-product attention")],
        skills: [
          "Explain the roles of query, key and value and why three projections are used",
          "Compute scores, scaled scores, softmax weights and the output to 4 decimals",
          "Explain why scaling by the square root of $d_k$ keeps the softmax gradient alive",
          "Compute Q, K and V from embeddings and projection matrices",
          "State the $O(n^2)$ cost of self-attention in sequence length",
        ],
      },
      {
        id: "ft-mha",
        title: "Multi-head attention",
        why: "A frequent long question: why several heads, a two-head scalar example, and the single-token softmax trap.",
        subjects: [s("u4-2-3", "Multi-head attention")],
        skills: [
          "Explain why several smaller heads beat one large head (different subspaces and relations)",
          "Compute per-head outputs, concatenate them and apply $W_O$",
          "Spot the one-token trap: softmax over a single score is 1",
          "State $d_k$ = $d_{\\text{model}}$ / h and count the layer's parameters (4 $d_{\\text{model}}^2$)",
          "Say why the parameter count does not grow with the number of heads",
        ],
      },
      {
        id: "ft-pe",
        title: "Sinusoidal positional encoding",
        why: "A frequent long question: why order information is needed, why sinusoids, and the PE vector for one position.",
        subjects: [s("u4-2-4", "Sinusoidal positional encoding")],
        skills: [
          "Explain that self-attention alone ignores word order",
          "Compute PE(pos, $d_{\\text{model}}$) with the sin/cos formulas in radians to 4 decimals",
          "State the advantages of sinusoids (no parameters, any length, relative offsets by rotation)",
          "Show that PE(pos) . PE(pos + k) depends only on k",
          "Compare sinusoidal, learned and rotary position schemes",
        ],
      },
      {
        id: "ft-masked",
        title: "Masked attention",
        why: "Masks turn up inside every decoder question; the numeric is a three-key softmax with minus infinity on the pad position.",
        subjects: [s("u4-3-1", "Masked attention"), s("u4-4-1", "The Transformer block"), s("u4-4-2", "Encoder-only, decoder-only and encoder-decoder")],
        skills: [
          "Add -infinity to masked scores before the softmax and compute the resulting weights",
          "Distinguish the padding mask, the causal mask and the [MASK] token of masked language modelling",
          "Explain why zeroing scores or weights afterwards is wrong or wasteful",
          "Say why a fully masked row gives NaN",
        ],
      },
      {
        id: "ft-cross",
        title: "Cross-attention",
        why: "The link between encoder and decoder; asked as 'where do Q, K and V come from' plus a small numeric.",
        subjects: [s("u4-3-3", "Cross-attention"), s("u4-4-2", "Encoder-only, decoder-only and encoder-decoder")],
        skills: [
          "State that queries come from the decoder and keys and values from the encoder output",
          "Compute K and V from encoder states and the context vector for one decoder query",
          "Give the shape of the attention matrix (decoder length by encoder length)",
          "Name two applications (translation, summarisation, captioning)",
        ],
      },
      {
        id: "ft-causal",
        title: "Causal attention (autoregressive models)",
        why: "Explains GPT-style models; the numeric is a masked 3-token self-attention and the essay is causal versus bidirectional attention.",
        subjects: [s("u4-3-2", "Causal attention for autoregressive models"), s("u4-4-2", "Encoder-only, decoder-only and encoder-decoder"), s("u5-1-2", "Masked and autoregressive modelling")],
        skills: [
          "Write the causal mask and count the visible pairs (n(n+1)/2)",
          "Compute masked weights and outputs for a three-token sequence",
          "Explain how the mask allows parallel training and left-to-right generation",
          "Contrast causal (GPT) with bidirectional (BERT) attention",
          "Explain what a key-value cache stores and saves",
        ],
      },
    ],
  },
  {
    id: "fg-u6",
    unitId: "u6",
    title: "Unit 6: Generative AI, Prompt Engineering, and RAG",
    topics: [
      {
        id: "ft-prompting",
        title: "Zero-shot, few-shot and chain-of-thought prompting",
        why: "A definitions-plus-examples essay with a small temperature or voting calculation as the numeric twist.",
        subjects: [s("u6-1-2", "Zero-shot and few-shot prompting"), s("u6-1-3", "Chain-of-thought prompting"), s("u6-1-4", "In-context learning")],
        skills: [
          "Define zero-shot, few-shot and chain-of-thought prompting and write one prompt for each",
          "Explain in-context learning as conditioning with no weight update",
          "Apply a softmax with temperature to answer logits",
          "Compute the chance that a majority vote of independent samples is correct",
          "Name limitations (sensitivity to wording, context length, plausible wrong reasoning)",
        ],
      },
      {
        id: "ft-rag",
        title: "Architecture, vector databases and semantic search (RAG)",
        why: "The system-design essay of the paper, with retrieval metrics (precision@k, MRR, nDCG) as the numeric.",
        subjects: [s("u6-2-1", "Vector databases and semantic search"), s("u6-2-2", "Retrieval-augmented generation"), s("u6-2-3", "Retrieval metrics: Recall, Precision, MRR and nDCG")],
        skills: [
          "Draw and explain the RAG pipeline: chunk, embed, store, retrieve, augment, generate",
          "Count chunks for a document size, chunk size and overlap",
          "Rank chunks by cosine similarity and pick the top k",
          "Compute precision@k, recall@k, MRR and nDCG@k",
          "Explain approximate nearest-neighbour search and name three RAG failure modes",
        ],
      },
      {
        id: "ft-hallucination",
        title: "Hallucination and grounding",
        why: "Hallucination links Units 6 and 9; expect a define-causes-mitigations essay or a small precision and recall calculation.",
        subjects: [s("u6-3-1", "Hallucination"), s("u6-3-2", "Grounding and knowledge-intensive tasks"), s("u9-2-1", "AI safety and hallucination risks")],
        skills: [
          "Define hallucination and separate intrinsic from extrinsic",
          "Give three causes (objective, data, decoding) and three mitigations",
          "Compute groundedness as supported claims over total claims",
          "Evaluate a hallucination detector with precision, recall and F1",
        ],
      },
    ],
  },
  {
    id: "fg-u8",
    unitId: "u8",
    title: "Unit 8: Evaluation, Explainability, and Responsible AI",
    topics: [
      {
        id: "ft-bleu-rouge",
        title: "BLEU and ROUGE",
        why: "Metric questions are formula-driven and cheap to prepare: clipped precision, brevity penalty, recall-oriented overlap.",
        subjects: [s("u8-1-2", "BLEU"), s("u8-1-3", "ROUGE"), s("u7-1-3", "Machine translation"), s("u7-1-4", "Text summarization")],
        skills: [
          "Compute clipped n-gram precision, the brevity penalty and BLEU-2",
          "Explain clipping with the repeated-word example",
          "Compute ROUGE-1, ROUGE-2 and ROUGE-L (via the longest common subsequence)",
          "Explain why BLEU is precision-oriented and ROUGE recall-oriented",
          "State three weaknesses of n-gram overlap metrics",
        ],
      },
      {
        id: "ft-heatmaps",
        title: "Attention maps and heatmaps",
        why: "A frequent short essay (describe a heatmap and its applications); attention maps add a small numeric.",
        subjects: [s("u4-2-5", "Attention maps and heatmaps"), s("u8-2-2", "Attention visualization"), s("u4-2-1", "Self-attention: query, key and value")],
        skills: [
          "Describe a heatmap: grid, colour for magnitude, legend, annotation",
          "List applications: confusion matrix, correlation, co-occurrence, attention",
          "Choose sequential or diverging colour scales and explain row normalisation",
          "Compute a self-attention map and read the strongest cells",
          "Say why attention weights alone are not an explanation",
        ],
      },
      {
        id: "ft-explainability",
        title: "Explainability",
        why: "Feature attribution and 'is attention an explanation?' are the two safe talking points; occlusion gives a small numeric.",
        subjects: [s("u8-2-1", "Explainable NLP"), s("u8-2-2", "Attention visualization"), s("u8-2-3", "Feature attribution")],
        skills: [
          "Separate intrinsic from post-hoc explanation and plausibility from faithfulness",
          "Describe gradient-based, occlusion, LIME and SHAP attribution in one line each",
          "Compute an occlusion attribution for a bag-of-words classifier",
          "Argue why attention is not automatically an explanation",
        ],
      },
    ],
  },
  {
    id: "fg-u9",
    unitId: "u9",
    title: "Unit 9: Ethics, Safety, and Emerging Trends",
    topics: [
      {
        id: "ft-bias-fairness",
        title: "Bias and fairness",
        why: "Fairness gaps from two confusion tables are pure arithmetic; the essay covers sources, measurement and mitigation.",
        subjects: [s("u9-1-2", "Bias and fairness in language models"), s("u8-3-2", "Fairness and transparency")],
        skills: [
          "Compute selection rate, true-positive rate, demographic-parity and equal-opportunity gaps",
          "Apply the four-fifths (disparate impact) rule",
          "Explain why fairness criteria conflict when base rates differ",
          "Name sources of bias (data, labels, model, deployment) and mitigation steps",
          "Describe a gender direction in embeddings and debiasing by projection",
        ],
      },
    ],
  },
];

export const focusTopics = focusGroups.flatMap((g) => g.topics.map((t) => ({ ...t, groupId: g.id, unitId: g.unitId })));
export const topicById = Object.fromEntries(focusTopics.map((t) => [t.id, t]));
