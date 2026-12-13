// Focus questions, Units 3-4 (LSTM and the attention family).

export const questionsAttention = [
  {
    id: "fq-lstm-1",
    topic: "ft-lstm",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Describe the gates of a Long Short-Term Memory (LSTM) cell with their mathematical formulations, and explain how an LSTM captures and maintains long-term dependencies where a plain RNN fails. Compare the parameter counts of an RNN, an LSTM and a GRU layer with 100 inputs and 128 hidden units.",
    parts: [
      {
        ask: "Describe the gates of an LSTM and give their equations.",
        marks: 4,
        modelAnswer:
          "Let $z_t$ = [$h_{t-1}$, $x_t$] be the previous hidden state joined to the input and sigma the sigmoid. Forget gate $f_t$ = sigma($W_f$ $z_t$ + $b_f$) decides how much of the old cell state to keep. Input gate $i_t$ = sigma($W_i$ $z_t$ + $b_i$) decides how much new information to write. Candidate $\\tilde{C}_t$ = tanh($W_C$ $z_t$ + $b_C$) is the new content. Cell update $C_t$ = $f_t$ * $C_{t-1}$ + $i_t$ * $\\tilde{C}_t$, where * is element-wise multiplication. Output gate $o_t$ = sigma($W_o$ $z_t$ + $b_o$) decides how much of the cell to expose, and $h_t$ = $o_t$ * tanh($C_t$). The sigmoid gates lie between 0 and 1, so they act as soft switches.",
      },
      {
        ask: "Explain how the LSTM maintains long-term dependencies where a plain RNN fails.",
        marks: 3,
        modelAnswer:
          "In a plain RNN, $h_t$ = tanh($W_{\\text{hh}}$ $h_{t-1}$ + $W_{\\text{xh}}$ $x_t$ + b), so the gradient from step t back to step k is a product of t - k factors of the form w x tanh'(.), usually below 1; the product shrinks exponentially (vanishing gradient) and early inputs stop influencing learning. The LSTM updates the cell state additively: along the direct path $dC_t / dC_{t-1}$ = $f_t$, so with $f_t$ close to 1 the error signal passes through many steps almost unchanged (the constant error carousel). The network learns when to keep (f near 1), write (i near 1) and read (o near 1).",
      },
      {
        ask: "Compare the parameter counts of an RNN, an LSTM and a GRU layer with 100 inputs and 128 hidden units (one bias vector per gate).",
        marks: 3,
        modelAnswer:
          "RNN: $n_h$^2 + $n_h$ $n_x$ + $n_h$ = $128^2$ + 128 x 100 + 128 = 16,384 + 12,800 + 128 = 29,312. LSTM: four weight blocks (f, i, C, o), 4 x ($n_h$ ($n_h$ + $n_x$) + $n_h$) = 4 x (128 x 228 + 128) = 117,248. GRU: three blocks, 3 x 29,312 = 87,936. The LSTM has four times the RNN parameters and the GRU three times, which is why the GRU is lighter and often trains faster.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 4, earns: "1 mark each for the forget gate, the input gate with the candidate, the cell-state update, and the output gate with $h_t$, each with its formula and role." },
      { part: 1, marks: 3, earns: "1 mark for the RNN gradient as a product of factors below 1; 1 for the additive cell update and $dC_t/dC_{t-1}$ = $f_t$; 1 for gates learning what to keep, write and read." },
      { part: 2, marks: 3, earns: "1 mark for the RNN count 29,312; 1 for the LSTM count 117,248; 1 for the GRU count 87,936 or the 4x and 3x explanation." },
    ],
    commonMistakes: [
      "Saying the gates are tanh; the three gates use the sigmoid and only the candidate and the output squashing use tanh.",
      "Writing the cell update with a matrix product instead of element-wise multiplication.",
      "Claiming the LSTM removes vanishing gradients entirely; it protects the cell-state path.",
      "Forgetting the bias terms in the parameter count.",
    ],
    data: {
      nh: 128,
      nx: 100,
      computed: {
        rnnParams: "$lstm.rnnParams(nh, nx)",
        lstmParams: "$lstm.lstmParams(nh, nx)",
        gruParams: "$lstm.gruParams(nh, nx)",
      },
      expected: { rnnParams: 29312, lstmParams: 117248, gruParams: 87936 },
    },
  },
  {
    id: "fq-lstm-2",
    topic: "ft-lstm",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "A scalar LSTM (one hidden unit) computes each gate as sigma($w_h$ $h_{t-1}$ + $w_x$ $x_t$ + b) and the candidate with tanh. Forget gate: $w_h$ = 0.4, $w_x$ = 0.7, b = 0.2. Input gate: 0.5, -0.3, 0.1. Candidate: 0.8, 0.6, -0.1. Output gate: 0.3, 0.9, -0.2. The previous state is $h_{t-1}$ = 0.6 and $C_{t-1}$ = 1.2, and the input is $x_t$ = 0.5. (a) State what each gate controls. (b) Compute $f_t$, $i_t$, $\\tilde{C}_t$ and $o_t$. (c) Compute $C_t$ and $h_t$.",
    parts: [
      {
        ask: "State what the forget, input and output gates and the candidate control.",
        marks: 3,
        modelAnswer:
          "The forget gate scales the old cell state (0 erases it, 1 keeps it). The input gate scales the candidate before it is added to the cell. The candidate $\\tilde{C}_t$ in (-1, 1) is the proposed new content. The output gate scales tanh($C_t$) to produce the hidden state $h_t$ that the next layer and the next step see. The cell state $C_t$ itself is the long-term memory; $h_t$ is the short-term output.",
      },
      {
        ask: "Compute $f_t$, $i_t$, $\\tilde{C}_t$ and $o_t$.",
        marks: 4,
        modelAnswer:
          "Forget: 0.4 x 0.6 + 0.7 x 0.5 + 0.2 = 0.24 + 0.35 + 0.2 = 0.79, so $f_t$ = sigma(0.79) = 0.6878. Input: 0.5 x 0.6 - 0.3 x 0.5 + 0.1 = 0.30 - 0.15 + 0.10 = 0.25, so $i_t$ = sigma(0.25) = 0.5622. Candidate: 0.8 x 0.6 + 0.6 x 0.5 - 0.1 = 0.48 + 0.30 - 0.10 = 0.68, so $\\tilde{C}_t$ = tanh(0.68) = 0.5915. Output: 0.3 x 0.6 + 0.9 x 0.5 - 0.2 = 0.18 + 0.45 - 0.20 = 0.43, so $o_t$ = sigma(0.43) = 0.6059.",
      },
      {
        ask: "Compute the new cell state $C_t$ and the hidden state $h_t$.",
        marks: 3,
        modelAnswer:
          "$f_t$ x $C_{t-1}$ = 0.6878 x 1.2 = 0.8254 and $i_t$ x $\\tilde{C}_t$ = 0.5622 x 0.5915 = 0.3325, so $C_t$ = 0.8254 + 0.3325 = 1.1579. Then tanh($C_t$) = tanh(1.1579) = 0.8204 and $h_t$ = $o_t$ x tanh($C_t$) = 0.6059 x 0.8204 = 0.4970.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the forget gate; 1 for the input gate with the candidate; 1 for the output gate and the difference between $C_t$ and $h_t$." },
      { part: 1, marks: 4, earns: "1 mark per gate value with the pre-activation shown (0.6878, 0.5622, 0.5915, 0.6059)." },
      { part: 2, marks: 3, earns: "1 mark for the two products 0.8254 and 0.3325; 1 for $C_t$ = 1.1579; 1 for $h_t$ = 0.4970." },
    ],
    commonMistakes: [
      "Using the sigmoid for the candidate or tanh for a gate.",
      "Adding $C_{t-1}$ instead of $f_t$ x $C_{t-1}$ in the cell update.",
      "Forgetting the bias in a pre-activation.",
      "Computing $h_t$ as $o_t$ x $C_t$ without the tanh.",
    ],
    data: {
      p: { fh: 0.4, fx: 0.7, fb: 0.2, ih: 0.5, ix: -0.3, ib: 0.1, Ch: 0.8, Cx: 0.6, Cb: -0.1, oh: 0.3, ox: 0.9, ob: -0.2 },
      x: 0.5,
      h0: 0.6,
      c0: 1.2,
      computed: {
        preF: "$lstm.lstmScalarRun(p, [x], h0, c0)[0].pre.f",
        preI: "$lstm.lstmScalarRun(p, [x], h0, c0)[0].pre.i",
        preC: "$lstm.lstmScalarRun(p, [x], h0, c0)[0].pre.C",
        preO: "$lstm.lstmScalarRun(p, [x], h0, c0)[0].pre.o",
        f: "$lstm.lstmScalarRun(p, [x], h0, c0)[0].f",
        i: "$lstm.lstmScalarRun(p, [x], h0, c0)[0].i",
        cand: "$lstm.lstmScalarRun(p, [x], h0, c0)[0].cand",
        o: "$lstm.lstmScalarRun(p, [x], h0, c0)[0].o",
        fc: "$lstm.lstmScalarRun(p, [x], h0, c0)[0].fc",
        ic: "$lstm.lstmScalarRun(p, [x], h0, c0)[0].ic",
        c: "$lstm.lstmScalarRun(p, [x], h0, c0)[0].c",
        tanhC: "$lstm.lstmScalarRun(p, [x], h0, c0)[0].tanhC",
        h: "$lstm.lstmScalarRun(p, [x], h0, c0)[0].h",
      },
      expected: { preF: 0.79, preI: 0.25, preC: 0.68, preO: 0.43, f: 0.6878, i: 0.5622, cand: 0.5915, o: 0.6059, fc: 0.8254, ic: 0.3325, c: 1.1579, tanhC: 0.8204, h: 0.497 },
    },
  },
  {
    id: "fq-lstm-3",
    topic: "ft-lstm",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "(a) Explain the vanishing-gradient problem in a plain RNN and why the LSTM's cell state avoids it. (b) Over five time steps the LSTM's forget gates are f1 ... f5 = 0.9, 0.95, 0.9, 0.97, 0.9. Compute the direct gradient factor dC5/dC0 = f1 f2 f3 f4 f5. In a plain RNN each step multiplies the gradient by w x tanh' = 0.6 x 0.5; compute the factor over the same five steps. (c) After how many steps does the RNN factor fall below 0.01?",
    parts: [
      {
        ask: "Explain the vanishing-gradient problem in a plain RNN and why the LSTM cell state avoids it.",
        marks: 3,
        modelAnswer:
          "Backpropagation through time multiplies one factor per step: the derivative of $h_t$ with respect to $h_{t-1}$ is $W_{\\text{hh}}$ times tanh'(.). When these factors are below 1 the product shrinks exponentially with the distance, so the gradient from a far-away step is almost zero and the network cannot learn long-range links (large factors cause exploding gradients instead). In the LSTM the cell state changes additively, $C_t$ = $f_t$ * $C_{t-1}$ + $i_t$ * $\\tilde{C}_t$, so the direct path has the factor $f_t$, which the network can keep near 1.",
      },
      {
        ask: "Compute the LSTM factor dC5/dC0 and the RNN factor over five steps.",
        marks: 4,
        modelAnswer:
          "LSTM: 0.9 x 0.95 = 0.855; x 0.9 = 0.7695; x 0.97 = 0.7464; x 0.9 = 0.6718. About 67% of the signal survives five steps. RNN: each step contributes 0.6 x 0.5 = 0.3, so the factor is $0.3^5$ = 0.00243 (0.0024 to 4 decimals), which is about 0.24% of the signal.",
      },
      {
        ask: "After how many steps does the RNN factor fall below 0.01?",
        marks: 3,
        modelAnswer:
          "Solve $0.3^k$ < 0.01: k > ln(0.01) / ln(0.3) = 3.8250, so k = 4 steps ($0.3^3$ = 0.027 is still above 0.01 and $0.3^4$ = 0.0081 is below). A dependency four words back is already almost invisible to the plain RNN.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the product of per-step factors; 1 for the exponential shrinking when they are below 1; 1 for the additive cell update with $f_t$ on the direct path." },
      { part: 1, marks: 4, earns: "1 mark for the multiplication of the five gates; 1 for 0.6718; 1 for 0.3 per step; 1 for $0.3^5$ = 0.0024." },
      { part: 2, marks: 3, earns: "1 mark for setting up $0.3^k$ < 0.01; 1 for the logarithm 3.8250; 1 for rounding up to 4 steps." },
    ],
    commonMistakes: [
      "Adding the forget gates instead of multiplying them.",
      "Rounding the number of steps down to 3.",
      "Ignoring the tanh derivative in the RNN factor.",
      "Saying the gradient of the LSTM never vanishes; it depends on the learned forget gates.",
    ],
    data: {
      fs: [0.9, 0.95, 0.9, 0.97, 0.9],
      w: 0.6,
      slope: 0.5,
      computed: {
        lstmFactor: "$lstm.cellPath(fs, 0, fs.length)",
        rnnFactor: "$lstm.cumProd(fs.map(() => w * slope)).at(-1)",
        stepsToFall: "$lstm.stepsToFall(w * slope)",
      },
      expected: { lstmFactor: 0.6718, rnnFactor: 0.0024, stepsToFall: 3.825 },
    },
  },
  {
    id: "fq-qkv-1",
    topic: "ft-qkv",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Explain why transformers divide the dot-product scores by the square root of $d_k$, and what happens to the softmax gradient if they do not. Compute the attention output for the query q = [1, 2, 1, 0] over three keys k1 = [1, 0, 1, 0], k2 = [0, 1, 0, 1] and k3 = [1, 1, 1, 1] with values v1 = [2, 0], v2 = [0, 4] and v3 = [3, 1], $d_k$ = 4. Also give the weights without scaling.",
    parts: [
      {
        ask: "Explain why the scores are divided by the square root of $d_k$ and what happens to the gradient without it.",
        marks: 3,
        modelAnswer:
          "If the components of q and k are independent with mean 0 and variance 1, their dot product has variance $d_k$, so the scores grow like the square root of $d_k$. Large scores push the softmax into saturation: one weight is almost 1 and the rest almost 0, and the softmax Jacobian $a_i$($\\delta_{ij}$ - $a_j$) is then almost 0, so the gradients vanish and training stalls. Dividing by the square root of $d_k$ brings the variance back to 1, keeps the softmax in a range where gradients are useful and lets attention spread over several tokens.",
      },
      {
        ask: "Compute the raw scores and the scaled scores.",
        marks: 2,
        modelAnswer:
          "q.k1 = 1 + 0 + 1 + 0 = 2; q.k2 = 0 + 2 + 0 + 0 = 2; q.k3 = 1 + 2 + 1 + 0 = 4. Raw scores [2, 2, 4]. Dividing by sqrt(4) = 2 gives [1, 1, 2].",
      },
      {
        ask: "Compute the attention weights and the output.",
        marks: 3,
        modelAnswer:
          "$e^1$ = 2.7183, $e^1$ = 2.7183, $e^2$ = 7.3891, sum = 12.8256, so the weights are [0.2119, 0.2119, 0.5761]. Output = 0.2119 x [2, 0] + 0.2119 x [0, 4] + 0.5761 x [3, 1] = [0.4239 + 1.7284, 0.8477 + 0.5761] = [2.1522, 1.4239].",
      },
      {
        ask: "Compute the weights without scaling and say which are sharper.",
        marks: 2,
        modelAnswer:
          "Softmax of [2, 2, 4]: $e^2$ = 7.3891 twice and $e^4$ = 54.5982, sum = 69.3764, weights [0.1065, 0.1065, 0.7870]. The unscaled weights are sharper (0.7870 against 0.5761 on the third key); the Frobenius norm of the softmax Jacobian falls from 0.4232 (scaled) to 0.2731 (unscaled), so less gradient flows, and the effect grows with $d_k$.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the variance of the dot product growing with $d_k$; 1 for softmax saturation and vanishing gradients; 1 for the square-root scaling restoring unit variance." },
      { part: 1, marks: 2, earns: "1 mark for the raw scores [2, 2, 4]; 1 for the scaled scores [1, 1, 2]." },
      { part: 2, marks: 3, earns: "1 mark for the exponentials and their sum; 1 for the weights [0.2119, 0.2119, 0.5761]; 1 for the output [2.1522, 1.4239]." },
      { part: 3, marks: 2, earns: "1 mark for the unscaled weights [0.1065, 0.1065, 0.7870]; 1 for saying they are sharper and the gradient smaller." },
    ],
    commonMistakes: [
      "Dividing by $d_k$ instead of the square root of $d_k$.",
      "Dividing by the square root of $d_{\\text{model}}$ when the question gives $d_k$.",
      "Applying the softmax to the values instead of the scores.",
      "Rounding the weights to two decimals before multiplying by V, which shifts the output in the third decimal.",
    ],
    data: {
      q: [1, 2, 1, 0],
      K: [[1, 0, 1, 0], [0, 1, 0, 1], [1, 1, 1, 1]],
      V: [[2, 0], [0, 4], [3, 1]],
      computed: {
        scores: "$attn.attention(q, K, V).scores",
        scaled: "$attn.attention(q, K, V).scaled",
        weights: "$attn.attention(q, K, V).weights",
        output: "$attn.attention(q, K, V).output",
        weightsUnscaled: "$attn.attention(q, K, V, { scale: false }).weights",
        gradNormScaled: "$attn.softmaxGradNorm($attn.attention(q, K, V).weights)",
        gradNormUnscaled: "$attn.softmaxGradNorm($attn.attention(q, K, V, { scale: false }).weights)",
      },
      expected: {
        scores: [2, 2, 4],
        scaled: [1, 1, 2],
        weights: [0.2119, 0.2119, 0.5761],
        output: [2.1522, 1.4239],
        weightsUnscaled: [0.1065, 0.1065, 0.787],
        gradNormScaled: 0.4232,
        gradNormUnscaled: 0.2731,
      },
    },
  },
  {
    id: "fq-qkv-2",
    topic: "ft-qkv",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Two tokens have embeddings x1 = [1, 0] and x2 = [1, 1]. The projection matrices (written row by row) are $W_Q$ = [[1, 1], [0, 1]], $W_K$ = [[1, 0], [1, 1]] and $W_V$ = [[2, 0], [1, 1]]. (a) Explain the roles of query, key and value and why three separate projections are used. (b) Compute Q, K and V. (c) Compute the self-attention weights of token 2 ($d_k$ = 2). (d) Compute the output vector for token 2.",
    parts: [
      {
        ask: "Explain the roles of query, key and value and why three projections are used.",
        marks: 3,
        modelAnswer:
          "The query is what a token is looking for, the key is what each token offers to be matched against, and the value is the information that is passed on when the match is good. The dot product q.k measures the match, the softmax turns the matches into weights, and the output is the weighted sum of the values (a soft dictionary lookup). Separate projections $W_Q$, $W_K$, $W_V$ let the model use different aspects of the same embedding for matching and for content, and give it learnable parameters; with a single shared vector a token would always match itself best.",
      },
      {
        ask: "Compute Q = X $W_Q$, K = X $W_K$ and V = X $W_V$.",
        marks: 3,
        modelAnswer:
          "Q: row 1 [1, 0] gives [1, 1] and row 2 [1, 1] gives [1, 2]. K: row 1 gives [1, 0] and row 2 gives [1 + 1, 0 + 1] = [2, 1]. V: row 1 gives [2, 0] and row 2 gives [2 + 1, 0 + 1] = [3, 1]. So Q = [[1, 1], [1, 2]], K = [[1, 0], [2, 1]], V = [[2, 0], [3, 1]].",
      },
      {
        ask: "Compute the attention weights of token 2.",
        marks: 2,
        modelAnswer:
          "The query of token 2 is [1, 2]. Scores: q.k1 = 1 x 1 + 2 x 0 = 1 and q.k2 = 1 x 2 + 2 x 1 = 4. Scale by sqrt(2): [0.7071, 2.8284]. Softmax: $e^{0.7071}$ = 2.0281, $e^{2.8284}$ = 16.9188, sum = 18.9469, weights [0.1070, 0.8930].",
      },
      {
        ask: "Compute the output vector for token 2.",
        marks: 2,
        modelAnswer:
          "Output = 0.1070 x [2, 0] + 0.8930 x [3, 1] = [0.2141 + 2.6789, 0 + 0.8930] = [2.8930, 0.8930]. Token 2 mostly copies the value of token 2, with a little of token 1.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the roles of query and key (matching); 1 for the role of value (content passed on); 1 for why three separate projections are used." },
      { part: 1, marks: 3, earns: "1 mark each for Q, K and V." },
      { part: 2, marks: 2, earns: "1 mark for the scores [1, 4] scaled by sqrt(2); 1 for the weights [0.1070, 0.8930]." },
      { part: 3, marks: 2, earns: "1 mark for the weighted sum set-up; 1 for [2.8930, 0.8930]." },
    ],
    commonMistakes: [
      "Multiplying the matrices in the wrong order (W X instead of X W).",
      "Using Q, K, V of the wrong token for the query row.",
      "Forgetting to scale by $\\sqrt{d_k}$ with $d_k$ = 2.",
      "Using the embeddings x instead of the projected values in the final weighted sum.",
    ],
    data: {
      X: [[1, 0], [1, 1]],
      Wq: [[1, 1], [0, 1]],
      Wk: [[1, 0], [1, 1]],
      Wv: [[2, 0], [1, 1]],
      computed: {
        Q: "$attn.matmul(X, Wq)",
        K: "$attn.matmul(X, Wk)",
        V: "$attn.matmul(X, Wv)",
        scoresToken2: "$attn.attention($attn.matmul(X, Wq), $attn.matmul(X, Wk), $attn.matmul(X, Wv)).scores[1]",
        weightsToken2: "$attn.attention($attn.matmul(X, Wq), $attn.matmul(X, Wk), $attn.matmul(X, Wv)).weights[1]",
        outputToken2: "$attn.attention($attn.matmul(X, Wq), $attn.matmul(X, Wk), $attn.matmul(X, Wv)).output[1]",
      },
      expected: {
        Q: [[1, 1], [1, 2]],
        K: [[1, 0], [2, 1]],
        V: [[2, 0], [3, 1]],
        scoresToken2: [1, 4],
        weightsToken2: [0.107, 0.893],
        outputToken2: [2.893, 0.893],
      },
    },
  },
  {
    id: "fq-qkv-3",
    topic: "ft-qkv",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Explain query, key and value in self-attention using an analogy, give the formula for scaled dot-product attention, and compare self-attention with a recurrent layer for long-range dependencies. State the cost of self-attention in sequence length.",
    parts: [
      {
        ask: "Explain query, key and value with an analogy.",
        marks: 3,
        modelAnswer:
          "Think of a library search. The query is what you type, each book's key is its catalogue entry that is matched against the query, and the value is the book's content that you actually read. In self-attention every token produces all three from its own embedding: a query q = x $W_Q$, a key k = x $W_K$ and a value v = x $W_V$. A token compares its query with every key, and takes a weighted mixture of the values, giving most weight to the best matches.",
      },
      {
        ask: "Give the formula for scaled dot-product attention and describe the steps.",
        marks: 3,
        modelAnswer:
          "Attention(Q, K, V) = softmax(Q $K^\\top$ / $\\sqrt{d_k}$) V. Steps: (1) score every query against every key by dot product, giving an n x n matrix; (2) divide by $\\sqrt{d_k}$ to keep the scores in a range where the softmax has useful gradients; (3) apply softmax along each row so the weights of a query sum to 1; (4) multiply by V so each output is a weighted average of the value vectors.",
      },
      {
        ask: "Compare self-attention with a recurrent layer for long-range dependencies.",
        marks: 2,
        modelAnswer:
          "A recurrent layer passes information one step at a time, so two words that are n positions apart are connected through n sequential steps and the signal fades (vanishing gradients). Self-attention connects every pair of positions directly in one step, so the path length is 1, and all positions can be computed in parallel, which suits GPUs. The price is memory and time that grow with the square of the length.",
      },
      {
        ask: "State the cost of self-attention in sequence length, with an example.",
        marks: 2,
        modelAnswer:
          "The score matrix has n x n entries per head, so time and memory grow as O($n^2$ d). For n = 512 there are 512 x 512 = 262,144 scores per head per layer. With $d_{\\text{model}}$ = 512, 8 heads, 6 layers and 2-byte numbers, the score matrices take 4,194,304 bytes per layer and the layer needs about 4 $n^2$ d = 536,870,912 multiply-adds, while the key-value cache for all layers is 6,291,456 bytes.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the query, 1 for the key and 1 for the value, with the projections $W_Q$, $W_K$, $W_V$ or the analogy." },
      { part: 1, marks: 3, earns: "1 mark for the formula; 1 for the scaling and its reason; 1 for softmax by rows and the weighted sum of V." },
      { part: 2, marks: 2, earns: "1 mark for the sequential path of an RNN; 1 for the direct, parallel connection of attention." },
      { part: 3, marks: 2, earns: "1 mark for the O($n^2$) cost; 1 for a worked number." },
    ],
    commonMistakes: [
      "Saying attention is O(n); the score matrix is quadratic.",
      "Using the same vector for query, key and value without projections.",
      "Writing softmax(Q $K^\\top$) V without the scaling factor.",
      "Applying softmax down the columns instead of along each row.",
    ],
    data: {
      n: 512,
      dModel: 512,
      heads: 8,
      layers: 6,
      computed: {
        pairs: "n * n",
        scoreMatrixBytes: "$attn.attentionCost(n, { dModel, heads, layers }).scoreMatrixBytes",
        attnFlops: "$attn.attentionCost(n, { dModel, heads, layers }).attnFlops",
        kvCacheBytes: "$attn.attentionCost(n, { dModel, heads, layers }).kvCacheBytes",
      },
      expected: { pairs: 262144, scoreMatrixBytes: 4194304, attnFlops: 536870912, kvCacheBytes: 6291456 },
    },
  },
  {
    id: "fq-mha-1",
    topic: "ft-mha",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Why do transformers use several attention heads instead of one? A layer has two heads with attention dimension 1. It reads two scalar tokens x1 = 1 and x2 = 2, and we compute the output for token 2 (the query is x2; keys and values come from both tokens). Head 1: $W_Q$ = 1, $W_K$ = 1, $W_V$ = 2. Head 2: $W_Q$ = 2, $W_K$ = -1, $W_V$ = 1. Compute each head's output, concatenate them, and combine them with $W_O$ = [0.5, 1].",
    parts: [
      {
        ask: "Why do transformers use several heads instead of one?",
        marks: 3,
        modelAnswer:
          "One head produces a single attention pattern, a single weighted average per position, so different relations (syntax, nearby words, coreference) are blurred together. Several heads, each with its own projections $W_Q$, $W_K$, $W_V$ into a smaller subspace, can attend to different positions and relations in parallel; their outputs are concatenated and mixed by $W_O$. With $d_k$ = $d_{\\text{model}}$ / h the cost is the same as one full-size head, so the representational power increases without extra parameters.",
      },
      {
        ask: "Compute the weights and the output of each head for token 2.",
        marks: 4,
        modelAnswer:
          "Head 1: query = 2 x 1 = 2, keys = [1 x 1, 2 x 1] = [1, 2], values = [1 x 2, 2 x 2] = [2, 4]. Scores = [2 x 1, 2 x 2] = [2, 4] ($d_k$ = 1, so no scaling), weights = softmax = [0.1192, 0.8808], output = 0.1192 x 2 + 0.8808 x 4 = 3.7616. Head 2: query = 2 x 2 = 4, keys = [-1, -2], values = [1, 2]. Scores = [-4, -8], weights = [0.9820, 0.0180], output = 0.9820 x 1 + 0.0180 x 2 = 1.0180.",
      },
      {
        ask: "Concatenate the heads and apply $W_O$ = [0.5, 1].",
        marks: 3,
        modelAnswer:
          "Concatenation gives [3.7616, 1.0180]. With $W_O$ = [0.5, 1] the combined output is 0.5 x 3.7616 + 1 x 1.0180 = 2.8988. Note the difference from the one-token case: with a single token the softmax of one score is exactly 1 whatever the score, so each head simply returns its value; here two tokens make the scores matter, and the two heads attend differently (head 1 to token 2, head 2 to token 1).",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for different subspaces or relations; 1 for concatenation and $W_O$; 1 for the same cost as one big head or the averaging problem of a single head." },
      { part: 1, marks: 4, earns: "1 mark for the q, k and v of each head; 1 for the scores and weights of head 1 (0.1192, 0.8808); 1 for the weights of head 2 (0.9820, 0.0180); 1 for the two head outputs 3.7616 and 1.0180." },
      { part: 2, marks: 3, earns: "1 mark for the concatenation; 1 for applying $W_O$; 1 for 2.8988 or the comment on the one-token trap." },
    ],
    commonMistakes: [
      "Using only the query token's own key and value, so every softmax is trivially 1.",
      "Dividing by $\\sqrt{d_k}$ with $d_k$ = 2 instead of $d_k$ = 1.",
      "Using x as the key for head 2 instead of x times $W_K$.",
      "Adding the head outputs instead of concatenating them.",
    ],
    data: {
      xs: [1, 2],
      qi: 1,
      heads: [{ wq: 1, wk: 1, wv: 2 }, { wq: 2, wk: -1, wv: 1 }],
      Wo: [0.5, 1],
      computed: {
        head1Weights: "$attn.multiHeadScalarSeq(xs, qi, heads).heads[0].weights",
        head1Output: "$attn.multiHeadScalarSeq(xs, qi, heads).heads[0].output",
        head2Weights: "$attn.multiHeadScalarSeq(xs, qi, heads).heads[1].weights",
        head2Output: "$attn.multiHeadScalarSeq(xs, qi, heads).heads[1].output",
        concat: "$attn.multiHeadScalarSeq(xs, qi, heads).concat",
        combined: "$attn.dot($attn.multiHeadScalarSeq(xs, qi, heads).concat, Wo)",
      },
      expected: { head1Weights: [0.1192, 0.8808], head1Output: 3.7616, head2Weights: [0.982, 0.018], head2Output: 1.018, concat: [3.7616, 1.018], combined: 2.8988 },
    },
  },
  {
    id: "fq-mha-2",
    topic: "ft-mha",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "A layer has $d_{\\text{model}}$ = 2 and h = 2 heads with $d_k$ = $d_v$ = 1. The tokens are x1 = [1, 0] and x2 = [0, 2]. Head 1: $W_Q$ = [[1], [1]], $W_K$ = [[1], [0]], $W_V$ = [[2], [0]]. Head 2: $W_Q$ = [[0], [1]], $W_K$ = [[0], [1]], $W_V$ = [[0], [1]]. The output matrix is $W_O$ = [[1, 2], [0.5, 1]]. (a) Why is $d_k$ = $d_{\\text{model}}$ / h? (b) For token 2 compute the attention weights and the output of each head. (c) Concatenate the heads and apply $W_O$. (d) Count the weights in this layer and compare with a single head of size $d_{\\text{model}}$.",
    parts: [
      {
        ask: "Why is the head dimension $d_k$ = $d_{\\text{model}}$ / h?",
        marks: 2,
        modelAnswer:
          "Each head projects the $d_{\\text{model}}$-dimensional input to a smaller space of size $d_k$, and the h head outputs of size $d_v$ are concatenated to give back h x $d_v$ = $d_{\\text{model}}$ numbers for $W_O$ to mix. Choosing $d_k$ = $d_{\\text{model}}$ / h makes the total cost and parameter count equal to one full-size head, so adding heads does not add parameters.",
      },
      {
        ask: "For token 2 compute the attention weights and the output of each head.",
        marks: 4,
        modelAnswer:
          "Head 1: Q = X $W_Q$ = [1, 2], K = [1, 0], V = [2, 0]. Query of token 2 is 2, scores = [2 x 1, 2 x 0] = [2, 0], weights = softmax = [0.8808, 0.1192], output = 0.8808 x 2 + 0.1192 x 0 = 1.7616. Head 2: Q = K = V = [0, 2]. Query of token 2 is 2, scores = [2 x 0, 2 x 2] = [0, 4], weights = [0.0180, 0.9820], output = 0.0180 x 0 + 0.9820 x 2 = 1.9640.",
      },
      {
        ask: "Concatenate the heads for token 2 and apply $W_O$.",
        marks: 2,
        modelAnswer:
          "Concatenation: [1.7616, 1.9640]. Multiplying by $W_O$ = [[1, 2], [0.5, 1]]: first entry 1.7616 x 1 + 1.9640 x 0.5 = 2.7436, second entry 1.7616 x 2 + 1.9640 x 1 = 5.4872. The layer output for token 2 is [2.7436, 5.4872].",
      },
      {
        ask: "Count the weights of this layer and compare with a single head of size $d_{\\text{model}}$.",
        marks: 2,
        modelAnswer:
          "Each head has three projection matrices of size $d_{\\text{model}}$ x $d_k$ = 2 x 1 = 2 weights, so 6 per head and 12 for two heads; $W_O$ is (h $d_v$) x $d_{\\text{model}}$ = 2 x 2 = 4. Total 16 = 4 $d_{\\text{model}}^2$. A single head with $d_k$ = $d_{\\text{model}}$ = 2 has $W_Q$, $W_K$, $W_V$ and $W_O$ of 2 x 2 each, also 4 x 4 = 16. Splitting into heads costs no extra parameters.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 2, earns: "1 mark for the concatenation giving $d_{\\text{model}}$ again; 1 for equal cost to a single head." },
      { part: 1, marks: 4, earns: "1 mark for the weights of head 1 (0.8808, 0.1192); 1 for the output of head 1 (1.7616); 1 for the weights of head 2 (0.0180, 0.9820); 1 for the output of head 2 (1.9640)." },
      { part: 2, marks: 2, earns: "1 mark for the concatenation; 1 for the $W_O$ product [2.7436, 5.4872]." },
      { part: 3, marks: 2, earns: "1 mark for 16 = 4 $d_{\\text{model}}^2$; 1 for the comparison with a single head." },
    ],
    commonMistakes: [
      "Treating the matrices as column-major; X W multiplies row vectors on the left.",
      "Forgetting that the second token's query is used for both heads.",
      "Counting $W_O$ twice or leaving it out of the parameter count.",
      "Applying $W_O$ before concatenating.",
    ],
    data: {
      X: [[1, 0], [0, 2]],
      heads: [
        { Wq: [[1], [1]], Wk: [[1], [0]], Wv: [[2], [0]] },
        { Wq: [[0], [1]], Wk: [[0], [1]], Wv: [[0], [1]] },
      ],
      Wo: [[1, 2], [0.5, 1]],
      dModel: 2,
      h: 2,
      computed: {
        head1Weights: "$attn.multiHead(X, heads, { Wo }).heads[0].weights[1]",
        head1Output: "$attn.multiHead(X, heads, { Wo }).heads[0].output[1]",
        head2Weights: "$attn.multiHead(X, heads, { Wo }).heads[1].weights[1]",
        head2Output: "$attn.multiHead(X, heads, { Wo }).heads[1].output[1]",
        concat: "$attn.multiHead(X, heads, { Wo }).concat[1]",
        layerOutput: "$attn.multiHead(X, heads, { Wo }).output[1]",
        layerWeights: "3 * h * dModel * (dModel / h) + h * (dModel / h) * dModel",
      },
      expected: {
        head1Weights: [0.8808, 0.1192],
        head1Output: 1.7616,
        head2Weights: [0.018, 0.982],
        head2Output: 1.964,
        concat: [1.7616, 1.964],
        layerOutput: [2.7436, 5.4872],
        layerWeights: 16,
      },
    },
  },
  {
    id: "fq-mha-3",
    topic: "ft-mha",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Explain the benefit of multi-head attention over a single attention head, how the head dimension is chosen and how the heads are combined. Does adding heads increase the number of parameters? Use $d_{\\text{model}}$ = 512 and h = 8.",
    parts: [
      {
        ask: "Explain why multi-head attention is better than a single head.",
        marks: 3,
        modelAnswer:
          "A single head computes one softmax per position, so each token ends up with one weighted average of the values; competing relations (the subject of a verb, the nearest neighbour, a coreferent pronoun) must share that one pattern and are averaged together. With several heads, each projecting into its own subspace, the layer can look at several places for different reasons at the same time. Different heads are observed to specialise, for example on adjacent words, syntactic links or rare tokens, which increases the representational power of the layer.",
      },
      {
        ask: "State how the head dimension is chosen and how the heads are combined.",
        marks: 3,
        modelAnswer:
          "Each head i has its own projections $W_Q^i$, $W_K^i$, $W_V^i$ of size $d_{\\text{model}}$ x $d_k$ with $d_k$ = $d_v$ = $d_{\\text{model}}$ / h = 512 / 8 = 64. Each head runs scaled dot-product attention independently, $\\mathrm{head}_i$ = Attention(Q $W_Q^i$, K $W_K^i$, V $W_V^i$). The h outputs are concatenated into a vector of size h x $d_v$ = 512 and multiplied by an output matrix $W_O$ of size 512 x 512, which mixes information across heads.",
      },
      {
        ask: "Does adding heads increase the number of parameters? Count them for $d_{\\text{model}}$ = 512 and h = 8.",
        marks: 2,
        modelAnswer:
          "No. One head has three projections of 512 x 64 = 32,768 weights each, 98,304 in total; eight heads give 786,432. $W_O$ has 512 x 512 = 262,144. The total is 786,432 + 262,144 = 1,048,576 = 4 x $512^2$, and it is the same for any h that divides $d_{\\text{model}}$, because $d_k$ shrinks as h grows (biases ignored).",
      },
      {
        ask: "Name two limitations or costs of multi-head attention.",
        marks: 2,
        modelAnswer:
          "Each head still builds its own n x n score matrix, so memory and time are quadratic in the length and the number of score matrices grows with h. Many heads turn out to be redundant: some can be pruned with little loss of accuracy, and a head's pattern is not guaranteed to be interpretable.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the one-pattern limitation of a single head; 1 for different subspaces or relations in parallel; 1 for an example of specialisation." },
      { part: 1, marks: 3, earns: "1 mark for $d_k$ = $d_{\\text{model}}$ / h = 64; 1 for independent attention in each head; 1 for concatenation and $W_O$." },
      { part: 2, marks: 2, earns: "1 mark for 98,304 per head or 1,048,576 in total; 1 for saying the total does not grow with h." },
      { part: 3, marks: 2, earns: "1 mark for the quadratic cost per head; 1 for redundancy or pruning." },
    ],
    commonMistakes: [
      "Claiming that eight heads need eight times the parameters.",
      "Forgetting $W_O$ in the combination step.",
      "Saying each head sees a different part of the sentence; each sees the whole sequence through its own projections.",
      "Mixing up $d_k$ = 64 with $d_{\\text{model}}$ = 512 in the scaling factor.",
    ],
    data: {
      dModel: 512,
      h: 8,
      computed: {
        headDim: "dModel / h",
        perHeadProjectionWeights: "3 * dModel * (dModel / h)",
        woWeights: "dModel * dModel",
        layerWeights: "4 * dModel * dModel",
      },
      expected: { headDim: 64, perHeadProjectionWeights: 98304, woWeights: 262144, layerWeights: 1048576 },
    },
  },
  {
    id: "fq-pe-1",
    topic: "ft-pe",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Explain why transformers need positional encoding and highlight the advantage of sinusoidal positional encodings. Given PE(pos, 2i) = sin(pos / $10000^{2i/d}$) and PE(pos, 2i+1) = cos(pos / $10000^{2i/d}$), compute the positional encoding vector for position 3 with model dimension 4. Angles are in radians.",
    parts: [
      {
        ask: "Explain why transformers need positional encoding.",
        marks: 3,
        modelAnswer:
          "Self-attention treats its input as a set: the output for a token depends on the other tokens only through their content, so shuffling the words (dog bites man, man bites dog) gives the same set of outputs, only permuted. Unlike a recurrent network, nothing in the architecture records order. A position-dependent vector is therefore added to each token embedding, so the same word at different positions gets different inputs and attention can use order.",
      },
      {
        ask: "State the advantages of sinusoidal positional encodings.",
        marks: 3,
        modelAnswer:
          "The encoding needs no learned parameters and is defined for any position, so it can in principle extend to sequences longer than those seen in training. Each pair of dimensions is a sine and cosine of a different frequency (wavelengths from 2 pi up to 10000 x 2 pi), so every position has a unique pattern, like a multi-digit counter. And PE(pos + k) is a fixed linear function (a rotation) of PE(pos), which makes it easy for attention to learn relative offsets.",
      },
      {
        ask: "Compute the positional encoding vector for position 3 and d = 4.",
        marks: 4,
        modelAnswer:
          "For i = 0 the angle is 3 / $10000^0$ = 3, giving sin 3 = 0.1411 and cos 3 = -0.9900. For i = 1 the angle is 3 / $10000^{2/4}$ = 3 / 100 = 0.03, giving sin 0.03 = 0.0300 and cos 0.03 = 0.9996. So PE(3) = [0.1411, -0.9900, 0.0300, 0.9996].",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for self-attention being order-blind; 1 for the permuted-sentence example; 1 for adding position vectors to the embeddings." },
      { part: 1, marks: 3, earns: "1 mark for no parameters and any length; 1 for unique multi-frequency patterns; 1 for relative positions as a linear map or rotation." },
      { part: 2, marks: 4, earns: "1 mark for each correct entry (0.1411, -0.9900, 0.0300, 0.9996); the angles 3 and 0.03 must be shown." },
    ],
    commonMistakes: [
      "Using degrees instead of radians.",
      "Using i = position instead of the pair index i = floor(k / 2).",
      "Putting sine and cosine in the wrong order (sin on even indices, cos on odd).",
      "Taking $10000^{2i/d}$ with i counted from 1.",
    ],
    data: {
      pos: 3,
      dModel: 4,
      computed: { pe: "$attn.positionalEncoding(pos, dModel)" },
      expected: { pe: [0.1411, -0.99, 0.03, 0.9996] },
    },
  },
  {
    id: "fq-pe-2",
    topic: "ft-pe",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "For $d_{\\text{model}}$ = 4: (a) explain why sinusoidal encodings let a model attend by relative offset by showing that PE(pos + k) is obtained from PE(pos) by rotating each (sin, cos) pair; (b) compute the dot products PE(1).PE(3) and PE(4).PE(6) and comment; (c) starting from the first pair of PE(3) obtain the first pair of PE(5) by rotating with k = 2 ($\\omega_0$ = 1) and check it against sin 5 and cos 5.",
    parts: [
      {
        ask: "Show that PE(pos + k) is obtained from PE(pos) by a rotation that depends only on k.",
        marks: 3,
        modelAnswer:
          "For one pair with angular frequency w, the addition formulas give sin(w(p + k)) = sin(wp) cos(wk) + cos(wp) sin(wk) and cos(w(p + k)) = cos(wp) cos(wk) - sin(wp) sin(wk). In matrix form [sin w(p+k), cos w(p+k)]ᵀ = [[cos wk, sin wk], [-sin wk, cos wk]] [sin wp, cos wp]ᵀ. The matrix contains only k and w, not p, so the offset is the same linear map at every position, which attention can learn.",
      },
      {
        ask: "Compute PE(1).PE(3) and PE(4).PE(6) for $d_{\\text{model}}$ = 4 and comment.",
        marks: 4,
        modelAnswer:
          "With the pairs (sin a, cos a) the dot product of two positions p and q is the sum over pairs of cos(w(q - p)), because sin a sin b + cos a cos b = cos(a - b). For offset 2 and w = 1, 0.01: cos 2 + cos 0.02 = -0.4161 + 0.9998 = 0.5837. So PE(1).PE(3) = 0.5837 and PE(4).PE(6) = 0.5837 as well. The dot product depends only on the offset between positions, not on where they are.",
      },
      {
        ask: "Rotate the first pair of PE(3) by k = 2 and compare with sin 5 and cos 5.",
        marks: 3,
        modelAnswer:
          "The first pair of PE(3) is [sin 3, cos 3] = [0.14112, -0.98999]. The rotation matrix for w = 1, k = 2 is [[cos 2, sin 2], [-sin 2, cos 2]] = [[-0.41615, 0.90930], [-0.90930, -0.41615]]. Then sin 5 = -0.41615 x 0.14112 + 0.90930 x (-0.98999) = -0.9589 and cos 5 = -0.90930 x 0.14112 + (-0.41615) x (-0.98999) = 0.2837. The direct values are sin 5 = -0.9589 and cos 5 = 0.2837, so the two agree (keep five decimals in the intermediate steps).",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the addition formulas; 1 for the matrix form; 1 for saying the matrix depends on k only." },
      { part: 1, marks: 4, earns: "1 mark for the identity sin a sin b + cos a cos b = cos(a - b) or direct computation; 1 for the frequencies 1 and 0.01; 1 for 0.5837; 1 for the comment that both equal because the offset is 2." },
      { part: 2, marks: 3, earns: "1 mark for the rotation matrix; 1 for the product; 1 for the check [-0.9589, 0.2837]." },
    ],
    commonMistakes: [
      "Using the offset in degrees, or using position instead of offset in the rotation.",
      "Rounding sin 3 and cos 3 to two decimals, which breaks the check in the fourth decimal.",
      "Forgetting the second frequency (0.01) in the dot product.",
      "Writing the rotation matrix with the signs swapped.",
    ],
    data: {
      dModel: 4,
      pairA: [1, 3],
      pairB: [4, 6],
      pos: 3,
      k: 2,
      computed: {
        dotA: "$attn.dot($attn.positionalEncoding(pairA[0], dModel), $attn.positionalEncoding(pairA[1], dModel))",
        dotB: "$attn.dot($attn.positionalEncoding(pairB[0], dModel), $attn.positionalEncoding(pairB[1], dModel))",
        rotatedPair: "$attn.peRotate($attn.positionalEncoding(pos, dModel).slice(0, 2), 1, k)",
        directPair: "$attn.positionalEncoding(pos + k, dModel).slice(0, 2)",
      },
      expected: { dotA: 0.5837, dotB: 0.5837, rotatedPair: [-0.9589, 0.2837], directPair: [-0.9589, 0.2837] },
    },
  },
  {
    id: "fq-pe-3",
    topic: "ft-pe",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Why do transformers need positional encoding? Compare sinusoidal, learned and relative (rotary) position schemes, and explain what the wavelengths of the sinusoids tell us about how the encoding represents position.",
    parts: [
      {
        ask: "Explain why transformers need positional encoding.",
        marks: 3,
        modelAnswer:
          "Self-attention is permutation-equivariant: it compares tokens by content only, so without position information 'dog bites man' and 'man bites dog' produce the same outputs up to a reordering. Recurrent networks know order because they read tokens one by one; transformers read them in parallel and must be told the position. The position vector is added to the token embedding (or injected into the attention scores) before the first layer.",
      },
      {
        ask: "Compare sinusoidal, learned and relative (rotary) position schemes.",
        marks: 4,
        modelAnswer:
          "Sinusoidal: fixed formula with no parameters, defined for any length, with relative offsets reachable by a rotation. Learned: a lookup table of maxLen x $d_{\\text{model}}$ parameters (512 x 512 = 262,144 for a 512-token model) trained with the model; flexible and as good in practice, but there is no vector for positions beyond maxLen. Relative or rotary schemes (for example the rotation of query and key pairs used in LLaMA) encode the offset between two tokens directly in the attention score, so the score depends on m - n; they extrapolate better and are common in modern large language models.",
      },
      {
        ask: "What do the wavelengths of the sinusoids tell us about the encoding?",
        marks: 3,
        modelAnswer:
          "Pair i has wavelength 2 pi x $10000^{2i/d}$. For d = 4 the wavelengths are 6.2832 (i = 0) and 628.3185 (i = 1); for d = 8 they are 6.2832, 62.8319, 628.3185 and 6283.1853, a geometric progression from 2 pi to 10000 x 2 pi. Fast pairs change quickly and tell neighbouring positions apart; slow pairs change gradually and separate distant positions, like the fast and slow digits of a counter. Together they give each position a unique code.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for attention ignoring order; 1 for the shuffled-sentence example; 1 for adding position information to the input." },
      { part: 1, marks: 4, earns: "1 mark for sinusoidal (no parameters, any length); 1 for learned (table of maxLen x d, fixed maximum); 1 for relative or rotary (offset in the score); 1 for a comparison point such as extrapolation." },
      { part: 2, marks: 3, earns: "1 mark for the geometric range of wavelengths; 1 for fast versus slow pairs; 1 for a worked wavelength or the counter analogy." },
    ],
    commonMistakes: [
      "Saying position encodings are concatenated; the original transformer adds them.",
      "Claiming that learned encodings cannot work; they perform similarly within the trained length.",
      "Confusing the wavelength 2 pi / omega with the frequency omega.",
      "Forgetting that attention itself has no notion of order.",
    ],
    data: {
      dModel: 4,
      maxLen: 512,
      dLearned: 512,
      computed: {
        wavelengthPair0: "$attn.peWavelength(0, dModel)",
        wavelengthPair1: "$attn.peWavelength(1, dModel)",
        wavelengthsD8: "[0, 1, 2, 3].map((i) => $attn.peWavelength(i, 8))",
        learnedTableSize: "$attn.learnedPeParams(maxLen, dLearned)",
      },
      expected: { wavelengthPair0: 6.2832, wavelengthPair1: 628.3185, wavelengthsD8: [6.2832, 62.8319, 628.3185, 6283.1853], learnedTableSize: 262144 },
    },
  },
  {
    id: "fq-mask-1",
    topic: "ft-masked",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "A self-attention layer has $d_k$ = 4. The query of the word 'cat' is q = [1, 1, 1, 1]. The sentence is padded to three positions, [the, cat, <pad>], so the keys are k1 = [1, 1, 1, 0], k2 = [0, 1, 0, 0], k3 = [1, 1, 1, 2] and the values are v1 = [2, 0], v2 = [0, 4], v3 = [9, 9] (the pad position holds arbitrary numbers). (a) Explain why attention needs a padding mask and what value the mask adds before the softmax. (b) Compute the raw scores, the scaled scores and the masked attention weights. (c) Compute the output with the mask and without it, and say what happens if the pad score is set to 0 instead of minus infinity.",
    parts: [
      {
        ask: "Explain why a padding mask is needed and what value it adds before the softmax.",
        marks: 3,
        modelAnswer:
          "Sentences in a batch are padded to the same length, but the pad tokens carry no information. Without a mask the softmax would give them weight, mixing meaningless values into real tokens. The mask adds 0 to scores that may be used and minus infinity to scores that must be ignored; after the softmax $e^{-\\infty}$ = 0, so the pad position gets weight exactly 0 and the remaining weights still sum to 1.",
      },
      {
        ask: "Compute the raw scores, the scaled scores and the masked attention weights.",
        marks: 4,
        modelAnswer:
          "Raw scores: q.k1 = 3, q.k2 = 1, q.k3 = 5, so [3, 1, 5]. Scale by sqrt(4) = 2: [1.5, 0.5, 2.5]. Add the mask [0, 0, -infinity]: [1.5, 0.5, -infinity]. Softmax over the first two: $e^{1.5}$ = 4.4817, $e^{0.5}$ = 1.6487, sum 6.1304, so the weights are [0.7311, 0.2689, 0].",
      },
      {
        ask: "Compute the output with and without the mask, and the effect of setting the pad score to 0.",
        marks: 3,
        modelAnswer:
          "With the mask: output = 0.7311 x [2, 0] + 0.2689 x [0, 4] + 0 x [9, 9] = [1.4621, 1.0758]. Without the mask the weights are [0.2447, 0.0900, 0.6652], and the pad value dominates: output = [6.4766, 6.3473]. Setting the pad score to 0 instead of minus infinity gives scaled scores [1.5, 0.5, 0] and weights [0.6285, 0.2312, 0.1402], so the pad position still receives 14% of the attention, because $e^0$ = 1 is not 0.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for padding carrying no information; 1 for adding minus infinity to masked scores; 1 for the resulting weight 0 and the renormalisation of the others." },
      { part: 1, marks: 4, earns: "1 mark for the raw scores [3, 1, 5]; 1 for the scaled scores; 1 for adding the mask; 1 for the weights [0.7311, 0.2689, 0]." },
      { part: 2, marks: 3, earns: "1 mark for the masked output [1.4621, 1.0758]; 1 for the unmasked output showing pollution by the pad value; 1 for the zero-score pitfall [0.6285, 0.2312, 0.1402]." },
    ],
    commonMistakes: [
      "Setting the masked score to 0 and thinking the weight becomes 0.",
      "Applying the mask after the softmax without renormalising.",
      "Scaling the masked entry as well, or forgetting to scale the others.",
      "Using the pad key in the scores but ignoring only its value.",
    ],
    data: {
      q: [1, 1, 1, 1],
      K: [[1, 1, 1, 0], [0, 1, 0, 0], [1, 1, 1, 2]],
      V: [[2, 0], [0, 4], [9, 9]],
      mask: [0, 0, -Infinity],
      computed: {
        scores: "$attn.attention(q, K, V).scores",
        weightsMasked: "$attn.attention(q, K, V, { mask }).weights",
        outputMasked: "$attn.attention(q, K, V, { mask }).output",
        weightsOpen: "$attn.attention(q, K, V).weights",
        outputOpen: "$attn.attention(q, K, V).output",
        weightsZeroScore: "$attn.softmax([1.5, 0.5, 0])",
      },
      expected: {
        scores: [3, 1, 5],
        weightsMasked: [0.7311, 0.2689, 0],
        outputMasked: [1.4621, 1.0758],
        weightsOpen: [0.2447, 0.09, 0.6652],
        outputOpen: [6.4766, 6.3473],
        weightsZeroScore: [0.6285, 0.2312, 0.1402],
      },
    },
  },
  {
    id: "fq-mask-2",
    topic: "ft-masked",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Explain how masking works in transformer attention. Distinguish the padding mask, the causal (look-ahead) mask and the [MASK] token of masked language modelling. Why is minus infinity added to the scores before the softmax rather than setting weights to zero afterwards or setting the scores to zero?",
    parts: [
      {
        ask: "Distinguish the padding mask, the causal mask and the [MASK] token.",
        marks: 4,
        modelAnswer:
          "A padding mask hides the dummy tokens used to make sentences in a batch equally long, so no token attends to them. A causal (look-ahead) mask hides the future: position i may attend only to positions j <= i, giving a lower-triangular pattern; it is used in decoders so that predicting the next token cannot copy it. The [MASK] token is different: it is not an attention mask but a corruption of the input, used in masked language modelling (BERT), where some words are replaced by [MASK] and the model, attending in both directions, must predict them.",
      },
      {
        ask: "Why is minus infinity added to the scores before the softmax? Use the row of scores [1, 2, 3] where the first position may only see itself.",
        marks: 4,
        modelAnswer:
          "Adding the mask [0, -infinity, -infinity] gives [1, -infinity, -infinity], and softmax gives [1, 0, 0]: forbidden positions get weight exactly 0 and the weights still sum to 1. Setting the forbidden scores to 0 instead gives softmax [1, 0, 0] = [0.5761, 0.2119, 0.2119], so the future still receives 42% of the weight: information leaks. Zeroing the weights after the softmax of [1, 2, 3] = [0.0900, 0.2447, 0.6652] leaves [0.0900, 0, 0], which does not sum to 1 and must be renormalised (which gives [1, 0, 0] again, with wasted work). Adding minus infinity before the softmax is therefore both correct and simple. A row that is fully masked gives softmax of all minus infinity, which is NaN, so at least one visible key is kept (for example a start token).",
      },
      {
        ask: "State which model families use which masks.",
        marks: 2,
        modelAnswer:
          "Encoder-only models (BERT) use a padding mask and the [MASK] corruption but no causal mask. Decoder-only models (GPT) use the causal mask together with a padding mask. Encoder-decoder models use a padding mask in the encoder, a causal mask in the decoder self-attention and a padding mask on the source side in cross-attention.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 4, earns: "1 mark for the padding mask; 2 for the causal mask (lower triangle, hides the future, used in decoders); 1 for the [MASK] token being an input corruption and not an attention mask." },
      { part: 1, marks: 4, earns: "1 mark for adding minus infinity to the scores; 1 for the resulting weights [1, 0, 0]; 1 for why a zero score leaks [0.5761, 0.2119, 0.2119]; 1 for a fully masked row giving NaN or for the post-softmax renormalisation point." },
      { part: 2, marks: 2, earns: "1 mark for BERT versus GPT; 1 for the encoder-decoder case." },
    ],
    commonMistakes: [
      "Confusing the [MASK] token with the attention mask.",
      "Believing that a score of 0 means weight 0.",
      "Masking the keys but not the padded queries when computing a loss.",
      "Applying a causal mask in an encoder-only model such as BERT.",
    ],
    data: {
      S: [1, 2, 3],
      mask: [0, -Infinity, -Infinity],
      computed: {
        maskedWeights: "$attn.scoresToWeights(S, 1, { mask }).weights",
        zeroScoreWeights: "$attn.softmax([1, 0, 0])",
        openWeights: "$attn.softmax(S)",
      },
      expected: { maskedWeights: [1, 0, 0], zeroScoreWeights: [0.5761, 0.2119, 0.2119], openWeights: [0.09, 0.2447, 0.6652] },
    },
  },
  {
    id: "fq-cross-1",
    topic: "ft-cross",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "In an encoder-decoder translation model the encoder outputs for three source tokens are H = [[1, 0], [0, 1], [1, 1]] (one row per token). The key and value projections are $W_K$ = [[1, 1], [0, 1]] and $W_V$ = [[2, 0], [0, 1]]. The decoder's current query is q = [1, 2] with $d_k$ = 2. (a) Explain how cross-attention differs from self-attention: where do Q, K and V come from? (b) Compute K = H $W_K$ and V = H $W_V$. (c) Compute the scores, the scaled scores and the attention weights. (d) Compute the context vector.",
    parts: [
      {
        ask: "Explain where Q, K and V come from in cross-attention and how it differs from self-attention.",
        marks: 3,
        modelAnswer:
          "In self-attention, Q, K and V are all computed from the same sequence. In cross-attention the queries come from the decoder's current hidden states, while the keys and values come from the encoder output, i.e. from the source sentence. The decoder therefore asks 'which source words matter for the word I am about to write?', and the attention weights act as a soft alignment between target and source words. The source keys and values are computed once and reused at every decoding step.",
      },
      {
        ask: "Compute K = H $W_K$ and V = H $W_V$.",
        marks: 2,
        modelAnswer:
          "K: row 1 [1, 0] gives [1, 1]; row 2 [0, 1] gives [0, 1]; row 3 [1, 1] gives [1, 2]. So K = [[1, 1], [0, 1], [1, 2]]. V: row 1 gives [2, 0]; row 2 gives [0, 1]; row 3 gives [2, 1]. So V = [[2, 0], [0, 1], [2, 1]].",
      },
      {
        ask: "Compute the scores, the scaled scores and the attention weights.",
        marks: 3,
        modelAnswer:
          "Scores q.k: 1 x 1 + 2 x 1 = 3; 1 x 0 + 2 x 1 = 2; 1 x 1 + 2 x 2 = 5. Dividing by sqrt(2) gives [2.1213, 1.4142, 3.5355]. Softmax: $e^{2.1213}$ = 8.3399, $e^{1.4142}$ = 4.1133, $e^{3.5355}$ = 34.3050, sum = 46.7582, so the weights are [0.1784, 0.0879, 0.7337].",
      },
      {
        ask: "Compute the context vector.",
        marks: 2,
        modelAnswer:
          "Context = 0.1784 x [2, 0] + 0.0879 x [0, 1] + 0.7337 x [2, 1] = [0.3567 + 1.4674, 0.0879 + 0.7337] = [1.8241, 0.8216]. The decoder takes most of its information from the third source token.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for queries from the decoder; 1 for keys and values from the encoder output; 1 for the alignment interpretation or the contrast with self-attention." },
      { part: 1, marks: 2, earns: "1 mark for K; 1 for V." },
      { part: 2, marks: 3, earns: "1 mark for the scores [3, 2, 5]; 1 for the scaling by sqrt(2); 1 for the weights [0.1784, 0.0879, 0.7337]." },
      { part: 3, marks: 2, earns: "1 mark for the weighted sum set-up; 1 for [1.8241, 0.8216]." },
    ],
    commonMistakes: [
      "Computing K and V from the decoder state instead of the encoder output.",
      "Multiplying H by the projections on the wrong side.",
      "Forgetting that K and V use different projection matrices.",
      "Using a causal mask on the source side; cross-attention may look at all source tokens.",
    ],
    data: {
      H: [[1, 0], [0, 1], [1, 1]],
      Wk: [[1, 1], [0, 1]],
      Wv: [[2, 0], [0, 1]],
      q: [1, 2],
      computed: {
        K: "$attn.matmul(H, Wk)",
        V: "$attn.matmul(H, Wv)",
        scores: "$attn.attention(q, $attn.matmul(H, Wk), $attn.matmul(H, Wv)).scores",
        scaled: "$attn.attention(q, $attn.matmul(H, Wk), $attn.matmul(H, Wv)).scaled",
        weights: "$attn.attention(q, $attn.matmul(H, Wk), $attn.matmul(H, Wv)).weights",
        context: "$attn.attention(q, $attn.matmul(H, Wk), $attn.matmul(H, Wv)).output",
      },
      expected: {
        K: [[1, 1], [0, 1], [1, 2]],
        V: [[2, 0], [0, 1], [2, 1]],
        scores: [3, 2, 5],
        scaled: [2.1213, 1.4142, 3.5355],
        weights: [0.1784, 0.0879, 0.7337],
        context: [1.8241, 0.8216],
      },
    },
  },
  {
    id: "fq-cross-2",
    topic: "ft-cross",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Explain cross-attention in the transformer decoder. State what the queries, keys and values are, the shape of the attention matrix, and how it differs from masked self-attention. Give two applications.",
    parts: [
      {
        ask: "State what the queries, keys and values are in cross-attention.",
        marks: 3,
        modelAnswer:
          "The queries are projections of the decoder's hidden states (what the target position wants to know); the keys and values are projections of the final encoder outputs (what the source sentence offers). The attention weights say how much each source position contributes to each target position, and the output is a weighted sum of source values, which is added to the decoder state through a residual connection.",
      },
      {
        ask: "Give the shape of the attention matrix and compare with masked self-attention.",
        marks: 3,
        modelAnswer:
          "With $n_{\\text{dec}}$ decoder positions and $n_{\\text{enc}}$ encoder positions the score matrix has shape $n_{\\text{dec}}$ x $n_{\\text{enc}}$: for 4 target tokens and 6 source tokens that is 4 x 6 = 24 scores, whereas decoder self-attention has 4 x 4 = 16 scores of which a causal mask keeps only 10 (n(n+1)/2). Cross-attention needs no causal mask, because the whole source sentence is known; only a padding mask for the source is used. The keys and values are computed once from the encoder and cached for all decoding steps.",
      },
      {
        ask: "Where does cross-attention sit in a decoder layer?",
        marks: 2,
        modelAnswer:
          "A decoder layer has three sub-layers in order: masked self-attention over the tokens generated so far, cross-attention over the encoder output, and the feed-forward network, each followed by a residual connection and layer normalisation. Decoder-only models such as GPT have no encoder and therefore no cross-attention sub-layer.",
      },
      {
        ask: "Give two applications of cross-attention.",
        marks: 2,
        modelAnswer:
          "Machine translation (the decoder attends to the source sentence, producing a soft word alignment), and abstractive summarisation with an encoder-decoder such as T5. Other uses: speech recognition (text decoder attending to audio features), image captioning (text decoder attending to image patches) and conditioning image generators on text.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for decoder queries; 1 for encoder keys and values; 1 for the weights as an alignment or the weighted sum of source values." },
      { part: 1, marks: 3, earns: "1 mark for the $n_{\\text{dec}}$ x $n_{\\text{enc}}$ shape; 1 for no causal mask and a source padding mask; 1 for the comparison with self-attention (a worked number or K, V computed once)." },
      { part: 2, marks: 2, earns: "1 mark for the order masked self-attention, cross-attention, feed-forward; 1 for residual and normalisation or for the decoder-only exception." },
      { part: 3, marks: 2, earns: "1 mark per valid application, up to 2." },
    ],
    commonMistakes: [
      "Saying that cross-attention computes queries from the encoder.",
      "Applying a causal mask to the source side.",
      "Writing the score matrix as n x n; its shape is target length by source length.",
      "Forgetting that decoder-only models have no cross-attention.",
    ],
    data: {
      nDec: 4,
      nEnc: 6,
      computed: {
        crossScores: "nDec * nEnc",
        selfScores: "nDec * nDec",
        causalVisible: "$attn.visiblePairs(nDec, 'causal')",
      },
      expected: { crossScores: 24, selfScores: 16, causalVisible: 10 },
    },
  },
  {
    id: "fq-causal-1",
    topic: "ft-causal",
    kind: "mixed",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "A decoder self-attention layer processes three tokens with embeddings x1 = [1, 0], x2 = [1, 2] and x3 = [2, 1], and uses Q = K = V = X with $d_k$ = 2. (a) Explain why a language-model decoder needs a causal mask and how it allows parallel training. (b) How many query-key pairs are visible with and without the mask for n = 3? (c) Compute the masked attention weights for tokens 2 and 3. (d) Compute the output for token 3 and say which rows the mask changes.",
    parts: [
      {
        ask: "Explain why a causal mask is needed and how it allows parallel training.",
        marks: 3,
        modelAnswer:
          "An autoregressive model predicts each token from the tokens before it, P(w1 ... wn) = product of P(wt | w1 ... wt-1). If position t could also see later tokens it would simply copy the answer. The causal mask sets the scores of all later positions to minus infinity, so position t attends only to positions up to t. Because the mask enforces this inside one matrix, the whole sequence can be processed in a single parallel pass during training (with the next tokens as targets, teacher forcing), instead of one token at a time.",
      },
      {
        ask: "How many query-key pairs are visible with and without the causal mask for n = 3?",
        marks: 2,
        modelAnswer:
          "Without the mask every query sees every key: 3 x 3 = 9 pairs. With the causal mask query i sees i keys, giving 1 + 2 + 3 = n(n + 1)/2 = 6 pairs, a lower triangle.",
      },
      {
        ask: "Compute the masked attention weights of tokens 2 and 3.",
        marks: 3,
        modelAnswer:
          "Scores X $X^T$ = [[1, 1, 2], [1, 5, 4], [2, 4, 5]]. Scale by sqrt(2). Token 2 sees tokens 1 and 2 only: [1/1.4142, 5/1.4142] = [0.7071, 3.5355], softmax = [0.0558, 0.9442] (and 0 for token 3). Token 3 sees all three: [1.4142, 2.8284, 3.5355], softmax = [0.0743, 0.3057, 0.6200].",
      },
      {
        ask: "Compute the output for token 3 and say which rows the mask changes.",
        marks: 2,
        modelAnswer:
          "Output 3 = 0.0743 x [1, 0] + 0.3057 x [1, 2] + 0.6200 x [2, 1] = [0.0743 + 0.3057 + 1.2400, 0.6114 + 0.6200] = [1.6200, 1.2314]. The mask changes rows 1 and 2 (row 1 becomes just x1 and row 2 loses token 3) and leaves the last row unchanged, because the last token may see everything.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the autoregressive factorisation or avoiding leakage of the answer; 1 for the minus-infinity mask on later positions; 1 for parallel training with teacher forcing." },
      { part: 1, marks: 2, earns: "1 mark for 9 without the mask; 1 for 6 with the mask (n(n + 1)/2)." },
      { part: 2, marks: 3, earns: "1 mark for the scores matrix; 1 for the row 2 weights [0.0558, 0.9442, 0]; 1 for the row 3 weights [0.0743, 0.3057, 0.6200]." },
      { part: 3, marks: 2, earns: "1 mark for the output [1.6200, 1.2314]; 1 for which rows the mask changes." },
    ],
    commonMistakes: [
      "Masking the diagonal; a token may attend to itself.",
      "Masking the lower triangle instead of the upper triangle.",
      "Applying the mask after the softmax without renormalising.",
      "Assuming every row changes; the last row sees everything and is unchanged.",
    ],
    data: {
      X: [[1, 0], [1, 2], [2, 1]],
      computed: {
        visibleCausal: "$attn.visiblePairs(3, 'causal')",
        visibleFull: "$attn.visiblePairs(3, 'full')",
        weightsToken2: "$attn.attention(X, X, X, { mask: $attn.causalMask(3) }).weights[1]",
        weightsToken3: "$attn.attention(X, X, X, { mask: $attn.causalMask(3) }).weights[2]",
        outputToken3: "$attn.attention(X, X, X, { mask: $attn.causalMask(3) }).output[2]",
      },
      expected: { visibleCausal: 6, visibleFull: 9, weightsToken2: [0.0558, 0.9442, 0], weightsToken3: [0.0743, 0.3057, 0.62], outputToken3: [1.62, 1.2314] },
    },
  },
  {
    id: "fq-causal-2",
    topic: "ft-causal",
    kind: "essay",
    marks: 10,
    timeMinutes: 18,
    prompt:
      "Explain causal (autoregressive) attention and why it is used in GPT-style language models. Contrast it with the bidirectional attention of BERT, describe how generation proceeds one token at a time, and explain what a key-value (KV) cache saves.",
    parts: [
      {
        ask: "Explain causal attention and why GPT-style models use it.",
        marks: 3,
        modelAnswer:
          "A language model factorises the probability of a text as P(w1 ... wn) = product of P(wt | w1 ... wt-1), so each token is predicted from the left context only. Causal attention enforces this: the mask lets position t attend only to positions 1 ... t, giving a lower-triangular attention pattern. Without it the model could look at the very token it must predict. The same network can then be trained on every position of a text at once and used to generate text token by token.",
      },
      {
        ask: "Contrast causal attention (GPT) with bidirectional attention (BERT).",
        marks: 3,
        modelAnswer:
          "BERT-style encoders attend in both directions, so every token sees its whole context; they are trained by masked language modelling (predict hidden words) and suit understanding tasks such as classification and tagging, but cannot generate text left to right. GPT-style decoders attend only to the left, are trained by next-token prediction and generate text naturally. The price of causal attention is that a token's representation cannot use words that come after it.",
      },
      {
        ask: "Describe token-by-token generation and explain what the KV cache saves.",
        marks: 4,
        modelAnswer:
          "Generation repeats: run the model on the tokens so far, take the distribution of the last position, pick (or sample) the next token, append it and repeat. Because of the causal mask, the keys and values of earlier tokens never change, so they are stored in a KV cache. At step t = 6 the new token needs only 6 dot products with the cached keys; without the cache the model would recompute all earlier keys and values, 1 + 2 + ... + 6 = 21 dot products over the steps so far. The price is memory: the cache stores 2 x t x $d_k$ = 2 x 6 x 64 = 768 numbers per head per layer at that point, growing linearly with the length. Exposure bias (training with the true previous tokens, generating with its own) remains a limitation.",
      },
    ],
    markingScheme: [
      { part: 0, marks: 3, earns: "1 mark for the factorisation; 1 for the lower-triangular mask; 1 for avoiding leakage or for parallel training of all positions." },
      { part: 1, marks: 3, earns: "1 mark for BERT being bidirectional; 1 for the different objectives (masked language modelling versus next-token); 1 for the suitability (understanding versus generation)." },
      { part: 2, marks: 4, earns: "1 mark for the generation loop; 1 for why earlier keys and values do not change; 1 for the saving (6 against 21 dot products in the example); 1 for the memory cost (768 numbers) or exposure bias." },
    ],
    commonMistakes: [
      "Saying that GPT cannot see the previous tokens; it sees all earlier ones.",
      "Confusing the causal mask with the padding mask.",
      "Claiming the KV cache makes generation free; memory grows with length.",
      "Saying BERT is autoregressive.",
    ],
    data: {
      t: 6,
      dk: 64,
      computed: {
        dotsWithCache: "$attn.kvCache(t, dk).withCache",
        dotsWithoutCache: "$attn.kvCache(t, dk).withoutCache",
        cachedFloats: "$attn.kvCache(t, dk).cachedFloats",
      },
      expected: { dotsWithCache: 6, dotsWithoutCache: 21, cachedFloats: 768 },
    },
  },
];
