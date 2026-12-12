# Exam analysis

Source: `class_materials/sample questions.jpg` (phone screenshot of `NLP_KU_Exam.pdf`).

## Header
- Kathmandu University, Department of Artificial Intelligence, Natural Language Processing (AIAC 536).
- Total marks: 50. Duration: 90 minutes. Date: 21.11.2025, 5:30–7:00 pm.
- Instruction: "Attempt any 5 Questions." Six questions are printed.
- Per-question marks are not stated. Inference: 50 / 5 = 10 marks each, about 18 minutes per question.

## Questions (verbatim)

**Q1.** Explain why transformers use **scaled dot-product attention** instead of simple dot-product attention. Discuss the role of the scaling factor √d_k and its effect on gradient stability.
Compute the attention output, given: Q = [2, 1], K = [[1, 0], [0, 1]], V = [[3, 2], [1, 4]], d_k = 2.

**Q2.** Explain why transformers need **positional encoding** and highlight advantage of **sinusoidal** positional encodings.
Given: PE(pos,2i) = sin(pos / 10000^(2i/d)), PE(pos,2i+1) = cos(pos / 10000^(2i/d)).
Compute the positional encoding vector for **position = 2** and **model dimension 4**.

**Q3.** Why do transformers use **multi-head attention** instead of a single head? Explain how multiple heads improve representational power. A transformer has 2 attention heads (attention dim = 1). Token embedding is scalar: x = 3, projection weights as below:
Head 1: W_Q = 2, W_K = 1, W_V = 1.
Head 2: W_Q = 1, W_K = 2, W_V = 3.
Compute each head's attention output and concatenate results.

**Q4.** Describe the various gates in a Long Short-Term Memory (LSTM) network along with their corresponding mathematical formulations. Additionally, explain how an LSTM is able to capture and maintain long-term dependencies in sequential data.

**Q5.** Define embeddings in the context of machine learning and NLP, and explain how cosine similarity reflects semantic similarity between vectors.

**Q6.** Describe the concept of a heatmap and its applications in representing data intensity or relationships.

## Command words and split

| Q | Command words | Type | Topic (module) |
|---|---|---|---|
| Q1 | explain, discuss, compute | theory + numeric | scaled dot-product attention (M1) |
| Q2 | explain, highlight, compute | theory + numeric | sinusoidal PE (M1) |
| Q3 | why, explain, compute, concatenate | theory + numeric | multi-head attention (M1) |
| Q4 | describe, explain | theory (formulas expected) | LSTM gates (M2) |
| Q5 | define, explain | theory | embeddings, cosine similarity (M3) |
| Q6 | describe | theory | heatmaps (M4) |

Three numeric-plus-theory questions, three pure theory. All numeric work is in Unit 4 (attention).

## Numeric scale
- 1 query token, 1–2 key tokens; vectors of dimension 1–4; scalar embeddings allowed.
- Answers to 4 decimals; trig in radians (sin 2 = 0.9093).
- Expected answers: Q1 weights [0.6698, 0.3302], output [2.3396, 2.6604] when weights are rounded first (exact: [2.3395, 2.6605]); Q2 [0.9093, −0.4161, 0.0200, 0.9998]; Q3 head1 = 3, head2 = 9, concat [3, 9] (softmax over one score is 1).

## Style rules for generated questions
- Open with "Explain why…" or "Describe…", then "Compute…, given:" with matrices written inline.
- Keep numbers small integers; results need only a calculator.
- Each theory part names the bolded concept and asks for a mechanism (why it helps, what breaks without it).
