// Glossary and Python bridges. Bridge expect() reads js/core with the same inputs as the snippets.
import { tfidf } from "../../core/tfidf.js";
import { bigramProb, buildModel, effectiveBranching, entropy, loadedDie, perplexityCurve, sentencePerplexity, sentenceProb, sentenceTokens } from "../../core/ngram.js";
import { EX11_SENTS, EXAM_PP, LECTURER_DOCS } from "./data.js";

export const glossary = {
  corpus: "A collection of texts the model learns from or is tested on.",
  document: "One text in a corpus: here, one short sentence.",
  token: "One piece of text the model reads, here a lowercase word.",
  tokenize: "Cut a text into tokens.",
  vocabulary: "The list of distinct words in the corpus. Its size is V.",
  "count matrix": "A table with one row per document and one column per word, holding how often the word occurs there.",
  "term frequency": "How common a word is inside one document: its count divided by the number of words in that document.",
  "document frequency": "In how many different documents a word appears at least once.",
  "inverse document frequency": "How rare a word is across documents: the log of N divided by the document frequency. Rare words score high.",
  "tf-idf": "Term frequency times inverse document frequency. High when a word is common in this document but rare elsewhere.",
  log: "The logarithm: how many times you multiply the base to reach a number. Here base 10 unless said otherwise.",
  "stop word": "A very common word such as the or is that says little about a document.",
  "vector space model": "Each document becomes a vector with one number per word, so documents can be compared by geometry.",
  "cosine similarity": "The cosine of the angle between two vectors. 1 means the same direction, 0 means nothing in common.",
  "l2 norm": "The length of a vector, the square root of the sum of its squares. Dividing by it gives length 1.",
  smoothed: "Adjusted slightly so that no value is exactly zero or undefined.",
  "n-gram": "A run of n words in a row: a unigram has 1, a bigram 2, a trigram 3.",
  unigram: "A single word.",
  bigram: "Two words in a row.",
  trigram: "Three words in a row.",
  "language model": "A model that gives a probability to any sentence, or to the next word given the words before it.",
  "chain rule": "The probability of a sentence is the product of each word's probability given the words before it.",
  "markov assumption": "Only the last word or two matter when predicting the next one, so older words are ignored.",
  "maximum likelihood estimate": "Use the observed frequency as the probability: how often it happened divided by how often it could have.",
  mle: "Maximum likelihood estimate: use observed counts as probabilities.",
  "data sparsity": "Most word pairs never appear in any training text, so their counted probability is 0.",
  "boundary token": "A mark for the start of a sentence, <s>, or its end, </s>, so the first and last words get a probability too.",
  "laplace smoothing": "Add 1 to every count so no pair has probability 0: (count + 1) / (total + V).",
  "add-k smoothing": "Add a small k instead of 1 to every count: (count + k) / (total + k times V). Laplace is k = 1.",
  perplexity: "How surprised a language model is by a text: the inverse probability of the text, taken per word. Lower is better.",
  "cross-entropy": "The average surprise per word, the negative mean of the log probabilities.",
  entropy: "How unpredictable a distribution is, in bits for log base 2.",
  "branching factor": "How many equally likely choices the model is torn between at each step.",
  "loaded die": "A die that favours one face, so its outcomes are less surprising than a fair die with the same number of faces.",
  "out-of-vocabulary": "A word the model never saw in training.",
  "co-occurrence": "Two words appearing near each other, for example within one word of each other.",
  sparsity: "Most entries of a table are zero.",
  "geometric mean": "The n-th root of a product of n numbers.",
  "held-out text": "Text kept aside from training, used to test a model fairly.",
  bm25: "A ranking formula like TF-IDF that stops a word's weight growing without limit as it repeats.",
  interpolation: "Mixing the bigram and unigram probabilities with weights.",
  backoff: "Use a shorter n-gram when the longer one was never seen.",
  "kneser-ney": "A smoothing method that backs off using how many different words a word follows, not how often it occurs.",
};

const LECT = { docs: LECTURER_DOCS };

export const bridges = [
  {
    id: "tfidf-lecturer",
    title: "Lecturer's TF-IDF: five documents, IDF(cat) = 0.2218",
    numpy: `import json
import re
import numpy as np

docs = ["The cat sat.", "Dogs are great.", "The cat and dog.", "The dog barked.", "The cat is playful."]
tokens = [re.findall(r"[a-z0-9]+", d.lower()) for d in docs]
vocab = list(dict.fromkeys(w for t in tokens for w in t))  # first-appearance order
counts = np.array([[t.count(w) for w in vocab] for t in tokens], dtype=float)
tf = counts / counts.sum(axis=1, keepdims=True)  # count / words in the document
df = (counts > 0).sum(axis=0)  # documents containing each word
idf = np.log10(len(docs) / df)  # unsmoothed, base 10
w = tf * idf
print(json.dumps({"vocab": vocab, "idf": idf.tolist(), "tfidf_doc5": w[4].tolist()}))
`,
    torch: `import json
import re
import torch

docs = ["The cat sat.", "Dogs are great.", "The cat and dog.", "The dog barked.", "The cat is playful."]
tokens = [re.findall(r"[a-z0-9]+", d.lower()) for d in docs]
vocab = list(dict.fromkeys(w for t in tokens for w in t))
counts = torch.tensor([[t.count(w) for w in vocab] for t in tokens], dtype=torch.float64)
tf = counts / counts.sum(dim=1, keepdim=True)
df = (counts > 0).sum(dim=0)
idf = torch.log10(len(docs) / df)
w = tf * idf
print(json.dumps({"vocab": vocab, "idf": idf.tolist(), "tfidf_doc5": w[4].tolist()}))
`,
    expect: () => {
      const m = tfidf(LECT.docs);
      return { vocab: m.vocab, idf: m.idf, tfidf_doc5: m.tfidf[4] };
    },
  },
  {
    id: "tfidf-sklearn",
    title: "scikit-learn's TF-IDF by hand: smoothed IDF, rows of length 1",
    numpy: `import json
import re
import numpy as np

docs = ["The quick brown fox jumped over the lazy dog.", "The dog.", "The fox"]
tokens = [[w for w in re.findall(r"[a-z0-9]+", d.lower()) if len(w) > 1] for d in docs]  # one-letter words are dropped
vocab = sorted({w for t in tokens for w in t})  # alphabetical
counts = np.array([[t.count(w) for w in vocab] for t in tokens], dtype=float)
df = (counts > 0).sum(axis=0)
idf = np.log((1 + len(docs)) / (1 + df)) + 1  # smoothed
w = counts * idf
w = w / np.linalg.norm(w, axis=1, keepdims=True)  # each row to length 1
print(json.dumps({"vocab": vocab, "idf": idf.tolist(), "row1": w[0].tolist()}))
`,
    torch: `import json
import re
import torch

docs = ["The quick brown fox jumped over the lazy dog.", "The dog.", "The fox"]
tokens = [[w for w in re.findall(r"[a-z0-9]+", d.lower()) if len(w) > 1] for d in docs]
vocab = sorted({w for t in tokens for w in t})
counts = torch.tensor([[t.count(w) for w in vocab] for t in tokens], dtype=torch.float64)
df = (counts > 0).sum(dim=0)
idf = torch.log((1 + len(docs)) / (1 + df)) + 1
w = torch.nn.functional.normalize(counts * idf, p=2, dim=1)
print(json.dumps({"vocab": vocab, "idf": idf.tolist(), "row1": w[0].tolist()}))
`,
    expect: () => {
      const m = tfidf(["The quick brown fox jumped over the lazy dog.", "The dog.", "The fox"], { variant: "sklearn" });
      return { vocab: m.vocab, idf: m.idf, row1: m.tfidf[0] };
    },
  },
  {
    id: "bigram-perplexity",
    title: "Bigram probabilities, sentence probability and perplexity",
    numpy: `import json
from collections import Counter
import numpy as np

sents = ["I like NLP", "I like AI", "I love NLP"]
toks = [["<s>"] + s.lower().split() + ["</s>"] for s in sents]
bigram, context = Counter(), Counter()
for t in toks:
    for a, b in zip(t, t[1:]):
        bigram[(a, b)] += 1
        context[a] += 1  # C(a): a as the first word of a bigram
V = len({w for t in toks for w in t if w != "<s>"})

def p(a, b, k=0):
    return (bigram[(a, b)] + k) / (context[a] + k * V)

test = ["<s>", "i", "like", "nlp", "</s>"]
probs = [p(a, b) for a, b in zip(test, test[1:])]
pp = float(np.prod(probs) ** (-1 / len(probs)))  # P(W)^(-1/N)
print(json.dumps({"probs": probs, "perplexity": pp, "laplace_ai_love": p("love", "ai", 1)}))
`,
    torch: `import json
from collections import Counter
import torch

sents = ["I like NLP", "I like AI", "I love NLP"]
toks = [["<s>"] + s.lower().split() + ["</s>"] for s in sents]
bigram, context = Counter(), Counter()
for t in toks:
    for a, b in zip(t, t[1:]):
        bigram[(a, b)] += 1
        context[a] += 1
V = len({w for t in toks for w in t if w != "<s>"})

def p(a, b, k=0):
    return (bigram[(a, b)] + k) / (context[a] + k * V)

test = ["<s>", "i", "like", "nlp", "</s>"]
probs = torch.tensor([p(a, b) for a, b in zip(test, test[1:])], dtype=torch.float64)
pp = torch.exp(-torch.log(probs).mean())  # exp of the cross-entropy in nats
print(json.dumps({"probs": probs.tolist(), "perplexity": pp.item(), "laplace_ai_love": p("love", "ai", 1)}))
`,
    expect: () => {
      const m = buildModel(EXAM_PP.sents.map((s) => sentenceTokens(s, { boundary: true })));
      const t = sentenceTokens(EXAM_PP.test, { boundary: true });
      return { probs: sentenceProb(m, t).factors.map((f) => f.p), perplexity: sentencePerplexity(m, t).perplexity, laplace_ai_love: bigramProb(m, "love", "ai", 1) };
    },
  },
  {
    id: "smoothing-curve",
    title: "Add-k smoothing: perplexity of an unseen sentence for several k",
    numpy: `import json
from collections import Counter
import numpy as np

sents = ["I like NLP", "I like Python", "I like coffee", "I love NLP", "You like coffee"]
toks = [["<s>"] + s.lower().split() + ["</s>"] for s in sents]
bigram, context = Counter(), Counter()
for t in toks:
    for a, b in zip(t, t[1:]):
        bigram[(a, b)] += 1
        context[a] += 1
V = len({w for t in toks for w in t if w != "<s>"})
test = ["<s>", "you", "love", "nlp", "</s>"]

def pp(k):
    probs = [(bigram[(a, b)] + k) / (context[a] + k * V) for a, b in zip(test, test[1:])]
    return float(np.exp(-np.mean(np.log(probs))))

print(json.dumps({"V": V, "perplexity": [pp(k) for k in (0.1, 0.5, 1.0, 2.0)]}))
`,
    torch: `import json
from collections import Counter
import torch

sents = ["I like NLP", "I like Python", "I like coffee", "I love NLP", "You like coffee"]
toks = [["<s>"] + s.lower().split() + ["</s>"] for s in sents]
bigram, context = Counter(), Counter()
for t in toks:
    for a, b in zip(t, t[1:]):
        bigram[(a, b)] += 1
        context[a] += 1
V = len({w for t in toks for w in t if w != "<s>"})
test = ["<s>", "you", "love", "nlp", "</s>"]

def pp(k):
    probs = torch.tensor([(bigram[(a, b)] + k) / (context[a] + k * V) for a, b in zip(test, test[1:])], dtype=torch.float64)
    return torch.exp(-torch.log(probs).mean()).item()

print(json.dumps({"V": V, "perplexity": [pp(k) for k in (0.1, 0.5, 1.0, 2.0)]}))
`,
    expect: () => {
      const m = buildModel(EX11_SENTS.map((s) => sentenceTokens(s, { boundary: true })));
      return { V: m.V, perplexity: perplexityCurve(m, sentenceTokens("You love NLP", { boundary: true }), [0.1, 0.5, 1, 2]) };
    },
  },
  {
    id: "die-perplexity",
    title: "Perplexity as a branching factor: a loaded 6-sided die",
    numpy: `import json
import numpy as np

p = np.array([0.5] + [0.1] * 5)  # face 1 has chance 0.5
H = -(p * np.log2(p)).sum()  # entropy in bits
print(json.dumps({"entropy_bits": float(H), "perplexity": float(2**H)}))
`,
    torch: `import json
import torch

p = torch.tensor([0.5] + [0.1] * 5, dtype=torch.float64)
H = -(p * torch.log2(p)).sum()
print(json.dumps({"entropy_bits": H.item(), "perplexity": (2**H).item()}))
`,
    expect: () => {
      const p = loadedDie(6, 0.5);
      return { entropy_bits: entropy(p, 2), perplexity: effectiveBranching(p) };
    },
  },
];
