// Glossary and Python bridges for the heatmaps module. Bridge expect() reads js/core with the same inputs as the snippets.
import { matmul } from "../../core/attention.js";
import { alternativeWeights, correlationMatrix, cosineMatrix, maxAbsDiff, normalise, selfAttentionMap, termDocMatrix } from "../../core/heatmaps.js";
import { ATTN_X } from "./attn.js";
import { CORR_X, DOCS, EMB } from "./apps.js";
import { SKEW } from "./normalise.js";
import { Q6_GIVEN, confusionAnswer } from "./q6.js";

export const glossary = {
  heatmap: "A picture of a matrix: each cell is painted with a colour set by its number.",
  matrix: "A grid of numbers with rows and columns.",
  legend: "The colour bar that shows which colour stands for which value.",
  "data intensity": "How much of something there is, such as how often a word occurs. Brighter means more.",
  "sequential scale": "A colour scale that runs from light to dark in one hue. Use it for amounts from low to high.",
  "diverging scale": "A colour scale with two hues that meet at a blank middle, usually zero. Use it for values that can be above or below it.",
  "categorical scale": "A set of unrelated colours that only name groups. It has no order and shows no amount.",
  "colour-blind": "Seeing some colours as the same, most often red and green. About 1 in 12 men is affected.",
  normalisation: "Rescaling numbers so they are comparable, for example to fit between 0 and 1.",
  "min-max scaling": "Subtract the smallest value and divide by the range, so everything lands between 0 and 1.",
  softmax: "Turns a list of scores into positive weights that add up to 1. Bigger scores get bigger shares.",
  logarithm: "The power a base must be raised to. It squeezes huge values together, so small ones stay visible.",
  "word-document counts": "A table with one row per word and one column per document; each cell counts how often the word appears.",
  "confusion matrix": "A table of true class against predicted class. The diagonal holds the correct answers.",
  recall: "Of the items that truly belong to a class, the share the model found.",
  precision: "Of the items the model labelled with a class, the share that really belong to it.",
  "correlation matrix": "A table of how strongly each pair of features moves together, from −1 to +1.",
  "pearson correlation": "A number from −1 to +1 for how closely two lists rise and fall together.",
  "cosine similarity": "How closely two vectors point the same way: 1 same direction, 0 at right angles, −1 opposite.",
  embedding: "A list of numbers that stands for a word.",
  query: "The question one token asks: what am I looking for?",
  key: "The label a token offers so that queries can match it.",
  "self-attention": "Attention where the queries, keys and values all come from the same sentence.",
  "attention map": "A table showing how much each token attends to each other token.",
  output: "What the attention layer passes on: the weighted blend of the value vectors.",
  temperature: "A number that divides the scores before softmax. Low is sharper, high is flatter.",
  "term-document matrix": "Another name for a word-document count table.",
};

const SPAM = confusionAnswer(Q6_GIVEN);
const S = JSON.stringify;

export const bridges = [
  {
    id: "confusion-row-normalised",
    title: "Exam Q6 worked part: confusion matrix and row-normalisation",
    numpy: `import json
import numpy as np

classes = ["S", "N"]
truth = "S S S S N N N N N N".split()
pred = "S S N S N N S N N N".split()
C = np.zeros((2, 2))
for t, p in zip(truth, pred):
    C[classes.index(t), classes.index(p)] += 1  # row = true, column = predicted
R = C / C.sum(axis=1, keepdims=True)  # each row sums to 1
print(json.dumps({"counts": C.tolist(), "row_normalised": R.tolist()}))
`,
    torch: `import json
import torch

classes = ["S", "N"]
truth = "S S S S N N N N N N".split()
pred = "S S N S N N S N N N".split()
C = torch.zeros(2, 2)
for t, p in zip(truth, pred):
    C[classes.index(t), classes.index(p)] += 1
R = C / C.sum(dim=1, keepdim=True)
print(json.dumps({"counts": C.tolist(), "row_normalised": R.tolist()}))
`,
    expect: () => ({ counts: SPAM.C, row_normalised: SPAM.R }),
  },
  {
    id: "correlation-matrix",
    title: "Correlation matrix of three features",
    numpy: `import json
import numpy as np

X = np.array(${S(CORR_X)}, dtype=float)  # rows = samples, columns = features
R = np.corrcoef(X, rowvar=False)
print(json.dumps({"r": R.tolist()}))
`,
    torch: `import json
import torch

X = torch.tensor(${S(CORR_X)}, dtype=torch.float64)
R = torch.corrcoef(X.T)  # corrcoef expects variables in rows
print(json.dumps({"r": R.tolist()}))
`,
    expect: () => ({ r: correlationMatrix(CORR_X) }),
  },
  {
    id: "cosine-matrix",
    title: "Cosine-similarity matrix of four word vectors",
    numpy: `import json
import numpy as np

V = np.array(${S(EMB)}, dtype=float)
U = V / np.linalg.norm(V, axis=1, keepdims=True)  # unit vectors
print(json.dumps({"cos": (U @ U.T).tolist()}))
`,
    torch: `import json
import torch
import torch.nn.functional as F

V = torch.tensor(${S(EMB)}, dtype=torch.float64)
U = F.normalize(V, dim=1)
print(json.dumps({"cos": (U @ U.T).tolist()}))
`,
    expect: () => ({ cos: cosineMatrix(EMB) }),
  },
  {
    id: "attention-same-output",
    title: "Two attention maps, one output",
    numpy: `import json
import numpy as np

X = np.array(${S(ATTN_X)}, dtype=float)  # Q = K = V = X
S = X @ X.T / np.sqrt(X.shape[1])
e = np.exp(S - S.max(axis=1, keepdims=True))
A = e / e.sum(axis=1, keepdims=True)

# n with n @ X = 0 and sum(n) = 0: moving weights along n keeps A @ X unchanged
n = np.linalg.svd(np.vstack([X.T, np.ones(len(X))]))[2][-1]
A2 = np.empty_like(A)
for i, w in enumerate(A):
    with np.errstate(divide="ignore", invalid="ignore"):
        lim = -w / n  # step at which each weight reaches zero
    t_hi = lim[n < 0].min()
    t_lo = lim[n > 0].max()
    t = t_hi if t_hi >= -t_lo else t_lo  # larger side
    A2[i] = np.maximum(0, w + t * n)
print(json.dumps({"weights": A.tolist(), "moved_weights": A2.tolist(), "output_gap": float(np.abs(A @ X - A2 @ X).max())}))
`,
    torch: `import json
import torch

X = torch.tensor(${S(ATTN_X)})
A = torch.softmax(X @ X.T / X.shape[1] ** 0.5, dim=-1)
n = torch.linalg.svd(torch.cat([X.T, torch.ones(1, len(X))]))[2][-1]  # null direction
A2 = []
for w in A:
    lim = -w / n
    t_hi, t_lo = lim[n < -1e-6].min(), lim[n > 1e-6].max()
    t = t_hi if t_hi >= -t_lo else t_lo
    A2.append(torch.clamp(w + t * n, min=0))
A2 = torch.stack(A2)
print(json.dumps({"weights": A.tolist(), "moved_weights": A2.tolist(), "output_gap": (A @ X - A2 @ X).abs().max().item()}))
`,
    expect: () => {
      const A = selfAttentionMap(ATTN_X);
      const moved = alternativeWeights(A.weights, ATTN_X, 1).weights;
      return { weights: A.weights, moved_weights: moved, output_gap: maxAbsDiff(A.output, matmul(moved, ATTN_X)) };
    },
  },
  {
    id: "word-frequency",
    title: "Word frequency by document",
    numpy: `import json
import re

docs = ${S(DOCS)}
toks = [re.findall(r"[a-z0-9']+", d.lower()) for d in docs]
order = list(dict.fromkeys(w for t in toks for w in t))  # first appearance
counts = [[t.count(w) for t in toks] for w in order]
top = sorted(range(len(order)), key=lambda i: (-sum(counts[i]), i))[:6]  # ties: first appearance
print(json.dumps({"vocab": [order[i] for i in top], "matrix": [counts[i] for i in top], "totals": [len(t) for t in toks]}))
`,
    torch: `import json
import re
import torch

docs = ${S(DOCS)}
toks = [re.findall(r"[a-z0-9']+", d.lower()) for d in docs]
order = list(dict.fromkeys(w for t in toks for w in t))
counts = torch.tensor([[t.count(w) for t in toks] for w in order])
top = sorted(range(len(order)), key=lambda i: (-counts[i].sum().item(), i))[:6]
print(json.dumps({"vocab": [order[i] for i in top], "matrix": counts[top].tolist(), "totals": [len(t) for t in toks]}))
`,
    expect: () => {
      const r = termDocMatrix(DOCS, { topN: 6 });
      return { vocab: r.vocab, matrix: r.M, totals: r.totals };
    },
  },
  {
    id: "normalisations",
    title: "Four normalisations of the same counts",
    numpy: `import json
import numpy as np

M = np.array(${S(SKEW)}, dtype=float)
minmax = (M - M.min()) / (M.max() - M.min())
z = M / 40.0  # temperature 40
e = np.exp(z - z.max(axis=1, keepdims=True))
softmax = e / e.sum(axis=1, keepdims=True)
log = np.log1p(M)
share = M / M.sum(axis=1, keepdims=True)
print(json.dumps({"minmax": minmax.tolist(), "rowsoftmax": softmax.tolist(), "log": log.tolist(), "rowshare": share.tolist()}))
`,
    torch: `import json
import torch

M = torch.tensor(${S(SKEW)})
minmax = (M - M.min()) / (M.max() - M.min())
softmax = torch.softmax(M / 40.0, dim=1)
log = torch.log1p(M)
share = M / M.sum(dim=1, keepdim=True)
print(json.dumps({"minmax": minmax.tolist(), "rowsoftmax": softmax.tolist(), "log": log.tolist(), "rowshare": share.tolist()}))
`,
    expect: () => ({
      minmax: normalise(SKEW, "minmax"),
      rowsoftmax: normalise(SKEW, "rowsoftmax", { tau: 40 }),
      log: normalise(SKEW, "log"),
      rowshare: normalise(SKEW, "rowshare"),
    }),
  },
];
