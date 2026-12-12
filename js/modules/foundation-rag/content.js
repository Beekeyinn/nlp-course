// Glossary and Python bridges for foundation-rag. Bridge expect() reads js/core with the same inputs as the snippets.
import { loraParams } from "../../core/lm.js";
import { chunkCount, dcgAt, denseRetrieval, idcgAt, mrr, ndcgAt, precisionAtK, recallAtK } from "../../core/rag.js";

export const glossary = {
  pretraining: "Training a large model on huge amounts of unlabelled text so it learns general language before any task.",
  "foundation model": "A large model pretrained on broad data that can be adapted to many tasks.",
  "fine-tuning": "Continuing to train a pretrained model on a small labelled set for one task.",
  "transfer learning": "Reusing what a model learned on one task or dataset as the starting point for another.",
  "instruction tuning": "Fine-tuning on pairs of an instruction and a good response so the model learns to follow requests.",
  alignment: "Training that steers a model towards human preferences, such as being helpful and safe.",
  lora: "Low-rank adaptation: freeze a weight matrix W0 and train two thin matrices B and A whose product is the update.",
  peft: "Parameter-efficient fine-tuning: adapt a model by training only a small number of extra numbers.",
  "masked language model": "A model trained to fill in hidden words using the words on both sides, as BERT does.",
  autoregressive: "Producing one token at a time, each conditioned on the tokens before it.",
  bigram: "A model that predicts a word from the single word before it, using counts of word pairs.",
  mask: "A matrix added to attention scores before softmax that blocks some token pairs.",
  "mask token": "The special symbol [MASK] that replaces a hidden word during masked language modelling.",
  "causal mask": "A mask that lets each token see itself and earlier tokens only.",
  "encoder-only": "A model that is only an encoder, such as BERT. It sees the whole sentence.",
  "decoder-only": "A model that is only a decoder, such as GPT. It sees only the past.",
  "cross-attention": "Attention where the queries come from the decoder and the keys and values from the encoder.",
  bert: "A transformer encoder pretrained with masked language modelling to understand text.",
  gpt: "A decoder-only transformer pretrained to predict the next word, used to generate text.",
  t5: "An encoder-decoder transformer that treats every task as text in, text out.",
  rmsnorm: "A normalisation that divides a vector by its root-mean-square, without subtracting the mean.",
  rope: "Rotary position embedding: position is a rotation of the query and key, so scores depend on distance.",
  swiglu: "A feed-forward block where a gate branch (SiLU) multiplies a second branch before a final projection.",
  untrained: "Weights that have not been learned from data, so the outputs show the mechanics but not real meaning.",
  "zero-shot prompting": "Asking the model to do a task with instructions only and no examples.",
  "few-shot prompting": "Putting a few worked examples in the prompt so the model copies their pattern.",
  "chain-of-thought": "Prompting the model to write its reasoning steps before the final answer.",
  "in-context learning": "A model adapting its answers to examples in the prompt without any change to its weights.",
  "retrieval-augmented generation": "Answering by first retrieving relevant chunks from documents, then generating from them with citations.",
  chunk: "A short piece of a document, a few sentences or words, that is embedded and retrieved on its own.",
  "tf-idf": "A word weight that is high when a word is frequent in a chunk and rare across chunks.",
  "cosine similarity": "The cosine of the angle between two vectors: 1 for the same direction, 0 for unrelated, negative for opposed.",
  hallucination: "A fluent claim that the evidence does not support.",
  "groundedness check": "A test of whether each sentence of an answer is supported by the retrieved evidence.",
  "exact search": "Comparing the query with every stored vector, so the nearest neighbours are always right.",
  "ivf index": "An inverted-file index: points are grouped into cells and a query scans only the nearest few cells.",
  nprobe: "How many cells an IVF index scans per query. More is slower and more accurate.",
  recall: "The share of the true nearest neighbours that a search returned.",
  "recall@k": "Relevant chunks found in the top K divided by the relevant chunks that exist.",
  "precision@k": "Relevant chunks found in the top K divided by K.",
  mrr: "Mean reciprocal rank: the average over queries of 1 divided by the rank of the first relevant result.",
  ndcg: "Normalised discounted cumulative gain: the DCG of a ranking divided by the DCG of the best possible order.",
  "agentic ai": "An AI system that works towards a goal with little supervision by planning, using tools and reviewing its results.",
  "approval gate": "A rule that holds a risky action, such as sending an email, until a person approves it.",
  "kv cache": "Stored keys and values of earlier tokens, reused when generating the next token.",
  "vector database": "A store that keeps embedding vectors and finds the nearest ones to a query quickly.",
  "hybrid search": "Combining keyword search and vector search, then merging the results.",
  reranking: "Rescoring the top few retrieved chunks with a more careful model to improve their order.",
  "product quantisation": "Compressing a vector into a few small codes so a large index fits in memory.",
};

const DENSE = { q: [1, 1], C: [[2, 1], [0, 3], [-1, 1]] };
const NDCG = [3, 0, 2, 1];
const HITS = [1, 0, 1, 0, 0];

export const bridges = [
  {
    id: "dense-retrieval",
    title: "Dense retrieval: cosine and top-2",
    numpy: `import json
import numpy as np

q = np.array([1.0, 1.0])
C = np.array([[2.0, 1.0], [0.0, 3.0], [-1.0, 1.0]])
cos = (C @ q) / (np.linalg.norm(C, axis=1) * np.linalg.norm(q))
top = np.argsort(-cos, kind="stable")[:2] + 1  # chunk numbers, best first
print(json.dumps({"cosines": cos.tolist(), "top": top.tolist()}))
`,
    torch: `import json
import torch
import torch.nn.functional as F

q = torch.tensor([1.0, 1.0])
C = torch.tensor([[2.0, 1.0], [0.0, 3.0], [-1.0, 1.0]])
cos = F.cosine_similarity(C, q.unsqueeze(0), dim=1)
top = torch.argsort(-cos, stable=True)[:2] + 1
print(json.dumps({"cosines": cos.tolist(), "top": top.tolist()}))
`,
    expect: () => {
      const r = denseRetrieval(DENSE.q, DENSE.C, 2);
      return { cosines: r.cosines, top: r.top.map((i) => i + 1) };
    },
  },
  {
    id: "lora-params",
    title: "LoRA trainable parameters",
    numpy: `import json

d, k, r = 4096, 4096, 8
frozen = d * k
lora = d * r + r * k
print(json.dumps({"frozen": frozen, "lora": lora, "percent": 100 * lora / frozen}))
`,
    torch: `import json
import torch

d, k, r = 4096, 4096, 8
B = torch.zeros(d, r)  # trainable, d x r
A = torch.zeros(r, k)  # trainable, r x k
lora = B.numel() + A.numel()
print(json.dumps({"frozen": d * k, "lora": lora, "percent": 100 * lora / (d * k)}))
`,
    expect: () => ({ frozen: 4096 * 4096, lora: loraParams(4096, 4096, 8), percent: (100 * loraParams(4096, 4096, 8)) / (4096 * 4096) }),
  },
  {
    id: "chunk-count",
    title: "Chunk stride and count",
    numpy: `import json
import math

length, size, overlap = 1000, 200, 50
stride = size - overlap
count = 1 if length <= size else 1 + math.ceil((length - size) / stride)
print(json.dumps({"stride": stride, "count": count}))
`,
    torch: `import json
import torch

length, size, overlap = 1000, 200, 50
stride = size - overlap
x = torch.arange(length)
windows = x.unfold(0, size, stride)  # full windows only
count = windows.shape[0] + (1 if (length - size) % stride else 0)  # one more for the short tail
print(json.dumps({"stride": stride, "count": count}))
`,
    expect: () => ({ stride: 150, count: chunkCount(1000, 200, 50) }),
  },
  {
    id: "retrieval-metrics",
    title: "Recall, Precision, MRR and nDCG",
    numpy: `import json
import numpy as np

hits = np.array([1, 0, 1, 0, 0])
recall = hits.sum() / 2  # 2 relevant chunks exist
precision = hits.sum() / 5
ranks = np.array([1, 2, 4])
mrr = (1.0 / ranks).mean()
rel = np.array([3, 0, 2, 1])
disc = np.log2(np.arange(2, len(rel) + 2))
dcg = ((2.0**rel - 1) / disc).sum()
idcg = ((2.0 ** np.sort(rel)[::-1] - 1) / disc).sum()
print(json.dumps({"recall": float(recall), "precision": float(precision), "mrr": float(mrr), "dcg": float(dcg), "idcg": float(idcg), "ndcg": float(dcg / idcg)}))
`,
    torch: `import json
import torch

hits = torch.tensor([1.0, 0.0, 1.0, 0.0, 0.0])
ranks = torch.tensor([1.0, 2.0, 4.0])
rel = torch.tensor([3.0, 0.0, 2.0, 1.0])
disc = torch.log2(torch.arange(2, len(rel) + 2).float())
dcg = ((2**rel - 1) / disc).sum()
idcg = ((2 ** torch.sort(rel, descending=True).values - 1) / disc).sum()
print(json.dumps({"recall": (hits.sum() / 2).item(), "precision": (hits.sum() / 5).item(), "mrr": (1 / ranks).mean().item(), "dcg": dcg.item(), "idcg": idcg.item(), "ndcg": (dcg / idcg).item()}))
`,
    expect: () => ({
      recall: recallAtK(HITS, 5, 2),
      precision: precisionAtK(HITS, 5),
      mrr: mrr([1, 2, 4]),
      dcg: dcgAt(NDCG, 4),
      idcg: idcgAt(NDCG, 4),
      ndcg: ndcgAt(NDCG, 4),
    }),
  },
];
