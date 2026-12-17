// 3.2.2 Backpropagation through time. Step = scalar RNN, loss 1/2 (h3 - y)^2, numbers from js/core rnnBptt.
const T = String.raw;

export const subject = {
  id: "u3-2-2",
  title: "Backpropagation through time",
  theory: [
    {
      label: "Train by unrolling",
      points: [
        "To train an RNN, unroll it over the sequence, run the forward pass and compute a loss.",
        "Then backpropagate through the unrolled copies; this is backpropagation through time.",
        "The forward graph is x₁ → h₁ → h₂ → h₃ → L.",
        "Gradients flow back along the same arrows.",
      ],
      figure: "A forward chain of three cells with a loss box at the end; a second row of arrows runs right to left carrying gradient values back to each cell.",
    },
    {
      label: "What a shared weight touches",
      points: [
        "The weight W reaches the loss through every hidden state: W → h₁ → h₂ → h₃ → L.",
        "Because the same W sits in every copy, its gradient is the sum of the effect at each time step.",
        "The framework stores the forward activations so the backward pass can reuse them.",
      ],
      figure: "The same weight W is coloured in all three copies; three arrows from it join into the loss, each labelled with its time step.",
    },
    {
      label: "The sum over time",
      points: [
        "With L = L(h₃), $\\partial L/\\partial W$ is a sum of three terms.",
        "The first is the effect at time 3.",
        "The second is the effect at time 2 through h₃.",
        "The third is the effect at time 1 through h₂ and h₃.",
      ],
      formula: T`\grad{\dfrac{\partial L}{\partial W}}=
\quad\dfrac{\partial L}{\partial h_3}\dfrac{\partial h_3}{\partial W}
\;+\;\dfrac{\partial L}{\partial h_3}\dfrac{\partial h_3}{\partial h_2}
\dfrac{\partial h_2}{\partial W}
\;+\;\dfrac{\partial L}{\partial h_3}\dfrac{\partial h_3}{\partial h_2}
\dfrac{\partial h_2}{\partial h_1}\dfrac{\partial h_1}{\partial W}`,
      inWords: "add up the effect of W at time 3, plus its effect at time 2, plus its effect at time 1; each older term has one more factor.",
      symbols: [
        { sym: "$\\dfrac{\\partial L}{\\partial W}$", means: "gradient: how the loss changes as W changes" },
        { sym: "$\\partial$", means: "partial derivative: how much one quantity changes when another is nudged" },
        { sym: "$L$", means: "loss, how wrong the model is" },
        { sym: "$W$", means: "shared recurrent weight" },
        { sym: "$h_1,h_2,h_3$", means: "hidden states at steps 1, 2 and 3" },
      ],
      figure: "Three coloured paths from W to L stack as three bars of increasing length; their sum is the total gradient.",
      pitfalls: [
        {
          lead: "The weight gradient is a sum over time.",
          text: "A shared weight collects one term per step. Using only the last step gives −0.5108 instead of −0.6485 in the example.",
        },
      ],
    },
    {
      label: "One step back",
      points: [
        "Going back one step costs two things: multiply by the tanh slope 1 − h², then by $W_{hh}$.",
        "The quantity $\\delta_t$ is the gradient at the pre-activation.",
        "The weight gradient collects $\\delta_t$ times the state it acted on.",
      ],
      formula: T`\delta_t=\dfrac{\partial L}{\partial h_t}\,(1-h_t^{2}),\qquad \dfrac{\partial L}{\partial h_{t-1}}=W_{hh}^{\top}\delta_t,\qquad \dfrac{\partial L}{\partial W_{hh}}=\sum_{t}\delta_t\,h_{t-1}^{\top}`,
      inWords: "scale the incoming gradient by the tanh slope, pass it back through the recurrent weight, and add delta times the previous state to the weight gradient.",
      symbols: [
        { sym: "$\\delta_t$", means: "error signal at step t, the gradient reaching the pre-activation" },
        { sym: "$L$", means: "loss, how wrong the model is" },
        { sym: "$h_t$", means: "hidden state at step t" },
        { sym: "$1-h_t^{2}$", means: "slope of tanh at the hidden value" },
        { sym: "$\\dfrac{\\partial L}{\\partial h_{t-1}}$", means: "gradient passed back to the previous state" },
        { sym: "$W_{hh}$", means: "recurrent weights, from the old hidden state to the new one" },
        { sym: "$^{\\mathsf{T}}$", means: "transpose (the ⊤ superscript): swap rows and columns" },
        { sym: "$\\dfrac{\\partial L}{\\partial W_{hh}}$", means: "gradient of the loss for the recurrent weights" },
        { sym: "$\\sum$", means: "add up the terms that follow" },
        { sym: "$h_{t-1}$", means: "hidden state from the previous step" },
      ],
      figure: "One cell run backwards: the gradient enters at hₜ, shrinks through the tanh slope box, then through Wₕₕ, and leaves at hₜ₋₁.",
      pitfalls: [
        {
          lead: "Do not drop the tanh slope.",
          text: "Each backward step multiplies by 1 − h² as well as $W_{hh}$. Leaving it out makes every backward step too large; the slopes here are 0.42, 0.5004 and 0.6758.",
        },
        {
          lead: "Run the forward pass first.",
          text: "The backward pass needs the stored h values to get the slopes. Compute and keep h₁, h₂, h₃ before starting the backward chain.",
        },
      ],
    },
    {
      label: "Backward numbers",
      points: [
        "Use the three-step RNN from the previous subject with target y = 0.5 and loss L = ½(h₃ − y)².",
        "Then h₃ = −0.5694 and L = 0.5718.",
        "The backward chain gives $\\partial L/\\partial h_3$ = −1.0694, δ₃ = −0.7227 and $\\partial L/\\partial h_2$ = −0.3613.",
        "It continues with δ₂ = −0.1808, $\\partial L/\\partial h_1$ = −0.0904 and δ₁ = −0.0380.",
      ],
      formula: T`L=\tfrac{1}{2}(h_3-y)^2`,
      inWords: "half the squared gap between the last state and its target.",
      symbols: [
        { sym: "$L$", means: "loss, how wrong the model is" },
        { sym: "$h_3$", means: "last hidden state, the prediction" },
        { sym: "$y$", means: "target the last state h₃ should match" },
      ],
      figure: "The three cells run backwards with the gradient numbers printed on each arrow, shrinking in size from −1.0694 to −0.0380.",
    },
    {
      label: "Gradient and update",
      points: [
        "The weight gradient adds $\\delta_k$ $h_{k-1}$ for each step: 0 at k = 1 because h₀ = 0, −0.1377 at k = 2 and −0.5108 at k = 3.",
        "The sum is $\\partial L/\\partial W_{hh}$ = −0.6485.",
        "With η = 0.1, $W_{hh}$ becomes 0.5 − 0.1×(−0.6485) = 0.5649.",
      ],
      formula: T`W\leftarrow W-\eta\,\dfrac{\partial L}{\partial W}`,
      inWords: "move each weight a small step against its gradient so the loss goes down.",
      symbols: [
        { sym: "$W$", means: "weight matrix being trained" },
        { sym: "$\\leftarrow$", means: "replace the left side with the right side" },
        { sym: "$\\eta$", means: "learning rate, the size of each update step" },
        { sym: "$\\dfrac{\\partial L}{\\partial W}$", means: "gradient: how the loss changes as W changes" },
      ],
      figure: "Three bars 0, −0.1377 and −0.5108 stack into one bar of −0.6485; a weight marker moves from 0.5 to 0.5649 and the loss readout drops.",
      pitfalls: [
        {
          lead: "Subtract the gradient.",
          text: "The update is W ← W − η $\\partial L/\\partial W$. A negative gradient therefore raises the weight, as −0.6485 does here.",
        },
      ],
    },
    {
      label: "Gradients of the other parameters",
      points: [
        "Every parameter collects one term per step: δₜ times the thing it multiplied.",
        "$w_{hh}$ multiplied $h_{t-1}$, $w_{xh}$ multiplied $x_t$, and the bias multiplied 1.",
        "With δ = [−0.0380, −0.1808, −0.7227] and x = [1, 0.5, −1], $\\partial L/\\partial w_{xh}$ = 0.5943.",
        "The bias gradient is the sum of the δ values: −0.9415.",
      ],
      formula: T`\grad{\dfrac{\partial L}{\partial w_{hh}}}=\sum_t\delta_t\,h_{t-1},\qquad \dfrac{\partial L}{\partial w_{xh}}=\sum_t\delta_t\,x_t,\qquad \dfrac{\partial L}{\partial b}=\sum_t\delta_t`,
      inWords: "each parameter adds up, over all steps, the error at that step times what the parameter multiplied: the old state, the input, or just one for the bias.",
      symbols: [
        { sym: "$w_{hh}$", means: "recurrent weight, from the old hidden state to the new one" },
        { sym: "$\\dfrac{\\partial L}{\\partial w_{hh}}$", means: "gradient of the loss for the recurrent weight" },
        { sym: "$\\sum$", means: "add up the terms that follow" },
        { sym: "$t$", means: "time step, the position in the sequence" },
        { sym: "$\\delta_t$", means: "error signal at step t, the gradient reaching the pre-activation" },
        { sym: "$h_{t-1}$", means: "hidden state from the previous step" },
        { sym: "$w_{xh}$", means: "input weight, from the input to the hidden state" },
        { sym: "$x_t$", means: "input at step t" },
        { sym: "$b$", means: "bias" },
        { sym: "$\\dfrac{\\partial L}{\\partial b}$", means: "gradient of the loss for the bias" },
      ],
      figure: "Three rows of three small bars, one row per parameter, one bar per step, each bar delta times its factor; each row adds up to its total at the right.",
      pitfalls: [
        {
          lead: "Pair each δ with the right factor.",
          text: "The input weight uses $x_t$, not $h_{t-1}$. Using the old state for both would repeat the recurrent gradient, −0.6485, for the input weight.",
        },
      ],
    },
    {
      label: "A loss at every step",
      points: [
        "A language model has a target at every step, so every step adds a loss: L = L₁ + L₂ + L₃.",
        "The gradient at $h_t$ is its own error plus what returns from step t + 1.",
        "With every target 0.5, the step losses 0.0342, 0.0214 and 0.5718 give L = 0.6274.",
        "Then $\\partial L/\\partial w_{hh}$ is −0.5697, not −0.6485.",
      ],
      formula: T`L=\sum_t\tfrac{1}{2}(h_t-y_t)^2,\qquad \dfrac{\partial L}{\partial h_t}=(h_t-y_t)+w_{hh}\,\delta_{t+1}`,
      inWords: "add up the squared error of every step, and let each state hear its own error plus the error sent back from the step after it.",
      symbols: [
        { sym: "$L$", means: "loss, how wrong the model is" },
        { sym: "$\\sum$", means: "add up the terms that follow" },
        { sym: "$t$", means: "time step, the position in the sequence" },
        { sym: "$h_t$", means: "hidden state, the prediction at step t" },
        { sym: "$y_t$", means: "target value at step t" },
        { sym: "$\\dfrac{\\partial L}{\\partial h_t}$", means: "gradient of the loss for the state at step t" },
        { sym: "$w_{hh}$", means: "recurrent weight" },
        { sym: "$\\delta_{t+1}$", means: "error signal from the next step" },
      ],
      figure: "The unrolled chain with an error arrow entering every hidden state from above and a gradient arrow passing right to left; each state's total is printed beside it.",
      pitfalls: [
        {
          lead: "Early states hear later losses too.",
          text: "Step 2 gets its own error 0.2068 plus −0.3613 sent back from step 3: −0.1545, not 0.2068.",
        },
        {
          lead: "Say whether the loss is a sum or a mean.",
          text: "A mean over the steps divides every gradient by the number of steps.",
        },
      ],
    },
    {
      label: "Truncated BPTT",
      points: [
        "Full BPTT stores every activation and is costly on long sequences.",
        "Truncated BPTT breaks the sequence into short segments and backpropagates within each.",
        "12 steps become 3 segments of 4, with more frequent updates.",
        "It is used when a sequence is too long to backpropagate through in full.",
      ],
      figure: "A 12-cell chain shown first with one long backward arrow, then cut into three blocks of four with short backward arrows inside each block.",
      pitfalls: [
        {
          lead: "Truncating cuts the gradient, not the state.",
          text: "In truncated BPTT the hidden state still carries forward between segments. Only the backward flow of gradient stops at a segment boundary.",
        },
      ],
    },
    {
      label: "Why long gaps hurt",
      points: [
        "Each step back multiplies by one factor $w_{hh}$(1 − h²).",
        "In the example the three factors are 0.21, 0.2502 and 0.3379, and they multiply to 0.0178.",
        "The gradient falls from −1.0694 at h₃ to −0.0190 at h₀.",
        "This sets up the vanishing gradient problem.",
      ],
      figure: "The backward arrows get visibly thinner step by step, labelled with the three factors and the running product.",
    },
    {
      label: "Remember",
      points: [
        "Unroll, run forward keeping every h, then run backward.",
        "One step back: multiply by the tanh slope 1 − h², then by $w_{hh}$.",
        "A shared weight's gradient is the sum of one term per step.",
        "Pair δₜ with hₜ₋₁ for $w_{hh}$, xₜ for $w_{xh}$, 1 for b.",
        "Gradients that shrink each step back mean vanishing gradients.",
      ],
    },
  ],
  // New site fields (the old site ignores them). {{placeholders}} fill from app/src/subjects/u3-2-2.js.
  intuition: {
    text: T`One weight sits in every copy of the cell, so each step adds its own term to the gradient. Here the three terms are {{f.terms.0}}, {{f.terms.1}} and {{f.terms.2}}, and they add up to {{f.gW}}. Keeping only the last step gives {{f.onlyLast.gW}}, a different gradient and a weaker update: the loss falls to {{f.onlyLast.lossAfter}} instead of {{f.allSteps.lossAfter}}.`,
    figure: "Two radio buttons: add every step, or the last step only. Three rows (steps 1, 2, 3), each with the term delta_k times h_(k-1), a bar and the printed value, marked added or left out. Below: the gradient sum, the new recurrent weight and the loss before and after the update.",
  },
  workItOut: {
    kind: "calc",
    question: T`A scalar RNN has $w_{hh}$ = {{p.whh}}, $w_{xh}$ = {{p.wxh}}, $b$ = {{p.b}} and $h_0$ = {{h0}}. It reads the inputs {{xs.0}}, {{xs.1}} and {{xs.2}}. The target for the last state is $y$ = {{y}}, the loss is $\tfrac{1}{2}(h_3-y)^2$ and the learning rate is $\eta$ = {{eta}}. Compute the three states, the loss, $\partial L/\partial w_{hh}$ and the updated $w_{hh}$ to four decimals, keeping full precision between steps. Trap: the weight gradient adds one term per step.`,
    steps: [
      {
        label: "Set up the unrolled RNN",
        calc: T`$h_t=\tanh(w_{hh}h_{t-1}+w_{xh}x_t+b)$ with $w_{hh}$ = {{p.whh}}, $w_{xh}$ = {{p.wxh}}, $b$ = {{p.b}}
inputs $x_1$ = {{xs.0}}, $x_2$ = {{xs.1}}, $x_3$ = {{xs.2}}, start $h_0$ = {{h0}}
target $y$ = {{y}}, loss $L=\tfrac{1}{2}(h_3-y)^2$`,
        why: "Every step uses the same three numbers, so the backward pass will add up their effects.",
      },
      {
        label: "Run the forward pass",
        formula: T`h_t=\tanh\left(w_{hh}\,h_{t-1}+w_{xh}\,x_t+b\right)`,
        inWords: "weigh the old state and the input, add the bias, then apply tanh; run it from step 1 to step 3.",
        calc: T`$h_1$ = tanh({{p.whh}}·{{h0}} + {{p.wxh}}·({{xs.0}}) + {{p.b}}) = {{f.h.0}}
$h_2$ = tanh({{p.whh}}·{{f.h.0}} + {{p.wxh}}·({{xs.1}}) + {{p.b}}) = {{f.h.1}}
$h_3$ = tanh({{p.whh}}·{{f.h.1}} + {{p.wxh}}·({{xs.2}}) + {{p.b}}) = {{f.h.2}}`,
        why: "Each state feeds the next, and every state is kept for the backward pass.",
      },
      {
        label: "Measure the loss",
        formula: T`L=\tfrac{1}{2}(h_3-y)^2,\qquad \dfrac{\partial L}{\partial h_3}=h_3-y`,
        inWords: "half the squared gap between the last state and the target; its gradient is the gap itself.",
        calc: T`$L$ = ½({{f.h.2}} − {{y}})² = {{f.loss}}
$\partial L/\partial h_3$ = {{f.h.2}} − {{y}} = {{f.dh.3}}`,
        why: "The gradient at the last state is the gap between that state and the target.",
      },
      {
        label: "Pass back through the tanh",
        formula: T`\delta_t=\dfrac{\partial L}{\partial h_t}\,(1-h_t^{2})`,
        inWords: "multiply the gradient at a state by the tanh slope at that state to get the error at its pre-activation.",
        calc: T`$1-h_3^{2}$ = 1 − ({{f.h.2}})² = {{f.slopes.2}}
$\delta_3$ = {{f.dh.3}} × {{f.slopes.2}} = {{f.delta.2}}`,
        why: "The slope 1 − h² scales the gradient on its way through each tanh.",
      },
      {
        label: "Pass back through time",
        formula: T`\dfrac{\partial L}{\partial h_{t-1}}=w_{hh}\,\delta_t,\qquad \delta_{t-1}=\dfrac{\partial L}{\partial h_{t-1}}\,(1-h_{t-1}^{2})`,
        inWords: "send the error back through the recurrent weight to the earlier state, then through that state's tanh slope.",
        calc: T`$\partial L/\partial h_2$ = {{p.whh}} × ({{f.delta.2}}) = {{f.dh.2}}
$\delta_2$ = {{f.dh.2}} × {{f.slopes.1}} = {{f.delta.1}}
$\partial L/\partial h_1$ = {{p.whh}} × ({{f.delta.1}}) = {{f.dh.1}}
$\delta_1$ = {{f.dh.1}} × {{f.slopes.0}} = {{f.delta.0}}`,
        why: "Each step back multiplies by the recurrent weight and a slope; here both are below one, so the gradient gets smaller.",
      },
      {
        label: "Add one term per step",
        formula: T`\dfrac{\partial L}{\partial w_{hh}}=\sum_t\delta_t\,h_{t-1}`,
        inWords: "each step contributes its error times the old state the weight multiplied; add the contributions over all steps.",
        calc: T`$\delta_1 h_0$ = {{f.delta.0}} × {{h0}} = {{f.terms.0}}
$\delta_2 h_1$ = {{f.delta.1}} × {{f.h.0}} = {{f.terms.1}}
$\delta_3 h_2$ = {{f.delta.2}} × {{f.h.1}} = {{f.terms.2}}
sum = {{f.gW}}`,
        why: "The same weight sits in every copy, so its gradient is the sum of the three terms.",
      },
      {
        label: "Update the weight",
        formula: T`w_{hh}\leftarrow w_{hh}-\eta\,\dfrac{\partial L}{\partial w_{hh}}`,
        inWords: "step against the gradient, by the learning rate times the gradient.",
        calc: T`$w_{hh}$ = {{p.whh}} − {{eta}} × ({{f.gW}}) = {{f.next}}
loss with the new $w_{hh}$ = {{f.lossAfter}}, down from {{f.loss}}`,
        why: "A negative gradient raises the weight, and here that lowers the loss.",
      },
      {
        label: "Gradients of the input weight and the bias",
        ask: T`For the same network, find the gradients of $w_{xh}$ and $b$. Then update both with the same learning rate and find the new loss.`,
        formula: T`\dfrac{\partial L}{\partial w_{xh}}=\sum_t\delta_t\,x_t,\qquad \dfrac{\partial L}{\partial b}=\sum_t\delta_t`,
        inWords: "the input weight multiplied each input, so its terms are error times input; the bias multiplied one, so its terms are the errors.",
        calc: T`$\partial L/\partial w_{xh}$ = {{f.delta.0}}·({{xs.0}}) + {{f.delta.1}}·({{xs.1}}) + {{f.delta.2}}·({{xs.2}}) = {{f.gWxh}}
$\partial L/\partial b$ = {{f.delta.0}} + {{f.delta.1}} + {{f.delta.2}} = {{f.gb}}`,
        why: "Each term pairs an error with the factor the parameter multiplied, so the two gradients differ whenever the inputs are not all one.",
      },
      {
        label: "Update all three parameters",
        formula: T`w_{xh}\leftarrow w_{xh}-\eta\,\dfrac{\partial L}{\partial w_{xh}},\qquad b\leftarrow b-\eta\,\dfrac{\partial L}{\partial b}`,
        inWords: "the same step against the gradient for the input weight and the bias; the recurrent weight is moved as before.",
        calc: T`$w_{xh}$ = {{p.wxh}} − {{eta}} × ({{f.gWxh}}) = {{f.all.wxh}}
$b$ = {{p.b}} − {{eta}} × ({{f.gb}}) = {{f.all.b}}
with $w_{hh}$ = {{f.all.whh}} too, the loss is {{f.all.lossAfter}}, down from {{f.loss}}`,
        why: "Moving all three parameters against their gradients lowers the loss more than moving the recurrent weight alone.",
      },
      {
        label: "Put a loss on every step",
        ask: T`Now put a target on every step: {{seq.ys.0}}, {{seq.ys.1}} and {{seq.ys.2}}. Add every half squared gap for the total loss, then find the new $w_{hh}$ gradient.`,
        formula: T`L=\sum_t\tfrac{1}{2}(h_t-y_t)^2`,
        inWords: "add up the half squared gap of every step, each against its own target.",
        calc: T`targets: {{seq.ys.0}}, {{seq.ys.1}}, {{seq.ys.2}}
$L_1$ = ½({{f.h.0}} − {{seq.ys.0}})² = {{f.seq.losses.0}}
$L_2$ = ½({{f.h.1}} − {{seq.ys.1}})² = {{f.seq.losses.1}}
$L_3$ = ½({{f.h.2}} − {{seq.ys.2}})² = {{f.seq.losses.2}}
$L$ = {{f.seq.loss}}`,
        why: "Each step has its own target here, so the total loss is the sum of the three step losses.",
      },
      {
        label: "Collect the error at every state",
        formula: T`\dfrac{\partial L}{\partial h_t}=(h_t-y_t)+w_{hh}\,\delta_{t+1}`,
        inWords: "each state hears its own gap to the target plus the error sent back from the step after it.",
        calc: T`$\partial L/\partial h_3$ = {{f.seq.own.2}}, so $\delta_3$ = {{f.seq.da.2}}
$\partial L/\partial h_2$ = {{f.seq.own.1}} + {{p.whh}}·({{f.seq.da.2}}) = {{f.seq.dh.1}}, so $\delta_2$ = {{f.seq.da.1}}
$\partial L/\partial h_1$ = {{f.seq.own.0}} + {{p.whh}}·({{f.seq.da.1}}) = {{f.seq.dh.0}}, so $\delta_1$ = {{f.seq.da.0}}
$\partial L/\partial w_{hh}$ = {{f.seq.gWhh}}, against {{f.gW}} with a loss on the last step only`,
        why: "Each state hears its own error and the error sent back from the step after it, so earlier states get a stronger signal than before. A hand sum of the printed numbers can differ from these exact values in the last digit.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Forward, step 1: the input {{xs.0}} and the starting memory {{h0}} give h1 = {{f.h.0}}. The slope {{f.slopes.0}} is kept for the way back." },
      { caption: "Forward, step 2: the input {{xs.1}} and h1 give h2 = {{f.h.1}}, with slope {{f.slopes.1}}." },
      { caption: "Forward, step 3: the input {{xs.2}} and h2 give h3 = {{f.h.2}}, with slope {{f.slopes.2}}." },
      { caption: "Compare h3 with the target {{y}}: the loss is {{f.loss}} and the gradient at h3 is {{f.dh.3}}." },
      { caption: "Backward, step 3: the gradient {{f.dh.3}} times the slope {{f.slopes.2}} gives δ3 = {{f.delta.2}}. Its term for the shared weight is δ3 times h2, which is {{f.terms.2}}." },
      { caption: "Backward, step 2: δ3 passes back times {{p.whh}}, so the gradient at h2 is {{f.dh.2}}. Times the slope {{f.slopes.1}} it gives δ2 = {{f.delta.1}}, and its term {{f.terms.1}} joins the running sum, now {{f.running.1}}." },
      { caption: "Backward, step 1: the gradient at h1 is {{f.dh.1}} and δ1 = {{f.delta.0}}. Its term {{f.terms.0}} completes the weight gradient {{f.gW}}." },
      { caption: "Move the recurrent weight against the gradient with a learning rate of {{eta}}: {{p.whh}} becomes {{f.next}}, and the loss falls from {{f.loss}} to {{f.lossAfter}}." },
    ],
  },
  check: [
    {
      q: "In backpropagation through time, what is the gradient of a weight that is shared across the steps?",
      options: [
        "Only the term from the last time step, since the loss sits there.",
        "The average of the terms from the first and last time steps.",
        "The sum of one term from every time step the weight is used.",
        "Zero, because the copies of a shared weight cancel each other.",
      ],
      answer: 2,
      why: [
        "Not correct: the last step alone gives {{f.terms.2}}, but earlier steps also reach the loss, and the full gradient is {{f.gW}}.",
        "Not correct: terms are not averaged, and the middle step would be skipped; the terms are added.",
        "Correct: the weight reaches the loss through every hidden state, so the terms {{f.terms.0}}, {{f.terms.1}} and {{f.terms.2}} add up to {{f.gW}}.",
        "Not correct: the terms here are {{f.terms.1}} and {{f.terms.2}}, both negative, so they add up instead of cancelling.",
      ],
    },
    {
      q: "A {{truncSteps}}-step sequence is trained with truncated BPTT in segments of {{truncSegment}}. What happens?",
      options: [
        "{{truncSegments}} segments; the gradient is cut at each boundary but the hidden state carries on.",
        "{{truncSegments}} segments; the hidden state is reset to zero at each boundary, losing all context.",
        "One segment of {{truncSegment}} steps; the other {{truncRest}} steps are thrown away before training starts.",
        "{{truncSegment}} segments of {{truncSegments}} steps; the weights differ in each segment, so they learn more.",
      ],
      answer: 0,
      why: [
        "Correct: {{truncSteps}} steps in segments of {{truncSegment}} make {{truncSegments}} segments, and only the backward flow of gradient stops at a boundary.",
        "Not correct: truncation cuts the gradient, not the state; the forward pass still hands the hidden state to the next segment.",
        "Not correct: nothing is thrown away; all {{truncSteps}} steps are used, just backpropagated {{truncSegment}} at a time.",
        "Not correct: the segments are {{truncSegment}} steps long, so there are {{truncSegments}} of them, and the same weights are used in every one.",
      ],
    },
    {
      q: "Why must the forward pass finish before the backward pass can start?",
      options: [
        "The weights must be updated first, then the gradient can be read off.",
        "The target y only becomes known once the forward pass has produced it.",
        "The slope is the same at every step, so one forward value is enough.",
        "The backward pass reuses each stored h to get that step's slope $1-h^2$.",
      ],
      answer: 3,
      why: [
        "Not correct: the update comes last, after the gradient is known; the gradient needs no new weights.",
        "Not correct: the target is given with the data ({{y}} here); the forward pass only produces the hidden states.",
        "Not correct: the slopes differ from step to step, here {{f.slopes.0}}, {{f.slopes.1}} and {{f.slopes.2}}, so each step needs its own stored h.",
        "Correct: each slope $1-h^2$ comes from that step's h, so all the h values must be computed and kept first.",
      ],
    },
    {
      q: "Each step back in this example multiplies the gradient by {{f.factors.0}}, {{f.factors.1}} or {{f.factors.2}}. What happens to a gradient that travels back over many steps like this?",
      options: [
        "It keeps its size, because the same weight is used at every step.",
        "It shrinks, so early steps get only a weak learning signal.",
        "It grows, because the weight gradient adds one term per step.",
        "It changes sign at each step, so it keeps flipping back and forth.",
      ],
      answer: 1,
      why: [
        "Not correct: sharing the weight does not stop the shrinking; each step back still multiplies by a factor below one, such as {{f.factors.0}}.",
        "Correct: the three factors multiply to {{f.product}}, so the gradient is {{f.dh.0}} at $h_0$ against {{f.dh.3}} at $h_3$, and more steps shrink it further.",
        "Not correct: adding terms builds the weight gradient; along the path back each factor is below one, so the gradient falls.",
        "Not correct: the factors here are all positive, so the sign stays the same at every step back.",
      ],
    },
    {
      q: "The last hidden state is $h$ = {{input.h}} and the target is $y$ = {{input.y}}, with loss $L=\\tfrac{1}{2}(h-y)^2$. What is $\\delta$, the gradient at the pre-activation of the last step?",
      compute: true,
      // Text options follow the ascending order of the displayed compute.options; the digit rule applies to them.
      options: [
        "The error times $h^2$",
        "The error times $1-h$",
        "The error times $1-h^2$",
        "The error alone, with no slope",
      ],
      answer: 2,
      why: [
        "Not correct: this multiplies the error {{f.alt.err}} by $h^2$ = {{f.alt.hSquared}}; the tanh slope is $1-h^2$, not $h^2$.",
        "Not correct: this multiplies by $1-h$ = {{f.alt.oneMinusH}}; the tanh slope uses $1-h^2$ = {{f.alt.slope}}.",
        "Correct: the error $h-y$ = {{f.alt.err}} times the slope $1-h^2$ = {{f.alt.slope}} gives {{f.alt.delta}}.",
        "Not correct: {{f.alt.err}} is the error alone; delta also multiplies by the tanh slope {{f.alt.slope}}.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Explain why BPTT sums gradient terms over all time steps. A scalar RNN has hₜ = tanh(wₕₕ hₜ₋₁ + wₓₕ xₜ) with wₕₕ = 1, wₓₕ = 1, h₀ = 0, inputs x₁ = 1, x₂ = 0 and target y = 0. The loss is L = ½(h₂ − y)². Compute ∂L/∂wₕₕ and update wₕₕ with η = 0.5. (10 marks)",
      parts: [
        {
          ask: "Why does the gradient of wₕₕ add up terms from every time step?",
          marks: 2,
          answer:
            "1 mark: the same wₕₕ is used at every step and reaches the loss through every hidden state. 1 mark: by the chain rule its gradient is the sum of its effect at each step, one term per copy of the cell.",
        },
        {
          ask: "Run the forward pass and compute the loss.",
          marks: 2,
          answer: "1 mark: h₁ = tanh(1) = 0.7616 and h₂ = tanh(0.7616) = 0.6420. 1 mark: L = ½(0.6420 − 0)² = 0.2061.",
          check: {
            label: "Two hidden values, then the loss (3 numbers)",
            expectedKey: "examForward",
            steps: [
              T`$h_1=\tanh(w_{hh}h_0+w_{xh}x_1)$, then $h_2=\tanh(w_{hh}h_1+w_{xh}x_2)$.`,
              T`$L=\tfrac{1}{2}(h_2-y)^2$.`,
            ],
          },
        },
        {
          ask: "Compute ∂L/∂h₂, δ₂, ∂L/∂h₁ and δ₁.",
          marks: 3,
          answer:
            "1 mark: ∂L/∂h₂ = h₂ − y = 0.6420; the slope at step 2 is 1 − 0.6420² = 0.5878, so δ₂ = 0.3774. 1 mark: ∂L/∂h₁ = wₕₕ δ₂ = 0.3774. 1 mark: the slope at step 1 is 1 − 0.7616² = 0.4200, so δ₁ = 0.3774 × 0.4200 = 0.1585.",
          check: {
            label: "Gradient at the second state, delta 2, gradient at the first state, delta 1 (4 numbers)",
            expectedKey: "examBackward",
            steps: [
              T`$\partial L/\partial h_2=h_2-y$, then $\delta_2=\partial L/\partial h_2\,(1-h_2^{2})$.`,
              T`$\partial L/\partial h_1=w_{hh}\delta_2$, then $\delta_1=\partial L/\partial h_1\,(1-h_1^{2})$.`,
            ],
          },
        },
        {
          ask: "Compute ∂L/∂wₕₕ.",
          marks: 2,
          answer: "1 mark: the gradient adds δₖ hₖ₋₁ over the steps. 1 mark: ∂L/∂wₕₕ = δ₂ h₁ + δ₁ h₀ = 0.3774 × 0.7616 + 0.1585 × 0 = 0.2874.",
          check: {
            label: "Gradient of the recurrent weight (1 number)",
            expectedKey: "examGrad",
            steps: [T`Add $\delta_k h_{k-1}$ over the steps; $h_0=0$.`],
          },
        },
        {
          ask: "Update wₕₕ with η = 0.5.",
          marks: 1,
          answer: "1 mark: wₕₕ ← 1 − 0.5 × 0.2874 = 0.8563.",
          check: {
            label: "Updated recurrent weight (1 number)",
            expectedKey: "examNext",
            steps: [T`$w_{hh}\leftarrow w_{hh}-\eta\,\partial L/\partial w_{hh}$.`],
          },
        },
      ],
    },
    {
      prompt: "Describe backpropagation through time and truncated BPTT. Say why training an RNN on a long sequence is hard. (10 marks)",
      parts: [
        {
          ask: "Describe BPTT.",
          marks: 4,
          answer:
            "1 mark: BPTT is backpropagation on the unrolled RNN. 1 mark: the forward pass computes h₁ … $h_T$ and the loss, storing every activation. 1 mark: the backward pass applies the chain rule through each copy of the cell, multiplying by the tanh slope 1 − h² and by Wₕₕ. 1 mark: the weights are shared, so each weight gradient is the sum over steps of δₜ times the factor it multiplied, and W ← W − η ∂L/∂W.",
        },
        {
          ask: "Describe truncated BPTT and when it is used.",
          marks: 3,
          answer:
            "1 mark: Truncated BPTT splits a long sequence into short segments and backpropagates only within each, for example 12 steps as 3 segments of 4. 1 mark: it cuts the memory and time of each update and allows more frequent updates; the hidden state still carries across segments and only the gradient is cut. 1 mark: It is used when a sequence is too long to backpropagate through in full.",
        },
        {
          ask: "Why is training on a long sequence hard?",
          marks: 3,
          answer:
            "1 mark: the gradient to an early step is a product of one factor Wₕₕ(1 − h²) per step. 1 mark: If the factors stay below 1 the product shrinks towards zero, so early inputs give almost no learning signal; if they stay above 1 it explodes. 1 mark: full BPTT is also slow and memory-hungry, because every activation is stored and the steps cannot run in parallel.",
        },
      ],
    },
    {
      prompt: "A scalar RNN has hₜ = tanh(wₕₕ hₜ₋₁ + wₓₕ xₜ + b) with wₕₕ = 1, wₓₕ = 1, b = 0, h₀ = 0, inputs x₁ = 1, x₂ = 0 and targets y₁ = 0, y₂ = 0. The loss is the sum of ½(hₜ − yₜ)² over both steps. Compute the total loss, ∂L/∂wₓₕ and ∂L/∂b. (10 marks)",
      parts: [
        {
          ask: "Why does the gradient at h₁ differ from the gradient when only the last step has a loss?",
          marks: 2,
          answer:
            "1 mark: h₁ now has its own error, h₁ − y₁. 1 mark: it also receives the error sent back from step 2, so its gradient is the sum of the two.",
        },
        {
          ask: "Compute the loss at each step and the total loss.",
          marks: 2,
          answer: "1 mark: h₁ = tanh(1) = 0.7616 and h₂ = tanh(0.7616) = 0.6420, so L₁ = ½(0.7616)² = 0.2900 and L₂ = ½(0.6420)² = 0.2061. 1 mark: L = 0.2900 + 0.2061 = 0.4961.",
          check: {
            label: "L₁, L₂ and the total loss (3 numbers)",
            expectedKey: "examSeqLoss",
            steps: [T`$h_1=\tanh(w_{hh}h_0+w_{xh}x_1)$ and $h_2=\tanh(w_{hh}h_1+w_{xh}x_2)$, with {{f.examSeq.h.0}} and {{f.examSeq.h.1}}.`, T`$L_t=\tfrac{1}{2}(h_t-y_t)^2$; add the two.`],
          },
        },
        {
          ask: "Compute ∂L/∂h₂, δ₂, ∂L/∂h₁ and δ₁, counting the error of both steps.",
          marks: 3,
          answer:
            "1 mark: ∂L/∂h₂ = 0.6420 and δ₂ = 0.6420 × 0.5878 = 0.3774. 1 mark: ∂L/∂h₁ = (h₁ − y₁) + wₕₕ δ₂ = 0.7616 + 0.3774 = 1.1390. 1 mark: the slope at step 1 is 0.4200, so δ₁ = 1.1390 × 0.4200 ≈ 0.4783.",
          check: {
            label: "Gradient at the second state, delta 2, gradient at the first state, delta 1 (4 numbers)",
            expectedKey: "examSeqBackward",
            steps: [T`$\partial L/\partial h_2=h_2-y_2$ and $\delta_2$ is that times $1-h_2^2$.`, T`$\partial L/\partial h_1=(h_1-y_1)+w_{hh}\delta_2$, then times $1-h_1^2$.`],
          },
        },
        {
          ask: "Compute ∂L/∂wₓₕ and ∂L/∂b.",
          marks: 3,
          answer:
            "1 mark: ∂L/∂wₓₕ adds δₜ xₜ over the steps. 1 mark: 0.4783 × 1 + 0.3774 × 0 = 0.4783. 1 mark: ∂L/∂b adds δₜ: 0.4783 + 0.3774 = 0.8557.",
          check: {
            label: "Gradient of the input weight and of the bias (2 numbers)",
            expectedKey: "examSeqInput",
            steps: [T`$\partial L/\partial w_{xh}=\sum_t\delta_t x_t$ with x = [{{examSeq.xs.0}}, {{examSeq.xs.1}}].`, T`$\partial L/\partial b=\sum_t\delta_t$.`],
          },
        },
      ],
    },
  ],
  data: {
    rnn: { p: { whh: 0.5, wxh: 1, b: 0 }, xs: [1, 0.5, -1], h0: 0, y: 0.5, eta: 0.1 },
    exam: { p: { whh: 1, wxh: 1, b: 0 }, xs: [1, 0], h0: 0, y: 0, eta: 0.5 },
    seq: { ys: [0.5, 0.5, 0.5] },
    examSeq: { p: { whh: 1, wxh: 1, b: 0 }, xs: [1, 0], h0: 0, ys: [0, 0] },
    truncated: { steps: 12, segment: 4 },
    computed: {
      "rnn.bptt": "rnnBptt(scalarRnn(data.rnn.p), xs as vectors, [h0], [y]) -> steps, loss, dh, da, terms, gWhh, gWxh, gb",
      "rnn.factors": "whh * steps[k].slope for k = 1..3 (0.21, 0.2502, 0.3379) and their product",
      "rnn.update": "whh - eta * gWhh; wxh - eta * gWxh; b - eta * gb; loss after the update from a second rnnBptt",
      "exam.bptt": "rnnBptt(scalarRnn(data.exam.p), xs as vectors, [h0], [y])",
      "exam.update": "whh - eta * gWhh",
      "seq.bptt": "rnnSeqBptt(scalarRnn(data.rnn.p), xs as vectors, [h0], ys as vectors) from js/core/rnn-seq.js: losses, own, dh, da, gWhh, gWxh, gb",
      "rnn.all": "update w_hh, w_xh and b together with eta, then rnnBptt again for the loss",
      "examSeq.bptt": "rnnSeqBptt on data.examSeq",
      "truncated.segments": "steps / segment",
    },
  },
};
