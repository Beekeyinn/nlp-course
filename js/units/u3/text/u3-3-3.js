// 3.3.3 GRU. Short subject: not a focus topic. Colah form of the equations (matches the LSTM page); the d2l form is noted as a pitfall.
const T = String.raw;

export const subject = {
  id: "u3-3-3",
  title: "Gated recurrent units",
  images: [
    {
      src: "u3/gru-cell.webp",
      alt: "GRU cell diagram: a reset gate scales the old hidden state before the candidate hidden state is computed. The update gate multiplies the old hidden state directly, one minus the update gate multiplies the candidate, and the two are added to give the new hidden state.",
      caption: "This drawing uses the other common convention: its update gate keeps the old state, so its Z is one minus the z in the text.",
      source: "Embeddings_Fundamentals of NLP.pdf, p. 63",
    },
  ],
  theory: [
    {
      label: "A lighter gated cell",
      points: [
        "The GRU is a variant of the LSTM introduced by Cho and colleagues in 2014.",
        "It merges the cell state and the hidden state into one vector.",
        "It uses two gates instead of three.",
        "That means fewer parameters, faster training and often comparable accuracy.",
      ],
      figure: "An LSTM cell with two states side by side with a GRU cell with one state; the removed output gate and cell state are greyed out.",
    },
    {
      label: "Update gate",
      points: [
        "The update gate $z_t$ decides how much of the past is passed forward and how much new content replaces it.",
        "Near 1 the new candidate takes over.",
        "Near 0 the old state is copied nearly unchanged.",
      ],
      formula: T`\gatehi{z_t}=\sigma\!\left(W_z\cdot[h_{t-1},x_t]\right)`,
      inWords: "stack the old state and the new input, apply a weight matrix, then squash to between 0 and 1 to say how much to update.",
      symbols: [
        { sym: "$z_t$", means: "update gate at step t, how much to refresh the state" },
        { sym: "$\\sigma$", means: "sigmoid, squeezes a number to between 0 and 1" },
        { sym: "$W_z$", means: "update gate weight matrix" },
        { sym: "$[h_{t-1},x_t]$", means: "old hidden state and new input stacked into one vector" },
      ],
      figure: "A valve coloured on the red to green scale blends a bar for the old state and a bar for the candidate; the blend ratio equals zₜ.",
    },
    {
      label: "Reset gate and candidate",
      points: [
        "The reset gate $r_t$ controls how much of the previous state is used to build the candidate.",
        "Near 0 the candidate sees almost only the new input.",
        "The candidate is a tanh layer on [$r_t$ * $h_{t-1}$, $x_t$].",
      ],
      formula: T`\gatehi{r_t}=\sigma\!\left(W_r\cdot[h_{t-1},x_t]\right),\qquad \tilde h_t=\tanh\!\left(W\cdot[\gatehi{r_t}*h_{t-1},\,x_t]\right)`,
      inWords: "the reset gate scales the old state before the candidate is computed, so the candidate can ignore the past when r is small.",
      symbols: [
        { sym: "$r_t$", means: "reset gate at step t, how much of the old state to use" },
        { sym: "$\\sigma$", means: "sigmoid, squeezes a number to between 0 and 1" },
        { sym: "$W_r$", means: "reset gate weight matrix" },
        { sym: "$[h_{t-1},x_t]$", means: "old hidden state and new input stacked into one vector" },
        { sym: "$\\tilde h_t$", means: "candidate state, the new content on offer" },
        { sym: "$\\tanh$", means: "squeezes a number to between −1 and 1" },
        { sym: "$W$", means: "candidate weight matrix" },
        { sym: "$*$", means: "entry-by-entry multiplication" },
        { sym: "$h_{t-1}$", means: "hidden state from the previous step" },
      ],
      figure: "The old state bar is shrunk by rₜ before it enters the tanh box beside xₜ.",
      pitfalls: [
        {
          lead: "The reset gate acts inside the candidate.",
          text: "$r_t$ scales $h_{t-1}$ before the candidate layer. It does not scale the final hidden state. In the example r × h = 0.3655, not the final 0.7936.",
        },
      ],
    },
    {
      label: "The blend",
      points: [
        "The new state is a weighted average of the old state and the candidate.",
        "The update is additive in form.",
        "When $z_t$ is small the old state, and its gradient, pass through nearly unchanged.",
        "That is how the GRU eases vanishing gradients.",
      ],
      formula: T`\hid{h_t}=(1-\gatehi{z_t})*h_{t-1}+\gatehi{z_t}*\tilde h_t`,
      inWords: "take a fraction 1 minus z of the old state and a fraction z of the new candidate; the two fractions add to 1.",
      symbols: [
        { sym: "$h_t$", means: "hidden state (the memory) at step t" },
        { sym: "$1-z_t$", means: "the share of the old state the update gate keeps" },
        { sym: "$*$", means: "entry-by-entry multiplication" },
        { sym: "$h_{t-1}$", means: "hidden state from the previous step" },
        { sym: "$z_t$", means: "update gate at step t, how much to refresh the state" },
        { sym: "$\\tilde h_t$", means: "candidate state, the new content on offer" },
      ],
      figure: "Two bars, old and candidate, with marker zₜ between them; the output bar is the weighted mix.",
      pitfalls: [
        {
          tag: "Note",
          lead: "Textbooks swap the meaning of z.",
          text: "This page uses $h_t$ = (1 − $z_t$) * $h_{t-1}$ + $z_t$ * $\\tilde{h}_t$, where z says how much is new. Other texts swap the roles, so their Z is 1 − z: same model, different name. Read the blend line before you compute and say which form you used.",
        },
      ],
    },
    {
      label: "One step by hand",
      points: [
        "Take $x_t$ = 1, $h_{t-1}$ = 0.5 and weights ($w_h$, $w_x$) of z (0.5, 1), r (1, 0.5) and candidate (1, 1).",
        "Then z = σ(1.25) = 0.7773 and r = σ(1) = 0.7311.",
        "The reset state is r×h = 0.3655 and the candidate is tanh(1.3655) = 0.8777.",
        "The new state is $h_t$ = 0.7936.",
      ],
      figure: "The step drawn as a flow with a number on every box: 0.7773, 0.7311, 0.3655, 0.8777 and the output 0.7936.",
    },
    {
      label: "GRU against LSTM",
      points: [
        "A GRU layer has three weight blocks, an LSTM four.",
        "For $n_h$ = 64 and $n_x$ = 10, with one bias per block, a GRU has 14,400 numbers, an LSTM 19,200 and an RNN 4,800.",
        "The GRU has no output gate and no separate cell state.",
      ],
      formula: T`\#\text{params}_{\mathrm{GRU}}=3\left(n_h(n_h+n_x)+n_h\right)`,
      inWords: "three gates-and-candidate blocks, each with an nₕ by (nₕ + nₓ) matrix and an nₕ bias vector.",
      symbols: [
        { sym: "$\\#\\text{params}_{\\mathrm{GRU}}$", means: "learnable numbers in one GRU layer" },
        { sym: "$3$", means: "three weight blocks: two gates and the candidate" },
        { sym: "$n_h$", means: "number of hidden units" },
        { sym: "$n_x$", means: "size of each input vector" },
      ],
      figure: "Three bars to scale for RNN 4,800, GRU 14,400 and LSTM 19,200 with their block counts 1, 3 and 4.",
      pitfalls: [
        {
          tag: "Note",
          lead: "Biases and notation.",
          text: "Another common notation uses row vectors, separate W matrices and a bias in each gate. This page stacks [h, x] and leaves the biases out of the formulas. The parameter counts above add one bias per block.",
        },
        {
          lead: "A GRU has no cell state and no output gate.",
          text: "It outputs its hidden state directly. If a question asks for $C_t$ or $o_t$ of a GRU, the answer is that there is none.",
        },
        {
          lead: "Fewer parameters is not a guarantee of fewer errors.",
          text: "GRUs and LSTMs perform comparably on many tasks. Say that a GRU is cheaper, not that it is better.",
        },
      ],
    },
    {
      label: "Choosing a GRU or an LSTM",
      points: [
        "Choose a GRU when data or compute are limited: fewer parameters, faster.",
        "Choose an LSTM when the task needs long, finely controlled memory: the cell state and output gate give control.",
        "On many benchmarks the two score about the same, so try both on your data.",
        "Both use a gated additive path against vanishing gradients; a plain RNN does not.",
      ],
      figure: "A two-way signpost: limited data or time points to the GRU, long fine-grained memory points to the LSTM, and both point away from the plain RNN.",
      pitfalls: [
        {
          lead: "There is no universal winner.",
          text: "Give the trade-off, cheaper against more control, and say the choice is tested on the task. Do not claim one always wins.",
        },
      ],
    },
    {
      label: "Recurrent cells against the Transformer",
      points: [
        "An RNN, LSTM or GRU reads one token after another: {{cmp.n}} tokens need {{cmp.n}} sequential steps.",
        "The path from the first to the last token is {{cmp.path}} steps; a Transformer links any two positions in 1.",
        "A recurrent layer costs about $n\\,d^2$ per sequence and a Transformer attention layer about $n^2 d$.",
        "Neither family has a parameter count that depends on n.",
      ],
      figure: "Four rows of token boxes: three chains with arrows one after another, and one fully connected row.",
    },
    {
      label: "Remember",
      points: [
        "The GRU merges the cell and hidden state and has two gates, update and reset.",
        "$h_t$ = (1 − $z_t$) * $h_{t-1}$ + $z_t$ * $\\tilde{h}_t$: z near 1 takes the candidate.",
        "The reset gate scales $h_{t-1}$ inside the candidate only.",
        "Three blocks against the LSTM's four: fewer parameters, comparable accuracy.",
        "Recurrent models are sequential; the Transformer is parallel with a path of 1.",
      ],
      figure: "A five-line summary card.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u3-3-3.js.
  intuition: {
    text: T`The update gate $z_t$ is a dial between the old state and the new candidate. Here the old state is {{hPrev}} and the candidate is {{f.cand}}. Set $z_t$ to {{zStart}} and the new state is {{f.startH}}, halfway between them. Move $z_t$ toward 0 and the old state is copied. Move it toward 1 and the candidate takes over.`,
    figure: "Slider for the update gate z from 0 to 1. Three bars on one scale: the old state, the candidate and the new state, each with its number. Two chips on the red to green gate scale show how much of the old state is kept (1 - z) and how much of the candidate is let in (z), each printing its number, and a line spells out the blend. Below, a comparison table sets the RNN, LSTM, GRU and Transformer side by side on sequential steps, path length, cost, parameters, gradient over a long gap and what carries the past.",
  },
  workItOut: {
    kind: "calc",
    question: T`A scalar GRU step reads $x_t$ = {{x}} with $h_{t-1}$ = {{hPrev}}, and has no biases. A gate is $\sigma(w_h h_{t-1}+w_x x_t)$; the candidate is $\tanh(w_h r_t h_{t-1}+w_x x_t)$. Weights $(w_h, w_x)$: update $({{p.zh}}, {{p.zx}})$, reset $({{p.rh}}, {{p.rx}})$, candidate $({{p.ch}}, {{p.cx}})$. Compute the update gate $z_t$, the reset gate $r_t$, $\tilde h_t$ and $h_t$ to four decimals. Trap: the reset gate scales $h_{t-1}$ inside the candidate only, never the final state.`,
    steps: [
      {
        label: "Set up the step",
        calc: T`$x_t$ = {{x}}, $h_{t-1}$ = {{hPrev}}, no biases
update gate weights (hidden, input): ({{p.zh}}, {{p.zx}})
reset gate weights (hidden, input): ({{p.rh}}, {{p.rx}})
candidate weights (hidden, input): ({{p.ch}}, {{p.cx}})`,
        why: "Two inputs and three pairs of weights are all one GRU step needs.",
      },
      {
        label: "Update gate",
        formula: T`\gatehi{z_t}=\sigma\!\left(W_z\cdot[h_{t-1},x_t]\right)`,
        inWords: "weight the stacked old state and new input, add the products, then squash the sum to between 0 and 1.",
        calc: T`{{p.zh}}·{{hPrev}} + {{p.zx}}·{{x}} = {{f.zPre}}
$\gatehi{z_t}$ = $\sigma$({{f.zPre}}) = {{f.z}}`,
        why: "The update gate says how much new content may replace the old state.",
      },
      {
        label: "Reset gate",
        formula: T`\gatehi{r_t}=\sigma\!\left(W_r\cdot[h_{t-1},x_t]\right)`,
        inWords: "the same weighted sum with the reset weights, squashed to between 0 and 1.",
        calc: T`{{p.rh}}·{{hPrev}} + {{p.rx}}·{{x}} = {{f.rPre}}
$\gatehi{r_t}$ = $\sigma$({{f.rPre}}) = {{f.r}}`,
        why: "The reset gate says how much of the old state the candidate may read.",
      },
      {
        label: "Reset the old state",
        formula: T`\gatehi{r_t}*h_{t-1}`,
        inWords: "multiply the old state by the reset gate. A gate near 0 hides the past from the candidate.",
        calc: T`$\gatehi{r_t}$·$h_{t-1}$ = {{f.r}}·{{hPrev}} = {{f.rh}}`,
        why: "The old state is scaled before it reaches the candidate, not after.",
      },
      {
        label: "Build the candidate",
        formula: T`\tilde h_t=\tanh\!\left(W\cdot[\gatehi{r_t}*h_{t-1},\,x_t]\right)`,
        inWords: "weight the stack of the reset state and the new input, add the products, then squash the sum with tanh.",
        calc: T`{{p.ch}}·{{f.rh}} + {{p.cx}}·{{x}} = {{f.candPre}}
$\tilde h_t$ = tanh({{f.candPre}}) = {{f.cand}}`,
        why: "The candidate is a tanh layer on the reset state and the new input.",
      },
      {
        label: "Blend old and new",
        formula: T`\hid{h_t}=(1-\gatehi{z_t})*h_{t-1}+\gatehi{z_t}*\tilde h_t`,
        inWords: "keep the share 1 minus z of the old state and take the share z of the candidate.",
        calc: T`1 − $\gatehi{z_t}$ = {{f.keep}}
$h_t$ = {{f.keep}}·{{hPrev}} + {{f.z}}·{{f.cand}} = {{f.keepPart}} + {{f.writePart}} = {{f.h}}`,
        why: "The two fractions add to one, so the new state lies between the old state and the candidate.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start from the input {{x}} and the old state {{hPrev}}." },
      { caption: "Both gates read the input and the old state: the update gate is {{f.z}} and the reset gate is {{f.r}}." },
      { caption: "The reset gate shrinks the old state: {{f.r}} times {{hPrev}} is {{f.rh}}." },
      { caption: "The candidate reads that reset state and the input: tanh of {{f.candPre}} is {{f.cand}}." },
      { caption: "The update gate blends the two: {{f.keepPart}} of the old state plus {{f.writePart}} of the candidate is {{f.h}}." },
    ],
  },
  check: [
    {
      q: T`The update gate $z_t$ of a GRU is close to 0 at one step. What does the new state $h_t$ look like?`,
      options: [
        T`It is nearly the new candidate, with little of the old state.`,
        T`It is nearly a copy of the old state, with little new content.`,
        T`It drops to nearly zero, because the gate switches the state off.`,
        T`It is the plain average of the old state and the candidate.`,
      ],
      answer: 1,
      why: [
        T`Not correct: that is what a $z_t$ near 1 gives. With $z_t$ near 0 the candidate gets almost no weight.`,
        T`Correct: the old state keeps the weight $1 - z_t$, which is near 1, so $h_t$ is almost $h_{t-1}$.`,
        T`Not correct: the gate sets how much is blended in, it does not clear the state. A $z_t$ near 0 keeps the old state.`,
        T`Not correct: a plain average needs $z_t$ halfway between 0 and 1. Near 0 the old state gets nearly all the weight.`,
      ],
    },
    {
      q: T`The reset gate $r_t$ is close to 0 at one step. What does the candidate $\tilde h_t$ depend on?`,
      options: [
        T`Only the old state, since the reset gate passes it through.`,
        T`Almost nothing, since the candidate is pushed close to zero.`,
        T`The update gate, which takes over the reset gate's job entirely.`,
        T`The new input, because the old state shrinks to almost zero.`,
      ],
      answer: 3,
      why: [
        T`Not correct: a reset gate near 0 scales the old state down to almost nothing. It does not pass the old state through.`,
        T`Not correct: the candidate is tanh of a sum, and the new input still feeds that sum, so it is not forced to zero.`,
        T`Not correct: the update gate sets the final blend and does not build the candidate. The reset gate does its own job inside the candidate.`,
        T`Correct: the candidate reads $r_t \cdot h_{t-1}$ and $x_t$. With $r_t$ near 0 the first part vanishes, so the input drives the candidate.`,
      ],
    },
    {
      q: "What does a GRU leave out compared with an LSTM?",
      options: [
        T`The separate cell state and the output gate of the LSTM.`,
        T`The hidden state, since the cell state replaces it as output.`,
        T`The candidate layer, since the gates make it unnecessary.`,
        T`Every gate, since the blend alone decides what to keep.`,
      ],
      answer: 0,
      why: [
        T`Correct: the GRU merges cell and hidden state into one vector and has no output gate, so only the update and reset gates remain.`,
        T`Not correct: the hidden state stays and is what the GRU outputs. The cell state is the part that disappears.`,
        T`Not correct: the GRU still computes a candidate with a tanh layer, then blends it into the state.`,
        T`Not correct: the GRU has two gates, update and reset. It has fewer gates than the LSTM, not none.`,
      ],
    },
    {
      q: "A GRU layer and an LSTM layer have the same sizes: $n_x$ = {{nx}} inputs and $n_h$ = {{nh}} hidden units. The GRU has {{c.gru}} numbers and the LSTM {{c.lstm}}. Why the difference?",
      options: [
        "The GRU uses fewer hidden units than the LSTM does.",
        "The GRU has three weight blocks and the LSTM has four.",
        "The GRU shares one weight block between its gates.",
        "The GRU leaves out the bias vectors that the LSTM keeps.",
      ],
      answer: 1,
      why: [
        "Not correct: both layers have the same $n_h$ = {{nh}}, so the number of hidden units does not explain the gap.",
        "Correct: each block holds $n_h(n_h+n_x)+n_h$ = {{c.block}} numbers, so three blocks give {{c.gru}} and four blocks give {{c.lstm}}.",
        "Not correct: the update gate, the reset gate and the candidate each have their own weights, which is why there are three blocks.",
        "Not correct: both counts include one bias vector per block. The gap comes from the number of blocks, not from missing biases.",
      ],
    },
    {
      q: T`A GRU step has update gate {{input.z}}, old state {{input.oldState}} and candidate {{input.candidate}}. Using $h_t = (1 - z_t)\,h_{t-1} + z_t\,\tilde h_t$, what is the new state?`,
      compute: true,
      options: [
        "Swapped roles: z weights the old state",
        "Only the kept part of the old state",
        "Old state and candidate, blended",
        "The candidate added without its weight",
      ],
      answer: 2,
      why: [
        "Not correct: {{f.alt.swapped}} gives the old state the weight z and the candidate 1 − z. In this form z weights the candidate.",
        "Not correct: {{f.alt.keepPart}} is only the kept part of the old state, (1 − z) times the old state. The candidate part is missing.",
        "Correct: {{f.alt.keep}} × {{input.oldState}} + {{input.z}} × {{input.candidate}} = {{f.alt.keepPart}} + {{f.alt.writePart}} = {{f.alt.h}}.",
        "Not correct: {{f.alt.unweighted}} adds the candidate in full. It must be scaled by z first, so only {{f.alt.writePart}} of it comes in.",
      ],
    },
  ],
  exam: [
    {
      prompt:
        "Compare the GRU with the LSTM. A scalar GRU has weights (wₕ, wₓ) of update gate (0.5, 1), reset gate (1, 0.5) and candidate (1, 1), with no biases. For xₜ = 1 and hₜ₋₁ = 0.5 compute zₜ, rₜ, h̃ₜ and hₜ, using hₜ = (1 − zₜ) hₜ₋₁ + zₜ h̃ₜ. (10 marks)",
      parts: [
        {
          ask: "Compare the GRU with the LSTM in two or three sentences.",
          marks: 3,
          answer:
            "1 mark: the GRU merges the cell and hidden states into one vector. 1 mark: it has two gates, update and reset, where the LSTM has three gates and two states. 1 mark: it therefore has fewer parameters (three weight blocks against four) and trains faster, with comparable accuracy on many tasks.",
        },
        {
          ask: "Compute the update gate zₜ and the reset gate rₜ.",
          marks: 2,
          answer: "1 mark: zₜ = σ(0.5×0.5 + 1×1) = σ(1.25) = 0.7773. 1 mark: rₜ = σ(1×0.5 + 0.5×1) = σ(1) = 0.7311.",
          check: {
            label: "Update gate, then reset gate (2 numbers)",
            expectedKey: "zr",
            steps: [
              "Update gate: add {{p.zh}}·{{hPrev}} and {{p.zx}}·{{x}}, giving {{f.zPre}}, then apply the sigmoid.",
              "Reset gate: add {{p.rh}}·{{hPrev}} and {{p.rx}}·{{x}}, giving {{f.rPre}}, then apply the sigmoid.",
            ],
          },
        },
        {
          ask: "Compute the candidate h̃ₜ.",
          marks: 3,
          answer: "1 mark: the reset state is rₜ hₜ₋₁ = 0.7311 × 0.5 = 0.3655. 1 mark: the sum is 1×0.3655 + 1×1 = 1.3655. 1 mark: h̃ₜ = tanh(1.3655) = 0.8777.",
          check: {
            label: "Candidate state (1 number)",
            expectedKey: "cand",
            steps: ["Reset the old state first: {{f.r}}·{{hPrev}} = {{f.rh}}. Then apply tanh to {{p.ch}}·{{f.rh}} + {{p.cx}}·{{x}}."],
          },
        },
        {
          ask: "Compute hₜ.",
          marks: 2,
          answer: "1 mark: hₜ = (1 − 0.7773)×0.5 + 0.7773×0.8777. 1 mark: = 0.1114 + 0.6822 = 0.7936.",
          check: {
            label: "New hidden state (1 number)",
            expectedKey: "h",
            steps: ["Keep {{f.keep}} of the old state: {{f.keepPart}}. Let in {{f.z}} of the candidate: {{f.writePart}}. Add the two."],
          },
        },
      ],
    },
    {
      prompt:
        "Count the parameters of one recurrent layer with input size 10 and hidden size 64, with one bias vector per block, for an RNN, a GRU and an LSTM. Explain the difference. (10 marks)",
      parts: [
        {
          ask: "Count the RNN parameters.",
          marks: 2,
          answer: "1 mark: 64×64 + 64×10 + 64. 1 mark: = 4,096 + 640 + 64 = 4,800.",
          check: {
            label: "RNN parameters (1 number)",
            expectedKey: "rnnCount",
            steps: ["One block holds {{nh}}·{{nh}} recurrent weights, {{nh}}·{{nx}} input weights and {{nh}} biases."],
          },
        },
        {
          ask: "Count the GRU parameters.",
          marks: 3,
          answer: "1 mark: a block is nₕ (nₕ + nₓ) + nₕ = 64×74 + 64 = 4,800. 1 mark: three blocks. 1 mark: 3 × 4,800 = 14,400.",
          check: {
            label: "GRU parameters (1 number)",
            expectedKey: "gruCount",
            steps: ["A GRU has three blocks of the same size as the RNN block, {{c.block}} numbers each."],
          },
        },
        {
          ask: "Count the LSTM parameters.",
          marks: 3,
          answer: "1 mark: four blocks of 4,800 each. 1 mark: 4 × 4,800 = 19,200. 1 mark: the extra block is the output gate's.",
          check: {
            label: "LSTM parameters (1 number)",
            expectedKey: "lstmCount",
            steps: ["An LSTM has four blocks of the same size, {{c.block}} numbers each."],
          },
        },
        {
          ask: "Explain the difference.",
          marks: 2,
          answer:
            "1 mark: each gate or candidate is one block of the same size. 1 mark: the RNN has one block, the GRU three (update, reset, candidate) and the LSTM four (forget, input, candidate, output); the extra gates cost parameters and give the cell control over memory.",
        },
      ],
    },
    {
      title: "A GRU step with a negative state",
      prompt:
        "State when you would choose a GRU instead of an LSTM. A scalar GRU has weights (wₕ, wₓ) of update gate (1, 0.5), reset gate (0.5, 1) and candidate (1, 0.5), with no biases. For xₜ = 2 and hₜ₋₁ = −0.5 compute zₜ, rₜ, h̃ₜ and hₜ, using hₜ = (1 − zₜ) hₜ₋₁ + zₜ h̃ₜ. (10 marks)",
      parts: [
        {
          ask: "State when you would choose a GRU instead of an LSTM, and when the LSTM.",
          marks: 3,
          answer:
            "1 mark: choose the GRU when data or compute are limited, because it has three blocks against four and runs faster. 1 mark: choose the LSTM when the task needs long, finely controlled memory, because its separate cell state and output gate give more control. 1 mark: accuracy is often comparable, so test both on the task.",
        },
        {
          ask: "Compute the update gate zₜ and the reset gate rₜ.",
          marks: 2,
          answer: "1 mark: zₜ = σ(1×(−0.5) + 0.5×2) = σ(0.5) = {{f.g2.z}}. 1 mark: rₜ = σ(0.5×(−0.5) + 1×2) = σ({{f.g2.rPre}}) = {{f.g2.r}}.",
          check: {
            label: "Update gate, then reset gate (2 numbers)",
            expectedKey: "zr2",
            steps: [
              "Update gate: add {{g2.p.zh}}·({{g2.hPrev}}) and {{g2.p.zx}}·{{g2.x}}, giving {{f.g2.zPre}}, then apply the sigmoid.",
              "Reset gate: add {{g2.p.rh}}·({{g2.hPrev}}) and {{g2.p.rx}}·{{g2.x}}, giving {{f.g2.rPre}}, then apply the sigmoid.",
            ],
          },
        },
        {
          ask: "Compute the candidate h̃ₜ.",
          marks: 3,
          answer: "1 mark: the reset state is rₜ hₜ₋₁ = {{f.g2.r}} × (−0.5) = {{f.g2.rh}}. 1 mark: the sum is 1×({{f.g2.rh}}) + 0.5×2 = {{f.g2.candPre}}. 1 mark: h̃ₜ = tanh({{f.g2.candPre}}) = {{f.g2.cand}}.",
          check: {
            label: "Candidate state (1 number)",
            expectedKey: "cand2",
            steps: ["Reset the old state first: {{f.g2.r}}·({{g2.hPrev}}) = {{f.g2.rh}}. Then apply tanh to {{g2.p.ch}}·({{f.g2.rh}}) + {{g2.p.cx}}·{{g2.x}}."],
          },
        },
        {
          ask: "Compute hₜ.",
          marks: 2,
          answer: "1 mark: hₜ = (1 − {{f.g2.z}})×(−0.5) + {{f.g2.z}}×{{f.g2.cand}}. 1 mark: = {{f.g2.keepPart}} + {{f.g2.writePart}} = {{f.g2.h}}.",
          check: {
            label: "New hidden state (1 number)",
            expectedKey: "h2",
            steps: ["Keep {{f.g2.keep}} of the old state: {{f.g2.keepPart}}. Let in {{f.g2.z}} of the candidate: {{f.g2.writePart}}. Add the two."],
          },
        },
      ],
    },
  ],
  data: {
    gru: { p: { zh: 0.5, zx: 1, rh: 1, rx: 0.5, ch: 1, cx: 1 }, x: 1, h: 0.5 },
    count: { nx: 10, nh: 64 },
    gru2: { p: { zh: 1, zx: 0.5, rh: 0.5, rx: 1, ch: 1, cx: 0.5 }, x: 2, h: -0.5 },
    compare: { n: 50, d: 64 },
    computed: {
      "gru2.step": "gruStep(scalarGru(data.gru2.p), [x], [h]) -> z, r, cand, h for the second exam problem",
      "compare.attn": "attentionParams(d) = 4 * d * d from js/core/lstm-variants.js",
      "gru.step": "gruStep(scalarGru(data.gru.p), [x], [h]) -> z, zg, r, rhPrev, cand, h",
      "gru.blendCheck": "(1 - zg) * h + zg * cand",
      "count.rnn": "rnnParams(nh, nx, 1)",
      "count.gru": "gruParams(nh, nx, 1)",
      "count.lstm": "lstmParams(nh, nx, 1)",
    },
  },
};
