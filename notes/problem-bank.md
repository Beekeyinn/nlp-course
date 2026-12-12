# Problem bank

Course: KU AIAC 536 NLP. Every worked example, exercise, assignment item, quiz and exam question found in `class_materials/`, with the original numbers. Recomputed answers were done in Python (numpy); values are rounded to 4 decimals, trig in radians.

Source page/slide numbers refer to the `=== page N ===` / `=== slide N ===` markers in `notes/raw/<file>.txt`. Items that came from images say so.

Item fields: id, source, type, question, given, source answer, recomputed answer. "Match" means the recomputation agrees with the source to the precision the source printed.

## Flagged source errors and conventions (read first)

| Where | Problem | Correct value |
|---|---|---|
| `2_exercises.pdf` p.4 Ex 6 (PB-tfidf-ngrams-06) | Source shows P(NLP\|like)=0.4, P(Python\|like)=0.3, P(coffee\|like)=0.2. The corpus has "like" followed by NLP, Python, coffee once each. | 1/3 = 0.3333 each |
| `2_exercises.pdf` p.3-4 Ex 5 (PB-tfidf-ngrams-05) | Expected output cat 0.50, dog 0.40, bird 0.20 (sums to 1.1, not a distribution). | Laplace with V=3: 0.4545, 0.3636, 0.1818 |
| `2_exercises.pdf` p.2 Ex 3 (PB-tfidf-ngrams-03) | Example matrix has on-mat = 1 and mat-on = 1. "on" and "mat" are never adjacent. | on row [1,0,1,0,0], mat row [1,0,0,0,0] |
| `Word EmbeddingTutorial_carlemelon.pdf` p.3 | Analogy arithmetic uses man=[1,7,0], woman=[9,7,0] but the coordinate table gives Royalty=1 for both. Result [9,8,8] is the same either way. | [9,8,8] -> queen |
| `Embeddings_Fundamentals of NLP.pdf` p.28 TF-IDF output (PB-tfidf-ngrams-12) | Printed 2-document sklearn output (0.3404 / 0.4346 for doc 1) cannot be reproduced with sklearn defaults. | doc 1: 0.3015 for the 7 single words, 0.6030 for "the" |
| `Embeddings_Fundamentals of NLP.pdf` p.24 | TF("the")=2/7 and 3/12 only work if "." counts as a token. The words alone give 2/6 and 3/11. | Convention note, not an arithmetic error |
| `Word Embeddings in NLP.pdf` p.15 | FastText output lines are printed with the label "Word2Vec". | Label error only; values not recomputable |
| `Transformer_Lecture_20_Slides.pptx` slide 23 | Context printed [1.696, 0.254]; exact is [1.6964, 0.2535] (0.2535 rounds to 0.253 from the unrounded 0.25348). | Minor rounding |
| RAG deck/notes | Similarity of chunk C31 is 0.67 in notes section 5 and 0.66 in section 10 / slide 10. Recall@k is "fraction of relevant found" in the pptx but "at least one relevant" in the docx. | Pick one definition; the pptx (fraction) is the numeric one |
| `Intro_to_Neural_Networks_for_NLP_and_RNNs_1.pptx` slide 15 | Sequences of 5 and 10 steps are padded to "max length 5"; a max length of 5 would truncate the 10-step sequence. | Pad to 10 to keep all steps |
| `Complete_SGNS_Lecture_Slides.pptx` slide 9 vs carlemelon p.10 | K negatives "typically 5-20" vs "5 to 10". | Variants in the sources, both stated |

Notation conventions for recomputation:
- IDF: the 5-document example (`Embeddings_Fundamentals`) uses log base 10. The sklearn output uses ln((1+n)/(1+df))+1 with L2 normalisation. Statistical NLP and the exercises give IDF = log(N/DF) with no base. Both bases are shown where it matters.
- nDCG (RAG deck slide 4): gain 2^rel - 1, discount log2(i+1). Source DCG 8.93, IDCG 9.39 match this form.
- LSTM: the slides use the Colah form f_t = sigma(W_f [h_{t-1}, x_t] + b_f), i_t likewise, C~_t = tanh(W_C [h_{t-1}, x_t] + b_C), C_t = f_t * C_{t-1} + i_t * C~_t, o_t = sigma(W_o [h_{t-1}, x_t] + b_o), h_t = o_t * tanh(C_t). The equations themselves are pictures in the slides (not extracted).
- Attention: row = query, column = key, softmax row-wise.

---

# Module: attention

### PB-exam-Q1
- Source: `class_materials/sample questions.jpg` (Q1); `notes/exam-analysis.md`. Type: exam.
- Question: Explain why transformers use scaled dot-product attention instead of simple dot-product attention. Discuss the role of sqrt(d_k) and its effect on gradient stability. Compute the attention output.
- Given: Q = [2, 1], K = [[1, 0], [0, 1]], V = [[3, 2], [1, 4]], d_k = 2.
- Source answer (exam-analysis): weights [0.6698, 0.3302], output [2.3396, 2.6604] (weights rounded first).
- Recomputed: scores QK^T = [2, 1]; scaled [1.4142, 0.7071]; weights [0.6698, 0.3302]; output exact [2.3395, 2.6605], rounded-weights [2.3396, 2.6604]. Match. Without scaling: weights [0.7311, 0.2689], output [2.4621, 2.5379] (softmax is sharper).
- Theory answer outline: dot products of d_k-dimensional vectors with unit-variance entries have variance d_k, so large d_k pushes softmax into saturation where gradients are near zero; dividing by sqrt(d_k) restores unit variance and keeps gradients usable.

### PB-exam-Q2
- Source: `sample questions.jpg` (Q2). Type: exam.
- Question: Explain why transformers need positional encoding and the advantage of sinusoidal encodings. Compute the PE vector for position = 2, d_model = 4. PE(pos,2i)=sin(pos/10000^(2i/d)), PE(pos,2i+1)=cos(pos/10000^(2i/d)).
- Source answer: [0.9093, -0.4161, 0.0200, 0.9998].
- Recomputed: i=0 denominator 1: sin 2 = 0.9093, cos 2 = -0.4161. i=1 denominator 10000^(2/4) = 100: sin 0.02 = 0.0200, cos 0.02 = 0.9998. Match.

### PB-exam-Q3
- Source: `sample questions.jpg` (Q3). Type: exam.
- Question: Why multi-head instead of a single head? Two heads, attention dim 1, scalar embedding x = 3. Head 1: W_Q=2, W_K=1, W_V=1. Head 2: W_Q=1, W_K=2, W_V=3. Compute each head's output and concatenate.
- Source answer: head 1 = 3, head 2 = 9, concat [3, 9].
- Recomputed: head 1: q=6, k=3, v=3; one key so softmax = 1; output 3. Head 2: q=3, k=6, v=9; output 9. Concat [3.0000, 9.0000]. Match.

### PB-attention-01
- Source: `Transformer_Lecture_20_Slides.pptx` slides 16-17 (also .pdf pages 16-17). Type: worked example.
- Question: two-token self-attention, d_k = 2, tokens "Alice", "smiles".
- Given: Q = K = I2 = [[1,0],[0,1]], V = [[2,0],[0,4]].
- Source answer: scores/sqrt2 = [[0.707,0],[0,0.707]]; A = [[0.670,0.330],[0.330,0.670]]; Z = [[1.340,1.320],[0.660,2.680]].
- Recomputed: A = [[0.6698,0.3302],[0.3302,0.6698]]. Z with rounded 3-decimal weights = [[1.3400,1.3200],[0.6600,2.6800]] (matches source); Z with exact weights = [[1.3395,1.3210],[0.6605,2.6790]]. Match (slide notes say last digits differ if unrounded).

### PB-attention-02
- Source: `Transformer_Lecture_20_Slides.pptx` slide 11. Type: worked example.
- Question: sinusoidal PE with d_model = 4, rows for pos 0, 1, 2 using [sin(p), cos(p), sin(p/100), cos(p/100)].
- Source answer: pos 0 [0,1,0,1]; pos 1 [0.8415,0.5403,0.0100,1.0000]; pos 2 [0.9093,-0.4161,0.0200,0.9998].
- Recomputed: identical. Also pos 3 = [0.1411, -0.9900, 0.0300, 0.9996] (not in source).

### PB-attention-03
- Source: slide 23 (pptx); also notes. Type: worked example (cross-attention).
- Question: target "chat" with one query attends to source [The, cat, sleeps], d_k = 2.
- Given: Q = [2, 0]; K rows The=[0,1], cat=[2,0], sleeps=[0.5,0.5]; V rows The=[0,1], cat=[2,0], sleeps=[0,2] (rows taken from the speaker notes; the slide table is garbled in extraction).
- Source answer: QK^T/sqrt2 = [0, 2.828, 0.707]; A = [0.050, 0.848, 0.102]; context [1.696, 0.254].
- Recomputed: scores [0.0000, 2.8284, 0.7071]; A = [0.0501, 0.8482, 0.1017]; context [1.6964, 0.2535]. Match; slide 0.254 is a rounding of 0.2535 (see flag table).

### PB-attention-04
- Source: slide 19 (pptx). Type: worked example (no numbers).
- Question: causal visibility matrix for "I like NLP today" (row = query, column = key).
- Source answer: lower-triangular ticks, future keys masked with -inf before softmax so probability is about 0.
- Recomputed: rows allow 1, 2, 3, 4 keys; a row-1 attention over one key is [1]. Match.

### PB-attention-05
- Source: slide 24 (pptx). Type: worked example (shapes).
- Question: k.shape = (32, 8, 10, 64) means (batch, heads, length, dim per head); what do dims -2 and -1 refer to, and what shape is q @ k.transpose(-2,-1) if q has the same shape?
- Source answer: -2 is second-last (length), -1 is last (dim per head).
- Recomputed: scores shape (32, 8, 10, 10). d_k = 64 so scale by 1/8 = 0.1250.

### PB-attention-06
- Source: `class_materials/FFN Dimension 8_ Visual Transformer Guide.png` (image). Type: worked example.
- Question: FFN(x) = W2 ReLU(W1 x + b1) + b2 with d_model = 8, d_ff = 32.
- Given: W1 32x8, b1 32, W2 8x32, b2 8; example input x = [0.30, -0.20, 0.10, 0.70, -0.50, 0.40, 0.00, 0.20]; shown h1 starts [0.52, -0.11, 1.37, ..., -0.28, 0.69], ReLU h = [0.52, 0.00, 1.37, ..., 0.00, 0.69], y = [0.47, -0.08, 0.21, 0.95, -0.36, 0.19, 0.04, 0.58]. Weight values are not given.
- Source answer: shapes only. ReLU of the h1 entries shown is consistent (-0.11 -> 0.00, -0.28 -> 0.00).
- Recomputed: parameters = 32x8 + 32 + 8x32 + 8 = 552. Numeric h and y cannot be recomputed (weights not shown).

### PB-attention-07
- Source: `class_materials/Trasnformer_visual_intution.png` (image). Type: worked example (shapes, English -> Nepali).
- Question: d_model = 256, h = 8 heads, V_src = V_tgt = 32,000, d_ff = 1,024, 4 encoder + 4 decoder layers, batch 2, T_src = 10, T_tgt = 7. Find d_k, score-matrix shape, parameter counts.
- Source answer: d_k = d_v = 32; S = 2x10x10 per head (stated 2x8x10x10 for all heads); Concat 8x32 = 256; logits 2x7x32,000.
- Recomputed: d_k = 256/8 = 32 (match). Source embedding table 32,000 x 256 = 8,192,000. Output projection 256 x 32,000 = 8,192,000. Per attention block: 3 x (256x32) x 8 = 196,608 for Q/K/V plus W_O 256x256 = 65,536, total 262,144 (no biases). FFN 256 -> 1,024 -> 256 with biases = 525,568. Scale factor 1/sqrt(32) = 0.1768.

---

# Module: lstm

### PB-exam-Q4
- Source: `sample questions.jpg` (Q4). Type: exam (theory with formulas).
- Question: Describe the gates of an LSTM with their formulas, and explain how an LSTM keeps long-term dependencies.
- Source answer: none. Answer outline in slide notation (see conventions): forget gate f_t, input gate i_t with candidate C~_t, cell update C_t = f_t * C_{t-1} + i_t * C~_t, output gate o_t, h_t = o_t * tanh(C_t). The cell state is a conveyor belt with only element-wise (additive) updates, so gradients along C do not pass through repeated squashing and vanish far less (slides 24-30, `LSTM.pptx`).
- Recomputed: n/a.

### PB-lstm-01
- Source: `Intro_to_Neural_Networks_for_NLP_and_RNNs_1.pptx` slide 14. Type: worked example.
- Question: hidden size 4. What is the hidden state after x1 and x2?
- Given: h1 = [0.2, 0.8, -0.1, 0.4]; h2 = [0.5, 0.3, -0.6, 0.7]; also an example h_t = [0.2, -0.7, 0.4, 0.1].
- Source answer: each h_t is a 4-vector of activations, not stored permanently.
- Recomputed: each entry lies in (-1,1), consistent with tanh; dimension 4 = hidden_size. Match. (The slide's example h_t and h1 differ; they are separate illustrations.)

### PB-lstm-02
- Source: same deck slide 15. Type: worked example.
- Question: Sequence 1 has 5 steps, sequence 2 has 10 steps. How is a batch built, and what is the batch shape?
- Given: padding to "max length e.g. 5"; "Now Batch Shape: (5,3,4)".
- Source answer: (5,3,4).
- Recomputed: shape order is not defined on the slide (likely T=5, batch=3, features=4). With the 10-step sequence the max length should be 10 (flag in table). Not recomputable.

### PB-lstm-03
- Source: same deck slide 7. Type: worked example.
- Question: parameters of nn.RNN(input_size=10, hidden_size=64).
- Given: input 10, hidden 64.
- Source answer: none.
- Recomputed: W_ih 64x10 = 640; W_hh 64x64 = 4,096; biases 64 + 64 (PyTorch) = 128; total 4,864 (4,800 with one bias, as in the slide equation h_t = tanh(W_h h_{t-1} + W_x x_t + b)).

### PB-lstm-04
- Source: `RNN_SUPP_03_Advance_Code.pdf` pages 3-5 (Exercise: rnn_cell_forward). Type: exercise (programming).
- Question: a_next = tanh(Waa a_prev + Wax xt + ba), yt = softmax(Wya a_next + by). Use np.random.seed(1), xt randn(3,10), a_prev randn(5,10), Waa randn(5,5), Wax randn(5,3), Wya randn(2,5), ba randn(5,1), by randn(2,1).
- Source answer: a_next[4] = [0.59584544, 0.18141802, 0.61311866, 0.99808218, 0.85016201, 0.99980978, -0.18887155, 0.99815551, 0.6531151, 0.82872037]; yt[1] = [0.9888161, 0.01682021, 0.21140899, 0.36817467, 0.98988387, 0.88945212, 0.36920224, 0.9966312, 0.9982559, 0.17746526]; shapes (5,10), (2,10).
- Recomputed: identical to 8 digits. Match.

### PB-lstm-05
- Source: same file pages 6-9 (Exercise: rnn_forward). Type: exercise.
- Question: unroll the cell over T_x = 4. seed(1); x randn(3,10,4), a0 randn(5,10), then Waa, Wax, Wya, ba, by as above.
- Source answer: a[4][1] = [-0.99999375, 0.77911235, -0.99861469, -0.99833267]; y_pred[1][3] = [0.79560373, 0.86224861, 0.11118257, 0.81515947]; a.shape (5,10,4), y_pred.shape (2,10,4), len(caches)=2.
- Recomputed: identical. Match.

### PB-lstm-06
- Source: same file pages 11-14 (Exercise: lstm_cell_forward). Type: exercise.
- Question: concat = [a_prev; xt]; ft, it, cct, c_next = ft*c_prev + it*cct, ot, a_next = ot*tanh(c_next), yt = softmax(Wy a_next + by). seed(1); xt randn(3,10), a_prev randn(5,10), c_prev randn(5,10), then Wf randn(5,8), bf randn(5,1), Wi, bi, Wo, bo, Wc, bc, Wy randn(2,5), by randn(2,1).
- Source answer: a_next[4] = [-0.66408471, 0.0036921, 0.02088357, 0.22834167, -0.85575339, 0.00138482, 0.76566531, 0.34631421, -0.00215674, 0.43827275]; c_next[2] = [0.63267805, 1.00570849, 0.35504474, 0.20690913, -1.64566718, 0.11832942, 0.76449811, -0.0981561, -0.74348425, -0.26810932]; yt[1] = [0.79913913, 0.15986619, 0.22412122, 0.15606108, 0.97057211, 0.31146381, 0.00943007, 0.12666353, 0.39380172, 0.07828381].
- Recomputed: identical. Match. (Order of random draws: Wf, bf, Wi, bi, Wo, bo, Wc, bc, Wy, by.)

### PB-lstm-07
- Source: same file pages 15-18 (Exercise: lstm_forward). Type: exercise.
- Question: LSTM over T_x = 7, c0 = 0. seed(1); x randn(3,10,7), a0 randn(5,10), same parameter draw order.
- Source answer: a[4][3][6] = 0.172117767533; y[1][4][3] = 0.95087346185; c[1][2][1] = -0.855544916718; shapes (5,10,7), (2,10,7).
- Recomputed: a[4][3][6] = 0.1721, y[1][4][3] = 0.9509, c[1][2][1] = -0.8555. Match.

### PB-lstm-08
- Source: same file pages 19-36 (rnn_cell_backward, rnn_backward, lstm_cell_backward, lstm_backward). Type: exercise.
- Question: implement gradients (equations 7-17 for the LSTM cell).
- Source answer: seeded expected outputs printed in the file.
- Recomputed: not recomputed (backward-pass code; the forward outputs above were reproduced exactly).

---

# Module: embeddings

### PB-exam-Q5
- Source: `sample questions.jpg` (Q5). Type: exam (theory).
- Question: Define embeddings in ML/NLP and explain how cosine similarity reflects semantic similarity between vectors.
- Source answer: none. Outline: dense vectors from context statistics (distributional hypothesis); cosine = A.B / (|A||B|), range -1 to 1, compares direction not length (`2_Statistical NLP Fundamentals.pdf` pp.13-14; `Professional_Word_Embeddings_Lecture.pptx` slide 6).

### PB-embeddings-01
- Source: `2_exercises.pdf` p.5 (Exercise 8). Type: exercise.
- Question: cosine similarity of two dense vectors.
- Given: cat = [0.4, 0.2, 0.8], dog = [0.5, 0.1, 0.7].
- Source answer: 0.98 (approx).
- Recomputed: dot = 0.78; |cat| = 0.9165; |dog| = 0.8660; cosine = 0.9827. Match.

### PB-embeddings-02
- Source: `2_exercises.pdf` p.6 (Exercise 9). Type: exercise.
- Question: most similar word to "cat".
- Given: cat [0.4,0.2,0.8], dog [0.5,0.1,0.7], car [-0.7,0.8,-0.2], lion [0.45,0.25,0.82].
- Source answer: lion, similarity 0.99 (approx).
- Recomputed: dog 0.9827, car -0.2824, lion 0.9985. Answer lion. Match (0.9985 is shown as 0.99 by truncation; round-to-2dp gives 1.00).

### PB-embeddings-03
- Source: `Word EmbeddingTutorial_carlemelon.pdf` pp.2-3; `2.1_word_embedding.pptx` slides 5-10. Type: worked example + exercise.
- Question: represent grandmother, grandparent, teenager, octogenarian on (Gender, Age).
- Given: grandfather [1,9], man [1,7], adult [5,7], woman [9,7], boy [1,2], child [5,2], girl [9,2], infant [5,1].
- Source answer: grandmother [9,9], grandparent [5,9], octogenarian [5,10], teenager [5,4].
- Recomputed: grandmother = woman + (grandfather - man) = [9,9]; the others are extrapolations (no unique arithmetic answer). Match.

### PB-embeddings-04
- Source: carlemelon p.3; pptx slides 8-11. Type: worked example.
- Question: Euclidean distance boy-girl and boy-queen with 3 features (Gender, Age, Royalty).
- Given: boy [1,2,1], girl [9,2,1], queen [9,7,8].
- Source answer: 8.0 and 11.75.
- Recomputed: boy-girl = 8.0000; boy-queen = sqrt(64+25+49) = sqrt(138) = 11.7473. Match.

### PB-embeddings-05
- Source: carlemelon p.3; pptx slide 13. Type: worked example (analogy).
- Question: man is to king as woman is to ?
- Given: king [1,8,8], man [1,7,0], woman [9,7,0], queen [9,7,8] (the table lists Royalty 1 for man and woman).
- Source answer: king - man = [0,1,8]; + woman = [9,8,8]; closest is queen [9,7,8].
- Recomputed: [9,8,8]. Distances (royalty 1 table): queen 1.0000, princess 6.0000, woman 7.0711, king 8.0000. Nearest queen. Match (see flag table about the 0 vs 1).

### PB-embeddings-06
- Source: carlemelon pp.5-6; pptx slides 19-20. Type: worked example.
- Question: vector from boy to infant and its length; distances from boy to every word.
- Given: infant [5,1], boy [1,2]; all 2D points above.
- Source answer: [4,-1], length sqrt(17) = 4.1231; from boy: grandfather 7, man 5, adult 6.4031, woman 9.4340, child 4, girl 8, infant 4.1231.
- Recomputed: all identical. Match.

### PB-embeddings-07
- Source: carlemelon pp.6-9; pptx slides 23-28. Type: worked example.
- Question: centre the 2D points (subtract the mean), normalise to unit vectors, compare cosine(boy, child) and cosine(boy, infant).
- Given: the 8 points above.
- Source answer: mean subtraction gives boy [-3.500, -2.625], grandfather [-3.500, 4.375]; unit vectors boy [-0.8000,-0.6000], child [0.1871,-0.9823], infant [0.1366,-0.9906]; "the angle between boy and infant is slightly less than between boy and child".
- Recomputed: mean = [4.5, 4.625] (matches); unit vectors match to 4 decimals. cos(boy, child) = 0.4397, cos(boy, infant) = 0.4851, so infant is closer in angle. Euclidean distance boy-child 4.0000 < boy-infant 4.1231. Match. Uncentred cosines: boy-adult 0.9878, boy-child 0.7474 (the problem the slides show before centring).

### PB-embeddings-08
- Source: pptx slide 29; carlemelon p.9. Type: worked example.
- Question: operation counts of dot product vs Euclidean distance for 300-dim vectors.
- Source answer: 599 (300 mult + 299 add) vs 899 (300 sub + 300 square + 299 add).
- Recomputed: 599 and 899. Match. General N: 2N-1 and 3N-1.

### PB-embeddings-09
- Source: pptx slides 31-32; carlemelon p.9-10 (SGNS steps). Type: worked example.
- Question: size of tables E and U for M = 50,000 words and N = 300; context window C = 2.
- Source answer: 50,000 x 300 each; window 2C+1 = 5; 5-10 negatives; 3-50 passes.
- Recomputed: 15,000,000 entries per table, 30,000,000 for E+U; window 5. Match.

### PB-embeddings-10
- Source: `Complete_SGNS_Lecture_Slides.pptx` slides 2-6. Type: worked example.
- Question: list the positive and negative training pairs for target "sat" in "The cat sat on the mat", window 2, K = 3 negatives.
- Source answer: positives (sat,cat), (sat,on) label 1; negatives (sat,airplane), (sat,banana), (sat,elephant) label 0.
- Recomputed: with window 2 the context of "sat" is {The, cat, on, the}; the slide lists only cat and on (window 1 effective). Flag: slide 3 says window=2 but shows two context words.

### PB-embeddings-11
- Source: `Word Embeddings in NLP.pdf` pp.13-14. Type: worked example (GloVe co-occurrence).
- Question: build the distance-weighted co-occurrence matrix (weight 1/distance) for "It is a nice evening. / Good Evening! / Is it a nice evening?".
- Source answer: it-is 1+1; a-it 1/2+1; a-is 1+1/2; nice-it 1/3+1/2; nice-is 1/2+1/3; nice-a 1+1; evening-it 1/4+1/3; evening-is 1/3+1/4; evening-a 1/2+1/2; evening-nice 1+1; good-evening 1.
- Recomputed: is-it 2.0000; a-it 1.5000; a-is 1.5000; nice-it 0.8333 (source 1/3+1/2); nice-is 0.8333; nice-a 2.0000; evening-it 0.5833; evening-is 0.5833; evening-a 1.0000; evening-nice 2.0000; good-evening 1.0000. Match.

### PB-embeddings-12
- Source: `Word Embeddings in NLP.pdf` pp.14-16. Type: worked example (stated outputs).
- Question: cosine similarity of (learn, learning), (india, indian), (fame, famous) under GloVe-50 and FastText.
- Source answer: GloVe 0.802, 0.865, 0.589; FastText (labelled Word2Vec) 0.642, 0.708, 0.519; BERT values missing from extraction.
- Recomputed: not recomputable (pretrained vectors, no vector values given).

### PB-embeddings-13
- Source: `Embedding_assignment.pdf` pp.1-2. Type: assignment.
- Question: 5 assignments, pick any 3 including one conceptual. (1) Theory: one-hot vs dense, Word2Vec CBOW vs Skip-Gram, GloVe, FastText, similarity, dimensionality. (2) Embedding space exploration: cosine similarity, vector arithmetic (king - man + woman ~ queen), PCA/t-SNE (optional). (3) Build a Word2Vec model with negative sampling. (4) Use pre-trained GloVe/FastText for sentiment (IMDB/Twitter) or NER (CoNLL). (5) Static vs contextual embeddings (BERT/ELMo).
- Given/answer/recomputed: no numbers.

### PB-embeddings-14
- Source: `Word Embeddings in NLP.pdf` p.4. Type: worked example.
- Question: one-hot encode "cat in the hat dog on the mat bird in the tree".
- Source answer: vocabulary of 9 words (set order); e.g. cat = [0,0,0,0,0,0,1,0,0].
- Recomputed: 12 tokens, 9 distinct (corrected from 11 by the embeddings test agent). Match (index order is hash-order dependent).

---

# Module: heatmaps

### PB-exam-Q6
- Source: `sample questions.jpg` (Q6). Type: exam (theory).
- Question: Describe the concept of a heatmap and its applications in representing data intensity or relationships.
- Source answer: none. The materials contain no heatmap lecture. Related material: attention-weight heatmap and co-occurrence/similarity matrices below. Outline: a matrix with cell value mapped to colour intensity; applications include attention weights, cosine-similarity matrices, co-occurrence counts, correlation matrices, confusion matrices.

### PB-heatmaps-01
- Source: `class_materials/Trasnformer_visual_intution.png`, panel (D). Type: worked example (image).
- Question: decoder query for "नेपाललाई" over source tokens [I, love, Nepal, ., <PAD>] shown as a heatmap.
- Given: attention weights 0.05, 0.07, 0.84, 0.04, ...
- Source answer: highest weight on "Nepal" (0.84); colour scale 0.0 to 1.0.
- Recomputed: shown weights sum to 1.00 (0.05+0.07+0.84+0.04); remaining cells (PAD) are about 0. Match.

### PB-heatmaps-02
- Source: cross-reference to PB-tfidf-ngrams-03 and PB-tfidf-ngrams-04 (co-occurrence matrix and its zero cells) and PB-embeddings-11 (weighted co-occurrence). Type: worked example.
- Question: which cells of the co-occurrence matrix would a heatmap show as brightest / empty?
- Recomputed: see those items (the "the" row is the only row with three non-zero cells).

---

# Module: tfidf-ngrams

### PB-tfidf-ngrams-01
- Source: `2_exercises.pdf` p.1 (Exercise 1). Type: exercise.
- Question: word frequency counter for "I like NLP I like Python NLP is fun".
- Source answer: I 2, like 2, NLP 2, Python 1, is 1, fun 1.
- Recomputed: same (9 tokens). TF = count/9: I 0.2222, like 0.2222, NLP 0.2222, Python 0.1111, is 0.1111, fun 0.1111. Match.

### PB-tfidf-ngrams-02
- Source: `2_exercises.pdf` pp.1-2 (Exercise 2). Type: exercise.
- Question: vocabulary of corpus ["I like NLP", "I like AI", "AI is amazing"].
- Source answer: AI, I, NLP, amazing, is, like; size 6.
- Recomputed: 6. Match.

### PB-tfidf-ngrams-03
- Source: `2_exercises.pdf` p.2 (Exercise 3). Type: exercise.
- Question: co-occurrence matrix, window 1, "the cat sat on the mat" (order the, cat, sat, on, mat).
- Source answer: the [0,1,0,1,1]; cat [1,0,1,0,0]; sat [0,1,0,1,0]; on [1,0,1,0,1]; mat [1,0,0,1,0].
- Recomputed: the [0,1,0,1,1]; cat [1,0,1,0,0]; sat [0,1,0,1,0]; on [1,0,1,0,0]; mat [1,0,0,0,0]. DISAGREES in the on and mat rows (on-mat is 0). See flag table.

### PB-tfidf-ngrams-04
- Source: `2_exercises.pdf` pp.2-3 (Exercise 4). Type: exercise.
- Question: find word pairs that never occur together using the Exercise 3 matrix.
- Source answer: (cat,mat), (sat,the), (cat,on) never occurred.
- Recomputed: correct matrix zeros (upper triangle, excluding diagonal): the-sat, cat-on, cat-mat, sat-mat, on-mat. The three listed pairs are right; the list is a subset. Match.

### PB-tfidf-ngrams-05
- Source: `2_exercises.pdf` pp.3-4 (Exercise 5); formula P(w) = (Count+1)/(Total+Vocabulary). Type: exercise.
- Question: Laplace probabilities.
- Given: cat 4, dog 3, bird 1.
- Source answer: cat 0.50, dog 0.40, bird 0.20 ("depends on exact counts and denominator").
- Recomputed: total 8, V = 3: cat 0.4545, dog 0.3636, bird 0.1818 (sum 1.0000). MLE would be 0.5000, 0.3750, 0.1250. DISAGREES with source numbers (not a valid distribution).

### PB-tfidf-ngrams-06
- Source: `2_exercises.pdf` p.4 (Exercise 6). Type: exercise.
- Question: keyboard prediction after "I like" from corpus "I like NLP / I like Python / I like coffee / I love NLP".
- Source answer: NLP, Python, coffee with P = 0.4, 0.3, 0.2.
- Recomputed: Count(like) = 3; P(NLP|like) = P(Python|like) = P(coffee|like) = 0.3333. DISAGREES. (P(like|I) = 3/4 = 0.7500, P(love|I) = 0.2500.)

### PB-tfidf-ngrams-07
- Source: `2_exercises.pdf` pp.4-5 (Exercise 7). Type: exercise.
- Question: TF, DF, IDF, TF-IDF for Doc1 "I like NLP", Doc2 "I like AI", Doc3 "AI is amazing" (IDF = log(N/DF)).
- Source answer: none given.
- Recomputed: N = 3; TF = 1/3 = 0.3333 for every word. DF: I 2, like 2, NLP 1, AI 2, is 1, amazing 1. IDF (log10): 0.1761 for DF 2, 0.4771 for DF 1; (ln): 0.4055 and 1.0986. TF-IDF (log10): I, like, AI 0.0587; NLP, is, amazing 0.1590. TF-IDF (ln): 0.1352 and 0.3662.

### PB-tfidf-ngrams-08
- Source: `2_exercises.pdf` pp.6-7 (Exercise 10, assignment). Type: assignment.
- Question: mini pipeline on "I love NLP / I love AI / AI loves Python / Python loves data": vocabulary, frequencies, TF, co-occurrence matrix, sparse entries, Laplace unigram, next-word prediction, top-3 words.
- Source answer: vocabulary size 7; top words love 2, AI 2, Python 2; prediction after "love": NLP, AI; sparse pairs (NLP,data), (I,Python).
- Recomputed: 12 tokens, 7 types. Counts I 2, love 2, AI 2, loves 2, Python 2, NLP 1, data 1 (five words tie at 2; source lists only three). Laplace (count+1)/(12+7): I, love, AI, loves, Python 0.1579; NLP, data 0.1053. P(NLP|love) = P(AI|love) = 0.5000. Window-1 co-occurrence has 6 non-zero unordered pairs and 15 zero pairs out of 21; (NLP,data) and (I,Python) are both zero. Match.

### PB-tfidf-ngrams-09
- Source: `2_exercises.pdf` pp.7-10 (Exercise 11). Type: exercise + worked example.
- Question: P(w2|w1) = Count(w1,w2)/Count(w1) on corpus "I like NLP / I like Python / I like coffee / I love NLP / You like coffee".
- Given bigram counts: I->like 3, I->love 1, You->like 1, like->NLP 1, like->Python 1, like->coffee 2, love->NLP 1.
- Source answer: P(coffee|like) = 0.50, P(Python|like) = 0.25, P(NLP|like) = 0.25; predicted next word coffee.
- Recomputed: Count(like) = 4; 0.5000, 0.2500, 0.2500. Match. Also P(like|I) = 0.7500, P(love|I) = 0.2500.

### PB-tfidf-ngrams-10
- Source: `2_Statistical NLP Fundamentals.pdf` pp.3-4, 7-10; `N_gram.docx`. Type: worked examples.
- Question set: (a) "cat cat dog bird" P(cat); (b) "cat cat dog cat bird" MLE P(cat); (c) "I love AI / I love NLP": P(AI|love); (d) bigram count "I love" = 2, P(AI|love) = 1/2; (e) vector space "cat dog" = [1,1,0], "cat bird" = [1,0,1].
- Source answer: (a) 2/4 = 0.5; (b) 3/5; (c) 0.5; (d) 1/2; (e) vectors only.
- Recomputed: (a) 0.5000; (b) 0.6000; (c) 0.5000; (d) 0.5000. (e) cosine([1,1,0],[1,0,1]) = 1/2 = 0.5000 (derived, not in source). Match.

### PB-tfidf-ngrams-11
- Source: `Embeddings_Fundamentals of NLP.pdf` pp.23-26. Type: worked example.
- Question: (a) TF("the") in "The cat sat on the mat." and in "The cat sat on the mat and looked around the house."; (b) IDF("cat") and IDF("the") in the 5-document corpus "The cat sat." / "Dogs are great." / "The cat and dog." / "The dog barked." / "The cat is playful.".
- Source answer: (a) 2/7 = 0.29 and 3/12 = 0.25; (b) log(5/3) = 0.2218, log(5/4) = 0.0969.
- Recomputed: (a) with "." counted as a token: 0.2857 and 0.2500 (match); words only: 0.3333 and 0.2727. (b) DF(cat) = 3, DF(the) = 4: log10 gives 0.2218 and 0.0969 (match, base 10); ln gives 0.5108 and 0.2231.

### PB-tfidf-ngrams-12
- Source: `Embeddings_Fundamentals of NLP.pdf` p.28; `Word Embeddings in NLP.pdf` pp.5-8. Type: worked example (code outputs).
- Question: sklearn TfidfVectorizer on ["The quick brown fox jumped over the lazy dog.", "The dog.", "The fox"]; BoW on four "document" sentences; TF-IDF on two sentences.
- Source answer: IDF = [1.6931, 1.2877, 1.2877, 1.6931, 1.6931, 1.6931, 1.6931, 1.0000]; row 1 = [0.3639, 0.2767, 0.2767, 0.3639, 0.3639, 0.3639, 0.3639, 0.4298]; BoW matrix [[0,1,1,1,0,0,1,0,1],[0,2,0,1,0,1,1,0,1],[1,0,0,1,1,0,1,1,1],[0,1,1,1,0,0,1,0,1]]; two-sentence TF-IDF doc 1 = 0.3404 (x7) and 0.4346 ("the"); doc 2 = 0.3536 (x8).
- Recomputed: first output and BoW matrix reproduced exactly (IDF = ln((1+n)/(1+df)) + 1, L2-normalised). Two-sentence output: doc 2 = 0.3536 (match); doc 1 recomputes to 0.3015 (x7) and 0.6030 ("the", count 2). DISAGREES for doc 1 (see flag table).

### PB-tfidf-ngrams-13
- Source: `1_essentials_of_classical.pdf`, `N_gram.docx`, `2_Statistical NLP Fundamentals.pdf` pp.5-8. Type: worked example (counting).
- Question: list unigrams, bigrams, trigrams of "I love studying NLP" and of "I love natural language processing".
- Source answer: 4 unigrams, 3 bigrams (I love, love studying, studying NLP), 2 trigrams, 1 four-gram; the second sentence 5 unigrams, 4 bigrams, 3 trigrams.
- Recomputed: number of N-grams = L - N + 1. Match. Zero-probability example: "I love Robotics" gets 0 without smoothing.

---

# Module: preprocessing

### PB-preprocessing-01
- Source: `Embeddings_Fundamentals of NLP.pdf` pp.10-11. Type: worked example (code output).
- Question: Porter vs Snowball stems for ["running","flying","happily","organization","generalization","relational","troubling","singing"].
- Source answer: Porter run, fli, happili, organ, gener, relat, troubl, sing; Snowball identical except generalization -> general.
- Recomputed: not recomputed (nltk not installed). Distinct Porter stems: 8 of 8. Internally consistent with the stated rule examples (running -> run, happiness -> happi).

### PB-preprocessing-02
- Source: same file pp.12-13; `1-Complete_NLP_Intro_Classic.pdf` pp.7-8. Type: worked example.
- Question: WordNet lemmatizer on running, flied, goes, organization, generalizations, relational, troubling, singing; stemming vs lemmatisation on studies / better.
- Source answer: running -> running, flied -> flied, goes -> go, others unchanged (no POS given, so noun default); studies -> studi (stem) vs study (lemma); better -> good (with POS tag).
- Recomputed: not recomputed (nltk not installed).

### PB-preprocessing-03
- Source: `Embeddings_Fundamentals of NLP.pdf` pp.17-18; `1.1_essentials_of_classical_Nlp.pdf` p.1. Type: worked example (POS and NER outputs).
- Question: POS-tag "I love NLP and I will learn NLP in 2 month. I am learning NLP"; NER on "Elon Musk is the CEO of Tesla and SpaceX, and he was born in South Africa."; tag "The quick brown fox jumps over the lazy dog."
- Source answer: tags (I,PRP), (love,VBP), (NLP,NNP), (and,CC), (I,PRP), (will,MD), (learn,VB), (NLP,NNP), (in,IN), (2,CD), (month,NN), (.,.); second sentence (I,PRP), (am,VBP), (learning,VBG), (NLP,NNP). NLTK NER: Elon-PERSON, Musk-ORGANIZATION, CEO of Tesla-ORGANIZATION, SpaceX-ORGANIZATION, South Africa-GPE; spaCy: Elon Musk PERSON, Tesla ORG, SpaceX PERSON, South Africa GPE. Fox sentence: DT JJ JJ NN VBZ IN DT JJ NN.
- Recomputed: Assignment-1 style extraction from the first tag list gives nouns (NN*) NLP, NLP, month, NLP (4) and verbs (VB*) love, learn, am, learning (4); "will" is MD and not counted. Note the two NER tools disagree on Musk/SpaceX (data, not an error).

### PB-preprocessing-04
- Source: `1-Complete_NLP_Intro_Classic.pdf` p.10 (Practice Task). Type: exercise.
- Question: write a function returning stemmed and lemmatised words for 'The cats were running faster than the other animals.'
- Source answer: none (the file shows only the input).
- Recomputed: tokens 9 (10 with "."), distinct lowercase types 8 (the x2), bigrams 8, trigrams 7, type-token ratio 8/9 = 0.8889.

### PB-preprocessing-05
- Source: `Assignment_1.pdf` pp.1-3. Type: assignment.
- Question: Assignment 01: download a news article (.txt), POS-tag it, extract nouns and verbs to CSV (Word, POS_Tag), submit notebook named YourName_POS_Identifier.ipynb. Assignment 02: NER on a news article (spaCy/NLTK/HF), CSV (Entity, Entity_Type), entity-count summary, optional displacy visualisation and comparison of two NER models.
- Example CSV rows: Donald Trump PERSON, United States GPE, Microsoft ORG, July 20, 2026 DATE.
- Given/answer/recomputed: no numbers.

### PB-preprocessing-06
- Source: `1.1_essentials_of_classical_Nlp.pdf` pp.1-4; `Embeddings_Fundamentals` p.15. Type: worked example (concept).
- Question: HMM tagging of "Can you can the can?"; rule "ends in -ly after a verb -> RB" on "She runs quickly."; "The bank will close soon." with BERT.
- Source answer: quickly = RB; bank disambiguated by context.
- Recomputed: no numbers.

---

# Module: evaluation

### PB-evaluation-01
- Source: `BLEU_Complete_Tutorial.pptx` slide 5; `BLEU_Score_Detailed_Tutorial.docx` section 6. Type: worked example.
- Question: N-gram precisions. pptx: reference "I love India very much", candidate "I love Nepal very much". docx: reference "I love Nepal very much", candidate "I love Nepal a lot".
- Source answer: pptx P1 = 4/5 = 0.8, P2 = 2/4 = 0.5. docx P1 = 3/5 = 0.60, P2 = 2/4 = 0.50, P3 = 1/3 = 0.333, P4 = 0/2 = 0.
- Recomputed: pptx P1 0.8000, P2 0.5000; docx 0.6000, 0.5000, 0.3333, 0.0000. Match.

### PB-evaluation-02
- Source: pptx slide 4; docx section 4. Type: worked example (clipping).
- Question: reference "the cat is on the mat", candidate "the the the the the the".
- Source answer: naive 6/6 = 1.0; clipped min(6,2) = 2; modified P1 = 2/6 = 0.333.
- Recomputed: 0.3333. Match.

### PB-evaluation-03
- Source: pptx slide 7; docx section 10. Type: worked example (BLEU-2).
- Question: (a) P1 = 0.8, P2 = 0.5, BP = 1. (b) reference "I really love beautiful Nepal" (r=5), candidate "I love beautiful Nepal" (c=4).
- Source answer: (a) sqrt(0.8 x 0.5) = 0.632; (b) P1 = 1, P2 = 2/3 = 0.667, G = 0.817, BP = exp(1-5/4) = 0.779, BLEU-2 = 0.636.
- Recomputed: (a) 0.6325 (source 0.632 truncated); (b) P2 0.6667, G 0.8165, BP 0.7788, BLEU-2 0.6359. Match.

### PB-evaluation-04
- Source: pptx slide 8; docx section 8. Type: worked example (brevity penalty).
- Question: BP = exp(1 - r/c) when c < r, else 1. r = 4 and c = 4, 3, 2, 1.
- Source answer: 1.000, 0.717, 0.368, 0.050.
- Recomputed: 1.0000, 0.7165, 0.3679, 0.0498. Match.

### PB-evaluation-05
- Source: pptx slides 3, 9; docx sections 2, 9, 15. Type: worked example (formula).
- Question: n-gram counts and the full formula. "I love Nepal very much": 5, 4, 3, 2 n-grams for n = 1..4; BLEU = BP x exp(sum w_n log P_n); BLEU-4 = BP x (P1 P2 P3 P4)^(1/4).
- Recomputed: counts follow L - N + 1. Match. Note: any unsmoothed P_n = 0 forces BLEU = 0 (docx section 7).

### PB-evaluation-06
- Source: `RAG_Retrieval_Metrics_Recall_Precision_MRR_nDCG.pptx` slides 1-2. Type: worked example.
- Question: ranked chunks 3 (relevant), 5, 8 (relevant), 1, 6; the collection holds exactly 2 relevant chunks. Recall@5 and Precision@5.
- Source answer: Recall@5 = 2/2 = 1.0; Precision@5 = 2/5 = 0.40; if only one of two appeared Recall@5 would be 0.5.
- Recomputed: 1.0000 and 0.4000. Match.

### PB-evaluation-07
- Source: same deck slide 3. Type: worked example.
- Question: MRR for three queries whose first relevant ranks are 1, 2, 4.
- Source answer: (1.00 + 0.50 + 0.25)/3 = 0.583.
- Recomputed: 0.5833. Match.

### PB-evaluation-08
- Source: same deck slides 4-5. Type: worked example.
- Question: nDCG@4 for relevance [3, 0, 2, 1]; ideal ranking [3, 2, 1, 0].
- Source answer: DCG@4 about 8.93; IDCG@4 about 9.39; nDCG@4 about 0.95.
- Recomputed with gain 2^rel - 1 and discount log2(i+1): DCG 8.9307; IDCG 9.3928; nDCG 0.9508. Match (the plain-rel gain would give 0.9305, so the slide uses 2^rel - 1).

### PB-evaluation-09
- Source: `NLP_KU_2026_Syallabus.pdf` pp.3-4 (metrics: accuracy, precision, recall, F1, BLEU, ROUGE, perplexity; lab "Computing BLEU, ROUGE, F1, and Perplexity"). Type: syllabus coverage (no slide numerics).
- Question: none given; perplexity, ROUGE and F1 have no worked example in the slides. See variants.

---

# Module: foundation-rag

### PB-foundation-rag-01
- Source: `RAG_Vector_Databases_Semantic_Search_Tutorial.pptx` slide 10; Lecture Notes docx sections 5.1 and 10. Type: worked example.
- Question: question "How long do I have to request an assessment review?"; rank the retrieved chunks by cosine similarity.
- Given: top-3 scores 0.91 (review within 10 working days), 0.79 (written rationale/form), 0.66 (results published in portal); the notes table adds C04 "parking permits" 0.12.
- Source answer: ranking C17, C08, C31; answer "10 working days" with citations [C17; C08].
- Recomputed: scores are illustrative; ranking by descending cosine reproduces the order. The notes list 0.67 for C31 in section 5 (flag table).

### PB-foundation-rag-02
- Source: docx section 4.1. Type: worked example.
- Question: embedding vectors "request an assessment review" [0.12, -0.44, 0.08, ..., 0.31], "appeal my grade" [0.10, -0.39, 0.11, ..., 0.29], "renew a parking permit" [-0.53, 0.18, -0.21, ..., 0.05]; which pair is closest?
- Source answer: related texts are closer; "..." elides components.
- Recomputed: cannot be computed (truncated vectors). On the shown four components the first two have positive dot product 0.0120 + 0.1716 + 0.0088 + 0.0899 = 0.2823 while the first and third have -0.0636 - 0.0792 - 0.0168 + 0.0155 = -0.1441, consistent with the claim.

### PB-foundation-rag-03
- Source: `HuggingFace_TransferLearning_FineTuning_LoRA_Tutorial.pptx` slide 9. Type: worked example.
- Question: LoRA with r = 8 on a 4096 x 4096 matrix.
- Given: W0 (d x k) frozen, B (d x r), A (r x k).
- Source answer: 4096 x 4096 = 16.8M; (4096x8) + (8x4096) = 65,536 trainable, about 0.39%.
- Recomputed: 16,777,216; 65,536; ratio 0.0039 (0.39%). Match.

### PB-foundation-rag-04
- Source: `Agentic_AI_Lecture_Presentation.pptx` slide 13; `Agentic_AI_Tutorial_Lecture_Notes.docx` section 7. Type: worked example.
- Question: "How long do I have to request an assessment review? If my deadline is within three days, draft an email to the academic office." Steps: split goal, retrieve, ground ("within 10 days"), check result-release date, calculate deadline, branch on <= 3 days, approval before send, trace.
- Source answer: flow only; threshold 3 days, policy 10 days.
- Recomputed: no concrete dates given; see variants.

### PB-foundation-rag-05
- Source: RAG tutorial slide 17; docx section 14. Type: exercise (design).
- Question: 300 course documents; answer: chunking unit, metadata fields, when keyword search helps, starting top-k, source citations, missing-evidence behaviour, retrieval evaluation, stale-document detection.
- Source answer: none. No numbers.

### PB-foundation-rag-06
- Source: `Generative_AI_Prompt_Engineering_Tutorial.pptx` slide 13. Type: exercise.
- Question: summarise a scientific abstract in exactly 3 bullets preserving every numeric result, in three passes (zero-shot, few-shot, reasoning scaffold with a numeric-fidelity check).
- Source answer: none. No numbers.

### PB-foundation-rag-07
- Source: `class_materials/agentic_AI.jpg` (image). Type: case material.
- Content: "Agentic AI is an AI system that can work towards a goal with little human supervision." Loop: Goal Setting -> Plan & Reason -> Use Tools & Systems -> Execute Steps -> Review & Adapt (continuously adapts and takes action).
- Possible question: name the five stages of an agentic loop.

---

# Module: ethics

Source note: all ethics images are NTU (Nanyang Technological University) responsible-AI slides, not KU material.

### PB-ethics-01
- Source: `class_materials/question_answer.jpg` (image). Type: quiz (matching; answer recap only).
- Question: match each scenario to a risk category.
- Source answer: (A) AI scholarship screening scores one ethnic group lower for similar qualifications = Bias. (B) Staff member pastes a confidential internal report into a public chatbot to summarise = Data leakage. (C) GenAI summary of a research paper with three non-existent citations = Hallucination. (D) Polished social post with plausible fabricated statistics about NTU = Misinformation.
- Recomputed: n/a. The question stem (options list) is not in the image; the four category names are Bias, Data leakage, Hallucination, Misinformation.

### PB-ethics-02
- Source: `Key_risk.jpg` (image). Type: slide material.
- Content: Hallucinations = incorrect information presented as fact; Bias = unfair or skewed outputs; Misinformation = false or misleading content; Data Leakage = exposure of sensitive information.

### PB-ethics-03
- Source: `AI_Hallunication.jpg` (Risk 1). Type: slide material.
- Content: AI generates plausible answers, not verified facts; hallucinations happen because AI predicts language patterns, not truth; gaps in training data are filled with plausible text; outputs include invented information, unsupported claims, fabricated references. Impact: inaccurate decisions, communication or reporting if the output is not checked.

### PB-ethics-04
- Source: `bias.jpg` (Risk 2). Type: slide material.
- Content: AI inherits patterns from training data; appears as imbalance in wording/examples, limited or one-sided perspectives, recommendations reflecting unfair patterns across ethnicity, gender or minority groups. Impact: fairness, clarity and quality in workplace communication.

### PB-ethics-05
- Source: `misInformation.jpg` (Risk 3). Type: slide material.
- Content: AI can generate convincing content at scale, including content designed to deceive: phishing or scam messages, deepfake images/audio/video, fabricated quotes/articles/screenshots. Impact: misleads staff, increases security risks, undermines trust.

### PB-ethics-06
- Source: `Data_leakage_risk.jpg` (Risk 4). Type: slide material.
- Content: public AI tools may store, learn from or expose prompts; sensitive information shared with tools; prompts and data may be used for training; data exposed beyond the intended context. Impact: confidential, personal or institutional information exposed with reputational, legal and compliance consequences.

### PB-ethics-07
- Source: `protecting_Data.jpg` (not in the task list, same deck). Type: slide material.
- Content: "Public AI tools are NOT private." Data governance: inputs are stored and may be exposed to third parties and retained for training. Data sharing compliance: sharing University Data must conform to the NTU Data Governance Policy. Rule: if unsure whether information can be shared with an AI tool, do not enter it.

### PB-ethics-08
- Source: `Ethical_usecase.jpg`. Type: slide material.
- Content: four principles: Transparency and Accountability (protect from IP infringement claims; review all content before publication); Accuracy and Integrity (do not use inaccurate, misleading, fabricated or discriminatory output); Avoiding Misuse or Plagiarism (clear attribution; keep detailed records); Respecting Privacy and Confidentiality (do not enter sensitive information such as personal data or confidential business information). Quote: "You are accountable for all content you produce or publish via AI."

### PB-ethics-09
- Source: `AI_SAFE_USe.jpg`. Type: slide material.
- Content: AI is helpful but not risk-free: generates fluent content quickly; may still produce inaccurate, biased or misleading outputs; requires human review, judgement and care.

### PB-ethics-10
- Source: `Organization_approved_.jpg`. Type: slide material.
- Content: (1) never enter confidential, personal or proprietary information into public AI tools; (2) use organisation-approved enterprise AI platforms for sensitive work; (3) keep AI agent instructions specific and review the data and systems they can access; (4) assess third-party vendors carefully, a partner can become the weakest link.

---

# Variants to generate

Wording style follows the sample exam: open with "Explain why..." or "Describe...", then "Compute ..., given:". Each answer was computed in Python. Where the exam rounds weights first, both the rounded-first and exact results are given.

## attention

**VAR-attention-1.** Explain why scaled dot-product attention divides the scores by sqrt(d_k) and what goes wrong for large d_k. Compute the attention output, given: Q = [1, 3], K = [[1, 0], [0, 1]], V = [[2, 1], [4, 3]], d_k = 2.
- Scores QK^T = [1, 3]; scaled [0.7071, 2.1213]. Weights [0.1956, 0.8044]. Output exact [3.6089, 2.6089]; with weights rounded to 4 decimals first [3.6088, 2.6088]. Without scaling the weights would be [0.1192, 0.8808] and the output [3.7616, 2.7616] (closer to one-hot, a sign of saturation).

**VAR-attention-2.** Explain why a transformer adds positional information and why sinusoids at several frequencies help. Compute the positional encoding vector for position = 3 and model dimension 4; then for position = 1 and model dimension 6, given PE(pos,2i) = sin(pos / 10000^(2i/d)), PE(pos,2i+1) = cos(pos / 10000^(2i/d)).
- d = 4, pos 3: [sin 3, cos 3, sin 0.03, cos 0.03] = [0.1411, -0.9900, 0.0300, 0.9996].
- d = 6, pos 1: denominators 1, 10000^(1/3) = 21.5443, 10000^(2/3) = 464.1589; vector [0.8415, 0.5403, 0.0464, 0.9989, 0.0022, 1.0000].

**VAR-attention-3.** Why do transformers use several heads instead of one? A transformer has 2 attention heads (attention dim = 1). Token embedding is scalar: x = 2, projection weights: Head 1: W_Q = 1, W_K = 3, W_V = 2. Head 2: W_Q = 2, W_K = 1, W_V = 5. Compute each head's output and concatenate.
- One token, so each softmax is over a single score and equals 1. Head 1: q=2, k=6, v=4, output 4. Head 2: q=4, k=2, v=10, output 10. Concat [4.0000, 10.0000].
- Two-token extension, same style: tokens x = [1, 2], query token x = 2, Head 1: W_Q=1, W_K=1, W_V=2; Head 2: W_Q=2, W_K=1, W_V=1 (d_k = 1, no scaling). Head 1: k = [1,2], v = [2,4], scores [2,4], weights [0.1192, 0.8808], output 3.7616. Head 2: q = 4, k = [1,2], v = [1,2], scores [4,8], weights [0.0180, 0.9820], output 1.9820. Concat [3.7616, 1.9820].

**VAR-attention-4.** Explain why a decoder uses a causal mask and what value masked scores receive before the softmax. Given raw scores S = [[2,1,0],[1,2,0],[0,1,3]] and d_k = 2, compute the masked attention weights for rows 2 and 3.
- Scaled S/sqrt2 row 2 = [0.7071, 1.4142, -]; weights [0.3302, 0.6698, 0]. Row 3 = [0, 0.7071, 2.1213]; weights [0.0879, 0.1784, 0.7337] (sum 1.0000). Row 1 is [1, 0, 0].

## lstm

**VAR-lstm-1.** Describe the gates of an LSTM and compute one step of a single-unit LSTM, given: x_t = 1, h_{t-1} = 0, C_{t-1} = 2; weights acting on [h_{t-1}, x_t]: W_f = [0, 1], W_i = [0, 1], W_C = [0, 2], W_o = [0, 0.5]; all biases 0.
- f_t = sigma(1) = 0.7311; i_t = sigma(1) = 0.7311; C~_t = tanh(2) = 0.9640; o_t = sigma(0.5) = 0.6225. C_t = 0.7311 x 2 + 0.7311 x 0.9640 = 2.1669. h_t = 0.6225 x tanh(2.1669) = 0.6063.

**VAR-lstm-2.** Explain how the cell state lets an LSTM carry information over many steps. Run two steps of a single-unit LSTM from h_0 = 0, C_0 = 0 with inputs x_1 = 1, x_2 = 2, where every gate and the candidate use weights [1, 1] on [h_{t-1}, x_t] and zero bias.
- Step 1: z = 0 + 1 = 1; f = i = o = sigma(1) = 0.7311; C~ = tanh(1) = 0.7616; C_1 = 0.5568; h_1 = 0.7311 x tanh(0.5568) = 0.3696.
- Step 2: z = 0.3696 + 2 = 2.3696; f = i = o = 0.9145; C~ = 0.9827; C_2 = 0.9145 x 0.5568 + 0.9145 x 0.9827 = 1.4078; h_2 = 0.8112.

**VAR-lstm-3.** Count the parameters of (a) a vanilla RNN and (b) an LSTM layer, each with input size 3 and hidden size 4 (one bias vector per weight block; also give the PyTorch count with two bias vectors for the LSTM).
- RNN: 4x3 + 4x4 + 4 = 32. LSTM, four blocks with one bias: 4 x (4 x (3+4) + 4) = 128; PyTorch (two biases per block): 4 x (4x3 + 4x4 + 4 + 4) = 144.

**VAR-lstm-4.** Explain vanishing and exploding gradients in an RNN. A gradient is multiplied by a constant factor of 0.9 per step over 20 steps, and by 1.1 per step over 20 steps. Compute both.
- 0.9^20 = 0.1216 (vanishing); 1.1^20 = 6.7275 (exploding). 0.5^10 = 0.0010 for a harsher factor.

## embeddings

**VAR-embeddings-1.** Define cosine similarity and explain why it compares direction rather than length. Compute the cosine similarity and the Euclidean distance of a = [1, 2, 2] and b = [2, 0, 1].
- a.b = 4; |a| = 3; |b| = 2.2361; cosine = 0.5963; distance = sqrt(1+4+1) = 2.4495. Also cosine(a, 2a) = 1.0000 and cosine(a, -a) = -1.0000.

**VAR-embeddings-2.** Explain how vector arithmetic solves analogies. Given 2D (Gender, Age) vectors boy [1, 2], girl [9, 2], man [1, 7], woman [9, 7], child [5, 2], adult [5, 7], solve "boy is to girl as man is to ?" and give the distance from the result to each candidate.
- man + girl - boy = [9, 7]. Distances: woman 0.0000, adult 4.0000, girl 5.0000, child 6.4031, man 8.0000, boy 9.4340. Answer woman.

**VAR-embeddings-3.** Explain how negative sampling turns word prediction into binary classification. For a target vector e = [1, 2], positive context u+ = [0.5, 0.25] and negative context u- = [-0.5, -1], compute sigma(e.u+) and sigma(e.u-).
- e.u+ = 1.0000, sigma = 0.7311. e.u- = -2.5000, sigma = 0.0759. Training pushes the first towards 1 and the second towards 0. Standard SGNS loss (not in the slides): -ln(0.7311) - ln(1 - 0.0759) = 0.3922.

**VAR-embeddings-4.** Explain why a dot product is cheaper than Euclidean distance for N-dimensional vectors. Compute the operation counts for N = 100.
- Dot product 2N - 1 = 199; Euclidean distance 3N - 1 = 299.

## heatmaps

**VAR-heatmaps-1.** Describe a heatmap and what each cell and colour represents. Given vectors v1 = [1, 0], v2 = [1, 1], v3 = [0, 2], compute the 3x3 cosine-similarity matrix a heatmap would display and say which off-diagonal cell is darkest.
- Diagonal 1.0000; cos(v1,v2) = 0.7071; cos(v1,v3) = 0.0000; cos(v2,v3) = 0.7071. Matrix [[1, 0.7071, 0], [0.7071, 1, 0.7071], [0, 0.7071, 1]]. The pairs (v1,v2) and (v2,v3) tie as darkest.

**VAR-heatmaps-2.** Describe how a co-occurrence heatmap shows which words appear together. Build the window-1 symmetric co-occurrence matrix for "to be or not to be" (order: to, be, or, not) and name the brightest cell.
- [[0,2,0,1],[2,0,1,0],[0,1,0,1],[1,0,1,0]]. Brightest off-diagonal cell is (to, be) = 2.

**VAR-heatmaps-3.** Explain how an attention heatmap is read (rows = queries, columns = keys). Given Q = K = [[1,0],[0,1],[1,1]], d_k = 2, compute the attention-weight matrix and the darkest cell of row 3.
- Scaled scores [[0.7071,0,0.7071],[0,0.7071,0.7071],[0.7071,0.7071,1.4142]]. Weights [[0.4011,0.1978,0.4011],[0.1978,0.4011,0.4011],[0.2483,0.2483,0.5035]]. Row 3 darkest cell is column 3 (0.5035); each row sums to 1 (row 3 shows 1.0001 from rounding).

## tfidf-ngrams

**VAR-tfidf-ngrams-1.** Explain why unsmoothed bigram models assign zero probability to unseen pairs and how Laplace smoothing fixes it. Corpus: "I like NLP", "I like AI", "I love NLP"; V = 5. Compute P(like|I), P(love|I) and P(AI|I) with and without smoothing, using (Count+1)/(Total+V).
- Count(I) = 3. MLE: P(like|I) = 0.6667, P(love|I) = 0.3333, P(AI|I) = 0. Laplace: (2+1)/(3+5) = 0.3750; (1+1)/8 = 0.2500; (0+1)/8 = 0.1250. Smoothed values over all 5 vocabulary words sum to 1.0000.

**VAR-tfidf-ngrams-2.** Explain what TF-IDF rewards and what it penalises. Corpus: D1 = "a b b", D2 = "a c", D3 = "a b c d". Compute TF-IDF of b in D1 and of d in D3 with IDF = log10(N/DF), and the TF-IDF of a.
- N = 3; DF a 3, b 2, c 2, d 1. TF(b,D1) = 2/3; IDF(b) = 0.1761; TF-IDF = 0.1174 (ln version 0.2703). TF(d,D3) = 1/4; IDF(d) = 0.4771; TF-IDF = 0.1193 (ln 0.2747). TF-IDF(a) = 0 because IDF = log10(1) = 0.

**VAR-tfidf-ngrams-3.** Describe perplexity of a language model. A bigram model assigns probabilities 0.5, 0.25, 0.5 to the three words of a sentence. Compute the perplexity.
- Product 0.0625; PP = 0.0625^(-1/3) = 2.5198. (Perplexity has no worked example in the slides; this uses the standard definition.)

**VAR-tfidf-ngrams-4.** Describe data sparsity in n-gram models. For the sentence "to be or not to be" list the bigrams, count the distinct bigrams, and give P(be|to) by MLE.
- Bigrams: to be, be or, or not, not to, to be: 5 tokens, 4 distinct. Count(to) as first word = 2, Count(to be) = 2, so P(be|to) = 1.0000.

## preprocessing

**VAR-preprocessing-1.** Explain the difference between stemming and lemmatisation. For "She reads long reports quickly" with tags She/PRP reads/VBZ long/JJ reports/NNS quickly/RB, extract the nouns and verbs as in Assignment 1.
- Nouns (NN*): reports (1). Verbs (VB*): reads (1). Stemmer would give reads -> read, reports -> report; a lemmatiser needs the POS tag for reads -> read.

**VAR-preprocessing-2.** Describe tokenisation levels. For the sentence "The dog saw the cat and the bird." count tokens (with and without the period), vocabulary size, bigrams, trigrams and the type-token ratio (lowercased, period excluded).
- Tokens 8 with "." excluded, 9 with it. Lowercased types: the, dog, saw, cat, and, bird = 6; the appears 3 times. Bigrams 7, trigrams 6, type-token ratio 6/8 = 0.7500.

## evaluation

**VAR-evaluation-1.** Explain why BLEU uses clipped counts and a brevity penalty. Compute BLEU-2, given: reference "the cat sat on the mat" (r = 6), candidate "the cat sat on mat" (c = 5).
- P1 = 5/5 = 1.0000; bigrams the-cat, cat-sat, sat-on match, on-mat does not: P2 = 3/4 = 0.7500. G = sqrt(0.75) = 0.8660. BP = exp(1 - 6/5) = 0.8187. BLEU-2 = 0.8187 x 0.8660 = 0.7090.

**VAR-evaluation-2.** Compute the modified unigram precision, given: reference "the cat sat on the mat", candidate "the the the cat".
- the: min(3, 2) = 2; cat: min(1, 1) = 1; P1 = 3/4 = 0.7500.

**VAR-evaluation-3.** Explain Recall@K, Precision@K, MRR and nDCG. A retriever returns 5 chunks with relevance [0, 1, 1, 0, 1]; the collection has 4 relevant chunks. Compute Recall@5, Precision@5, reciprocal rank and nDCG@5 (gain 2^rel - 1, ideal = the same 5 results sorted). Then compute MRR for three queries with first relevant ranks 2, 1, 5.
- Recall@5 = 3/4 = 0.7500; Precision@5 = 3/5 = 0.6000; reciprocal rank = 1/2 = 0.5000. DCG = 1/log2(3) + 1/log2(4) + 1/log2(6) = 0.6309 + 0.5000 + 0.3869 = 1.5178; IDCG = 1 + 0.6309 + 0.5000 = 2.1309; nDCG@5 = 0.7123. MRR = (0.5 + 1 + 0.2)/3 = 0.5667.

**VAR-evaluation-4.** Define precision, recall and F1. A tagger finds 8 entities, 6 correct, and misses 4 true entities. Compute them.
- TP = 6, FP = 2, FN = 4: precision 0.7500, recall 0.6000, F1 = 2PR/(P+R) = 0.6667. (Syllabus lists F1; no slide example.)

## foundation-rag

**VAR-foundation-rag-1.** Explain how dense retrieval ranks chunks. Given query q = [1, 1] and chunk vectors c1 = [2, 1], c2 = [0, 3], c3 = [-1, 1], compute the cosine scores and the top-2.
- cos(q,c1) = 3/(1.4142 x 2.2361) = 0.9487; cos(q,c2) = 3/(1.4142 x 3) = 0.7071; cos(q,c3) = 0.0000. Top-2: c1, c2.

**VAR-foundation-rag-2.** Describe LoRA and why it needs fewer trainable parameters. For a 1024 x 1024 weight matrix and r = 4, compute the LoRA parameters and the fraction of the matrix.
- 2 x 1024 x 4 = 8,192 trainable; matrix 1,048,576; ratio 0.0078 (0.78%). For 4096 x 4096 with r = 16: 131,072, also 0.0078.

**VAR-foundation-rag-3.** Explain the chunk-size and overlap trade-off in RAG. A document has 1,000 tokens; chunks are 200 tokens with 50 tokens overlap. How many chunks are produced?
- Stride 150; chunk starts 0, 150, 300, 450, 600, 750, 900 = 7 chunks (the last holds 100 tokens). Six chunks would leave tokens 950-999 uncovered.

**VAR-foundation-rag-4.** Describe the approval-gate pattern in an agent. The policy says a review may be requested within 10 days of release; the result was released on 12 December and today is 20 December; the agent drafts an email only if 3 or fewer days remain. What does it do?
- Deadline 12 Dec + 10 days = 22 Dec; days remaining = 2, which is <= 3, so it drafts the email, then waits for explicit user approval before sending (send is an external side effect).

## ethics

**VAR-ethics-1.** Classify each scenario as hallucination, bias, misinformation or data leakage and give one control for each: (a) a chatbot cites a law with a non-existent section number; (b) a CV-screening tool ranks candidates with male-coded names higher; (c) a cloned-voice message "from the Dean" tells staff to wire funds; (d) a staff member pastes a student record into a public chatbot.
- (a) hallucination: verify against primary sources. (b) bias: audit outputs across groups, human review. (c) misinformation: verify through a second channel. (d) data leakage: use an approved enterprise platform; never enter personal or confidential data into public tools.

**VAR-ethics-2.** Describe the four principles of responsible AI use in the course slides and say which one is breached when someone publishes an AI-written article without reading it.
- Transparency and Accountability; Accuracy and Integrity; Avoiding Misuse or Plagiarism; Respecting Privacy and Confidentiality. Breached: Transparency and Accountability (review all content before publication) and Accuracy and Integrity; the user remains accountable for AI-produced content.
