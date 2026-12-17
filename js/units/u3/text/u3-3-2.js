// 3.3.2 The LSTM cell and its gates. Focus topic: theory, dataflow, step, five exam items, trainer, pitfalls.
// Numbers: js/core/lstm.js (lstmScalarRun, forgetGate, cellPath, lstmParams). Wording reused from js/modules/lstm/*.
const T = String.raw;

export const subject = {
  id: "u3-3-2",
  title: "The LSTM cell and its gates",
  images: [
    {
      src: "u3/lstm-cell-state.webp",
      alt: "LSTM cell with a thick horizontal line across the top for the cell state and faded gate layers underneath it.",
      caption: "The cell state runs straight through the cell like a conveyor belt, and the gates underneath decide what is removed from it or added to it.",
      source: "LSTM.pptx, slide 24",
    },
  ],
  theory: [
    {
      label: "The belt and the valves",
      points: [
        "An LSTM adds a second state, the cell state $C_t$.",
        "It runs along the top of the cell like a conveyor belt, so information flows with little change.",
        "Gates add or remove information.",
        "Each gate is a sigmoid layer plus a pointwise multiply: 0 lets nothing through and 1 lets everything through.",
      ],
      figure: "One cell with a belt across the top and three valves on it; each valve is coloured on a red (closed, 0) to green (open, 1) scale and turns as its gate value changes.",
    },
    {
      label: "Forget gate",
      points: [
        "The forget gate reads $h_{t-1}$ and $x_t$.",
        "It gives one number between 0 and 1 for each entry of the old cell state.",
        "Near 0 erases that entry and near 1 keeps it.",
        "When a new subject appears, it can forget the gender of the old one.",
      ],
      formula: T`\gatehi{f_t}=\sigma\!\left(W_f\cdot[h_{t-1},x_t]+b_f\right)`,
      inWords: "stack the old hidden state and the new input, apply one weight matrix and a bias, then squash to between 0 and 1 to say how much of each memory entry to keep.",
      symbols: [
        { sym: "$f_t$", means: "forget gate at step t, how much old memory to keep" },
        { sym: "$\\sigma$", means: "sigmoid, squeezes a number to between 0 and 1" },
        { sym: "$W_f$", means: "forget gate weight matrix" },
        { sym: "$[h_{t-1},x_t]$", means: "old hidden state and new input stacked into one vector" },
        { sym: "$b_f$", means: "forget gate bias" },
      ],
      figure: "The forget valve on the belt before the first multiply: the old Cₜ₋₁ bar shrinks by the factor fₜ and the lost part falls away in red.",
      pitfalls: [
        {
          tag: "Note",
          lead: "Another common notation.",
          text: "Some texts write $f_t$ = σ($W_f$ $x_t$ + $U_f$ $h_{t-1}$ + $b_f$), with a separate $U_f$ for the hidden block. Splitting the stacked matrix by columns gives the same gate.",
        },
        {
          lead: "Stated gate or computed gate, and the stack order.",
          text: "If a question states $f_t$, use it as given; if it gives $W_f$ and $b_f$, compute $f_t$ from them. Stack [$h_{t-1}$, $x_t$] with the hidden part first: swapping the order with the same weights gives f = 0.7311 instead of 0.7773.",
        },
      ],
    },
    {
      label: "Input gate and candidate",
      points: [
        "The input gate $i_t$, a sigmoid, says which values to update.",
        "A tanh layer proposes candidate values $\\tilde{C}_t$ between −1 and 1.",
        "The input gate controls whether a candidate is added, and how much.",
      ],
      formula: T`\begin{aligned}\gatehi{i_t}&=\sigma\!\left(W_i\cdot[h_{t-1},x_t]+b_i\right)\\\tilde{C}_t&=\tanh\!\left(W_C\cdot[h_{t-1},x_t]+b_C\right)\end{aligned}`,
      inWords: "the input gate says how much to write, between 0 and 1; the candidate is the new content on offer, between −1 and 1.",
      symbols: [
        { sym: "$i_t$", means: "input gate at step t, how much new content to write" },
        { sym: "$\\sigma$", means: "sigmoid, squeezes a number to between 0 and 1" },
        { sym: "$W_i$", means: "input gate weight matrix" },
        { sym: "$[h_{t-1},x_t]$", means: "old hidden state and new input stacked into one vector" },
        { sym: "$b_i$", means: "input gate bias" },
        { sym: "$\\tilde{C}_t$", means: "candidate memory, the new content on offer" },
        { sym: "$\\tanh$", means: "squeezes a number to between −1 and 1" },
        { sym: "$W_C$", means: "candidate weight matrix" },
        { sym: "$b_C$", means: "candidate bias" },
      ],
      figure: "A tanh branch drops a proposed bar C̃ₜ toward the belt; the input valve in the same path scales it by iₜ before it reaches the plus.",
      pitfalls: [
        {
          lead: "Gates use sigmoid, the candidate uses tanh.",
          text: "A gate must lie between 0 and 1. The candidate may be negative, as $\\tilde{C}$ = −0.6201 is in step 2 of the two-step example.",
        },
      ],
    },
    {
      label: "Cell update",
      points: [
        "Multiply the old cell state by $f_t$ to drop what was forgotten, then add the candidate scaled by $i_t$.",
        "The update is a sum of two terms.",
        "On the belt the old memory passes through no weight matrix and no tanh.",
      ],
      formula: T`\cell{C_t}=\gatehi{f_t}*\cell{C_{t-1}}+\gatehi{i_t}*\tilde{C}_t`,
      inWords: "keep a fraction f of the old memory and add a fraction i of the new candidate; * means entry-by-entry multiplication.",
      symbols: [
        { sym: "$C_t$", means: "cell state (long-term memory) at step t" },
        { sym: "$f_t$", means: "forget gate at step t, how much old memory to keep" },
        { sym: "$*$", means: "entry-by-entry multiplication" },
        { sym: "$C_{t-1}$", means: "cell state from the previous step" },
        { sym: "$i_t$", means: "input gate at step t, how much new content to write" },
        { sym: "$\\tilde{C}_t$", means: "candidate memory, the new content on offer" },
      ],
      figure: "On the belt, the kept part of Cₜ₋₁ and the written part of C̃ₜ meet at the plus and merge into the new Cₜ bar.",
      pitfalls: [
        {
          tag: "Note",
          lead: "Product notation.",
          text: "Texts write the elementwise product as * or ·. This page writes * for entry-by-entry products and juxtaposition for matrix products.",
        },
        {
          lead: "The star is an entry-by-entry product.",
          text: "In $C_t$ = $f_t$ * $C_{t-1}$ + $i_t$ * $\\tilde{C}_t$ the product is not a matrix product. Here $f_t$ * $C_{t-1}$ = 0.7773 and $i_t$ * $\\tilde{C}_t$ = 0.6617, which add to 1.4390.",
        },
      ],
    },
    {
      label: "Output gate and hidden state",
      points: [
        "The output gate $o_t$ decides what part of the cell state to show.",
        "Put $C_t$ through tanh, then multiply by $o_t$.",
        "The result $h_t$ is a filtered view of the memory.",
        "It goes to the next step and to the prediction.",
      ],
      formula: T`\begin{aligned}\gatehi{o_t}&=\sigma\!\left(W_o\,[h_{t-1},x_t]+b_o\right)\\\hid{h_t}&=\gatehi{o_t}*\tanh\!\left(\cell{C_t}\right)\end{aligned}`,
      inWords: "squash the memory to between −1 and 1, then let through only the fraction o that the output gate allows.",
      symbols: [
        { sym: "$o_t$", means: "output gate at step t, how much memory to reveal" },
        { sym: "$\\sigma$", means: "sigmoid, squeezes a number to between 0 and 1" },
        { sym: "$W_o$", means: "output gate weight matrix" },
        { sym: "$[h_{t-1},x_t]$", means: "old hidden state and new input stacked into one vector" },
        { sym: "$b_o$", means: "output gate bias" },
        { sym: "$h_t$", means: "hidden state (the memory) at step t" },
        { sym: "$*$", means: "entry-by-entry multiplication" },
        { sym: "$\\tanh$", means: "squeezes a number to between −1 and 1" },
        { sym: "$C_t$", means: "cell state (long-term memory) at step t" },
      ],
      figure: "A tap off the belt runs through tanh, then the output valve; hₜ leaves the cell to the right and upward.",
      pitfalls: [
        {
          lead: "Keep the tanh in the output.",
          text: "$h_t$ = $o_t$ * tanh($C_t$) = 0.6068, not $o_t$ * $C_t$ = 0.9773. The cell state can exceed 1, so it is squashed before it is shown.",
        },
      ],
    },
    {
      label: "Long and short-term",
      points: [
        "$C_t$ is the long-term memory and $h_t$ is the short-term state; this is the usual explanation of the name.",
        "The hidden state changes quickly from step to step.",
        "The cell state can carry a fact across many steps when the forget gate stays near 1.",
      ],
      figure: "Two lines across several unrolled cells: a slow-changing belt in gold labelled Cₜ and a fast-changing line in slate labelled hₜ.",
    },
    {
      label: "Why the additive path helps",
      points: [
        "Along the belt the only factor between $C_{t-1}$ and $C_t$ is $f_t$, so the gradient is a product of forget gates.",
        "A plain RNN multiplies by a weight and a tanh slope at every step.",
        "If the LSTM learns f near 1 the product stays near 1.",
        "With f = 0.9, ten steps leave 0.3487.",
      ],
      formula: T`\grad{\dfrac{\partial \cell{C_t}}{\partial \cell{C_k}}}\approx\prod_{j=k+1}^{t}\gatehi{f_j}
\text{against}
\grad{\dfrac{\partial \hid{h_t}}{\partial \hid{h_k}}}=\prod_{j=k+1}^{t}
\mathrm{diag}\!\left(1-h_j^{2}\right)W_{hh}`,
      inWords: "if every forget gate stays near 1 the product stays near 1; if every RNN factor is below 1 the product dies out.",
      symbols: [
        { sym: "$\\dfrac{\\partial C_t}{\\partial C_k}$", means: "how much the cell state at step t changes when the earlier one at step k changes" },
        { sym: "$\\approx$", means: "approximately equal" },
        { sym: "$\\prod$", means: "multiply the terms that follow" },
        { sym: "$j$", means: "step index running from k+1 to t" },
        { sym: "$f_j$", means: "forget gate at step j" },
        { sym: "$\\dfrac{\\partial h_t}{\\partial h_k}$", means: "how much the hidden state at step t changes when the earlier one at step k changes" },
        { sym: "$\\mathrm{diag}$", means: "diagonal matrix built from the listed values" },
        { sym: "$1-h_j^{2}$", means: "slope of tanh at the state of step j" },
        { sym: "$W_{hh}$", means: "recurrent weights, from the old hidden state to the new one" },
      ],
      figure: "Two backward paths from step 10 to step 0: the belt path stays thick with factors 0.9, the RNN path shrinks to a thread; each arrow carries its factor.",
      pitfalls: [
        {
          tag: "Note",
          lead: "Gradient note.",
          text: "The exact derivative is $\\partial C_t/\\partial C_{t-1}$ = diag($f_t$) plus terms that run through $h_{t-1}$, because the gates depend on $h_{t-1}$. The product-of-gates form follows only the direct path along the belt, which is why it is written with ≈.",
        },
        {
          lead: "Near 1 is learned, not guaranteed.",
          text: "The gradient along the belt is a product of forget gates, so it vanishes if the gates sit below 1. Round only at the end: rounding each factor to 4 decimals can move the last digit.",
        },
      ],
    },
    {
      label: "Shapes and parameters",
      points: [
        "$W_f$ is $n_h$ × ($n_h$ + $n_x$) and acts on the stacked [$h_{t-1}$, $x_t$], hidden part first.",
        "Four such blocks plus four biases make one layer.",
        "For $n_h$ = 64 and $n_x$ = 10 that is 19,200 numbers, four times the RNN's 4,800.",
        "PyTorch keeps two bias vectors per gate and reports 19,456 numbers.",
      ],
      formula: T`\#\text{params}=4\left(n_h(n_h+n_x)+n_h\right)`,
      inWords: "four gates, each with an nₕ by (nₕ + nₓ) weight matrix and an nₕ bias vector.",
      symbols: [
        { sym: "$\\#\\text{params}$", means: "total number of learnable numbers" },
        { sym: "$4$", means: "four weight blocks: three gates and the candidate" },
        { sym: "$n_h$", means: "number of hidden units" },
        { sym: "$n_x$", means: "size of each input vector" },
      ],
      figure: "Four matrix blocks labelled f, i, C, o stacked beside one RNN block four times smaller; the shape [nₕ, nₕ + nₓ] is written on each.",
    },
    {
      label: "Variants: peephole and coupled gate",
      points: [
        "Peephole: a gate also reads the cell state, $f_t = \\sigma(W_f[h_{t-1},x_t] + p_f * C_{t-1} + b_f)$.",
        "Coupled gate: the input gate is $1 - f_t$, so the cell writes as much as it forgets.",
        "With f = {{f.forget}} the coupled input gate is {{f.variants.coupledI}}, against {{f.input}} in the standard cell.",
        "Studies often find both variants about as accurate as the standard cell.",
      ],
      formula: T`\cell{C_t}=\gatehi{f_t}*\cell{C_{t-1}}+\left(1-\gatehi{f_t}\right)*\tilde{C}_t`,
      inWords: "keep a fraction f of the old memory and fill the rest, 1 minus f, with the new candidate.",
      symbols: [
        { sym: "$C_t$", means: "cell state (long-term memory) at step t" },
        { sym: "$f_t$", means: "forget gate at step t, how much old memory to keep" },
        { sym: "$*$", means: "entry-by-entry multiplication" },
        { sym: "$C_{t-1}$", means: "cell state from the previous step" },
        { sym: "$1-f_t$", means: "the share of memory the forget gate lets go" },
        { sym: "$\\tilde{C}_t$", means: "candidate memory, the new content on offer" },
      ],
      figure: "The standard cell beside a coupled one: the input valve is drawn as the mirror of the forget valve, and a peephole line runs from the belt to each gate.",
      pitfalls: [
        {
          lead: "The GRU is a different cell.",
          text: "A coupled LSTM still has a cell state and an output gate. The GRU merges the two states and has no output gate.",
        },
      ],
    },
    {
      label: "Stacked and bidirectional LSTM",
      points: [
        "Stacked: each layer reads the layer below and has its own weights.",
        "Bidirectional: one LSTM reads left to right, one right to left; the joined output is $2n_h$ wide.",
        "For $n_x$ = {{st.nx}}, $n_h$ = {{st.nh}}: one layer {{st.one}}, two stacked {{st.two}}, one bidirectional {{st.biOne}}, two bidirectional {{st.biTwo}}.",
        "It needs the whole sequence, so it suits tagging, not generation.",
      ],
      formula: T`\#\text{params}_{\text{layer }l}=d\cdot 4\left(n_h(n_h+n_{in})+n_h\right)`,
      inWords: "each layer is four blocks that read nᵢₙ inputs, the layer below's output; d is 1, or 2 for a bidirectional layer, whose output is then 2 nₕ wide.",
      symbols: [
        { sym: "$\\#\\text{params}_{\\text{layer }l}$", means: "learnable numbers in layer l" },
        { sym: "$d$", means: "directions in the layer, one for forward only, two for bidirectional" },
        { sym: "$n_h$", means: "number of hidden units" },
        { sym: "$n_{in}$", means: "size of the input to the layer" },
      ],
      figure: "A column of layer boxes, each labelled with its input size and parameter count; a second view shows a forward and a backward box per layer joined into one wider output.",
      pitfalls: [
        {
          lead: "The second layer does not read x.",
          text: "Layer 2 reads the output of layer 1, so its input size is $n_h$, or 2 $n_h$ below a bidirectional layer. Using $n_x$ there gives the wrong count.",
        },
      ],
    },
    {
      label: "Remember",
      points: [
        "Two states: $C_t$ is the long-term belt, $h_t$ the short-term output.",
        "Three sigmoid gates, forget, input and output, plus a tanh candidate.",
        "$C_t$ = $f_t$ * $C_{t-1}$ + $i_t$ * $\\tilde{C}_t$ and $h_t$ = $o_t$ * tanh($C_t$).",
        "The belt gradient is a product of forget gates; learned near 1, it survives.",
        "Four blocks of $n_h(n_h+n_x)+n_h$ numbers; peephole, coupled, stacked and bidirectional change the wiring.",
      ],
      figure: "A five-line summary card.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u3-3-2.js.
  intuition: {
    text: "The cell state is a belt that carries memory from step to step. Each gate is a valve between 0 (shut) and 1 (open), and its colour always comes with its number. With old memory {{cPrev}}, the forget gate of {{f.forget}} leaves {{f.keep}} on the belt, and the input gate of {{f.input}} writes {{f.write}} of the new candidate. Change an input and watch the valves move.",
    figure:
      "Three inputs: x, the old hidden state and the old cell state, each a slider plus a number box. Four valves for the forget, input and output gates and the candidate: each gate is a bar on the red-to-green scale with its number printed; the candidate bar runs from -1 to 1. Below, a small table follows the belt: old memory, kept part, written part, new memory, tanh of it, hidden state. A second panel sizes a stack: input size, hidden size, layers and a bidirectional switch, with each layer's input size and parameter count, the total and the output width.",
  },
  workItOut: {
    kind: "calc",
    question: T`A scalar LSTM step reads $x_t$ = {{x}}, $h_{t-1}$ = {{hPrev}} and $C_{t-1}$ = {{cPrev}}. Each gate is $\sigma(w_h h_{t-1}+w_x x_t+b)$; the candidate uses tanh. Weights $(w_h, w_x, b)$: forget $({{p.fh}}, {{p.fx}}, {{p.fb}})$, input $({{p.ih}}, {{p.ix}}, {{p.ib}})$, candidate $({{p.Ch}}, {{p.Cx}}, {{p.Cb}})$, output $({{p.oh}}, {{p.ox}}, {{p.ob}})$. Compute the three gates, the candidate, $C_t$ and $h_t$ to four decimals. Trap: squash $C_t$ with tanh before the output gate. For $h_t$ give the hand value from rounded factors and the exact one.`,
    steps: [
      {
        label: "Stack the inputs",
        calc: T`$[h_{t-1}, x_t]$ = [{{hPrev}}, {{x}}]   $C_{t-1}$ = {{cPrev}}`,
        why: "The hidden part goes first, and all four layers read the same stacked pair.",
      },
      {
        label: "Add up each layer's weighted inputs",
        formula: T`W_f\cdot[h_{t-1},x_t]+b_f`,
        inWords: "multiply each weight by its entry of the stack, then add the bias; for the scalar case the weight row is $(w_h, w_x)$.",
        calc: T`$f_t$: {{p.fh}}·{{hPrev}} + {{p.fx}}·{{x}} + {{p.fb}} = {{pre.f}}
$i_t$: {{p.ih}}·{{hPrev}} + {{p.ix}}·{{x}} + {{p.ib}} = {{pre.i}}
$\tilde{C}_t$: {{p.Ch}}·{{hPrev}} + {{p.Cx}}·{{x}} + {{p.Cb}} = {{pre.C}}
$o_t$: {{p.oh}}·{{hPrev}} + {{p.ox}}·{{x}} + {{p.ob}} = {{pre.o}}`,
        why: "Each layer has its own hidden weight, input weight and bias.",
      },
      {
        label: "Squash each sum",
        formula: T`\gatehi{f_t}=\sigma\!\left(W_f\cdot[h_{t-1},x_t]+b_f\right),\qquad \tilde{C}_t=\tanh\!\left(W_C\cdot[h_{t-1},x_t]+b_C\right)`,
        inWords: "a gate squashes its sum with the sigmoid, to between 0 and 1; the candidate squashes its sum with tanh, to between −1 and 1.",
        calc: T`$f_t$ = $\sigma$({{pre.f}}) = {{f.forget}}
$i_t$ = $\sigma$({{pre.i}}) = {{f.input}}
$\tilde{C}_t$ = tanh({{pre.C}}) = {{f.cand}}
$o_t$ = $\sigma$({{pre.o}}) = {{f.output}}`,
        why: "A gate that could go negative or above one would flip or inflate memory instead of scaling it; the candidate needs both signs to write either way.",
      },
      {
        label: "Update the cell state",
        formula: T`\cell{C_t}=\gatehi{f_t}*\cell{C_{t-1}}+\gatehi{i_t}*\tilde{C}_t`,
        inWords: "keep the share f of the old memory, then add the share i of the candidate. * is entry-by-entry multiplication.",
        calc: T`kept: $f_t$ × $C_{t-1}$ = {{f.forget}} × {{cPrev}} = {{f.keep}}
written: $i_t$ × $\tilde{C}_t$ = {{f.input}} × {{f.cand}} = {{f.write}}
$C_t$ = {{f.keep}} + {{f.write}} = {{f.cell}}`,
        why: "The belt adds the kept memory and the written content, with no weight matrix in between.",
      },
      {
        label: "Show the hidden state",
        formula: T`\hid{h_t}=\gatehi{o_t}*\tanh\!\left(\cell{C_t}\right)`,
        inWords: "squash the cell state with tanh, then let through the share o that the output gate allows.",
        calc: T`tanh({{f.cell}}) = {{f.tanhCell}}
$h_t$ = $o_t$ × tanh($C_t$)
by hand: {{f.output}} × {{f.tanhCell}} = {{f.hRounded}}
exact: {{f.hidden}}`,
        why: "Multiplying the printed factors can move the last digit. Without the tanh the result would be {{f.oTimesC}}, which is wrong because the cell state can exceed one.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Stack the old hidden state {{hPrev}} and the new input {{x}} into one vector, hidden part first." },
      { caption: "The forget gate reads the stack and gives {{f.forget}}; it scales the old cell state {{cPrev}} on the belt to {{f.keep}}." },
      { caption: "The input gate gives {{f.input}} and the candidate {{f.cand}}; their product {{f.write}} is what gets written." },
      { caption: "The belt adds the kept {{f.keep}} and the written {{f.write}}: the new cell state is {{f.cell}}." },
      { caption: "The output gate reads the same stack and gives {{f.output}}." },
      { caption: "Tanh squashes {{f.cell}} to {{f.tanhCell}}, and the output gate lets {{f.output}} of it through: the hidden state is {{f.hidden}}." },
      { caption: "The cell state {{f.cell}} and the hidden state {{f.hidden}} are copied to the next time step, which uses the same weights." },
    ],
  },
  check: [
    {
      q: T`An LSTM step has forget gate {{hq.f}}, input gate {{hq.i}}, candidate {{hq.cand}}, output gate {{hq.o}} and old cell state {{hq.cPrev}}. What is the hidden state $h_t$?`,
      options: [
        "{{f.hq.oTimesC}}, the output gate times the new cell state, no tanh",
        "{{f.hq.hidden}}, the output gate times tanh of the new cell state",
        "{{f.hq.tanhCell}}, tanh of the new cell state, with no output gate",
        "{{f.hq.cell}}, the new cell state itself, passed on unchanged",
      ],
      answer: 1,
      why: [
        "Not correct: this multiplies the output gate by the cell state {{f.hq.cell}} directly. The cell state can exceed one, so it must go through tanh first.",
        "Correct: the new cell state is {{hq.f}} × {{hq.cPrev}} + {{hq.i}} × {{hq.cand}} = {{f.hq.cell}}, and the hidden state is {{hq.o}} × tanh({{f.hq.cell}}) = {{f.hq.hidden}}.",
        "Not correct: tanh({{f.hq.cell}}) = {{f.hq.tanhCell}} is only the squashed memory. The output gate has not yet decided how much of it to show.",
        "Not correct: {{f.hq.cell}} is the new cell state, the long-term memory. The hidden state is a gated, squashed view of it.",
      ],
    },
    {
      q: "What breaks in an LSTM if the forget gate is stuck at 0 on every step?",
      options: [
        "The cell state grows without bound, because nothing is ever removed from the belt",
        "The input gate stops working, so no new content can ever be written to the cell",
        "Nothing from earlier steps survives on the belt: each new cell state starts from scratch",
        "Nothing, because the weights store the long-term memory instead of the gates",
      ],
      answer: 2,
      why: [
        "Not correct: a gate stuck at 0 removes everything. Growth with nothing removed is the opposite failure, a forget gate stuck near 1.",
        T`Not correct: the input gate is separate. With the forget gate at 0 the new term $i_t * \tilde{C}_t$ is still written; only the old memory is erased.`,
        T`Correct: the old cell state is multiplied by 0, so $\partial C_t / \partial C_{t-1}$ = 0 along the belt and nothing crosses on the cell-state path. The gates still read $h_{t-1}$, so the hidden state carries information on.`,
        "Not correct: the weights stay fixed between steps and cannot hold what this sequence just said. That is the job of the cell state, which the gate has cleared.",
      ],
    },
    {
      q: T`How many parameters does an LSTM layer with $n_x$ = {{small.nx}} and $n_h$ = {{small.nh}} have, with one bias per gate?`,
      options: [
        "{{small.oneBlock}}, the weights and bias of a single gate only",
        "{{small.lstm}}, four gates, each with weights and a bias",
        "{{small.noBias}}, four weight blocks but no bias vectors",
        "{{small.gru}}, three gates with weights and bias, as in a GRU",
      ],
      answer: 1,
      why: [
        "Not correct: {{small.nh}} × ({{small.nh}} + {{small.nx}}) + {{small.nh}} = {{small.oneBlock}} counts one gate. An LSTM layer has four.",
        T`Correct: each gate has $n_h(n_h + n_x) + n_h$ = {{small.oneBlock}} numbers, and four gates give {{small.lstm}}.`,
        "Not correct: {{small.noBias}} leaves out the bias vectors, but the question counts one bias per gate.",
        "Not correct: {{small.gru}} is three gates, the count for a GRU. An LSTM has four: forget, input, candidate and output.",
      ],
    },
    {
      q: "Which statement about the activation functions in an LSTM is correct?",
      options: [
        "Gates use sigmoid, the candidate uses tanh, and tanh also squashes the cell state before it is shown",
        "All three gates and the candidate use tanh, so every value inside the cell lies between minus one and one",
        "The gates use tanh and the candidate uses sigmoid, so the candidate always stays between zero and one",
        "The cell state is squashed by sigmoid before it becomes the hidden state, to keep it below one",
      ],
      answer: 0,
      why: [
        T`Correct: a gate must lie between 0 and 1, so it uses sigmoid. The candidate may be negative, so it uses tanh, and tanh($C_t$) keeps $h_t$ between −1 and 1.`,
        "Not correct: a tanh gate could be negative, and a negative gate would flip the sign of the memory instead of keeping a fraction of it.",
        "Not correct: it is the other way round. A sigmoid candidate could never be negative, so the cell could only add content and never subtract it.",
        "Not correct: sigmoid would squash the cell state to between 0 and 1 and lose its sign. Tanh keeps the sign and bounds the shown value between −1 and 1.",
      ],
    },
    {
      q: T`A scalar LSTM forget gate has weight {{input.weightH}} on $h_{t-1}$, weight {{input.weightX}} on $x_t$ and bias {{input.bias}}. With $h_{t-1}$ = {{input.hPrev}} and $x_t$ = {{input.x}}, what is the forget gate $f_t$?`,
      compute: true,
      options: [
        "The sum before the sigmoid",
        "Sigmoid with the input first and the hidden state second",
        "Sigmoid with the bias left out",
        "Sigmoid of the full sum, hidden part first",
      ],
      answer: 3,
      why: [
        "Not correct: this is the sum {{f.alt.pre}} before the sigmoid. A gate must lie between 0 and 1, so the sigmoid is needed.",
        "Not correct: this stacks [x, h] instead of [h, x], so each weight meets the wrong input and the gate comes out as {{f.alt.swapped}}.",
        "Not correct: {{f.alt.noBias}} leaves out the bias {{input.bias}}, which still shifts the sum before the sigmoid.",
        "Correct: {{input.weightH}} × {{input.hPrev}} + {{input.weightX}} × ({{input.x}}) + {{input.bias}} = {{f.alt.pre}}, and the sigmoid of that is {{f.alt.forget}}.",
      ],
    },
  ],
  exam: [
    {
      prompt:
        "Describe the various gates in a Long Short-Term Memory (LSTM) network along with their corresponding mathematical formulations. Additionally, explain how an LSTM is able to capture and maintain long-term dependencies in sequential data. (10 marks)",
      parts: [
        {
          ask: "Name the two states and the three gates and say what each does.",
          marks: 4,
          answer:
            "1 mark: the cell state Cₜ is the long-term memory, a conveyor belt that carries information with little change; the hidden state hₜ is the short-term output. 1 mark: each gate is a sigmoid layer, with values between 0 and 1, followed by a pointwise multiply. 1 mark: the forget gate fₜ decides how much of the old cell state to keep; the input gate iₜ, with the tanh candidate C̃ₜ, decides what new content to write. 1 mark: the output gate oₜ decides how much of the cell state to show as hₜ.",
        },
        {
          ask: "Write the formulas for the gates, the candidate, the cell state and the hidden state.",
          marks: 3,
          answer:
            "1 mark: fₜ = σ($W_f$·[hₜ₋₁, xₜ] + $b_f$); iₜ = σ(Wᵢ·[hₜ₋₁, xₜ] + bᵢ); C̃ₜ = tanh($W_C$·[hₜ₋₁, xₜ] + $b_C$). 1 mark: Cₜ = fₜ * Cₜ₋₁ + iₜ * C̃ₜ. 1 mark: oₜ = σ(Wₒ·[hₜ₋₁, xₜ] + bₒ); hₜ = oₜ * tanh(Cₜ). Here [hₜ₋₁, xₜ] is the stacked vector, W are weight matrices, b biases and * the elementwise product.",
        },
        {
          ask: "Explain how the LSTM captures and maintains long-term dependencies.",
          marks: 3,
          answer:
            "1 mark: the cell update is additive: the old memory is multiplied only by fₜ and a new term is added, with no weight matrix or tanh on the belt. So ∂Cₜ/∂Cₜ₋₁ = fₜ along the belt, and the gradient across a gap is a product of forget gates. 1 mark: when the network learns fₜ near 1, memory and gradient travel many steps almost unchanged. A plain RNN multiplies by W·tanh′ at every step, which is usually below 1, so its gradient vanishes. 1 mark: the input and output gates choose what to write and read, so useful facts stay and noise is ignored. For example ten steps of 0.9 leave 0.3487, ten steps of 0.5 leave 0.0010.",
        },
      ],
    },
    {
      prompt:
        "Explain the roles of the input gate and the candidate state. A scalar LSTM (hidden size 1) reads xₜ = 1 with hₜ₋₁ = 0.5 and Cₜ₋₁ = 1. Each gate is σ(wₕ hₜ₋₁ + wₓ xₜ + b); the candidate uses tanh. Weights (wₕ, wₓ, b): forget (0.5, 1, 0), input (1, 0.5, 0), candidate (1, 1, 0), output (0.5, 0.5, 0). Compute fₜ, iₜ, C̃ₜ, oₜ, then Cₜ and hₜ. (10 marks)",
      parts: [
        {
          ask: "Explain the roles of the input gate and the candidate state.",
          marks: 2,
          answer:
            "1 mark: the candidate C̃ₜ is the proposed new content, squashed by tanh to between −1 and 1. 1 mark: the input gate iₜ, between 0 and 1, decides how much of that proposal is written into the cell state.",
        },
        {
          ask: "Compute the four values fₜ, iₜ, C̃ₜ and oₜ.",
          marks: 4,
          answer:
            "The stacked input is [h, x] = [0.5, 1]. 1 mark: forget, 0.5×0.5 + 1×1 = 1.25, so fₜ = σ(1.25) = 0.7773. 1 mark: input, 1×0.5 + 0.5×1 = 1.0, so iₜ = σ(1) = 0.7311. 1 mark: candidate, 1×0.5 + 1×1 = 1.5, so C̃ₜ = tanh(1.5) = 0.9051. 1 mark: output, 0.5×0.5 + 0.5×1 = 0.75, so oₜ = σ(0.75) = 0.6792.",
          check: {
            label: "Forget, input, candidate and output values (4 numbers)",
            expectedKey: "gates1",
            steps: [
              "Stack the inputs, hidden part first: [{{hPrev}}, {{x}}].",
              "Each gate is the sigmoid of (hidden weight × h + input weight × x + bias); the candidate uses tanh instead.",
              "The four sums are {{pre.f}}, {{pre.i}}, {{pre.C}} and {{pre.o}}.",
            ],
          },
        },
        {
          ask: "Compute Cₜ.",
          marks: 2,
          answer: "1 mark: Cₜ = fₜ Cₜ₋₁ + iₜ C̃ₜ = 0.7773×1 + 0.7311×0.9051. 1 mark: = 0.7773 + 0.6617 = 1.4390.",
          check: {
            label: "New cell state (1 number)",
            expectedKey: "cell",
            steps: ["Keep part: {{f.forget}} × {{cPrev}} = {{f.keep}}.", "Write part: {{f.input}} × {{f.cand}} = {{f.write}}."],
          },
        },
        {
          ask: "Compute hₜ.",
          marks: 2,
          answer: "1 mark: hₜ = oₜ tanh(Cₜ) = 0.6792 × tanh(1.4390) = 0.6792 × 0.8935. 1 mark: = 0.6068. Rounding the factors first gives 0.6069, which is within 0.001 of 0.6068.",
          check: {
            label: "Hidden state (1 number)",
            expectedKey: "hidden",
            steps: ["Squash the new cell state: tanh({{f.cell}}) = {{f.tanhCell}}.", "Let the output gate pass its share: {{f.output}} × {{f.tanhCell}}."],
          },
        },
      ],
    },
    {
      prompt:
        "Explain why the same weights are used at every time step of an LSTM. A scalar LSTM starts at h₀ = 0 and C₀ = 0 and reads x₁ = 1 then x₂ = 2. Weights (wₕ, wₓ, b): forget (1, 1, 0), input (0.5, 1, 0), candidate (1, 0.5, 0), output (1, 1, 0). Compute h₁, C₁, h₂ and C₂. (10 marks)",
      parts: [
        {
          ask: "Why are the same weights used at every time step?",
          marks: 2,
          answer:
            "1 mark: an LSTM layer is one cell applied along the sequence, so the same weights are reused at every step. 1 mark: sharing the weights lets it learn a rule that works at any position, keeps the parameter count independent of the sequence length, and lets it read sequences of any length.",
        },
        {
          ask: "Compute the gates, C₁ and h₁ at t = 1.",
          marks: 4,
          answer:
            "1 mark: [h₀, x₁] = [0, 1]. 1 mark: f₁ = σ(1) = 0.7311; i₁ = σ(0.5×0 + 1×1) = σ(1) = 0.7311; C̃₁ = tanh(1×0 + 0.5×1) = tanh(0.5) = 0.4621; o₁ = σ(1) = 0.7311. 1 mark: C₁ = 0.7311×0 + 0.7311×0.4621 = 0.3378. 1 mark: h₁ = 0.7311 × tanh(0.3378) = 0.7311 × 0.3255 = 0.2380.",
          check: {
            label: "Cell state and hidden state at step 1 (2 numbers)",
            expectedKey: "examTwoStep1",
            steps: ["Stack [h₀, x₁], compute the four values, then update C and h."],
          },
        },
        {
          ask: "Compute the gates, C₂ and h₂ at t = 2.",
          marks: 4,
          answer:
            "1 mark: [h₁, x₂] = [0.2380, 2]. 1 mark: f₂ = σ(0.2380 + 2) = σ(2.2380) = 0.9036; i₂ = σ(0.5×0.2380 + 2) = σ(2.1190) = 0.8927; C̃₂ = tanh(0.2380 + 0.5×2) = tanh(1.2380) = 0.8449; o₂ = σ(2.2380) = 0.9036. 1 mark: C₂ = 0.9036×0.3378 + 0.8927×0.8449 = 0.3053 + 0.7543 = 1.0595 (1.0596 if you add the rounded products). 1 mark: h₂ = 0.9036 × tanh(1.0595) = 0.9036 × 0.7855 = 0.7098.",
          check: {
            label: "Cell state and hidden state at step 2 (2 numbers)",
            expectedKey: "examTwoStep2",
            steps: ["Stack [h₁, x₂], compute the four values, then update C and h from step 1."],
          },
        },
      ],
    },
    {
      prompt:
        "Explain what the forget gate does to the cell state. Compute the forget gate fₜ and the gated cell state fₜ * Cₜ₋₁, given xₜ = [1.0, 0.5], hₜ₋₁ = [0.3, 0.7], Cₜ₋₁ = [0.9, 0.4, 0.2], $b_f$ = [0.0, 0.5, −0.3] and $W_f$ = [[0.2, −0.3, 0.4, 0.1], [−0.5, 0.6, −0.2, 0.8], [0.1, −0.4, 0.3, −0.6]], acting on [hₜ₋₁, xₜ]. (10 marks)",
      parts: [
        {
          ask: "Explain what the forget gate does to the cell state.",
          marks: 2,
          answer:
            "1 mark: it multiplies each entry of the old cell state by a number between 0 and 1; near 0 erases that entry and near 1 keeps it. 1 mark: it gives the network a learned way to drop memory that is no longer useful.",
        },
        {
          ask: "Form [hₜ₋₁, xₜ] and compute $W_f$ [hₜ₋₁, xₜ] + $b_f$.",
          marks: 3,
          answer:
            "[h, x] = [0.3, 0.7, 1.0, 0.5], hidden part first. 1 mark: row 1, 0.2×0.3 − 0.3×0.7 + 0.4×1.0 + 0.1×0.5 = 0.30, plus 0.0 gives 0.30. 1 mark: row 2, −0.15 + 0.42 − 0.2 + 0.4 = 0.47, plus 0.5 gives 0.97. 1 mark: row 3, 0.03 − 0.28 + 0.3 − 0.3 = −0.25, plus (−0.3) gives −0.55.",
        },
        {
          ask: "Apply the sigmoid to get fₜ.",
          marks: 2,
          answer: "1 mark: apply the sigmoid to each sum. 1 mark: fₜ = [σ(0.30), σ(0.97), σ(−0.55)] = [0.5744, 0.7251, 0.3659].",
          check: {
            label: "Forget gate values (3 numbers)",
            expectedKey: "demoF",
            steps: ["Row by row: $W_f$ [h, x] + $b_f$, then the sigmoid."],
          },
        },
        {
          ask: "Compute fₜ * Cₜ₋₁.",
          marks: 3,
          answer:
            "1 mark: the product is entry by entry. 1 mark: [0.5744×0.9, 0.7251×0.4, 0.3659×0.2] = [0.5170, 0.2900, 0.0732]. 1 mark: if a question states fₜ = [0.1, 0.8, 0.0] directly, the product is [0.09, 0.32, 0.0]. These sizes are a toy chosen for hand arithmetic: here hₜ₋₁ has 2 entries and Cₜ₋₁ has 3, whereas in a real LSTM both have the same length nₕ and $W_f$ is nₕ × (nₕ + nₓ).",
          check: { label: "Forget gate times old cell state (3 numbers)", expectedKey: "demoKeep", steps: ["Multiply entry by entry."] },
        },
      ],
    },
    {
      prompt:
        "Explain why the gradient along an LSTM's cell state survives longer than along a plain RNN's hidden state. Over four steps the forget gates are 0.9, 0.8, 0.9 and 0.7. For the RNN the weight is 1.2 and the tanh slopes are 0.6, 0.5, 0.8 and 0.4. Compute both products, then count the parameters of an LSTM layer with nₓ = 10 and nₕ = 64 (one bias per gate). (10 marks)",
      parts: [
        {
          ask: "Explain why the cell-state gradient survives longer.",
          marks: 3,
          answer:
            "1 mark: the cell update is additive, so the gradient along the belt is a product of forget gates, ∂Cₜ/∂Cₖ ≈ ∏ fⱼ. 1 mark: the network can learn to keep those gates near 1. 1 mark: the RNN gradient is a product of weight times tanh slope, Wₕₕ(1 − h²), which is usually below 1 and shrinks exponentially with the gap.",
        },
        {
          ask: "Compute the LSTM product ∂C₄/∂C₀ = f₁ f₂ f₃ f₄.",
          marks: 2,
          answer: "1 mark: multiply the four forget gates. 1 mark: 0.9 × 0.8 × 0.9 × 0.7 = 0.4536.",
          check: { label: "LSTM product (1 number)", expectedKey: "pathLstm", steps: ["Multiply the four forget gates."] },
        },
        {
          ask: "Compute the RNN product with factors w × slope.",
          marks: 3,
          answer: "1 mark: the factors are 1.2×0.6 = 0.72, 1.2×0.5 = 0.60, 1.2×0.8 = 0.96 and 1.2×0.4 = 0.48. 1 mark: their product is 0.72 × 0.60 × 0.96 × 0.48 = 0.1991. 1 mark: this is below the LSTM product 0.4536, so the RNN gradient is smaller.",
          check: { label: "RNN product (1 number)", expectedKey: "pathRnn", steps: ["Each factor is w × slope; multiply the four."] },
        },
        {
          ask: "Count the parameters of the LSTM layer.",
          marks: 2,
          answer: "1 mark: 4 × (nₕ (nₕ + nₓ) + nₕ) = 4 × (64 × 74 + 64). 1 mark: = 4 × 4,800 = 19,200. With two bias vectors per gate, as PyTorch counts, it is 19,456.",
          check: { label: "LSTM parameter count (1 number)", expectedKey: "paramsLstm", steps: ["4 × (nₕ (nₕ + nₓ) + nₕ)."] },
        },
      ],
    },
    {
      title: "Peephole and coupled gate",
      prompt:
        "Describe the peephole connection and the coupled forget-input gate of an LSTM variant. A scalar LSTM reads xₜ = 1 with hₜ₋₁ = 0.5 and Cₜ₋₁ = 1. Weights (wₕ, wₓ, b): forget (0.5, 1, 0), candidate (1, 1, 0), output (0.5, 0.5, 0). Compute the forget gate when it also has a peephole weight of 0.4 on Cₜ₋₁. Then, with the standard forget gate fₜ = 0.7773, candidate 0.9051 and output gate 0.6792, compute the coupled input gate, Cₜ and hₜ. (10 marks)",
      parts: [
        {
          ask: "Describe the peephole connection and the coupled forget-input gate.",
          marks: 3,
          answer:
            "1 mark: a peephole lets a gate read the cell state as well as [hₜ₋₁, xₜ], so fₜ = σ(W_f·[hₜ₋₁, xₜ] + p_f * Cₜ₋₁ + b_f). 1 mark: a coupled gate sets the input gate to iₜ = 1 − fₜ, so the cell writes exactly as much as it forgets. 1 mark: the coupled cell update is Cₜ = fₜ * Cₜ₋₁ + (1 − fₜ) * C̃ₜ, with one gate fewer to learn.",
        },
        {
          ask: "Compute the peephole forget gate.",
          marks: 2,
          answer: "1 mark: the sum is 0.5×0.5 + 1×1 + 0 + 0.4×1 = 1.65. 1 mark: fₜ = σ(1.65) = {{f.variants.peepF}}, a little above the standard 0.7773.",
          check: {
            label: "Peephole forget gate (1 number)",
            expectedKey: "peepF",
            steps: ["The usual sum is {{pre.f}}; add the peephole term {{variants.peep}} × {{cPrev}}, giving {{f.variants.peepPre}}.", "Apply the sigmoid to that sum."],
          },
        },
        {
          ask: "Compute the coupled input gate iₜ = 1 − fₜ.",
          marks: 2,
          answer: "1 mark: the coupled gate is one minus the forget gate. 1 mark: iₜ = 1 − 0.7773 = 0.2227.",
          check: { label: "Coupled input gate (1 number)", expectedKey: "coupledI", steps: ["Subtract the forget gate {{f.forget}} from 1."] },
        },
        {
          ask: "Compute the coupled cell state Cₜ.",
          marks: 2,
          answer: "1 mark: Cₜ = fₜ Cₜ₋₁ + iₜ C̃ₜ = 0.7773×1 + 0.2227×0.9051. 1 mark: = 0.7773 + {{f.variants.coupledWrite}} = {{f.variants.coupledC}}, below the standard 1.4390.",
          check: {
            label: "Coupled cell state (1 number)",
            expectedKey: "coupledC",
            steps: ["Keep part: {{f.forget}} × {{cPrev}} = {{f.keep}}.", "Write part: {{f.variants.coupledI}} × {{f.cand}} = {{f.variants.coupledWrite}}."],
          },
        },
        {
          ask: "Compute the coupled hidden state hₜ.",
          marks: 1,
          answer: "1 mark: hₜ = oₜ tanh(Cₜ) = 0.6792 × tanh({{f.variants.coupledC}}) = 0.6792 × {{f.variants.coupledTanh}} = {{f.variants.coupledH}}. Rounding the factors first can move the last digit; that is within 0.001.",
          check: { label: "Coupled hidden state (1 number)", expectedKey: "coupledH", steps: ["Squash the coupled cell state, then multiply by the output gate {{f.output}}."] },
        },
      ],
    },
    {
      title: "Stacked and bidirectional LSTM",
      prompt:
        "Explain what a stacked LSTM and a bidirectional LSTM are. For input size nₓ = 4 and hidden size nₕ = 3, with one bias vector per gate, count the parameters of one layer, of a second stacked layer that reads the first, and of one bidirectional layer with its output size, then of two bidirectional layers. (10 marks)",
      parts: [
        {
          ask: "Explain what a stacked LSTM and a bidirectional LSTM are.",
          marks: 3,
          answer:
            "1 mark: in a stacked LSTM the hidden states of one layer are the inputs of the next, and each layer has its own weights. 1 mark: a bidirectional LSTM runs one LSTM left to right and another right to left over the same input and joins their hidden states, so each position sees both sides and the output has 2 nₕ numbers. 1 mark: it needs the whole sequence, so it suits tagging but not left-to-right generation.",
        },
        {
          ask: "Count the parameters of the first layer.",
          marks: 2,
          answer: "1 mark: 4 × (nₕ (nₕ + nₓ) + nₕ) = 4 × (3 × 7 + 3). 1 mark: = 4 × 24 = {{st.one}}.",
          check: { label: "First-layer parameters (1 number)", expectedKey: "stackOne", steps: ["Four blocks of nₕ (nₕ + nₓ) + nₕ, with nₓ = {{st.nx}} and nₕ = {{st.nh}}."] },
        },
        {
          ask: "Count the parameters of a second stacked layer, which reads the {{st.nh}} outputs of the first.",
          marks: 2,
          answer: "1 mark: its input size is nₕ = 3, not nₓ: 4 × (3 × (3 + 3) + 3) = 4 × 21. 1 mark: = {{st.second}}, so two layers have {{st.one}} + {{st.second}} = {{st.two}}.",
          check: { label: "Second-layer parameters (1 number)", expectedKey: "stackSecond", steps: ["The input size of layer 2 is {{st.nh}}, the output of layer 1."] },
        },
        {
          ask: "Count the parameters of one bidirectional layer and give the size of its output.",
          marks: 2,
          answer: "1 mark: two LSTMs of {{st.one}} numbers each give 2 × {{st.one}} = {{st.biOne}}. 1 mark: the output joins two hidden states: 2 × 3 = {{st.biOut}} numbers.",
          check: { label: "Bidirectional layer: parameters, then output size (2 numbers)", expectedKey: "biOneOut", steps: ["Double the one-layer count; the output is 2 nₕ wide."] },
        },
        {
          ask: "Count the parameters of two bidirectional layers.",
          marks: 1,
          answer: "1 mark: layer 1 is {{st.biOne}}; layer 2 reads {{st.biOut}} inputs, 2 × 4 × (3 × (3 + 6) + 3) = {{st.biSecond}}; the total is {{st.biTwo}}.",
          check: { label: "Two bidirectional layers (1 number)", expectedKey: "biTwo", steps: ["Layer 2 of each direction reads the {{st.biOut}} joined outputs of layer 1."] },
        },
      ],
    },
  ],
  trainer: {
    question:
      "Describe the various gates in a Long Short-Term Memory (LSTM) network along with their corresponding mathematical formulations. Additionally, explain how an LSTM is able to capture and maintain long-term dependencies in sequential data.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "An LSTM is a recurrent network with two states: the cell state Cₜ, a conveyor belt that carries long-term memory, and the hidden state hₜ, the short-term output. Three gates, each a sigmoid layer with values between 0 and 1, control the belt: the forget gate, the input gate and the output gate. Marks: 1 for cell state against hidden state, 1 for three sigmoid gates between 0 and 1.",
        earn: "1 mark for the cell state against the hidden state. 1 mark for three sigmoid gates with values between 0 and 1.",
      },
      {
        name: "Formulas",
        marks: 3,
        answer:
          "With [hₜ₋₁, xₜ] the stacked input, W weight matrices, b biases, σ the sigmoid and * the elementwise product: fₜ = σ($W_f$·[hₜ₋₁, xₜ] + $b_f$); iₜ = σ(Wᵢ·[hₜ₋₁, xₜ] + bᵢ); C̃ₜ = tanh($W_C$·[hₜ₋₁, xₜ] + $b_C$); Cₜ = fₜ * Cₜ₋₁ + iₜ * C̃ₜ; oₜ = σ(Wₒ·[hₜ₋₁, xₜ] + bₒ); hₜ = oₜ * tanh(Cₜ). In words: the forget gate decides how much old memory to keep, the input gate how much of the candidate to write, the output gate how much to show. Marks: 1 for forget, input and candidate; 1 for the cell update; 1 for output gate and hₜ.",
        earn: "1 mark for the forget, input and candidate formulas. 1 mark for the cell update. 1 mark for the output gate and hₜ.",
      },
      {
        name: "Why it keeps long-term dependencies",
        marks: 3,
        answer:
          "The cell update is additive. The old memory is multiplied only by fₜ and a new term is added, with no weight matrix and no tanh on the belt. So ∂Cₜ/∂Cₜ₋₁ = fₜ along the belt. When the network learns fₜ near 1, both the memory and its gradient travel many steps almost unchanged. A plain RNN multiplies by W·tanh′ at every step, usually below 1, so its gradient vanishes. For example, ten steps of 0.9 leave 0.3487 while ten steps of 0.5 leave 0.0010. The input and output gates choose what to write and what to read. Marks: 1 additive update; 1 gradient fₜ near 1; 1 contrast with the RNN and the role of the gates.",
        earn: "1 mark for the additive update. 1 mark for the gradient fₜ near 1 along the belt. 1 mark for the contrast with the RNN and the role of the gates.",
      },
      {
        name: "Worked numeric",
        marks: 1,
        answer:
          "One step with xₜ = 1, hₜ₋₁ = 0.5 and Cₜ₋₁ = 1 and the weights of the second exam item: f = 0.7773, i = 0.7311, C̃ = 0.9051, o = 0.6792, so Cₜ = 1.4390 and hₜ = 0.6068. Mark: Cₜ and hₜ within ±0.001.",
        earn: "1 mark for Cₜ = 1.4390 and hₜ = 0.6068, each within 0.001.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer:
          "Gates turn the cell state into a protected, additive memory. That is why an LSTM can store a fact for many steps and use it later, where a plain RNN loses it. Mark: links the additive gated cell state to long-term dependencies.",
        earn: "1 mark for linking the additive gated cell state to long-term dependencies.",
      },
    ],
    mistakes: [
      "Writing σ(W[h, x]) without the biases b.",
      "Gating the wrong thing: the forget gate multiplies the old cell state, fₜ * Cₜ₋₁, not hₜ₋₁.",
      "Writing hₜ = oₜ * Cₜ. The cell state goes through tanh first.",
      "Using tanh for the three gates. Gates use sigmoid (0 to 1). Only the candidate and the squash of Cₜ use tanh.",
      "Saying it has memory with no mechanism. State the additive update and ∂Cₜ/∂Cₜ₋₁ = fₜ.",
      "Mixing up the two states: Cₜ is the long-term memory, hₜ the short-term output.",
      "Counting a second stacked layer with nₓ inputs. It reads the layer below: nₕ inputs, or 2 nₕ under a bidirectional layer.",
    ],
  },
  data: {
    step: { p: { fh: 0.5, fx: 1, fb: 0, ih: 1, ix: 0.5, ib: 0, Ch: 1, Cx: 1, Cb: 0, oh: 0.5, ox: 0.5, ob: 0 }, x: 1, h: 0.5, c: 1 },
    two: { p: { fh: 0.5, fx: 1, fb: 0, ih: 1, ix: 0.5, ib: 0, Ch: 1, Cx: 1, Cb: 0, oh: 0.5, ox: 0.5, ob: 0 }, xs: [1, -1], h0: 0, c0: 0 },
    stepWorking: [
      { label: "Stack the inputs", caption: "[$h_{t-1}$, $x_t$] = [0.5, 1], hidden part first." },
      {
        label: "Forget, input, candidate, output",
        caption: "f = σ(0.5×0.5 + 1×1) = σ(1.25) = 0.7773; i = σ(1×0.5 + 0.5×1) = σ(1) = 0.7311; C̃ = tanh(1×0.5 + 1×1) = tanh(1.5) = 0.9051; o = σ(0.5×0.5 + 0.5×1) = σ(0.75) = 0.6792.",
      },
      { label: "Cell update", caption: "f * $C_{t-1}$ = 0.7773 × 1 = 0.7773; i * C̃ = 0.7311 × 0.9051 = 0.6617; $C_t$ = 0.7773 + 0.6617 = 1.4390." },
      { label: "Hidden state", caption: "tanh(1.4390) = 0.8935; $h_t$ = 0.6792 × 0.8935 = 0.6068." },
    ],
    twoStepWorking: [
      { label: "t = 1 from h₀ = 0, C₀ = 0", caption: "f = 0.7311, i = 0.6225, C̃ = 0.7616, o = 0.6225; C₁ = 0 + 0.6225×0.7616 = 0.4741; h₁ = 0.6225 × tanh(0.4741) = 0.2748." },
      { label: "t = 2 with x₂ = −1", caption: "[h₁, x₂] = [0.2748, −1]; f = 0.2968, i = 0.4439, C̃ = −0.6201, o = 0.4103; C₂ = 0.2968×0.4741 + 0.4439×(−0.6201) = 0.1407 − 0.2753 = −0.1346; h₂ = 0.4103 × tanh(−0.1346) = −0.0549." },
      { label: "Same weights", caption: "Both steps used the same twelve numbers. A negative input closed the forget gate from 0.7311 to 0.2968 and the candidate turned negative." },
    ],
    slide27: {
      x: [1.0, 0.5],
      h: [0.3, 0.7],
      c: [0.9, 0.4, 0.2],
      Wf: [
        [0.2, -0.3, 0.4, 0.1],
        [-0.5, 0.6, -0.2, 0.8],
        [0.1, -0.4, 0.3, -0.6],
      ],
      bf: [0.0, 0.5, -0.3],
      statedF: [0.1, 0.8, 0.0],
    },
    examTwo: { p: { fh: 1, fx: 1, fb: 0, ih: 0.5, ix: 1, ib: 0, Ch: 1, Cx: 0.5, Cb: 0, oh: 1, ox: 1, ob: 0 }, xs: [1, 2], h0: 0, c0: 0 },
    path: { fs: [0.9, 0.8, 0.9, 0.7], ws: [1.2, 1.2, 1.2, 1.2], slopes: [0.6, 0.5, 0.8, 0.4], longF: 0.9, longSteps: 10, rnnF: 0.5 },
    count: { nx: 10, nh: 64 },
    variants: { peep: 0.4 },
    stack: { nx: 4, nh: 3, layers: 2 },
    swappedOrder: "sigmoid(fh*x + fx*h + fb) with the stack order reversed",
    dataflow: {
      reuse: "js/modules/lstm/flows.js (cell flow: lstmStep, toyLstmParams)",
      boxes: [
        { id: "hprev", label: "h_{t-1}", shape: "[n_h]" },
        { id: "x", label: "x_t", shape: "[n_x]" },
        { id: "concat", label: "[h, x]", shape: "[n_h+n_x]" },
        { id: "forget", label: "forget σ", shape: "[n_h]", colourScale: "gate" },
        { id: "input", label: "input σ", shape: "[n_h]", colourScale: "gate" },
        { id: "cand", label: "candidate tanh", shape: "[n_h]" },
        { id: "output", label: "output σ", shape: "[n_h]", colourScale: "gate" },
        { id: "keep", label: "f * C(t−1)", shape: "[n_h]" },
        { id: "write", label: "i * C̃", shape: "[n_h]" },
        { id: "plus", label: "C(t) = keep + write", shape: "[n_h]" },
        { id: "squash", label: "tanh(C_t)", shape: "[n_h]" },
        { id: "show", label: "h(t) = o * tanh(C(t))", shape: "[n_h]" },
      ],
      steps: [
        "Stack the previous hidden state and the new input into one vector, hidden part first.",
        "Four layers read the stacked vector: forget, input, candidate and output.",
        "The forget gate scales the old cell state: only the kept part continues along the belt.",
        "The input gate scales the candidate: only the written part reaches the belt.",
        "The belt adds the kept part and the written part. This is the new cell state $C_t$.",
        "Tanh squashes $C_t$ and the output gate lets through the shown part: that is $h_t$.",
        "$C_t$ and $h_t$ are copied to the next time step, which uses the same weights.",
      ],
    },
    computed: {
      "step.run": "lstmScalarRun(data.step.p, [data.step.x], data.step.h, data.step.c)[0] -> pre, f, i, cand, o, fc, ic, c, tanhC, h",
      "two.run": "lstmScalarRun(data.two.p, data.two.xs, data.two.h0, data.two.c0) -> t = 1 and 2: f, i, cand, o, c, h",
      "slide27.f": "forgetGate(Wf, bf, h, x) -> pre [0.30, 0.97, -0.55], f [0.5744, 0.7251, 0.3659]",
      "slide27.fc": "hadamard(f, c) = [0.5170, 0.2900, 0.0732]",
      "slide27.statedFc": "hadamard(statedF, c) = [0.09, 0.32, 0.0]",
      "examTwo.run": "lstmScalarRun(data.examTwo.p, xs, h0, c0) -> h1 0.2380, c1 0.3378, h2 0.7098, c2 1.0595",
      "path.lstm": "cellPath(fs, 0, fs.length)",
      "path.rnnFactors": "ws[j] * slopes[j]",
      "path.rnn": "cumProd(rnnFactors).at(-1)",
      "path.long": "cumProd(Array(longSteps).fill(longF)).at(-1) and the same with rnnF",
      "count.lstm": "lstmParams(nh, nx, 1) and lstmParams(nh, nx, 2)",
      "count.rnn": "rnnParams(nh, nx, 1)",
      "swapped.f": "sigmoid(fh*x + fx*h + fb) with h and x swapped, from the step weights",
      "variants.peepF": "peepholeGate(pre.f, peep, cPrev) from js/core/lstm-variants.js",
      "variants.coupled": "coupledCell({ f, cPrev, cand, o }) from the worked step: i = 1 - f, then c and h",
      "stack": "stackedLstmParams({ nx, nh, layers, bidirectional }) from js/core/lstm-variants.js",
    },
  },
};
