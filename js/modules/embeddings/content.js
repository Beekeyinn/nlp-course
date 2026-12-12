// Glossary and Python bridges for the embeddings module. Bridge expect() calls js/core with the same inputs as the snippets.
import { analogyVector, cosine, createSgns, dot, norm, sgnsTrain, sgnsUpdate, unigramProbs } from "../../core/embeddings.js";
import { PETS, ROYAL, SGNS_HAND } from "./data.js";

export const glossary = {
  embedding: "A list of numbers that stands for a word (or another item). Words used in similar ways get similar lists.",
  "dense vector": "A short list of real numbers, such as 300, where most entries are not zero.",
  "one-hot": "A vector with a single 1 and zeros everywhere else, one slot per word in the vocabulary.",
  vocabulary: "The set of distinct words the model knows.",
  corpus: "The collection of text the model learns from.",
  "distributional hypothesis": "Words that appear in similar contexts have similar meanings. 'You shall know a word by the company it keeps.'",
  context: "The words that appear near a given word, inside a window.",
  window: "How many words to the left and right count as context.",
  "cosine similarity": "The cosine of the angle between two vectors: 1 means the same direction, 0 unrelated, −1 opposite. Length is ignored.",
  "dot product": "Multiply two vectors entry by entry and add up. Big when they point the same way and are long.",
  "euclidean distance": "The straight-line distance between two points: square the differences, add, take the square root.",
  "vector length": "How long the arrow is: the square root of the sum of its squared entries.",
  centring: "Subtracting the average of all vectors from each one, so angles are measured around the middle of the cloud.",
  "word2vec": "A family of methods that learn word vectors by predicting which words appear near which.",
  "skip-gram": "A Word2Vec model that uses the centre word to predict each word around it.",
  cbow: "Continuous bag of words: a Word2Vec model that uses the surrounding words to predict the centre word.",
  "negative sampling": "Training on one true pair plus k random wrong pairs, instead of scoring every word in the vocabulary.",
  sigmoid: "A curve that squeezes any number into the range 0 to 1: 1 divided by 1 plus e to the minus x.",
  softmax: "Turns a list of scores into positive shares that add up to 1.",
  "unigram distribution": "How often each word appears on its own. Negatives are drawn from it raised to the power 0.75.",
  "learning rate": "How big a step each update takes. Too big overshoots, too small is slow.",
  epoch: "One full pass over all training pairs.",
  loss: "A number that says how wrong the model is. Training makes it smaller.",
  gradient: "The direction in which the loss grows fastest. Training steps the other way.",
  lookup: "Picking one row out of a table by its number.",
  glove: "Global Vectors: learns word vectors by fitting the logarithm of how often word pairs co-occur in the whole corpus.",
  "co-occurrence matrix": "A table that counts how often each word appears near each other word.",
  fasttext: "Word2Vec that builds a word's vector from its character pieces, so it can handle words it never saw.",
  "n-gram": "A run of n neighbouring items. Character 3-grams of 'playing' are pla, lay, ayi, yin, ing.",
  subword: "A piece of a word, such as a character n-gram.",
  "out-of-vocabulary": "A word the model never saw in training.",
  analogy: "A pattern 'a is to b as c is to d', tested by vector arithmetic: b − a + c.",
  heatmap: "A table whose cells are coloured by their values.",
  polysemy: "One word with several related meanings, such as bank.",
  homonymy: "Different words that look the same, such as bat the animal and bat the club.",
  compositionality: "The meaning of a phrase is built from the meanings of its parts. Idioms break this.",
  idiom: "A phrase whose meaning is not the sum of its words, such as kick the bucket.",
  "static embedding": "One fixed vector per word, whatever sentence it appears in.",
  "contextual embedding": "A vector that changes with the sentence, so bank by a river and bank with a loan differ.",
  "unit vector": "A vector of length 1, made by dividing a vector by its length.",
  token: "One piece of text the model reads, usually a word.",
};

const PY_COS = `import json
import numpy as np

cat = np.array([0.4, 0.2, 0.8])
dog = np.array([0.5, 0.1, 0.7])
car = np.array([-0.7, 0.8, -0.2])

def cosine(a, b):
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))  # dot over both lengths

print(json.dumps({"dot": float(cat @ dog), "norms": [float(np.linalg.norm(cat)), float(np.linalg.norm(dog))], "cos_cat_dog": cosine(cat, dog), "cos_cat_car": cosine(cat, car)}))
`;

const PY_ANALOGY = `import json
import numpy as np

names = ["man", "woman", "boy", "girl", "king", "queen", "prince", "princess"]
V = {
    "man": [1, 7, 1], "woman": [9, 7, 1], "boy": [1, 2, 1], "girl": [9, 2, 1],
    "king": [1, 8, 8], "queen": [9, 7, 8], "prince": [1, 2, 8], "princess": [9, 2, 8],
}
V = {k: np.array(v, dtype=float) for k, v in V.items()}
target = V["king"] - V["man"] + V["woman"]  # man is to king as woman is to ?
cos = [float(V[w] @ target / (np.linalg.norm(V[w]) * np.linalg.norm(target))) for w in names]
print(json.dumps({"vector": target.tolist(), "cosines": cos}))
`;

const PY_SGNS = `import json
import numpy as np

e = np.array([1.0, 0.5])
u_pos = np.array([0.5, 1.0])
u_neg = np.array([-1.0, 0.5])
lr = 0.5

U = np.stack([u_pos, u_neg])
y = np.array([1.0, 0.0])
s = U @ e
p = 1 / (1 + np.exp(-s))
loss = float(-np.log(p[0]) - np.log(1 - p[1]))
g = p - y  # slope of the loss with respect to each score
grad_e = g @ U
print(json.dumps({
    "scores": s.tolist(), "probs": p.tolist(), "loss": loss,
    "e_new": (e - lr * grad_e).tolist(),
    "u_pos_new": (u_pos - lr * g[0] * e).tolist(),
    "u_neg_new": (u_neg - lr * g[1] * e).tolist(),
}))
`;

const PY_UNI = `import json
import numpy as np

counts = np.array([8.0, 1.0, 1.0])
w = counts ** 0.75
print(json.dumps({"probs": (w / w.sum()).tolist()}))
`;

// Mirrors js/core/embeddings.js exactly: mulberry32, same draw order. Plain Python so the 32-bit steps are visible.
const PY_SEEDED = `import json
import math

M = 0xFFFFFFFF


def make_rng(seed):
    a = [seed & M]

    def rng():  # mulberry32, every step kept to 32 bits
        a[0] = (a[0] + 0x6D2B79F5) & M
        t = a[0]
        t = ((t ^ (t >> 15)) * (t | 1)) & M
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & M)) & M
        return ((t ^ (t >> 14)) & M) / 4294967296

    return rng


def sigmoid(x):
    return 1 / (1 + math.exp(-x)) if x >= 0 else math.exp(x) / (1 + math.exp(x))


def softplus(x):
    return x + math.log1p(math.exp(-x)) if x > 0 else math.log1p(math.exp(x))


sentences = [["a", "b", "c"], ["b", "c", "d"]]
dim, window, k, lr, seed, init = 2, 1, 2, 0.2, 7, 0.5

words, counts = [], []
for s in sentences:
    for w in s:
        if w not in words:
            words.append(w)
            counts.append(0)
        counts[words.index(w)] += 1
ids = [[words.index(w) for w in s] for s in sentences]
pairs = [(s[t], s[t + o]) for s in ids for t in range(len(s)) for o in range(-window, window + 1) if o != 0 and 0 <= t + o < len(s)]
weights = [c ** 0.75 for c in counts]
total = sum(weights)
probs = [x / total for x in weights]

rng = make_rng(seed)
E = [[(rng() * 2 - 1) * init for _ in range(dim)] for _ in words]
U = [[(rng() * 2 - 1) * init for _ in range(dim)] for _ in words]


def sample():
    u, c = rng(), 0.0
    for i, p in enumerate(probs):
        c += p
        if c > u:
            return i
    return len(probs) - 1


order = list(range(len(pairs)))
history = []
for _ in range(3):
    for i in range(len(order) - 1, 0, -1):  # Fisher-Yates, same draws as the page
        j = int(rng() * (i + 1))
        order[i], order[j] = order[j], order[i]
    loss_sum = 0.0
    for idx in order:
        c, o = pairs[idx]
        negs = []
        for _ in range(k):
            i, tries = sample(), 0
            while i == o and tries < 1000:
                i, tries = sample(), tries + 1
            negs.append(i)
        targets = [o] + negs
        e = E[c]
        scores = [sum(x * y for x, y in zip(e, U[t])) for t in targets]
        ps = [sigmoid(x) for x in scores]
        loss = sum(softplus(-x if n == 0 else x) for n, x in enumerate(scores))
        g = [p - (1.0 if n == 0 else 0.0) for n, p in enumerate(ps)]
        grad_e = [sum(U[t][d] * g[n] for n, t in enumerate(targets)) for d in range(dim)]
        # all gradients use pre-update vectors, so repeated negatives accumulate
        new_u = {}
        for n, t in enumerate(targets):
            new_u[t] = [new_u.get(t, U[t])[d] - lr * (e[d] * g[n]) for d in range(dim)]
        E[c] = [e[d] - lr * grad_e[d] for d in range(dim)]
        for t, v in new_u.items():
            U[t] = v
        loss_sum += loss
    history.append(loss_sum / len(pairs))
print(json.dumps({"history": history, "E": E}))
`;

const TORCH_COS = `import json
import torch
import torch.nn.functional as F

cat = torch.tensor([0.4, 0.2, 0.8])
dog = torch.tensor([0.5, 0.1, 0.7])
car = torch.tensor([-0.7, 0.8, -0.2])
print(json.dumps({
    "dot": (cat @ dog).item(),
    "norms": [cat.norm().item(), dog.norm().item()],
    "cos_cat_dog": F.cosine_similarity(cat, dog, dim=0).item(),
    "cos_cat_car": F.cosine_similarity(cat, car, dim=0).item(),
}))
`;

const TORCH_ANALOGY = `import json
import torch
import torch.nn.functional as F

names = ["man", "woman", "boy", "girl", "king", "queen", "prince", "princess"]
rows = [[1, 7, 1], [9, 7, 1], [1, 2, 1], [9, 2, 1], [1, 8, 8], [9, 7, 8], [1, 2, 8], [9, 2, 8]]
E = torch.tensor(rows, dtype=torch.float32)
target = E[names.index("king")] - E[names.index("man")] + E[names.index("woman")]
cos = F.cosine_similarity(E, target.unsqueeze(0), dim=1)
print(json.dumps({"vector": target.tolist(), "cosines": cos.tolist()}))
`;

const TORCH_SGNS = `import json
import torch

e = torch.tensor([1.0, 0.5], requires_grad=True)
U = torch.tensor([[0.5, 1.0], [-1.0, 0.5]], requires_grad=True)  # rows: true context, negative
y = torch.tensor([1.0, 0.0])
s = U @ e
loss = torch.nn.functional.binary_cross_entropy_with_logits(s, y, reduction="sum")  # -ln s(x) - ln s(-x)
loss.backward()  # autograd gives the same gradients as p - y
lr = 0.5
with torch.no_grad():
    print(json.dumps({
        "scores": s.tolist(), "probs": torch.sigmoid(s).tolist(), "loss": loss.item(),
        "e_new": (e - lr * e.grad).tolist(),
        "u_pos_new": (U[0] - lr * U.grad[0]).tolist(),
        "u_neg_new": (U[1] - lr * U.grad[1]).tolist(),
    }))
`;

const TORCH_UNI = `import json
import torch

counts = torch.tensor([8.0, 1.0, 1.0])
w = counts ** 0.75
print(json.dumps({"probs": (w / w.sum()).tolist()}))
# torch.multinomial(w, k, replacement=True) draws the negatives
`;

const TORCH_SEEDED = `import torch

# Same algorithm with nn.Embedding tables E and U and torch.optim.SGD(lr=0.2).
# torch.manual_seed(7) uses a different random generator, so its numbers will not match the page.
# The page's seeded run is reproduced exactly by the plain Python version in the NumPy tab.
E = torch.nn.Embedding(4, 2)
U = torch.nn.Embedding(4, 2)
torch.nn.init.uniform_(E.weight, -0.5, 0.5)
torch.nn.init.uniform_(U.weight, -0.5, 0.5)
opt = torch.optim.SGD(list(E.parameters()) + list(U.parameters()), lr=0.2)

def step(center, targets, labels):  # targets: [true context, negatives...]
    s = (U(targets) * E(center)).sum(-1)
    loss = torch.nn.functional.binary_cross_entropy_with_logits(s, labels, reduction="sum")
    opt.zero_grad()
    loss.backward()
    opt.step()
    return loss.item()
`;

const R = ROYAL;
export const bridges = [
  {
    id: "q5-cosine",
    title: "Exam Q5: cosine similarity of dense vectors",
    numpy: PY_COS,
    torch: TORCH_COS,
    expect: () => ({ dot: dot(PETS.cat, PETS.dog), norms: [norm(PETS.cat), norm(PETS.dog)], cos_cat_dog: cosine(PETS.cat, PETS.dog), cos_cat_car: cosine(PETS.cat, PETS.car) }),
  },
  {
    id: "analogy",
    title: "Analogy: king − man + woman",
    numpy: PY_ANALOGY,
    torch: TORCH_ANALOGY,
    expect: () => {
      const target = analogyVector(R.man, R.king, R.woman);
      return { vector: target, cosines: Object.keys(R).map((w) => cosine(R[w], target)) };
    },
  },
  {
    id: "sgns-update",
    title: "Skip-gram: one update with one negative",
    numpy: PY_SGNS,
    torch: TORCH_SGNS,
    expect: () => {
      const r = sgnsUpdate(SGNS_HAND.e, SGNS_HAND.up, [SGNS_HAND.un], SGNS_HAND.lr);
      return { scores: r.scores, probs: r.probs, loss: r.loss, e_new: r.e, u_pos_new: r.uPos, u_neg_new: r.uNegs[0] };
    },
  },
  {
    id: "unigram-075",
    title: "Negative-sampling probabilities, counts to the 0.75",
    numpy: PY_UNI,
    torch: TORCH_UNI,
    expect: () => ({ probs: unigramProbs([8, 1, 1]) }),
  },
  {
    id: "sgns-seeded",
    title: "Seeded training run, reproduced outside the browser",
    numpy: PY_SEEDED,
    torch: TORCH_SEEDED,
    expect: () => {
      const m = createSgns("a b c\nb c d", { dim: 2, window: 1, k: 2, lr: 0.2, seed: 7 });
      sgnsTrain(m, 3);
      return { history: m.history.slice(), E: m.E };
    },
  },
];
