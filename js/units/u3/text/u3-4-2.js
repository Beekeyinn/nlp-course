// 3.4.2 Encoder-decoder architectures. Step = scalar LSTM encoder over 3 inputs, context handed to a decoder step. Toy: same weights in both halves.
const T = String.raw;

export const subject = {
  id: "u3-4-2",
  title: "Encoder-decoder architectures",
  theory: [
    {
      label: "Three components",
      points: [
        "An encoder-decoder model has an encoder, a context vector and a decoder.",
        "The encoder reads the input one token at a time and builds an understanding of it.",
        "The context vector is the bridge.",
        "The decoder unfolds that vector, step by step, into a new sequence.",
      ],
      figure: "Three blocks left to right: an encoder chain, a single orange context vector, and a decoder chain; arrows show the vector handed across.",
    },
    {
      label: "The encoder",
      points: [
        "At each time step the encoder LSTM updates its hidden and cell states from the current token.",
        "The output at each step is usually discarded.",
        "When the end-of-sequence token has been read the encoder stops.",
        "Only its final states matter.",
      ],
      formula: T`\gatehi{f_t}=\sigma\!\left(W_f\cdot[h_{t-1},x_t]+b_f\right)
\cell{C_t}=\gatehi{f_t}*\cell{C_{t-1}}+\gatehi{i_t}*\tilde{C}_t
\hid{h_t}=\gatehi{o_t}*\tanh\!\left(\cell{C_t}\right)`,
      inWords: "each gate squashes a weighted sum of the old hidden state and the new input; the cell keeps a share f of the old memory and adds a share i of the candidate; h shows a share o of tanh C.",
      symbols: [
        { sym: "$f_t$", means: "forget gate at step t, how much old memory to keep" },
        { sym: "$\\sigma$", means: "sigmoid, squeezes a number to between 0 and 1" },
        { sym: "$W_f$", means: "forget gate weight matrix; the other gates have their own" },
        { sym: "$[h_{t-1},x_t]$", means: "old hidden state and new input stacked into one vector" },
        { sym: "$b_f$", means: "forget gate bias" },
        { sym: "$C_t$", means: "cell state (long-term memory) at step t; $c_m$ below is the last one" },
        { sym: "$*$", means: "entry-by-entry multiplication" },
        { sym: "$C_{t-1}$", means: "cell state from the previous step" },
        { sym: "$i_t$", means: "input gate at step t, how much new content to write" },
        { sym: "$\\tilde{C}_t$", means: "candidate memory, the new content on offer" },
        { sym: "$h_t$", means: "hidden state (the memory) at step t" },
        { sym: "$o_t$", means: "output gate at step t, how much memory to reveal" },
        { sym: "$\\tanh$", means: "squeezes a number to between −1 and 1" },
      ],
      figure: "The encoder chain lights up one token at a time; per-step outputs fade away and the last pair of states glows.",
      pitfalls: [
        {
          lead: "Only the final states cross over.",
          text: "The encoder's per-step outputs are discarded in the basic model. The decoder starts from ($h_m$, $c_m$), not from the whole sequence of encoder states.",
        },
      ],
    },
    {
      label: "The context vector",
      points: [
        "The final hidden and cell states, ($h_m$, $c_m$), form the context vector.",
        "It is the only link between the two networks, so it must hold the meaning of the whole input.",
        "Its size is fixed: with $n_h$ = 4 it has 4 + 4 = 8 numbers whether the input has 5 tokens or 50.",
      ],
      formula: T`\text{context}=(\hid{h_m},\ \cell{c_m}),\qquad \text{size}=2n_h`,
      inWords: "the encoder's last hidden state and last cell state, copied to the decoder as its starting memory; together they hold twice the hidden size in numbers.",
      symbols: [
        { sym: "$\\text{context}$", means: "summary of the source sentence passed to the decoder" },
        { sym: "$h_m$", means: "encoder's last hidden state, step m is the last input step" },
        { sym: "$c_m$", means: "encoder's last cell state" },
        { sym: "$n_h$", means: "number of hidden units, the width of each state" },
      ],
      figure: "Two inputs of different lengths, 5 tokens and 50, both squeeze into the same 8-slot vector; the slot count stays the same.",
      pitfalls: [
        {
          lead: "Context size does not follow input length.",
          text: "The vector has 2 $n_h$ numbers however long the input is. That is the bottleneck, not a bug.",
        },
        {
          lead: "The cell state is part of the context.",
          text: "For an LSTM encoder, pass both h and c. Passing only h throws away the long-term memory.",
        },
      ],
    },
    {
      label: "The decoder",
      points: [
        "The decoder starts from the context as its initial state and receives a start token at step 1.",
        "It predicts the first output token, and so on, until it generates the end-of-sequence token.",
        "In training it is fed the true previous token (teacher forcing).",
        "At test time it feeds back its own prediction.",
      ],
      figure: "The decoder chain unfolds step by step: each step takes the previous token in, produces a probability bar chart over the vocabulary, and the chosen token is fed to the next step.",
    },
    {
      label: "A numeric pass",
      points: [
        "Use a scalar LSTM with the step weights of the LSTM page.",
        "Inputs 1, −1 and 0.5 give final states h₃ = 0.0807 and C₃ = 0.1463: that is the context.",
        "A decoder step from that state with input 0.5 gives h′₁ = 0.2159 and C′₁ = 0.3969.",
      ],
      figure: "Encoder cells with numbers for h and C at each of the three steps; the last pair is copied across to the first decoder cell, which then produces its own pair.",
      pitfalls: [
        {
          lead: "Real encoders and decoders have separate weights.",
          text: "The toy numbers here reuse one set of weights in both halves only to keep the arithmetic short. Say so if you copy this working into an answer.",
        },
      ],
    },
    {
      label: "Greedy decoding and beam search",
      points: [
        "Greedy decoding picks the likeliest token at each step: fast, but it cannot take back a choice.",
        "Beam search of width k keeps the k best partial sentences and extends all of them.",
        "A sentence scores the product of its token probabilities, or the sum of their logs.",
        "Width 1 is greedy; width k costs about k times as much.",
      ],
      formula: T`\mathrm{score}(y)=\sum_{t=1}^{n}\ln P\!\left(y_t\mid y_{<t}\right)`,
      inWords: "add up the log probability of every token the decoder chose; the beam keeps the k sentences with the highest total.",
      symbols: [
        { sym: "$\\mathrm{score}(y)$", means: "total log probability of the candidate sentence y" },
        { sym: "$\\sum$", means: "add up the terms that follow" },
        { sym: "$t$", means: "time step, the position in the sequence" },
        { sym: "$n$", means: "number of tokens in the candidate" },
        { sym: "$\\ln$", means: "natural logarithm" },
        { sym: "$P$", means: "probability" },
        { sym: "$y_t$", means: "token chosen at step t" },
        { sym: "$y_{<t}$", means: "the tokens chosen before step t" },
        { sym: "$\\mid$", means: "given, the condition that follows" },
      ],
      figure: "A tree of two steps: the greedy path in a solid line, and the k beams in dashed lines with their running probabilities.",
    },
    {
      label: "A beam of 2 by hand",
      points: [
        "The first token is {{bw.t1.0}} ({{f.bm.p1.0}}) or {{bw.t1.1}} ({{f.bm.p1.1}}).",
        "Greedy takes {{bw.t1.0}}, then {{bw.greedyTokens.1}}: {{f.bm.p1.0}} × {{f.bm.greedyP2}} = {{f.bm.greedyProb}}.",
        "Beam 2 keeps both first tokens and scores all their continuations.",
        "The best two are “{{bw.best.0}} {{bw.best.1}}” at {{f.bm.bestProb}} and “{{bw.second.0}} {{bw.second.1}}” at {{f.bm.secondProb}}.",
        "Beam finds the likelier sentence: {{f.bm.bestProb}} is {{f.bm.ratio}} times {{f.bm.greedyProb}}.",
      ],
      figure: "A two-level table: first tokens with their probabilities, then the six continuations with their products; the kept two are marked.",
      pitfalls: [
        {
          lead: "Beam search is not exact.",
          text: "It prunes. A wider beam searches more, but nothing guarantees the most probable sentence.",
        },
      ],
    },
    {
      label: "End of sequence and length",
      points: [
        "A hypothesis that produces <EOS> is finished and stops growing.",
        "Every token multiplies in a probability below 1, so raw scores favour short outputs.",
        "Here “{{bw.t1.0}} <EOS>” is finished at {{f.bm.eosProb}}; it stays in the beam beside unfinished sentences.",
        "Length normalisation divides the log score by the length, which evens this out.",
      ],
      figure: "Two finished hypotheses of different lengths with their raw and per-token scores.",
    },
    {
      label: "Exposure bias",
      points: [
        "In training the decoder reads the true previous token (teacher forcing).",
        "At test time it reads its own previous output.",
        "One early mistake then leaves it in a state training never showed, and errors can compound.",
        "Scheduled sampling, mixing in the model's own tokens during training, narrows the gap.",
      ],
      figure: "Two decoder chains: the training chain with true tokens as inputs, the test chain with the model's own tokens, one wrong token in red.",
    },
    {
      label: "In code",
      points: [
        "The encoder module takes embedded inputs and returns only the final hidden and cell states.",
        "The decoder module is initialised with those states.",
        "It processes one token at a time through its LSTM and a linear layer that scores the next word.",
        "The loss is cross-entropy.",
      ],
      figure: "Two code-style boxes labelled Encoder and Decoder; the states flow from one to the other and a linear layer sits on top of the decoder.",
    },
    {
      label: "The bottleneck",
      points: [
        "Forcing the whole input into one fixed-length vector loses information on long sequences.",
        "By the time the encoder reaches the end it has half-forgotten the start.",
        "This limit drove the attention mechanism, which lets the decoder look back at specific input positions.",
        "Unit 4 covers it.",
      ],
      figure: "A wide input pipe narrowing to a thin context vector and widening again; attention arrows reach back around the bottleneck to individual input tokens.",
    },
    {
      label: "Uses",
      points: [
        "Encoder-decoder models are used for machine translation, conversational AI (questions to responses), text summarisation and question answering.",
        "They are also used for speech recognition and, in reverse, text to speech.",
        "In each the output length differs from the input length.",
      ],
      figure: "Six small icons each with an input row and a differently sized output row.",
    },
    {
      label: "Remember",
      points: [
        "Encoder, fixed-size context, decoder: only the final states cross over.",
        "The context has 2 nₕ numbers whatever the input length: the bottleneck.",
        "Teacher forcing in training, own tokens at test time: exposure bias.",
        "Greedy takes the best token; beam search keeps k sentences and is not exact.",
        "Raw scores favour short outputs; length normalisation corrects it.",
      ],
      figure: "A five-line summary card.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u3-4-2.js.
  // In template literals never write a dollar sign right before {{: the JS parser starts a substitution.
  intuition: {
    text: T`The encoder reads every input token, but hands the decoder only its final hidden state and cell state. With $n_h$ = {{nh}} that context holds {{nh}} + {{nh}} = {{ctxSize}} numbers, whether the input has {{shortInput}} tokens or {{longInput}}. So {{longInput}} tokens are squeezed into the same {{ctxSize}} numbers, and long inputs lose detail.`,
    figure: "Two number boxes with sliders: hidden size and number of input tokens. Two bars on one scale: the input length changes with the tokens, the context vector stays at 2 n_h. Below them one row of round slots for the hidden state and one row of square slots for the cell state. The count of context numbers and the tokens per context number are printed. A second panel has a beam width control (1 to 3): a table per decoding step lists the scored sentences best first with kept or dropped, and a comparison table sets greedy against beam search.",
  },
  workItOut: {
    kind: "calc",
    question: T`A scalar LSTM encoder uses gates $\sigma(w_h h_{t-1}+w_x x_t+b)$ and a tanh candidate. Weights $(w_h, w_x, b)$: forget $({{p.fh}}, {{p.fx}}, {{p.fb}})$, input $({{p.ih}}, {{p.ix}}, {{p.ib}})$, candidate $({{p.Ch}}, {{p.Cx}}, {{p.Cb}})$, output $({{p.oh}}, {{p.ox}}, {{p.ob}})$. From $h_0$ = {{h0}} and $C_0$ = {{c0}} it reads $x_1$ = {{xs.0}}, $x_2$ = {{xs.1}}, $x_3$ = {{xs.2}}. Find $C_t$ and $h_t$ after each token, to four decimals. Carry full precision between steps.`,
    steps: [
      {
        label: "Set the weights and the inputs",
        calc: T`forget gate: $w_h$ = {{p.fh}}, $w_x$ = {{p.fx}}, bias {{p.fb}}
input gate: $w_h$ = {{p.ih}}, $w_x$ = {{p.ix}}, bias {{p.ib}}
candidate: $w_h$ = {{p.Ch}}, $w_x$ = {{p.Cx}}, bias {{p.Cb}}
output gate: $w_h$ = {{p.oh}}, $w_x$ = {{p.ox}}, bias {{p.ob}}
inputs: $x_1$ = {{xs.0}}, $x_2$ = {{xs.1}}, $x_3$ = {{xs.2}}
start: $\hid{h_0}$ = {{h0}}, $\cell{C_0}$ = {{c0}}`,
        why: "The encoder reads one token at a time and begins with empty memory.",
      },
      {
        label: "Encoder step 1",
        formula: T`\gatehi{f_t}=\sigma\!\left(W_f\cdot[h_{t-1},x_t]+b_f\right)
\cell{C_t}=\gatehi{f_t}*\cell{C_{t-1}}+\gatehi{i_t}*\tilde{C}_t
\hid{h_t}=\gatehi{o_t}*\tanh\!\left(\cell{C_t}\right)`,
        inWords: "gates squash the weighted stack; the cell keeps f of the old memory and adds i of the candidate; h is o of tanh C.",
        calc: T`token 1: $[h_0, x_1]$ = [{{f.enc.0.hPrev}}, {{f.enc.0.x}}]
weighted sums: forget {{f.enc.0.pre.f}}, input {{f.enc.0.pre.i}}, candidate {{f.enc.0.pre.C}}, output {{f.enc.0.pre.o}}
$f_1$ = $\sigma$({{f.enc.0.pre.f}}) = {{f.enc.0.f}}   $i_1$ = $\sigma$({{f.enc.0.pre.i}}) = {{f.enc.0.i}}
$\tilde C_1$ = tanh({{f.enc.0.pre.C}}) = {{f.enc.0.cand}}   $o_1$ = $\sigma$({{f.enc.0.pre.o}}) = {{f.enc.0.o}}
$\cell{C_1}$ = $f_1 C_0 + i_1 \tilde C_1$ = {{f.enc.0.f}}·({{f.enc.0.cPrev}}) + {{f.enc.0.i}}·({{f.enc.0.cand}}) = {{f.enc.0.c}}
$\hid{h_1}$ = $o_1 \tanh(C_1)$ = {{f.enc.0.o}}·tanh({{f.enc.0.c}}) = {{f.enc.0.h}}`,
        why: "The gates decide what to keep and what to write, then the output gate shows part of the cell as the hidden state.",
      },
      {
        label: "Encoder steps 2 and 3",
        formula: T`\cell{C_t}=\gatehi{f_t}*\cell{C_{t-1}}+\gatehi{i_t}*\tilde{C}_t
\hid{h_t}=\gatehi{o_t}*\tanh\!\left(\cell{C_t}\right)`,
        inWords: "apply the update again, once per token, starting from the hidden and cell state the previous token left.",
        calc: T`token 2: $[h_1, x_2]$ = [{{f.enc.1.hPrev}}, {{f.enc.1.x}}]
weighted sums: forget {{f.enc.1.pre.f}}, input {{f.enc.1.pre.i}}, candidate {{f.enc.1.pre.C}}, output {{f.enc.1.pre.o}}
$f_2$ = $\sigma$({{f.enc.1.pre.f}}) = {{f.enc.1.f}}   $i_2$ = $\sigma$({{f.enc.1.pre.i}}) = {{f.enc.1.i}}
$\tilde C_2$ = tanh({{f.enc.1.pre.C}}) = {{f.enc.1.cand}}   $o_2$ = $\sigma$({{f.enc.1.pre.o}}) = {{f.enc.1.o}}
$\cell{C_2}$ = $f_2 C_1 + i_2 \tilde C_2$ = {{f.enc.1.f}}·({{f.enc.1.cPrev}}) + {{f.enc.1.i}}·({{f.enc.1.cand}}) = {{f.enc.1.c}}
$\hid{h_2}$ = $o_2 \tanh(C_2)$ = {{f.enc.1.o}}·tanh({{f.enc.1.c}}) = {{f.enc.1.h}}
token 3: $[h_2, x_3]$ = [{{f.enc.2.hPrev}}, {{f.enc.2.x}}]
weighted sums: forget {{f.enc.2.pre.f}}, input {{f.enc.2.pre.i}}, candidate {{f.enc.2.pre.C}}, output {{f.enc.2.pre.o}}
$f_3$ = $\sigma$({{f.enc.2.pre.f}}) = {{f.enc.2.f}}   $i_3$ = $\sigma$({{f.enc.2.pre.i}}) = {{f.enc.2.i}}
$\tilde C_3$ = tanh({{f.enc.2.pre.C}}) = {{f.enc.2.cand}}   $o_3$ = $\sigma$({{f.enc.2.pre.o}}) = {{f.enc.2.o}}
$\cell{C_3}$ = $f_3 C_2 + i_3 \tilde C_3$ = {{f.enc.2.f}}·({{f.enc.2.cPrev}}) + {{f.enc.2.i}}·({{f.enc.2.cand}}) = {{f.enc.2.c}}
$\hid{h_3}$ = $o_3 \tanh(C_3)$ = {{f.enc.2.o}}·tanh({{f.enc.2.c}}) = {{f.enc.2.h}}`,
        why: T`Multiplying the printed gates gives {{f.hand.c2}} for $C_2$; the exact value kept here is {{f.enc.1.c}}.`,
      },
      {
        label: "Keep the final states as the context",
        ask: T`Part 2: give the context, which is the final $h$ and $C$, then count its numbers for $n_h$ = {{nh}} with {{shortInput}} tokens and with {{longInput}}.`,
        formula: T`\text{context}=(\hid{h_m},\ \cell{c_m}),\qquad \text{size}=2n_h`,
        inWords: "the last hidden state and the last cell state are the context; it holds twice the hidden size in numbers, however long the input.",
        calc: T`context = ($\hid{h_3}$, $\cell{C_3}$) = ({{f.ctxH}}, {{f.ctxC}}), so $m$ = 3
with $n_h$ = {{nh}}, the context has {{nh}} + {{nh}} = {{ctxSize}} numbers for {{shortInput}} tokens or {{longInput}}`,
        why: "Each step overwrites the state at a fixed size, so {{longInput}} tokens leave the same {{ctxSize}} numbers as {{shortInput}}, and the start of a long input is squeezed out first.",
      },
      {
        label: "Run the first decoder step",
        ask: T`Part 3: start the decoder from the context with the same weights and read input {{decX}}. Give $h'_1$ and $C'_1$ to four decimals.`,
        formula: T`\cell{C_t}=\gatehi{f_t}*\cell{C_{t-1}}+\gatehi{i_t}*\tilde{C}_t
\hid{h_t}=\gatehi{o_t}*\tanh\!\left(\cell{C_t}\right)`,
        inWords: "the same update, with the context as the old hidden and cell state and the decoder input as x.",
        calc: T`start from ({{f.ctxH}}, {{f.ctxC}}), input {{decX}}
$f$ = {{f.dec.f}}   $i$ = {{f.dec.i}}   $\tilde C$ = {{f.dec.cand}}   $o$ = {{f.dec.o}}
$\cell{C'_1}$ = $f\,C_3 + i\,\tilde C$ = {{f.dec.c}}
$\hid{h'_1}$ = $o \tanh(C'_1)$ = {{f.dec.h}}`,
        why: T`The decoder uses the context as its starting memory and then steps like any LSTM. Starting from the printed context ({{f.ctxH}}, {{f.ctxC}}) gives $h'_1$ = {{f.hand.decH}} instead of {{f.dec.h}}.`,
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Encoder step 1 reads the input {{xs.0}} from empty states and gets h1 = {{f.enc.0.h}} and C1 = {{f.enc.0.c}}." },
      { caption: "Encoder step 2 receives that pair, reads {{xs.1}} and gets h2 = {{f.enc.1.h}} and C2 = {{f.enc.1.c}}. The per-step outputs are discarded." },
      { caption: "Encoder step 3 reads {{xs.2}} and ends at h3 = {{f.enc.2.h}} and C3 = {{f.enc.2.c}}." },
      { caption: "The final pair, h3 = {{f.ctxH}} and C3 = {{f.ctxC}}, becomes the context vector: {{ctxSize}} numbers, however many inputs there were." },
      { caption: "The decoder starts from that context, reads {{decX}} and gets h'1 = {{f.dec.h}} and C'1 = {{f.dec.c}}." },
      { caption: "A linear layer scores every vocabulary word from the decoder state, and the best word is the first output token." },
      { caption: "That token, or the true token in training, is fed back as the input of decoder step 2, here {{decX2}}. With the state from step 1 it gives h'2 = {{f.dec2.h}} and C'2 = {{f.dec2.c}}; the loop ends at the end-of-sequence token." },
    ],
  },
  check: [
    {
      q: "In an LSTM encoder-decoder, what does the encoder pass to the decoder?",
      options: [
        "Its per-step outputs, one for every input token that it has read.",
        T`Its final hidden and cell states, which form the context vector.`,
        "Only its first hidden state, since that holds the start of the input.",
        "Its trained weights, copied so the decoder starts with the same knowledge.",
      ],
      answer: 1,
      why: [
        "Not correct: the per-step outputs are usually discarded in the basic model, so they never reach the decoder.",
        T`Correct: the final states $h_m$ and $c_m$ are the only bridge between the two networks.`,
        "Not correct: the first state has seen only the first token, so it cannot summarise the input; the last state has read all of it.",
        "Not correct: weights belong to each network and are not sent; what crosses over is the encoder's final state.",
      ],
    },
    {
      q: T`An LSTM encoder with $n_h$ = {{nh}} reads {{longInput}} tokens. How many numbers are in the context vector $(h_m, c_m)$?`,
      options: [
        "{{lenTimesNh}}: {{nh}} numbers for each of the {{longInput}} tokens",
        "{{nh}}: the hidden state alone, with no cell state",
        "{{lenTimesCtx}}: {{ctxSize}} numbers for each of the {{longInput}} tokens",
        "{{ctxSize}}: {{nh}} + {{nh}}, the same as for an input of {{shortInput}} tokens",
      ],
      answer: 3,
      why: [
        "Not correct: that would keep {{nh}} numbers per token, but the encoder overwrites one state of fixed size at every step.",
        "Not correct: for an LSTM the cell state is part of the context, so the hidden state alone is only half of it.",
        "Not correct: the context is one pair of states, not one pair per token, so it does not grow with the {{longInput}} tokens.",
        "Correct: {{nh}} hidden numbers plus {{nh}} cell numbers make {{ctxSize}}, whatever the input length. That fixed size is the bottleneck.",
      ],
    },
    {
      q: "How does the decoder begin generating the output sequence?",
      options: [
        T`With the context $(h_m, c_m)$ as its starting memory and a start token as input.`,
        "With zero hidden and cell states and the first source token as its input.",
        "With the encoder's last output vector and the last source token as input.",
        "With a weighted blend of all the encoder states, chosen by attention.",
      ],
      answer: 0,
      why: [
        "Correct: the context is the decoder's initial state, and the start token is its input at step 1.",
        "Not correct: zero states would throw away everything the encoder read, and the first decoder input is the start token, not the first source token.",
        "Not correct: the per-step encoder outputs are discarded, and the decoder's first input is the start token, not the last source token.",
        "Not correct: attention is the later fix for the bottleneck; the basic model passes just the final states.",
      ],
    },
    {
      q: "What is the bottleneck problem of the basic encoder-decoder model?",
      options: [
        "The decoder can produce only one output token, because it gets one vector.",
        "The encoder can read only inputs that are exactly as long as the output.",
        "A fixed-size vector holds the whole input, so long inputs lose detail.",
        "Teacher forcing cannot be used when the encoder and decoder are LSTMs.",
      ],
      answer: 2,
      why: [
        "Not correct: the decoder unrolls that one vector into a whole sequence, one token per step, until it writes the end token.",
        "Not correct: input and output lengths can differ, which is a main use of the model, so length matching is not the bottleneck.",
        "Correct: the context has the same {{ctxSize}} numbers for any input, so the start of a long input is the first thing lost. Attention, covered in Unit 4, lets the decoder look back.",
        "Not correct: teacher forcing works with LSTM decoders; it only means feeding the true previous token during training.",
      ],
    },
    {
      q: T`A scalar LSTM has (hidden weight, input weight) pairs of ({{p.fh}}, {{p.fx}}) for the forget gate, ({{p.ih}}, {{p.ix}}) for the input gate, ({{p.Ch}}, {{p.Cx}}) for the candidate and ({{p.oh}}, {{p.ox}}) for the output gate, and every bias is {{p.fb}}. It reads $x_1$ = {{input.x}} from zero hidden and cell states. What is $h_1$?`,
      compute: true,
      options: [
        T`$o_1 \tanh(C_1)$, the output gate times the squashed cell state`,
        T`$o_1 C_1$, the output gate times the cell state without tanh`,
        T`$C_1$, the cell state itself, which is the long-term memory`,
        T`$\tilde C_1$, the candidate on its own, before any gate scales it`,
      ],
      answer: 0,
      why: [
        T`Correct: $i_1$ = {{f.alt.i}} and $\tilde C_1$ = {{f.alt.cand}} give $C_1$ = {{f.alt.c}}, because the forget gate multiplies $C_0$ = {{f.alt.cPrev}}. Then $h_1$ = {{f.alt.o}} times tanh({{f.alt.c}}) = {{f.alt.h}}.`,
        T`Not correct: this multiplies the output gate {{f.alt.o}} by $C_1$ = {{f.alt.c}} and skips the tanh, so it gives {{f.alt.oTimesC}} instead of {{f.alt.h}}.`,
        T`Not correct: {{f.alt.c}} is the cell state $C_1$, the long-term memory. The hidden state passes it through tanh and the output gate first.`,
        T`Not correct: {{f.alt.cand}} is the candidate $\tilde C_1$, before the input gate and the output gate scale it.`,
      ],
    },
  ],
  exam: [
    {
      prompt:
        "Describe the encoder-decoder (sequence-to-sequence) architecture, say how it is trained and used, and explain the bottleneck problem and how it was addressed. (10 marks)",
      parts: [
        {
          ask: "Describe the three components and what each does.",
          marks: 4,
          answer:
            "1 mark: the encoder reads the input one token at a time, updating its hidden and cell states, and ignores its per-step outputs. 1 mark: the context vector, the final hidden and cell states, is the only bridge between the two networks and summarises the whole input in a fixed-size vector. 1 mark: the decoder starts from that vector with a start token and generates the output one token at a time. 1 mark: it stops when it produces the end-of-sequence token.",
        },
        {
          ask: "Explain training with teacher forcing and use at test time.",
          marks: 3,
          answer:
            "1 mark: training minimises cross-entropy over the target tokens. 1 mark: with teacher forcing the decoder receives the true previous token as input, which speeds convergence. 1 mark: at test time there is no ground truth, so the decoder feeds back its own previous prediction.",
        },
        {
          ask: "Explain the bottleneck problem and how it was addressed.",
          marks: 3,
          answer:
            "1 mark: compressing the whole input into one fixed-length vector loses information on long inputs. 1 mark: the network struggles to remember the start by the time it reaches the end. 1 mark: the attention mechanism, for example Bahdanau attention, lets the decoder look back at specific encoder positions instead of using one vector.",
        },
      ],
    },
    {
      prompt:
        "Explain what the context vector is and why its size does not depend on the input length. A scalar LSTM has weights (wₕ, wₓ, b): forget (0.5, 1, 0), input (1, 0.5, 0), candidate (1, 1, 0), output (0.5, 0.5, 0). The encoder reads x = 1, −1, 0.5 from h₀ = C₀ = 0. The decoder starts from the encoder's final states and reads input 0.5. Compute the context and the decoder's first state. (10 marks)",
      parts: [
        {
          ask: "Explain what the context vector is and why its size does not depend on the input length.",
          marks: 2,
          answer:
            "1 mark: it is the encoder's final hidden and cell state, passed to the decoder as its starting memory. 1 mark: each step overwrites the state at a fixed size, so the final state has 2 nₕ numbers however many tokens were read.",
        },
        {
          ask: "Compute the encoder states (h₁, C₁), (h₂, C₂) and (h₃, C₃).",
          marks: 4,
          answer:
            "1 mark: step 1, [0, 1]: f 0.7311, i 0.6225, C̃ 0.7616, o 0.6225, giving C₁ = 0.4741 and h₁ = 0.2748. 2 marks: step 2, [0.2748, −1]: f 0.2968, i 0.4439, C̃ −0.6201, o 0.4103, giving C₂ = −0.1346 and h₂ = −0.0549. 1 mark: step 3, [−0.0549, 0.5]: f 0.6160, i 0.5486, C̃ 0.4179, o 0.5554, giving C₃ = 0.1463 and h₃ = 0.0807.",
          check: {
            label: "Encoder hidden and cell state after each of the three steps (6 numbers)",
            expectedKey: "encStates",
            steps: [
              "Each step reads [previous hidden state, input]. Work out the forget, input, candidate and output values first.",
              "Then $C$ = $f\\,C_{t-1}$ + $i\\,\\tilde C$ and $h$ = $o \\tanh(C)$. Step 1 gives $C_1$ = {{f.enc.0.c}} and $h_1$ = {{f.enc.0.h}}; list h then C for each step.",
            ],
          },
        },
        {
          ask: "State the context vector and compute the decoder's first state for input 0.5.",
          marks: 2,
          answer:
            "1 mark: the context is (h₃, C₃) = (0.0807, 0.1463). 1 mark: decoder step, [0.0807, 0.5]: f 0.6319, i 0.5819, C̃ 0.5232, o 0.5721, giving C′₁ = 0.3969 and h′₁ = 0.2159. Adding the rounded products gives 0.3970, within 0.001 of the exact 0.3969.",
          check: {
            label: "Context hidden and cell state, then decoder hidden and cell state (4 numbers)",
            expectedKey: "ctxDec",
            steps: [
              "The context is the encoder's last pair: hidden state {{f.ctxH}} and cell state {{f.ctxC}}.",
              "Run one more step from that pair with input {{decX}}; give h′₁ before C′₁.",
            ],
          },
        },
        {
          ask: "How many numbers are in the context vector when nₕ = 4, for an input of 5 tokens and of 50 tokens?",
          marks: 2,
          answer: "1 mark: 4 for the hidden state and 4 for the cell state, so 8 numbers. 1 mark: the same 8 for 5 tokens and for 50; the length of the input does not change it.",
          check: {
            label: "Numbers in the context vector",
            expectedKey: "ctxSize",
            steps: ["Hidden state {{nh}} numbers plus cell state {{nh}} numbers."],
          },
        },
      ],
    },
    {
      title: "Greedy decoding and beam search",
      prompt:
        "Explain greedy decoding, beam search, the end-of-sequence token and exposure bias. A decoder gives the first token “I” with probability 0.6 and “We” with 0.4. After “I” it gives “am” 0.4, “was” 0.35 and <EOS> 0.25. After “We” it gives “are” 0.9, “were” 0.06 and <EOS> 0.04. Decode two tokens greedily and with beam width 2, and compare. (10 marks)",
      parts: [
        {
          ask: "Explain greedy decoding, beam search, the role of <EOS> and exposure bias.",
          marks: 4,
          answer:
            "1 mark: greedy decoding takes the most likely token at every step and cannot undo an early choice. 1 mark: beam search keeps the k best partial sentences at each step and extends all of them; width 1 is greedy. 1 mark: a hypothesis that produces <EOS> is finished and stops growing; raw scores favour short outputs, so length normalisation is often used. 1 mark: exposure bias is that training feeds the true previous token but test time feeds the model's own, so an early mistake leads to states training never showed.",
        },
        {
          ask: "Compute the probability of the greedy sentence.",
          marks: 2,
          answer: "1 mark: greedy takes “I” (0.6) then “am” (0.4). 1 mark: 0.6 × 0.4 = {{f.bm.greedyProb}}.",
          check: { label: "Probability of the greedy sentence (1 number)", expectedKey: "greedyProb", steps: ["Multiply the best first token, {{f.bm.p1.0}}, by the best token after it, {{f.bm.greedyP2}}."] },
        },
        {
          ask: "With beam width 2, give the probabilities of the two sentences kept after the second step.",
          marks: 2,
          answer: "1 mark: both first tokens are kept; “We are” = 0.4 × 0.9 = {{f.bm.bestProb}} and “I am” = 0.6 × 0.4 = {{f.bm.secondProb}}. 1 mark: the other continuations are lower: “I was” {{f.bm.thirdProb}}, “I <EOS>” {{f.bm.eosProb}}.",
          check: { label: "The two kept sentences, best first (2 numbers)", expectedKey: "beamTwo", steps: ["Multiply each first-token probability by each continuation, then keep the two largest products."] },
        },
        {
          ask: "How many times as probable is the beam answer as the greedy answer?",
          marks: 2,
          answer: "1 mark: the beam answer is “We are” at {{f.bm.bestProb}}. 1 mark: {{f.bm.bestProb}} / {{f.bm.greedyProb}} = {{f.bm.ratio}}, so beam found the likelier sentence.",
          check: { label: "Ratio of beam to greedy probability (1 number)", expectedKey: "beamRatio", steps: ["Divide the best beam probability by the greedy probability."] },
        },
      ],
    },
  ],
  data: {
    decode: {
      table: {
        "": { I: 0.6, We: 0.4 },
        I: { am: 0.4, was: 0.35, "<EOS>": 0.25 },
        We: { are: 0.9, were: 0.06, "<EOS>": 0.04 },
      },
      k: 2,
      maxLen: 2,
    },
    encoder: {
      p: { fh: 0.5, fx: 1, fb: 0, ih: 1, ix: 0.5, ib: 0, Ch: 1, Cx: 1, Cb: 0, oh: 0.5, ox: 0.5, ob: 0 },
      xs: [1, -1, 0.5],
      h0: 0,
      c0: 0,
    },
    decoder: { xs: [0.5, 1] },
    context: { nh: 4, shortInput: 5, longInput: 50 },
    dataflow: {
      reuse: "js/modules/lstm/flows.js (sequence flow idea) and js/core/lstm.js lstmForward",
      boxes: [
        { id: "enc1", label: "encoder t=1", shape: "[n_h]" },
        { id: "enc2", label: "encoder t=2", shape: "[n_h]" },
        { id: "enc3", label: "encoder t=m", shape: "[n_h]" },
        { id: "ctx", label: "context (hₘ, cₘ)", shape: "[2 nₕ]" },
        { id: "dec1", label: "decoder step 1", shape: "[n_h]" },
        { id: "out1", label: "scores over vocabulary", shape: "[|V|]" },
        { id: "dec2", label: "decoder step 2", shape: "[n_h]" },
      ],
      steps: [
        "The encoder reads the first token and updates its hidden and cell states.",
        "It repeats for every token, discarding the per-step outputs.",
        "After the last token the final hidden and cell states become the context vector.",
        "The decoder takes the context as its starting memory and the start token as input.",
        "A linear layer scores every vocabulary word and the best one becomes the first output token.",
        "That token, or the true token during training, is the input to the next decoder step; the loop ends at the end-of-sequence token.",
      ],
    },
    computed: {
      "encoder.run": "lstmScalarRun(data.encoder.p, xs, h0, c0) -> h and c at t = 1, 2, 3 plus the gate values",
      "context.final": "last step of encoder.run: (h, c) = (0.0807, 0.1463)",
      "decoder.step": "lstmScalarRun(data.encoder.p, [decoder.xs[0]], context.h, context.c)[0] -> h 0.2159, c 0.3969",
      "decoder.second": "lstmScalarRun(data.encoder.p, decoder.xs, context.h, context.c)[1] -> h 0.4513, c 0.8616",
      "context.size": "2 * context.nh, the same for context.shortInput and context.longInput",
      "decode.greedy": "greedyDecode(table, maxLen) from js/core/decoding.js: I am, 0.6 * 0.4 = 0.24",
      "decode.beam": "beamSearch(table, k, maxLen): kept after step 2 are We are 0.36 and I am 0.24; ratio 0.36 / 0.24 = 1.5",
    },
  },
};
