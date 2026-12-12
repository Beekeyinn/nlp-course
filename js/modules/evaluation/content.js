// Glossary and Python bridges for the evaluation module. Bridge expect() reads js/core with the same inputs as the snippets.
import { confusionStats, evalTokens, prf, rougeL } from "../../core/evaluation.js";
import { CONF, DOCX_BLEU2, ENTITY, ROUGE_PAIR, runBleu } from "./data.js";

export const glossary = {
  evaluation: "Measuring how good a system's output is, with a number you can compare.",
  precision: "Of the items the system returned, the share that were right: TP / (TP + FP).",
  recall: "Of the items that were there to find, the share the system found: TP / (TP + FN).",
  "f1-score": "One number that joins precision and recall: their harmonic mean, 2PR / (P + R).",
  "f-beta": "F-score with a dial β. β above 1 counts recall more, below 1 counts precision more.",
  "harmonic mean": "An average that is dragged toward the smaller number, so a score is high only when both are high.",
  "confusion matrix": "A table of counts: row = true class, column = predicted class.",
  "true positive": "An item of the class that the system also labelled with that class.",
  "false positive": "An item the system labelled with the class although it belongs elsewhere.",
  "false negative": "An item of the class that the system missed.",
  "one-vs-rest": "Scoring one class by treating every other class as 'not this class'.",
  "micro-average": "Add up TP, FP and FN over all classes first, then compute the score. Big classes dominate.",
  "macro-average": "Compute the score for each class, then take the plain mean. Every class counts the same.",
  accuracy: "The share of all items labelled correctly.",
  bleu: "A score for machine translation: how many of the candidate's n-grams also appear in a reference, with a penalty for being too short.",
  candidate: "The text the system produced and that we want to score.",
  reference: "A trusted human-written text that the candidate is compared with.",
  "n-gram": "A run of n words in a row. A 2-gram (bigram) is two neighbouring words.",
  clipping: "Giving a candidate n-gram credit only up to the number of times it occurs in the reference.",
  "modified precision": "Clipped n-gram matches divided by the candidate's n-gram count. This is P_n.",
  "brevity penalty": "A factor below 1 that punishes a candidate shorter than the reference.",
  "geometric mean": "The n-th root of a product of n numbers. If one number is 0, the result is 0.",
  smoothing: "Replacing a zero precision by a small positive number so BLEU does not collapse to 0.",
  rouge: "A family of recall-oriented scores for summaries: how much of the reference the candidate covers.",
  "rouge-n": "Shared n-grams divided by the n-grams in the reference.",
  "rouge-l": "Scores a candidate with the longest common subsequence against the reference.",
  subsequence: "Words kept in their original order but not necessarily next to each other.",
  lcs: "Longest common subsequence: the longest list of words that appears, in order, in both texts.",
  "dynamic programming": "Solving a problem by filling a table where each cell is built from cells already filled.",
  traceback: "Walking back from the last table cell to the first to recover which words matched.",
  perplexity: "How surprised a language model is by a text. Lower is better. It is the inverse probability per word.",
  "cross-entropy": "The average number of bits a model needs per word of a text.",
  "machine translation": "Turning text from one language into another with a program.",
  summarisation: "Shrinking a long text into a short one that keeps its main points.",
  tokenise: "Cut a text into word pieces (tokens). Here: lowercase words with punctuation dropped.",
};

const pyBleu = `import json
from collections import Counter
import numpy as np

cand = "I love beautiful Nepal".lower().split()
ref = "I really love beautiful Nepal".lower().split()
N = 2

def grams(t, n):
    return Counter(tuple(t[i:i + n]) for i in range(len(t) - n + 1))

p = []
for n in range(1, N + 1):
    c, r = grams(cand, n), grams(ref, n)
    clipped = sum(min(v, r[g]) for g, v in c.items())  # Counter gives 0 for a missing key
    p.append(clipped / sum(c.values()))
bp = 1.0 if len(cand) >= len(ref) else float(np.exp(1 - len(ref) / len(cand)))
bleu = bp * float(np.exp(np.mean(np.log(p))))  # mean of logs = sum of w_n log P_n with w_n = 1/N
print(json.dumps({"p": p, "bp": bp, "bleu": bleu}))
`;

const pyBleuTorch = `import json
from collections import Counter
import torch

cand = "I love beautiful Nepal".lower().split()
ref = "I really love beautiful Nepal".lower().split()
N = 2

def grams(t, n):
    return Counter(tuple(t[i:i + n]) for i in range(len(t) - n + 1))

p = []
for n in range(1, N + 1):
    c, r = grams(cand, n), grams(ref, n)
    p.append(sum(min(v, r[g]) for g, v in c.items()) / sum(c.values()))
p = torch.tensor(p)
bp = 1.0 if len(cand) >= len(ref) else torch.exp(torch.tensor(1 - len(ref) / len(cand))).item()
bleu = bp * torch.exp(torch.log(p).mean()).item()
print(json.dumps({"p": p.tolist(), "bp": bp, "bleu": bleu}))
`;

export const bridges = [
  {
    id: "bleu-2",
    title: "BLEU-2 for the lecturer's docx example",
    numpy: pyBleu,
    torch: pyBleuTorch,
    expect: () => {
      const r = runBleu(DOCX_BLEU2);
      return { p: r.orders.map((o) => o.p), bp: r.bp, bleu: r.bleu };
    },
  },
  {
    id: "prf-entities",
    title: "Precision, recall and F1 for the tagger example",
    numpy: `import json

found, correct, missed = 8, 6, 4
tp, fp, fn = correct, found - correct, missed
precision = tp / (tp + fp)
recall = tp / (tp + fn)
f1 = 2 * precision * recall / (precision + recall)  # harmonic mean
print(json.dumps({"precision": precision, "recall": recall, "f1": f1}))
`,
    torch: `import json
import torch

tp, fp, fn = torch.tensor([6.0, 2.0, 4.0])
precision = tp / (tp + fp)
recall = tp / (tp + fn)
f1 = 2 * precision * recall / (precision + recall)
print(json.dumps({"precision": precision.item(), "recall": recall.item(), "f1": f1.item()}))
`,
    expect: () => {
      const r = prf(ENTITY.correct, ENTITY.found - ENTITY.correct, ENTITY.missed);
      return { precision: r.precision, recall: r.recall, f1: r.f };
    },
  },
  {
    id: "confusion-averages",
    title: "Per-class, micro and macro scores from a confusion matrix",
    numpy: `import json
import numpy as np

M = np.array([[9, 1, 0], [3, 4, 1], [1, 3, 2]], dtype=float)  # rows true, columns predicted
tp = np.diag(M)
fp = M.sum(axis=0) - tp
fn = M.sum(axis=1) - tp
p, r = tp / (tp + fp), tp / (tp + fn)
f1 = 2 * p * r / (p + r)
micro_f1 = tp.sum() / (tp.sum() + fp.sum())  # pooled: micro P = micro R = micro F1
print(json.dumps({"precision": p.tolist(), "recall": r.tolist(), "f1": f1.tolist(), "micro_f1": micro_f1, "macro_f1": f1.mean()}))
`,
    torch: `import json
import torch

M = torch.tensor([[9.0, 1, 0], [3, 4, 1], [1, 3, 2]])
tp = M.diagonal()
fp = M.sum(dim=0) - tp
fn = M.sum(dim=1) - tp
p, r = tp / (tp + fp), tp / (tp + fn)
f1 = 2 * p * r / (p + r)
micro_f1 = (tp.sum() / (tp.sum() + fp.sum())).item()
print(json.dumps({"precision": p.tolist(), "recall": r.tolist(), "f1": f1.tolist(), "micro_f1": micro_f1, "macro_f1": f1.mean().item()}))
`,
    expect: () => {
      const s = confusionStats(CONF);
      return {
        precision: s.classes.map((c) => c.precision),
        recall: s.classes.map((c) => c.recall),
        f1: s.classes.map((c) => c.f),
        micro_f1: s.micro.f,
        macro_f1: s.macro.f,
      };
    },
  },
  {
    id: "rouge-l",
    title: "ROUGE-L from an LCS table",
    numpy: `import json
import numpy as np

ref = "the cat sat on the mat".split()
cand = "the mat sat on the cat".split()
L = np.zeros((len(ref) + 1, len(cand) + 1), dtype=int)  # row 0 and column 0 stay 0
for i, a in enumerate(ref, 1):
    for j, b in enumerate(cand, 1):
        L[i, j] = L[i - 1, j - 1] + 1 if a == b else max(L[i - 1, j], L[i, j - 1])
lcs = int(L[-1, -1])
recall, precision = lcs / len(ref), lcs / len(cand)
f1 = 2 * precision * recall / (precision + recall)
print(json.dumps({"lcs": lcs, "recall": recall, "precision": precision, "f1": f1}))
`,
    torch: `import json
import torch

ref = "the cat sat on the mat".split()
cand = "the mat sat on the cat".split()
L = torch.zeros(len(ref) + 1, len(cand) + 1, dtype=torch.long)
for i, a in enumerate(ref, 1):
    for j, b in enumerate(cand, 1):
        L[i, j] = L[i - 1, j - 1] + 1 if a == b else torch.maximum(L[i - 1, j], L[i, j - 1])
lcs = L[-1, -1].item()
recall, precision = lcs / len(ref), lcs / len(cand)
f1 = 2 * precision * recall / (precision + recall)
print(json.dumps({"lcs": lcs, "recall": recall, "precision": precision, "f1": f1}))
`,
    expect: () => {
      const r = rougeL(evalTokens(ROUGE_PAIR.cand), evalTokens(ROUGE_PAIR.ref));
      return { lcs: r.lcs, recall: r.recall, precision: r.precision, f1: r.f };
    },
  },
];
