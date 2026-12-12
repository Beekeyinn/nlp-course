// Glossary and Python bridges for the attention module. Bridge expect() reads js/core with the same inputs as the snippets.
import { attention, causalMask, multiHeadScalar, positionalEncoding, scoresToWeights } from "../../core/attention.js";

export const glossary = {
  attention: "A way for each word to take a weighted blend of information from other words, with bigger weights for better matches.",
  "self-attention": "Attention where the queries, keys and values all come from the same sentence.",
  "cross-attention": "Attention where the queries come from one sequence (the decoder) and the keys and values from another (the encoder).",
  query: "The question one token asks: what am I looking for?",
  key: "The label a token offers so that queries can match it.",
  value: "The content a token hands over when it is chosen.",
  token: "One piece of text the model reads, usually a word or part of a word.",
  embedding: "A list of numbers that stands for a token.",
  softmax: "Turns a list of scores into positive weights that add up to 1. Bigger scores get bigger shares.",
  "dot product": "Multiply two lists entry by entry and add the results. Large when the two point the same way.",
  "d_k": "How many numbers each query and key vector holds.",
  "scaled dot-product attention": "Attention whose scores are dot products divided by the square root of d_k.",
  variance: "How spread out numbers are around their average.",
  saturation: "When softmax is so lopsided that one weight is almost 1 and all the others are almost 0.",
  gradient: "How much the loss changes when a number changes. Learning follows it.",
  "vanishing gradient": "A gradient so close to zero that the weights barely change, so learning stalls.",
  jacobian: "The table of all partial derivatives of a function's outputs with respect to its inputs.",
  temperature: "A number that divides the scores before softmax. Low is sharper, high is flatter.",
  head: "One attention with its own projection matrices. Several run in parallel.",
  "multi-head attention": "Several attentions run in parallel with different projections, then joined.",
  concatenation: "Placing vectors side by side to make a longer vector.",
  "w_o": "The output matrix that mixes the concatenated heads back to d_model numbers.",
  projection: "Multiplying by a learned matrix to get a new view of the same vector.",
  "positional encoding": "A vector added to each embedding so the model knows where the token sits in the sentence.",
  sinusoidal: "Built from sine and cosine waves of different wavelengths.",
  wavelength: "How many positions it takes a wave to repeat.",
  rotation: "Turning a point around the origin by an angle without changing its distance from it.",
  extrapolation: "Working on inputs longer or larger than anything seen in training.",
  "learned positional encoding": "A table of position vectors with one row per position, trained like any other weights.",
  radian: "A unit of angle. A full turn is 2π radians. Calculators must be in radian mode for this course.",
  mask: "A matrix added to the scores before softmax that blocks some token pairs.",
  "causal mask": "A mask that lets each token see itself and earlier tokens only.",
  renormalise: "Rescale numbers so they add up to 1 again.",
  "kv cache": "Stored keys and values of earlier tokens, reused when generating the next token.",
  encoder: "The part of a transformer that reads the whole input and builds a representation of it.",
  decoder: "The part of a transformer that produces the output one token at a time.",
  "encoder-only": "A model that is only an encoder, such as BERT. It sees the whole sentence.",
  "decoder-only": "A model that is only a decoder, such as GPT. It sees only the past.",
  "encoder-decoder": "A model with both parts, such as T5, used for translation and summaries.",
  "residual connection": "Adding a layer's input back to its output so information and gradients can skip the layer.",
  "layer normalisation": "Rescaling each token's vector to mean 0 and variance 1.",
  "feed-forward network": "A small network applied to every token on its own: widen, keep the positives, narrow back.",
  "add & norm": "A residual connection followed by layer normalisation.",
  logits: "Raw scores before softmax.",
  autoregressive: "Producing one token at a time, each conditioned on the tokens before it.",
  "attention map": "A table showing how much each token attends to each other token.",
  flashattention: "A way to compute attention in small tiles in fast memory so the full n by n table is never stored.",
  untrained: "Weights that have not been learned from data, so the outputs show the mechanics but not real meaning.",
};

const Q1 = { q: [[2, 1]], K: [[1, 0], [0, 1]], V: [[3, 2], [1, 4]] };
const S4 = [[2, 1, 0], [1, 2, 0], [0, 1, 3]];
const Q3 = [{ wq: 2, wk: 1, wv: 1 }, { wq: 1, wk: 2, wv: 3 }];

export const bridges = [
  {
    id: "q1-scaled-attention",
    title: "Exam Q1: scaled dot-product attention",
    numpy: `import json
import numpy as np

Q = np.array([[2.0, 1.0]])
K = np.array([[1.0, 0.0], [0.0, 1.0]])
V = np.array([[3.0, 2.0], [1.0, 4.0]])
d_k = Q.shape[-1]

scores = Q @ K.T
scaled = scores / np.sqrt(d_k)
e = np.exp(scaled - scaled.max(axis=-1, keepdims=True))  # subtract max: stable
weights = e / e.sum(axis=-1, keepdims=True)
output = weights @ V
print(json.dumps({"scores": scores[0].tolist(), "scaled": scaled[0].tolist(), "weights": weights[0].tolist(), "output": output[0].tolist()}))
`,
    torch: `import json
import torch

Q = torch.tensor([[2.0, 1.0]])
K = torch.tensor([[1.0, 0.0], [0.0, 1.0]])
V = torch.tensor([[3.0, 2.0], [1.0, 4.0]])
d_k = Q.shape[-1]

scores = Q @ K.transpose(-2, -1)
scaled = scores / d_k**0.5
weights = torch.softmax(scaled, dim=-1)
output = weights @ V
print(json.dumps({"scores": scores[0].tolist(), "scaled": scaled[0].tolist(), "weights": weights[0].tolist(), "output": output[0].tolist()}))
`,
    expect: () => {
      const r = attention(Q1.q[0], Q1.K, Q1.V);
      return { scores: r.scores, scaled: r.scaled, weights: r.weights, output: r.output };
    },
  },
  {
    id: "q2-positional-encoding",
    title: "Exam Q2: sinusoidal positional encoding",
    numpy: `import json
import numpy as np

pos, d_model = 2, 4
i = np.arange(d_model // 2)
angle = pos / 10000 ** (2 * i / d_model)  # radians
pe = np.empty(d_model)
pe[0::2] = np.sin(angle)  # even dimensions: sine
pe[1::2] = np.cos(angle)  # odd dimensions: cosine
print(json.dumps({"pe": pe.tolist()}))
`,
    torch: `import json
import torch

pos, d_model = 2, 4
i = torch.arange(d_model // 2)
angle = pos / 10000 ** (2 * i / d_model)
pe = torch.zeros(d_model)
pe[0::2] = torch.sin(angle)
pe[1::2] = torch.cos(angle)
print(json.dumps({"pe": pe.tolist()}))
`,
    expect: () => ({ pe: positionalEncoding(2, 4) }),
  },
  {
    id: "q3-multi-head",
    title: "Exam Q3: two scalar heads",
    numpy: `import json
import numpy as np

x = 3.0
heads = [(2.0, 1.0, 1.0), (1.0, 2.0, 3.0)]  # (W_Q, W_K, W_V)
weights, outputs = [], []
for wq, wk, wv in heads:
    q, k, v = x * wq, x * wk, x * wv
    scores = np.array([q * k])  # one token: one score
    e = np.exp(scores - scores.max())
    w = e / e.sum()  # softmax over one score is exactly 1
    weights.append(float(w[0]))
    outputs.append(float(w[0] * v))
print(json.dumps({"weights": weights, "concat": outputs}))
`,
    torch: `import json
import torch

x = 3.0
heads = [(2.0, 1.0, 1.0), (1.0, 2.0, 3.0)]
weights, outputs = [], []
for wq, wk, wv in heads:
    q, k, v = x * wq, x * wk, x * wv
    w = torch.softmax(torch.tensor([q * k]), dim=-1)
    weights.append(w[0].item())
    outputs.append((w[0] * v).item())
print(json.dumps({"weights": weights, "concat": outputs}))
`,
    expect: () => {
      const r = multiHeadScalar(3, Q3);
      return { weights: r.heads.map((hd) => hd.weight), concat: r.concat };
    },
  },
  {
    id: "causal-mask",
    title: "Causal mask: weights of a 3 token decoder",
    numpy: `import json
import numpy as np

S = np.array([[2.0, 1.0, 0.0], [1.0, 2.0, 0.0], [0.0, 1.0, 3.0]])
d_k = 2
mask = np.triu(np.full(S.shape, -np.inf), k=1)  # -inf above the diagonal, 0 elsewhere
z = S / np.sqrt(d_k) + mask
e = np.exp(z - z.max(axis=-1, keepdims=True))
weights = e / e.sum(axis=-1, keepdims=True)
print(json.dumps({"weights": weights.tolist()}))
`,
    torch: `import json
import torch

S = torch.tensor([[2.0, 1.0, 0.0], [1.0, 2.0, 0.0], [0.0, 1.0, 3.0]])
d_k = 2
allowed = torch.tril(torch.ones_like(S)).bool()
z = (S / d_k**0.5).masked_fill(~allowed, float("-inf"))
print(json.dumps({"weights": torch.softmax(z, dim=-1).tolist()}))
`,
    expect: () => ({ weights: scoresToWeights(S4, 2, { mask: causalMask(3) }).weights }),
  },
];
