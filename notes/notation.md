# Lecturer notation and variants

Rules for modules: slides are PRIMARY. Each entry gives the slide form with source (file, slide or page), the textbook form, and a "Variant note" where they differ. "Not covered in slides" entries state the standard form modules must use and must flag as standard-form in the module's source line.

Source ranking used here: (1) lecturer slides and notes written for this course (`LSTM.pptx`, `Transformer_Lecture_20_Slides.pptx`, `2.1_word_embedding.pptx`, `BLEU_Complete_Tutorial.pptx`, `RAG_Retrieval_Metrics_...pptx`, `2_Statistical NLP Fundamentals.pdf`, `2_exercises.pdf`, `N_gram.docx`, the exam image `sample questions.jpg`); (2) course-supplied external material (`Embeddings_Fundamentals of NLP.pdf`, `Understanding LSTM Networks.pdf`, `RNN_SUPP_0x`, `transformer.pdf`, `Word Embeddings in NLP.pdf`); (3) standard textbook form. Slide numbers are file `=== slide N ===` numbers.

## 0. Decisions modules must follow (summary)

1. LSTM: concatenated form with one `W` per gate and a bias, `[h_{t-1}, x_t]` (hidden first), candidate written `\tilde{C}_t`, cell `C_t`, hidden `h_t`, elementwise product written `*` (slides) and rendered `\odot`, no peepholes. Separate `W`/`U` form and peepholes go in Variant notes only.
2. Attention: row convention (`X` is tokens by features), `Attention(Q,K,V)=\mathrm{softmax}(QK^\top/\sqrt{d_k}+M)V`, softmax over the key axis (each row of `A` sums to 1), mask `M` additive with `0` allowed and `-\infty` forbidden. Projection weights `W_q, W_k, W_v, W_o` (exam writes `W_Q, W_K, W_V`).
3. Positional encoding: `PE_{(pos,2i)}=\sin(pos/10000^{2i/d_{\text{model}}})`, `PE_{(pos,2i+1)}=\cos(\cdot)`, `pos` from 0, `i` from 0, interleaved layout (`[sin, cos, sin, cos, ...]`). Exam writes `d` for `d_model`.
4. TF-IDF: `TF=count/total terms in the document`, `IDF=\log(N/DF)`, no smoothing, no normalisation, base 10 by default (the only numeric slide examples are base 10: 0.2218, 0.0969). Offer natural log and the sklearn smoothed form as labelled variants.
5. BLEU: clipped `P_n`, `BP=1` if `c \ge r` else `e^{1-r/c}`, `BLEU=BP\cdot\exp(\sum_n w_n\log P_n)`, `w_n=1/N` (BLEU-4: 1/4 each), geometric mean, no smoothing by default (zero `P_n` gives 0).
6. RAG metrics: `Recall@K` = relevant retrieved in top K / total relevant; `nDCG` uses gain `2^{rel}-1` and discount `\log_2(i+1)`.
7. Laplace smoothing: `(count+1)/(total+V)`.
8. Not in slides (use standard form, flag it): perplexity, ROUGE, precision/recall/F1, SGNS loss and unigram^0.75, GloVe, BPE, Viterbi, add-k.

---

## 1. Attention

### 1.1 Scaled dot-product attention
- Slide form (`Transformer_Lecture_20_Slides.pptx`, slide 15; also `Transformer_GPT_Gemini_Lecture_Presentation.pptx` slide 4; `Trasnformer_visual_intution.png` panel "Scaled Dot-Product Attention"):
  `\mathrm{Attention}(Q,K,V)=\mathrm{softmax}\!\left(\frac{QK^\top}{\sqrt{d_k}}+M\right)V`
  PNG writes `+\,\text{Mask}`; the exam writes only the scaling factor `\sqrt{d_k}` (`sample questions.jpg`, Q1).
- Five steps (slide 15): Project `Q=XW_q,\;K=XW_k,\;V=XW_v`; Compare `S=QK^\top`; Scale + mask `\hat S=S/\sqrt{d_k}+M`; Normalize `A=\mathrm{softmax}(\hat S)` row-wise; Aggregate `Z=AV`.
- Shapes (slide 15): `Q\in\mathbb{R}^{n_q\times d_k}`, `K\in\mathbb{R}^{n_k\times d_k}`, `V\in\mathbb{R}^{n_k\times d_v}`, `A\in\mathbb{R}^{n_q\times n_k}`; batched `[B,H,n_q,d_k]` (notes). Code (slide 24): `scores = q @ k.transpose(-2,-1)`, divide by `math.sqrt(dk)`, `masked_fill(~allowed, -inf)`, `torch.softmax(scores, dim=-1)`, `weights @ v`. `k.shape=(32,8,10,64)` = batch, head, length, dim per head.
- Convention: ROW = one token (query row `i` attends over key rows `j`). Slide 19 labels the visibility grid "ROW = QUERY, COLUMN = KEY". Softmax axis: over keys = last axis = each row of `A` sums to 1 (slide 15 "row-wise"; slide 16 "SOFTMAX PER ROW").
- Mask: additive `M` before softmax. `M_{ij}=0` allowed, `-\infty` forbidden (slide 15 notes). Causal mask is lower triangular including the diagonal (slide 19 and notes). A separate padding mask removes pad keys. Cross-attention has no causal mask (slide 21). Fully masked row gives NaN in the naive code (slide 24 notes).
- Cross-attention (slide 20 image): `\mathrm{softmax}\!\left(\frac{Q_dK_e^\top}{\sqrt{d_k}}\right)V_e` with decoder queries `Q_d` and encoder keys/values `K_e, V_e`; masked decoder self-attention `\mathrm{softmax}\!\left(\frac{Q_dK_d^\top}{\sqrt{d_k}}+M\right)V_d`. Slide 22 notes: `K=H_{enc}W_k`, `V=H_{enc}W_v`.
- Exam instance (`sample questions.jpg`, Q1): `Q=[2,1]`, `K=\begin{bmatrix}1&0\\0&1\end{bmatrix}`, `V=\begin{bmatrix}3&2\\1&4\end{bmatrix}`, `d_k=2`. `Q` is a 1x2 row, `K` rows are keys, so scores `=QK^\top=[2,1]`. Weights `[0.6698,0.3302]`; output `[2.3395,2.6605]` exact, `[2.3396,2.6604]` with weights rounded to 4 decimals.
- Textbook form: identical (Vaswani et al. 2017).
- Variant note A (`transformer.pdf`, R. Turner, printed pages 2-3, PDF pages 3-4): column convention. `X\in\mathbb{R}^{D\times N}` (features down, tokens across), `Y=XA`, `A_{n,n'}=\exp(x_n^\top U^\top U x_{n'})/\sum_{n''}\exp(x_{n''}^\top U^\top U x_{n'})`, so softmax normalises over COLUMNS (`\sum_{n}A_{n,n'}=1`). Asymmetric version `U_q^\top U_k`; the `1/\sqrt{D}` is "absorbed into U" (footnote 8). Multi-head there is a SUM over heads, `Y=\sum_h V_hXA_h`, with no `W_o` (footnote 13: equivalent). Use only as a Variant note; do not render it as the main form.
- Variant note B (`FFN Dimension 8_ Visual Transformer Guide.png`): column-vector convention for the FFN: `\mathrm{FFN}(x)=W_2\cdot\mathrm{ReLU}(W_1x+b_1)+b_2` with `W_1` 32x8. The Nepali translation figure uses the row convention `X (2\times10\times256)`, `Q=XW_Q`. Both appear in the same course; the attention module uses row, the FFN panel may show both.
- Variant note C: subscript case. Exam and PNG: `W_Q,W_K,W_V,W_O`. PPTX: `W_q,W_k,W_v,W_o`. Same objects.
- Why `\sqrt{d_k}` (slide 15 notes only): "prevents dot products growing in magnitude with key width under typical assumptions and reduces softmax saturation". Not covered in slides: derivation `\mathrm{Var}(q\cdot k)=d_k` for unit-variance independent components, saturation and vanishing gradient of softmax. Standard form: if `q_i,k_i` independent, mean 0, variance 1, then `\mathrm{Var}(\sum_{i=1}^{d_k}q_ik_i)=d_k`; dividing by `\sqrt{d_k}` restores variance 1. Softmax Jacobian: `\partial a_i/\partial z_j=a_i(\delta_{ij}-a_j)`, which goes to 0 when one `a_i\to1`.
- Softmax definition: not written in the slides (only used). Standard: `\mathrm{softmax}(z)_i=e^{z_i}/\sum_j e^{z_j}`.

### 1.2 Worked values on slides
- Slide 16-17 (self-attention, `d_k=2`): `Q=K=I_2`, `V=\mathrm{diag}(2,4)`; `S=QK^\top/\sqrt2=\begin{bmatrix}0.707&0\\0&0.707\end{bmatrix}`; `A=\begin{bmatrix}0.670&0.330\\0.330&0.670\end{bmatrix}`; `Z=AV=\begin{bmatrix}1.340&1.320\\0.660&2.680\end{bmatrix}` (rounded weights; unrounded 0.6698 changes last digits).
- Slide 23 (cross-attention): `Q=[2,0]`, `K` rows `[0,1],[2,0],[0.5,0.5]`, `V` rows `[0,1],[2,0],[0,2]`; scores `[0,2.828,0.707]`; weights `[0.050,0.848,0.102]`; context `[1.696,0.254]` (notes `[1.69636,0.25350]`; exact `[1.6964,0.2535]`).

### 1.3 Multi-head attention
- Slide form (slide 18): `\mathrm{head}_i=\mathrm{Attention}(QW_q^{(i)},KW_k^{(i)},VW_v^{(i)})`; `\mathrm{MultiHead}(Q,K,V)=\mathrm{Concat}(\mathrm{head}_1,\dots,\mathrm{head}_h)\,W_o`. Superscript `(i)` = head index. Notes: typical `d_k=d_{model}/H`; heads are concatenated then projected with `W_o`.
- Concat order: `\mathrm{head}_1,\dots,\mathrm{head}_h` side by side along the feature (column) axis, giving `n\times(h\cdot d_v)`; `W_o\in\mathbb{R}^{(h d_v)\times d_{model}}`. PNG panel (C): `\mathrm{Concat}(Z_1,\dots,Z_8)` is `2\times10\times256`, `W_O` is `256\times256`, `Z` is `2\times10\times256`; per head `W_Q,W_K,W_V` are `256\times32`, `S=QK^\top/\sqrt{32}`, `S` is `10\times10`.
- Exam instance (Q3): 2 heads, attention dim 1, scalar `x=3`; Head 1 `W_Q=2,W_K=1,W_V=1`; Head 2 `W_Q=1,W_K=2,W_V=3`. One token, so each head has a single score and softmax over one score is 1, so head output = `V=xW_V`: head 1 = 3, head 2 = 9, concat `[3,9]`. No `W_o` is given in the exam; do not apply one.
- Textbook form: Vaswani same, with `d_k=d_v=d_{model}/h`. Variant note: Turner sums heads (see 1.1 Variant note A).

### 1.4 Positional encoding
- Slide form (`Transformer_Lecture_20_Slides.pptx`, slide 6): `PE_{(pos,2i)}=\sin\!\left(\frac{pos}{10000^{2i/d_{\text{model}}}}\right)`, `PE_{(pos,2i+1)}=\cos\!\left(\frac{pos}{10000^{2i/d_{\text{model}}}}\right)`. `pos` token index 0,1,2,...; `i` frequency-pair index 0,1,...,d_model/2-1; dimension `2i` takes sine, `2i+1` cosine at the same frequency. Added to the embedding: `z_p=\mathrm{embedding}(\mathrm{token}_p)+PE(p)` (slide 5).
- Angular frequency (slide 10 image): `\omega_i=\dfrac{1}{10000^{2i/d}}`.
- Exam (`sample questions.jpg`, Q2): same with `d` instead of `d_{model}`; "model dimension 4".
- Layout: interleaved (slide 11 `[\sin(p),\cos(p),\sin(p/100),\cos(p/100)]` for `d_{model}=4`; slide 9 `PE(3)` for `d=8` = `[\sin3,\cos3,\sin0.3,\cos0.3,\sin0.03,\cos0.03,\sin0.003,\cos0.003]`). Slide 6 notes warn: for `d_model=4`, `i=1` denominator is `100`, not `10000`. For `d=8` the divisors are 1, 10, 100, 1000.
- Position index starts at 0: `PE(0)=[0,1,0,1]`, `PE(1)=[0.8415,0.5403,0.0100,1.0000]`, `PE(2)=[0.9093,-0.4161,0.0200,0.9998]` (slide 11; exam Q2 answer is `PE(2)`).
- Textbook form: same (Vaswani 2017), `d_{model}` in the exponent.
- Variant note: some codebases (e.g. concatenated halves `[\sin\text{ block},\cos\text{ block}]`) differ in layout; not in the slides. Do not use.
- Not covered in slides: `PE(pos+k)` as a linear map (rotation) of `PE(pos)`. Standard form: for each pair, `\begin{bmatrix}\sin(\omega(p+k))\\\cos(\omega(p+k))\end{bmatrix}=\begin{bmatrix}\cos\omega k&\sin\omega k\\-\sin\omega k&\cos\omega k\end{bmatrix}\begin{bmatrix}\sin\omega p\\\cos\omega p\end{bmatrix}`. Slide 5 notes mention learned absolute, relative bias, ALiBi, RoPE only by name.

### 1.5 Encoder/decoder block labels and FFN
- Slide 12 labels: `Add & Norm`, `Feed-forward`, `Self-attention`, `Masked self-attention`, `Cross-attention`, `Encoder memory -> K, V`, `Source + PE`, `Shifted target + PE`, `Linear + softmax -> next token`, `ENCODER x N`, `DECODER x N`. Slide 12 notes: 2017 `N=6`; pre-LN common today. PNG: post-LN (sub-layer, Add, LayerNorm) with `d_{ff}=1024`, `d_{model}=256`.
- FFN (PNG): `\mathrm{FFN}(x)=W_2\,\mathrm{ReLU}(W_1x+b_1)+b_2`, `d_{ff}=4d_{model}` ("commonly 4x8"). Textbook (Vaswani, row vectors): `\max(0,xW_1+b_1)W_2+b_2`.
- Autoregressive factorisation (`Transformer_GPT_Gemini_Lecture_Presentation.pptx` slide 6): `P(x_1,\dots,x_t)=\prod_i P(x_i\mid x_1,\dots,x_{i-1})`.

---

## 2. Recurrent networks, LSTM, GRU

### 2.1 Vanilla RNN
- Slide forms: `h_t=\tanh(W_{hh}h_{t-1}+W_{xh}x_t+b)` (`LSTM.pptx` slide 16 text, slide 10 image "W_hh times h(t-1) + W_xh times x(t) + b"); `h_t=\tanh(W_hh_{t-1}+W_xx_t+b)` (`Intro_to_Neural_Networks_for_NLP_and_RNNs_1.pptx` slide 12; `RNN_SUPP_01.pdf` p2); generic `h_t=f(x_t,h_{t-1})` (Intro slides 7-8, Transformer slide 3). Output: `y_t=\mathrm{softmax}(W_yh_t+c)` (`RNN_SUPP_01.pdf` p2).
- Other symbols in course files: `a^{\langle t\rangle}=\tanh(W_{aa}a^{\langle t-1\rangle}+W_{ax}x^{\langle t\rangle}+b_a)`, `\hat y^{\langle t\rangle}=\mathrm{softmax}(W_{ya}a^{\langle t\rangle}+b_y)` (`RNN_SUPP_03_Advance_Code.pdf` p3); `s_t, W_{in}, W_{rec}, W_{out}, E_t` (`LSTM.pptx` slide 9 figure); `W_X, W_H, W_Y` (`Intro_to_NN` slide 10 figure).
- Row/column: column vectors, matrix on the left (`W h`). Modules use `h_t=\tanh(W_{hh}h_{t-1}+W_{xh}x_t+b)` with `h_0=0`.
- BPTT (`Intro_to_NN` slides 12-13): forward `x_1\to h_1\to h_2\to h_3\to L`, `L=L(h_3)`; `\frac{\partial L}{\partial W_h}=\frac{\partial L}{\partial h_3}\frac{\partial h_3}{\partial W_h}+\frac{\partial L}{\partial h_3}\frac{\partial h_3}{\partial h_2}\frac{\partial h_2}{\partial W_h}+\frac{\partial L}{\partial h_3}\frac{\partial h_3}{\partial h_2}\frac{\partial h_2}{\partial h_1}\frac{\partial h_1}{\partial W_h}` ("effect at time 3 / 2 / 1"); update `W\leftarrow W-\eta\,\partial L/\partial W`. Truncated BPTT figure: 12 steps full vs 3 segments of 4 (`Embeddings_Fundamentals of NLP.pdf` p51-52).
- Activation curves (`LSTM.pptx` slide 17): sigmoid `1/(1+e^{-x})`; tanh `(e^z-e^{-z})/(e^z+e^{-z})`. Caveat: the slide's tanh image labels the formula `\sigma(z)`; `RNN_SUPP_01.pdf` p6 titles a sigmoid curve "Softmax Function". Render tanh as `\tanh` and sigmoid as `\sigma` regardless.

### 2.2 LSTM
- Slide form (lecturer, `LSTM.pptx` slides 26-30, images, identical to Colah `Understanding LSTM Networks.pdf` pp 4-5):
  - forget `f_t=\sigma\!\left(W_f\cdot[h_{t-1},x_t]+b_f\right)` (slide 26)
  - input `i_t=\sigma\!\left(W_i\cdot[h_{t-1},x_t]+b_i\right)` (slide 28)
  - candidate `\tilde{C}_t=\tanh\!\left(W_C\cdot[h_{t-1},x_t]+b_C\right)` (slide 28)
  - cell `C_t=f_t*C_{t-1}+i_t*\tilde{C}_t` (slide 29)
  - output `o_t=\sigma\!\left(W_o\,[h_{t-1},x_t]+b_o\right)` (slide 30)
  - hidden `h_t=o_t*\tanh(C_t)` (slide 30)
- Concatenation: ONE matrix `W` per gate applied to the stacked vector `[h_{t-1},x_t]` (hidden part first, then input), plus a bias vector per gate. Shapes (slide 27): `[h_{t-1},x_t]` is a column vector (4x1 in the example), `W_f` is `n_h\times(n_h+n_x)` ("3x4 matrix (3 outputs, 4 inputs)"), `b_f` is `n_h\times1`. Slide 18 introduces "Concatenate (axis=0 / axis=1)" as the operation behind `[ , ]`.
- Symbols: cell state `C_t` (capital), candidate `\tilde{C}_t` (never `g_t`), gates `f_t,i_t,o_t`, hidden `h_t`, input `x_t`, weights `W_f,W_i,W_C,W_o` (the candidate weight has subscript capital `C`), biases `b_f,b_i,b_C,b_o`. Elementwise product is the symbol `*` on the equation slides (the diagram uses a circled `x`); slide 27's arithmetic writes the same elementwise product as `f_t\cdot C_{t-1}` ("`\cdot`" also means matrix product in `W_f\cdot[h,x]`). Modules should render the elementwise product as `\odot` and the matrix product as juxtaposition or `\cdot`, and say so in a Variant note.
- No peepholes in the lecturer's slides. No `W/U` split. Activations `\sigma` (sigmoid) for gates, `\tanh` for candidate and for squashing `C_t`.
- Block labels for the animation (slides 22-25): chain of modules `A`; vector lines carry whole vectors; yellow boxes `σ σ tanh σ` (learned layers); pink circles `x`, `+`, `tanh` (pointwise ops); merge = concatenate; fork = copy; cell state is the top horizontal line `C_{t-1}\to C_t` (conveyor belt) with gates acting as valves (sigmoid output 0 = "let nothing through"). Inputs bottom `x_t`, `h_{t-1}`; outputs `h_t` (up and right), `C_t`.
- Textbook form: equal to the slide form (Colah). Equivalent to the stacked PyTorch form `W_{ih}x_t+b_{ih}+W_{hh}h_{t-1}+b_{hh}`.
- Variant note 1, separate `W` and `U` (course-supplied): `Embeddings_Fundamentals of NLP.pdf` p61 (image): `i_t=\mathrm{sigmoid}(w_ix_t+u_ih_{t-1}+b_i)`, `f_t=\mathrm{sigmoid}(W_fx_t+U_fh_{t-1}+b_f)`, `O_t=\mathrm{sigmoid}(W_ox_t+u_ih_{t-1}+b_o)` (the output gate prints `u_i`, evidently a typo for `u_o`), `c_t=f_t\circ c_{t-1}+i_t\circ\tanh(W_cx_t+u_ch_{t-1}+b_c)`; that slide omits `h_t`. `RNN_SUPP_02.pdf` p9 ("Variation 2", image): `f_t=\sigma_g(W_fx_t+U_fh_{t-1}+b_f)`, same for `i_t,o_t`, `\tilde c_t=\sigma_c(W_cx_t+U_ch_{t-1}+b_c)`, `c_t=f_t\circ c_{t-1}+i_t\circ\tilde c_t`, `h_t=o_t\circ\sigma_h(c_t)`. Equivalence: split `W_f=[U_f\;W_{f,x}]` by columns, `W_f[h_{t-1},x_t]=U_fh_{t-1}+W_{f,x}x_t` (hidden block first).
- Variant note 2, Coursera-style (`RNN_SUPP_03_Advance_Code.pdf` p10): hidden state called `a^{\langle t\rangle}`, gates `\Gamma_f,\Gamma_u,\Gamma_o` (the input gate is called the UPDATE gate `\Gamma_u`), candidate `\tilde c`, `W_f` shape `(n_a,n_a+n_x)`, `a^{\langle t\rangle}=\Gamma_o*\tanh(c^{\langle t\rangle})`.
- Variant note 3, peepholes (course-supplied, not lecturer): `Understanding LSTM Networks.pdf` p6 and `RNN_SUPP_02.pdf` p8 (Gers and Schmidhuber 2000): `f_t=\sigma(W_f\cdot[C_{t-1},h_{t-1},x_t]+b_f)`, `i_t=\sigma(W_i\cdot[C_{t-1},h_{t-1},x_t]+b_i)`, `o_t=\sigma(W_o\cdot[C_t,h_{t-1},x_t]+b_o)` (output peephole uses the NEW cell state). Coupled gates: `C_t=f_t*C_{t-1}+(1-f_t)*\tilde C_t`.
- PyTorch note (`RNN_SUPP_02.pdf` p10-12): `nn.LSTM(input_size=1,hidden_size=4)` gives `weight_ih_l0` `[16,1]`, `weight_hh_l0` `[16,4]`, `bias_ih_l0`, `bias_hh_l0` `[16]` = four stacked gate blocks (input, forget, cell, output); "Wikipedia version (no peephole)".
- Worked numbers on the slides (`LSTM.pptx` slide 27, images): `C_{t-1}=[0.9,0.4,0.2]`, `x_t=[1.0,0.5]`, `h_{t-1}=[0.3,0.7]`, `[h_{t-1},x_t]=[0.3,0.7,1.0,0.5]^\top`, `W_f=\begin{bmatrix}0.2&-0.3&0.4&0.1\\-0.5&0.6&-0.2&0.8\\0.1&-0.4&0.3&-0.6\end{bmatrix}`, `b_f=[0.0,0.5,-0.3]^\top`; slide asserts `f_t=[0.1,0.8,0.0]` and `f_t\cdot C_{t-1}=[0.09,0.32,0.0]`. Caveats for the problem bank: (a) the printed `W_f`,`b_f` actually give `W_f[h,x]=[0.30,0.47,-0.25]` and `f_t=\sigma(\cdot)=[0.574,0.725,0.366]`, not `[0.1,0.8,0.0]` (the slide says "weights and biases are such that the computed value is", so `f_t` is an assumed value, not computed from the printed matrices); (b) `h_{t-1}` has 2 entries while `C_{t-1}` has 3, but `h_t=o_t*\tanh(C_t)` forces equal sizes (the slide's 4x1 concatenation needs `n_h=2`, `n_x=2`). Keep the original numbers as a verbatim problem and label both caveats.
- Gradient path (`LSTM.pptx` slides 24, 31; notes in `RNN_SUPP_03`): cell update is additive, `\partial C_t/\partial C_{t-1}=f_t` (diagonal) in the simplified path. Not derived in slides. Standard form: `\partial C_t/\partial C_{t-1}=\mathrm{diag}(f_t)+(\text{terms through }h_{t-1})`.
- Seq2seq (`LSTM Extended.pptx` slide 5): encoder `(c_i,h_i)` updated per token `t_i`, context = `(c_m,h_m)`, decoder starts from `(c_m,h_m)` and produces `(c'_j,h'_j)`, then time-distributed dense. Teacher forcing (slide 9): decoder input at step `j` = ground-truth previous token; first input `<START>` (slide 8 says `<SOS>`), last target `<EOS>`.

### 2.3 GRU
- Not in lecturer slides (only the names "LSTM/GRU" in `LSTM.pptx` slide 17 and `Intro_to_NN` slide 21). Course-supplied forms:
  - Colah / CMU (`Understanding LSTM Networks.pdf` p6, `RNN_SUPP_02.pdf` p15): `z_t=\sigma(W_z\cdot[h_{t-1},x_t])`, `r_t=\sigma(W_r\cdot[h_{t-1},x_t])`, `\tilde h_t=\tanh(W\cdot[r_t*h_{t-1},x_t])`, `h_t=(1-z_t)*h_{t-1}+z_t*\tilde h_t`.
  - d2l (`Embeddings_Fundamentals of NLP.pdf` p63, image; row vectors): `R_t=\sigma(X_tW_{xr}+H_{t-1}W_{hr}+b_r)`, `Z_t=\sigma(X_tW_{xz}+H_{t-1}W_{hz}+b_z)`, `\tilde H_t=\tanh(X_tW_{xh}+(R_t\odot H_{t-1})W_{hh}+b_h)`, `H_t=Z_t\odot H_{t-1}+(1-Z_t)\odot\tilde H_t`.
- Variant note: the two forms swap the role of `z`: Colah `h_t=(1-z_t)h_{t-1}+z_t\tilde h_t` (z = how much NEW), d2l `H_t=Z_tH_{t-1}+(1-Z_t)\tilde H_t` (Z = how much OLD). The GRU comparison panel must pick one (use Colah form to match the LSTM slides, concatenated and `[h_{t-1},x_t]`) and show the other as a Variant note.

---

## 3. Embeddings and similarity

### 3.1 Word2Vec / SGNS
- Slide content (`2.1_word_embedding.pptx` slides 31-32; `Complete_SGNS_Lecture_Slides.pptx`; `Word EmbeddingTutorial_carlemelon.pdf` pp 9-10): corpus; vocabulary size `M` (e.g. 50,000); window `C` (window `2C+1`, `C=2` gives 5 words); embedding size `N` (e.g. 300); two tables `E` (target) and `U` (context), each `M\times N`, initialised small random; for each target word vector `e` (row of `E`) and context word vector `u` (row of `U`): compute dot product `e\cdot u`, pass through the sigmoid `\sigma(e\cdot u)\in(0,1)`; push toward 1 for the true context word (label 1) and toward 0 for `K` sampled non-context words (label 0); `K=5` to `10` (CMU deck), "typically 5-20" (SGNS deck slide 9); 3 to 50 passes; keep `E`, discard `U`. Context-word dictionary built with a window of size `C` on each side (slide 31).
- Symbols to use: target vector `e` from `E`, context vector `u` from `U` (lecturer). Skip-gram input is the target `w(t)`, outputs `w(t\pm1),w(t\pm2)`; CBOW is the reverse (`WordtoVec.pptx` slide 2-3).
- Full softmax (`Complete_SGNS_Lecture_Slides.pptx` slide 4, image): `P(\text{context}\mid\text{target})` computed over 100,000 outputs. Standard form: `P(c\mid t)=\dfrac{\exp(u_c\cdot e_t)}{\sum_{w\in V}\exp(u_w\cdot e_t)}`.
- Objective: NOT written in slides (only "increase similarity for positive pairs, decrease for negatives", `SGNS` slide 2, 8). Standard form, state as such: per positive pair `(t,c)` with `K` negatives `n_1..n_K` drawn from `P_n(w)\propto U(w)^{3/4}` (unigram frequency to the 0.75 power; the 0.75 does not appear in any course file),
  `J=-\log\sigma(u_c\cdot e_t)-\sum_{k=1}^{K}\log\sigma(-u_{n_k}\cdot e_t)`, minimised (negative log-likelihood; equivalent binary cross-entropy with label 1 for the positive and 0 for negatives, using `1-\sigma(x)=\sigma(-x)`). Gradient with respect to the dot product `x=u\cdot e`: `\sigma(x)-y`.
- Variant note: Mikolov papers use `v_w` (input) and `v'_w` (output) vectors; the lecturer's `e` and `u` are the same two tables.
- CBOW vs skip-gram (`WordtoVec.pptx` slide 3): CBOW averages or sums context embeddings to predict the target; skip-gram uses the target embedding to predict each context word.

### 3.2 GloVe and FastText
- GloVe: slides say only "uses global co-occurrence statistics; factorizes a co-occurrence matrix" (`Professional_Word_Embeddings_Lecture.pptx` slide 4; `2_Statistical NLP Fundamentals.pdf` p12). Not covered in slides, standard form: `J=\sum_{i,j}f(X_{ij})\big(w_i^\top\tilde w_j+b_i+\tilde b_j-\log X_{ij}\big)^2`, `f(x)=\min\!\big((x/x_{max})^{0.75},1\big)`, `x_{max}=100` in the paper.
- FastText: character n-grams, example `playing -> pla, lay, ayi, yin, ing` (`Professional_Word_Embeddings_Lecture.pptx` slide 5; `2_Statistical NLP Fundamentals.pdf` p12-13), these are 3-grams without boundary markers. Standard form: word vector = sum of its n-gram vectors (and the word itself), with `<` and `>` boundary markers and `n=3..6`. Variant note when the module shows boundary markers.

### 3.3 Similarity and distance
- Slide forms (`2.1_word_embedding.pptx` slides 11, 19-29): Euclidean `d=\sqrt{(x_1-x_2)^2+(y_1-y_2)^2}` (and 3D, 300-D); vector length `\|[x,y]\|=\sqrt{x^2+y^2}`; dot product `x_1x_2+y_1y_2`; `\vec A\cdot\vec B=|\vec A||\vec B|\cos\theta`; unit vector `u/\|u\|` (example `[3,4]\to[0.6,0.8]`); "dot product of normalized vectors gives cos(angle)".
- Cosine: `2_Statistical NLP Fundamentals.pdf` p13: `\cos(A,B)=\dfrac{A\cdot B}{\|A\|\|B\|}`; range 1, 0, -1 (`Professional_Word_Embeddings_Lecture.pptx` slide 6); RAG deck slide 7: `\cos(q,d)=\dfrac{q\cdot d}{\|q\|\,\|d\|}`.
- Lecturer-specific idea (CMU deck, slides 23-28): before using dot product/cosine, subtract the mean of all word vectors (centering) so angles are meaningful; centering does not change Euclidean distance; then normalise to unit length. Standard cosine applies no centering. Variant note: show both "raw cosine" and "centered cosine" (the slides' `boy`-`child` vs `boy`-`infant` example shows Euclid and cosine can rank differently).
- Cost (slide 29): dot product of 300-D = 300 multiplications + 299 additions = 599 operations; Euclid = 300 subtractions + 300 squarings + 299 additions = 899. Second reason: a neuron computes a dot product (slide 30).
- Analogy: `king-man+woman=[9,8,8]`, nearest word `queen [9,7,8]` (slide 13); nearest by Euclidean distance in the slides (CMU demo also uses cosine on unit vectors).
- Euclid distance from "boy" (slide 20 table): grandfather 7, man 5, adult 6.4031, woman 9.4340, child 4, girl 8, infant 4.1231 (2D Gender-Age). 3D: boy-girl 8.0, boy-queen 11.75 (`Word EmbeddingTutorial_carlemelon.pdf` p3).
- Textbook form: same cosine. Euclid vs cosine on unnormalised vectors: not covered beyond above.

---

## 4. TF-IDF, N-grams, smoothing, perplexity

### 4.1 TF-IDF
- Slide forms:
  - `2_Statistical NLP Fundamentals.pdf` p9-10: `TF=\dfrac{\text{Word Count}}{\text{Total Words}}`, `IDF=\log\!\left(\dfrac{N}{DF}\right)`, `TF\text{-}IDF=TF\times IDF`; `N` = total documents, `DF` = number of documents containing the term. Log base not stated. Example TF(cat)=2/4=0.5 ("cat cat dog bird"). Vector space model: documents as count/weight vectors over the vocabulary (`[1,1,0]`).
  - `Embeddings_Fundamentals of NLP.pdf` pp 24-27: `TF(t,d)=\text{count}/\text{total words}`; `IDF(t)=\log(N/n)`; `TF\text{-}IDF(t,d)=TF(t,d)\times IDF(t)`. Numbers: `IDF(cat)=\log(5/3)\approx0.2218`, `IDF(the)=\log(5/4)\approx0.0969` which is base 10 (`\log_{10}(5/3)=0.22185`, `\log_{10}(1.25)=0.09691`). This is the only numeric evidence of the base.
  - `Word Embeddings in NLP.pdf` p6 (image): `TF(t,d)=\text{times }t\text{ appears in }d/\text{total terms in }d`; `IDF(t,D)=\log(\text{total documents}/\text{documents containing }t)`. Its printed code output uses scikit-learn defaults, i.e. smoothed `\mathrm{idf}(t)=\ln\frac{1+N}{1+DF}+1` and L2 normalisation, so the numbers do not match the printed formula (doc 2 all `0.3536=1/\sqrt8`; doc 1 `the 0.4346`, others `0.3404`).
- Default for modules: `TF=count/|d|`, `IDF=\log_{10}(N/DF)`, unnormalised. Textbook form (Manning et al.): `\mathrm{tf}` as raw or log-scaled count, `\mathrm{idf}=\log(N/\mathrm{df})`, often `\log_{10}`; sklearn: `\ln\frac{1+N}{1+df}+1` then L2. Variant note required on every TF-IDF numeric.
- Slide arithmetic errors to avoid copying: `Embeddings_Fundamentals` p24 says "The cat sat on the mat." has 7 words (TF 2/7=0.29; it has 6, giving 2/6=0.333) and "The cat sat on the mat and looked around the house." has 12 words with 3 "the" (it has 11, giving 3/11; slide says 0.25).
- Zero-IDF case: a term in all documents has `\log(N/N)=0` (the "is/AI appear everywhere" narrative on `2_Statistical NLP Fundamentals.pdf` p8-9).

### 4.2 N-grams and MLE
- Slide forms: bigram `P(w_n\mid w_{n-1})\approx\dfrac{\mathrm{Count}(w_{n-1},w_n)}{\mathrm{Count}(w_{n-1})}` (`N_gram.docx`, image); trigram `P(w_n\mid w_{n-2},w_{n-1})\approx\dfrac{\mathrm{Count}(w_{n-2},w_{n-1},w_n)}{\mathrm{Count}(w_{n-2},w_{n-1})}` (`N_gram.docx` text); `P(B\mid A)=P(A,B)/P(A)` (`2_Statistical NLP Fundamentals.pdf` p4); chain rule `P(w_1,w_2,w_3)=P(w_1)P(w_2\mid w_1)P(w_3\mid w_1w_2)`, Markov simplification `P(w_i\mid w_{i-1})`, `P(w_i\mid w_{i-2}w_{i-1})` (p7). `P(\text{word})=\text{Word Count}/\text{Total Words}` (p3). MLE = "use observed frequencies" (p4).
- `2_exercises.pdf` p8: `\mathrm{Count}(w_1)` is "the number of times `w_1` appears as the first word in a bigram". Example: `P(\text{coffee}\mid\text{like})=2/4=0.50`.
- Not covered in slides: sentence boundary tokens `<s>`, `</s>`; textbook form `P(w_1\ldots w_n)\approx\prod_iP(w_i\mid w_{i-1})` with `P(w_1\mid\langle s\rangle)`. No `<s>` in any worked example; modules should show examples both ways only if needed and say which.

### 4.3 Smoothing
- Laplace (add-one), slide forms: `P=\dfrac{\mathrm{Count}+1}{\mathrm{Total}+\mathrm{Vocabulary}}` (`2_Statistical NLP Fundamentals.pdf` p7-8; `2_exercises.pdf` Ex 5); unigram `P(w_i)=\dfrac{\mathrm{Count}(w_i)+1}{N+V}`; bigram `P(w_n\mid w_{n-1})=\dfrac{\mathrm{Count}(w_{n-1},w_n)+1}{\mathrm{Count}(w_{n-1})+V}` (`N_gram.docx`). `V` = vocabulary size (unique words), `N` = total tokens. Textbook form identical.
- Caveat in `2_exercises.pdf` Ex 5: counts cat 4, dog 3, bird 1 (total 8, `V=3`) give 5/11=0.4545, 4/11=0.3636, 2/11=0.1818; the printed "expected output" 0.50/0.40/0.20 (which equals `(c+1)/10`) does not follow the formula ("Values will depend on the exact counts and denominator"). Ex 6 prints `P(NLP\mid like)=0.4`, 0.3, 0.2 but the printed corpus gives 1/3 each. Use formula results; keep the printed text as the original question.
- Add-k: not covered in slides. Standard form: `P=\dfrac{\mathrm{Count}+k}{\mathrm{Total}+kV}`.
- Good-Turing (`N_gram.docx`, images): `c^*=\dfrac{(c+1)N_{c+1}}{N_c}`, `P(w)=c^*/N`, unseen mass `P_{unseen}=N_1/N`. Example: table the dog 5, a cat 3, blue sky 2, fast car 1, quantum fox 0 gives `N_1=1,N_2=1,N_3=1,N_5=1`; `c^*(\text{fast car})=2\cdot1/1=2`; `c^*(\text{blue sky})=3\cdot1/1=3`.
- Backoff and interpolation: named only (`N_gram.docx`); standard interpolation `\hat P(w_n\mid w_{n-1})=\lambda P(w_n\mid w_{n-1})+(1-\lambda)P(w_n)`.

### 4.4 Perplexity
- Not covered in slides (listed only in `NLP_KU_2026_Syallabus.pdf` Unit 8 and Lab 9). Standard form, state as standard in the module: `\mathrm{PP}(W)=P(w_1,\dots,w_N)^{-1/N}=\exp\!\Big(-\frac1N\sum_{i=1}^{N}\ln P(w_i\mid w_{<i})\Big)`: PER WORD, geometric-mean inverse probability; if the log is base 2 use `2^{H}` with `H=-\frac1N\sum\log_2P(w_i\mid w_{<i})` (same value). `N` counts predicted tokens (include `</s>` when it is predicted). For a bigram model, `P(w_i\mid w_{i-1})`. Relation to cross-entropy loss (`Embeddings_Fundamentals of NLP.pdf` p66 names cross-entropy as the seq2seq loss): `\mathrm{PP}=e^{L_{CE}}` with natural-log mean cross-entropy.

---

## 5. Evaluation metrics

### 5.1 BLEU (`BLEU_Complete_Tutorial.pptx` slides 3-9; `BLEU_Score_Detailed_Tutorial.docx` sections 2-9, 15)
- n-grams per sentence `L-N+1` (slide 3, docx 2). Clipping `\mathrm{Count}_{clip}(g)=\min\big(\mathrm{Count}_{cand}(g),\mathrm{Count}_{ref}(g)\big)` (slide 4). Modified precision `P_n=\dfrac{\sum_g\mathrm{Count}_{clip}(g)}{\sum_g\mathrm{Count}_{cand}(g)}`, "matching candidate unigrams / total candidate unigrams" (slide 4 text; docx 5 gives the formula with sums over candidate n-grams `g`).
- Combination: weights `w_n`, max order `N`; `\mathrm{BLEU}=\mathrm{BP}\times\exp\!\Big(\sum_{n=1}^{N}w_n\log P_n\Big)` (slide 9); equal weights `w_1=w_2=w_3=w_4=1/4`, `\mathrm{BLEU}_4=\mathrm{BP}\times(P_1P_2P_3P_4)^{1/4}`; BLEU-2 `=\mathrm{BP}\times(P_1P_2)^{1/2}` with `w_1=w_2=1/2`. Geometric mean `GM=(x_1x_2\cdots x_N)^{1/N}` (slide 6); the arithmetic mean of 0.8 and 0.5 is 0.65 vs geometric 0.632. "The log form and the product/root form are mathematically equivalent." Natural log (any base gives the same result since `\exp` undoes it as long as bases match).
- Brevity penalty (slide 8, docx 8): `\mathrm{BP}=\begin{cases}1,&c\ge r\\\exp(1-r/c),&c<r\end{cases}`; `c` = candidate length, `r` = reference length ("effective reference length" in the docx). Table for `r=4`: `c=4\to1.000`, `3\to0.717`, `2\to0.368`, `1\to0.050`.
- Worked values: deck slide 5 (ref "I love India very much", cand "I love Nepal very much") `P_1=4/5=0.8`, `P_2=2/4=0.5`, `\mathrm{BLEU}_2=0.632`. Docx (ref "I love Nepal very much", cand "I love Nepal a lot"): `P_1=3/5`, `P_2=2/4`, `P_3=1/3`, `P_4=0/2` (so unsmoothed BLEU-4 = 0). Docx BLEU-2: ref "I really love beautiful Nepal" (`r=5`), cand "I love beautiful Nepal" (`c=4`): `P_1=1`, `P_2=2/3`, `G=0.817`, `\mathrm{BP}=e^{-0.25}=0.779`, `\mathrm{BLEU}_2=0.636`.
- Multiple references, smoothing and corpus-level BLEU (slide 10): described verbally only ("take the best matching counts", "smoothing so one missing 4-gram does not force the score to zero", "counts and lengths aggregated across the corpus"). Not covered in formulas. Standard form: clip against the MAXIMUM count over references; `r` = reference length closest to `c` (Papineni 2002); corpus BLEU sums clipped counts and candidate counts over all sentences before dividing and uses total `c` and `r`; smoothing example add-one on `P_n` for `n>1` (Lin and Och) or `\epsilon`. Zero unsmoothed `P_n` gives `\log0`, so BLEU = 0.
- Textbook form: identical (Papineni et al. 2002; `BP=1` for `c>r`, same value at `c=r`).

### 5.2 ROUGE
- Not covered in slides (syllabus Unit 8, Lab 9 only). Standard forms:
  - ROUGE-N recall: `\dfrac{\sum_{S\in\text{refs}}\sum_{g_n\in S}\mathrm{Count}_{match}(g_n)}{\sum_{S\in\text{refs}}\sum_{g_n\in S}\mathrm{Count}(g_n)}` (match count clipped to candidate count); precision swaps the denominator to candidate n-grams; `F_1=2PR/(P+R)`.
  - ROUGE-L: `\mathrm{LCS}(X,Y)` longest common subsequence (not necessarily contiguous); `R_{lcs}=\mathrm{LCS}/m` (`m=|reference|`), `P_{lcs}=\mathrm{LCS}/n` (`n=|candidate|`), `F_{lcs}=\dfrac{(1+\beta^2)R_{lcs}P_{lcs}}{R_{lcs}+\beta^2P_{lcs}}`; the module uses `\beta=1` unless stated and says so. LCS DP table: `L[i][j]=L[i-1][j-1]+1` if tokens match else `\max(L[i-1][j],L[i][j-1])`.

### 5.3 Precision, recall, F1, accuracy
- Not covered as formulas for classification (only the retrieval Precision@K and Recall@K below, and the name "F1" in the syllabus). Standard: `P=\frac{TP}{TP+FP}`, `R=\frac{TP}{TP+FN}`, `F_1=\frac{2PR}{P+R}=\frac{2TP}{2TP+FP+FN}`, `\text{Accuracy}=\frac{TP+TN}{TP+TN+FP+FN}`; macro vs micro averaging stated in the module.

### 5.4 Retrieval metrics (`RAG_Retrieval_Metrics_Recall_Precision_MRR_nDCG.pptx`, images)
- Slide 1: `\mathrm{Recall@}K=\dfrac{\text{relevant results retrieved in top }K}{\text{total relevant results that exist}}`. Slide 2: `\mathrm{Precision@}K=\dfrac{\text{relevant results retrieved in top }K}{K}`. Slide 3: `\mathrm{RR}=\dfrac{1}{\text{rank of first relevant result}}`, `\mathrm{MRR}=\dfrac1N\sum_{i=1}^{N}\mathrm{RR}_i` (average over queries). Slides 4-5: `\mathrm{DCG@}K=\sum_{i=1}^{K}\dfrac{2^{rel_i}-1}{\log_2(i+1)}`, `\mathrm{nDCG@}K=\dfrac{\mathrm{DCG@}K}{\mathrm{IDCG@}K}`, `rel_i` graded relevance 0-3 at rank `i` (3 highly, 2 moderately, 1 slightly, 0 irrelevant), IDCG = DCG of the ideal (descending-relevance) ordering.
- Numbers: Recall@5 = 2/2 = 1.0, Precision@5 = 2/5 = 0.40, MRR = (1+0.5+0.25)/3 = 0.583; DCG@4 for `rel=[3,0,2,1]`: `7+0+1.5+0.4307=8.93`; IDCG@4 for `[3,2,1,0]`: `7+1.893+0.5=9.39`; nDCG@4 = 0.95. Slide 5: `[3,0,2]`: `\mathrm{DCG@}3=7+0+1.5=8.5`, IDCG@3 ≈ 8.89 (`[3,2,0]`), nDCG ≈ 0.96.
- Variant note 1: `RAG_Vector_Databases_Semantic_Search_Tutorial.pptx` slide 14 and `..._Lecture_Notes.docx` 11.1 define `Recall@k` as "did a relevant chunk/at least one relevant passage appear in the top k" (hit rate / success@k). The metrics deck (coverage fraction) wins for the evaluation module; mention the other as a Variant note.
- Variant note 2: textbook DCG alternative uses linear gain `\sum rel_i/\log_2(i+1)` (Järvelin and Kekäläinen); the slides use exponential gain `2^{rel}-1`. Also `\log_2(i+1)` gives rank 1 discount `\log_2 2=1`.

---

## 6. Preprocessing, tokenization, POS

- Stemming vs lemmatization (`Embeddings_Fundamentals of NLP.pdf` pp 10-13; `1-Complete_NLP_Intro_Classic.pdf` pp 7-8, 20-21): Porter/Snowball stemmers give `studies->studi`, `studied->studi`, `runner->runner`; WordNet lemmatizer `better->good`, `studies->study`. Subword tokenization (BPE) only named: "hello -> he, ll, o" (`Embeddings_Fundamentals` p9).
- BPE: not covered in slides. Standard algorithm: split each word into characters plus end-of-word marker `</w>`; count adjacent symbol pairs weighted by word frequency; merge the most frequent pair into a new symbol; repeat for `k` merges; ties broken by a stated rule (first occurrence or lexicographic; state it in the module).
- POS / HMM / Viterbi: slides give only the model description (`1.1_essentials_of_classical_Nlp.pdf` pp 2-3: tags as hidden states, words as emissions, transition `P(\text{tag}\mid\text{previous tags})`, emission `P(\text{word}\mid\text{tag})`, Viterbi finds the most probable tag sequence). Not covered in slides, standard form: `P(t_{1:n},w_{1:n})=\prod_{i}P(t_i\mid t_{i-1})P(w_i\mid t_i)`, with `\pi_j=P(t_1=j)`, `a_{ij}=P(t_j\mid t_i)`, `b_j(w)=P(w\mid t_j)`; Viterbi `\delta_1(j)=\pi_jb_j(w_1)`, `\delta_t(j)=\max_i\big[\delta_{t-1}(i)\,a_{ij}\big]\,b_j(w_t)`, back-pointer `\psi_t(j)=\arg\max_i[\delta_{t-1}(i)a_{ij}]`.
- Tag set: Penn Treebank (`DT, JJ, NN, VBZ, IN`, ... `Embeddings_Fundamentals` p16, `1.1_essentials` p1).

---

## 7. Other formulas that appear and need a fixed form

- LoRA (`HuggingFace_TransferLearning_FineTuning_LoRA_Tutorial.pptx` slide 9, image): `W'=W_0+\Delta W`, `\Delta W=\dfrac{\alpha}{r}BA`, `W_0\in\mathbb{R}^{d\times k}` frozen, `B\in\mathbb{R}^{d\times r}`, `A\in\mathbb{R}^{r\times k}`; trainable parameters `d r+r k` (4096x4096, `r=8`: 65,536, about 0.39% of 16.8M).
- Cosine for RAG retrieval: see 3.3.
- Heatmaps: no formula in slides. Embedding heatmap (`2.1_word_embedding.pptx` slide 17, `Word EmbeddingTutorial_carlemelon.pdf` p4): rows = words, columns = dimensions, diverging colour bar from -0.2 (blue) to +0.2 (orange/red); attention heatmap (`Trasnformer_visual_intution.png` panel D): rows = decoder tokens, columns = source tokens, sequential scale 0.0 to 1.0 (viridis-like), each row sums to 1; causal visibility grid (`Transformer_Lecture_20_Slides.pptx` slide 19) as check/cross cells. Row/column semantics follow 1.1. "Attention is not explanation" is not in the slides (standard: Jain and Wallace 2019; Wiegreffe and Pinter 2019).
- Ethics (`class_materials/*.jpg`): no formulas. Four risks named in slides: Hallucination, Bias, Misinformation, Data Leakage. Fairness metrics (demographic parity, equalized odds) are not covered in slides; standard definitions apply and must be flagged. The ethics images are branded for another university (NTU), not KU.

---

## 8. Known inconsistencies in the source material (flag when reusing)

1. `LSTM.pptx` slide 27: assumed `f_t=[0.1,0.8,0.0]` does not follow from the printed `W_f`,`b_f` (they give `[0.574,0.725,0.366]`); `h_{t-1}` has 2 entries while `C_{t-1}` has 3.
2. `LSTM.pptx` slide 17 / `RNN_SUPP_01.pdf` p6: tanh formula labelled `\sigma(z)`; sigmoid curve titled "Softmax Function".
3. `Embeddings_Fundamentals of NLP.pdf` p61: output-gate formula prints `u_i` (typo for `u_o`); `h_t` missing; elementwise product written `o` and `*` inconsistently.
4. `Embeddings_Fundamentals of NLP.pdf` p24: word counts 7 and 12 are wrong (6 and 11).
5. `Word Embeddings in NLP.pdf`: printed IDF formula (no smoothing) vs sklearn output (smoothed, normalised).
6. `2_exercises.pdf` Ex 5, Ex 6: printed expected values do not follow the formulas; Ex 9 prints cat-lion cosine "0.99" while the exact value is 0.9985.
7. RAG deck slides 7 and 10: third chunk score 0.67 vs 0.66.
8. `Transformer_Lecture_20_Slides.pptx` slide 23 notes: context `[1.69636,0.25350]` while the exact value is `[1.69638,0.25348]` (rounding only).
9. Recall@K defined two ways in the RAG material (5.4).
10. IDF base never stated in lecturer files; numeric evidence says base 10.
