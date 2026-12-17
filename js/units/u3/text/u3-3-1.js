// 3.3.1 Vanishing gradients. Leads into the LSTM. Step = products of per-step factors. Trainer = vanishing-gradient answer.
const T = String.raw;

export const subject = {
  id: "u3-3-1",
  title: "Vanishing gradients",
  theory: [
    {
      label: "Long-term dependencies",
      points: [
        "In “The clouds are in the ___” the clue, clouds, sits 4 words back: an RNN copes.",
        "In “I grew up in France … I speak fluent ___” the clue, France, is far back.",
        "An RNN can link them in theory, but the signal fades.",
        "In practice training is unstable (Hochreiter 1991; Bengio et al. 1994).",
      ],
      figure: "Two sentences with an arc from the clue word to the blank: a short arc for “clouds” in green and a long arc for “France” in red.",
    },
    {
      label: "The gradient is a product",
      points: [
        "Going back one step multiplies the gradient by the tanh slope and by $W_{hh}$.",
        "Going back t − k steps multiplies t − k such factors, one per step between the loss and the early state.",
      ],
      formula: T`\grad{\dfrac{\partial h_t}{\partial h_k}}=\prod_{j=k+1}^{t}
\mathrm{diag}\!\left(1-h_j^{2}\right)W_{hh},\qquad c_j=w_{hh}\left(1-h_j^{2}\right)`,
      inWords: "one factor per step: the tanh slope times the recurrent weight; the gradient across a gap is all those factors multiplied together.",
      symbols: [
        { sym: "$\\dfrac{\\partial h_t}{\\partial h_k}$", means: "how much the state at step t changes when the earlier state at step k changes" },
        { sym: "$\\prod$", means: "multiply the terms that follow" },
        { sym: "$j$", means: "step index running from k+1 to t" },
        { sym: "$k$", means: "earlier step the gradient travels back to" },
        { sym: "$t$", means: "later step the gradient starts from" },
        { sym: "$\\mathrm{diag}$", means: "diagonal matrix built from the listed values" },
        { sym: "$1-h_j^{2}$", means: "slope of tanh at the state of step j" },
        { sym: "$W_{hh}$", means: "recurrent weights, from the old hidden state to the new one" },
        { sym: "$w_{hh}$", means: "the same recurrent weight when the state is a single number" },
        { sym: "$c_j$", means: "factor of step j: the recurrent weight times the tanh slope at that step" },
      ],
      figure: "A chain of cells with a factor printed on each backward arrow; a running product under the chain shrinks as the arrows pass.",
      pitfalls: [
        {
          lead: "It is the repeated product, not one layer.",
          text: "Do not blame only the sigmoid. In the RNN the same $W_{hh}$ and a tanh slope are multiplied at every step, so the factor is raised to the power of the gap.",
        },
      ],
    },
    {
      label: "Factors below 1 vanish",
      points: [
        "If every factor is 0.6, five steps leave 0.0778 and ten steps leave 0.0060.",
        "The product falls below 0.01 after 10 steps.",
        "The weights of early steps then barely change, so the network cannot learn long-range links.",
      ],
      formula: T`r^{n}`,
      inWords: "one factor r repeated at every step; after n steps the gradient is r multiplied by itself n times.",
      symbols: [
        { sym: "$r$", means: "a factor that stays the same at every step" },
        { sym: "$n$", means: "number of steps the gradient travels back, the gap" },
      ],
      figure: "A line chart of 0.6 to the power k for k from 0 to 20 falls toward zero; the 0.01 line is crossed at step 10.",
      pitfalls: [
        {
          lead: "State the gap in your answer.",
          text: "The gradient depends on how many steps lie between the loss and the early state. Say that 0.6 per step leaves 0.0060 after 10 steps, not just that it shrinks.",
        },
      ],
    },
    {
      label: "Factors above 1 explode",
      points: [
        "If every factor is 1.5, ten steps give 57.6650.",
        "The gradient grows exponentially, so updates become huge and the loss diverges.",
      ],
      figure: "The same chart with a second curve 1.5 to the power k shooting upward.",
      pitfalls: [
        {
          lead: "Vanishing and exploding are different.",
          text: "Factors below 1 shrink the product to zero. Factors above 1 blow it up. Clipping fixes only the exploding case.",
        },
      ],
    },
    {
      label: "Spotting an exploding gradient",
      points: [
        "The loss jumps up suddenly, or overflows to infinity.",
        "The gradient length is far larger than in earlier updates.",
        "The weights change wildly between updates and the loss curve swings.",
        "Vanishing looks different: the loss barely moves and early steps stop learning.",
      ],
      figure: "Two small loss curves side by side: one with a sudden spike, one that is flat.",
    },
    {
      label: "Gradient clipping",
      points: [
        "Clip by norm: when the gradient is longer than a threshold τ, scale it down to length τ.",
        "The direction stays; only the length changes.",
        "For g = [{{fc.g.0}}, {{fc.g.1}}] and τ = {{fc.tau}}: the length is {{fc.norm}}, the scale is {{fc.scale}} and the clipped gradient is [{{fc.clipped.0}}, {{fc.clipped.1}}].",
        "A gradient shorter than τ is left alone.",
      ],
      formula: T`\grad{\hat g}=\grad{g}\cdot\min\!\left(1,\dfrac{τ}{\lVert g\rVert}\right)`,
      inWords: "if the gradient is longer than τ, multiply it by τ over its length; otherwise leave it as it is.",
      symbols: [
        { sym: "$\\hat g$", means: "clipped gradient" },
        { sym: "$g$", means: "original gradient" },
        { sym: "$\\min$", means: "the smaller of the two values" },
        { sym: "$τ$", means: "clipping threshold, the longest gradient allowed" },
        { sym: "$\\lVert g\\rVert$", means: "length (norm) of the gradient vector" },
      ],
      figure: "A plane with a dashed circle of radius τ; the long gradient arrow is pulled back along its own line to the circle.",
      pitfalls: [
        {
          lead: "Clip the length, not each entry.",
          text: "Cutting every entry down to τ turns [3, 4] into [1, 1] and changes the direction. Scaling the whole vector by one number keeps the direction.",
        },
      ],
    },
    {
      label: "Why tanh and sigmoid make it worse",
      points: [
        "The tanh slope 1 − h² is at most 1 and is near 0 when the unit saturates.",
        "The sigmoid slope σ(1 − σ) is at most 0.25.",
        "So the slope factors are usually below 1.",
        "Tanh is still prone to vanishing gradients in long sequences.",
      ],
      figure: "Two slope curves under tanh and sigmoid: tanh peaks at 1, sigmoid at 0.25; shaded saturated zones at the ends show slopes close to zero.",
    },
    {
      label: "What goes wrong",
      points: [
        "Learning is slow, early inputs have almost no influence, and the model underfits.",
        "RNNs end up remembering only recent inputs, and older inputs become less influential over time.",
        "This is why a plain RNN loses a fact from the start of a long sentence.",
      ],
      figure: "A row of word cells shaded by influence on the final output: dark at the end, nearly white at the start.",
    },
    {
      label: "Remedies for exploding gradients",
      points: [
        "Gradient clipping caps the size of every update.",
        "Truncated backpropagation through time sends the gradient back at most k steps, so the product has at most k factors.",
        "Careful initialisation starts the recurrent matrix so that its factor is close to 1.",
      ],
      figure: "A short toolbox of three items: clip, truncate, initialise.",
      pitfalls: [
        {
          lead: "Truncating trades range for stability.",
          text: "With k steps of backpropagation the model cannot learn a dependency longer than k steps. It limits explosion but does not cure vanishing.",
        },
      ],
    },
    {
      label: "Remedies for vanishing gradients",
      points: [
        "Gated cells, LSTM and GRU, give memory a protected additive path.",
        "Orthogonal or identity initialisation of the recurrent matrix keeps its linear part from shrinking the gradient; Xavier and He fit the other layers.",
        "Skip connections let gradients bypass layers.",
        "Attention and transformers, in Unit 4, remove the long chain altogether.",
      ],
      figure: "A toolbox of four items; the gated-cell item is highlighted and links to the next page.",
    },
    {
      label: "The idea behind the LSTM",
      points: [
        "Give memory a path whose factor is a gate the network can hold near 1, not a weight times a slope.",
        "With f = 0.9, ten steps leave 0.3487.",
        "With f = 0.99, fifty steps leave 0.6050.",
        "The RNN factor 0.6 leaves 0.0060 after ten.",
      ],
      formula: T`f^{n}`,
      inWords: "a forget gate f close to 1, repeated for n steps, loses far less than a weight times a slope.",
      symbols: [
        { sym: "$f$", means: "forget gate, a step factor an LSTM can hold close to 1" },
        { sym: "$n$", means: "number of steps the gradient travels back, the gap" },
      ],
      figure: "Three curves over 50 steps: the RNN at 0.6 collapsing, the gate at 0.9 decaying slowly, the gate at 0.99 staying high.",
      pitfalls: [
        {
          lead: "An LSTM can still lose gradient.",
          text: "It keeps the cell-state path near f, which is below 1 whenever the forget gate is partly closed. The cell does not guarantee a gradient of 1.",
        },
      ],
    },
    {
      label: "Remember",
      points: [
        "The gradient across a gap is a product of one factor per step.",
        "Factors below 1 vanish; factors above 1 explode.",
        "Clipping cures only explosion: scale by τ over the length.",
        "Gated cells, careful initialisation and shorter paths address vanishing.",
        "An LSTM keeps its factor near 1 with the forget gate; it does not guarantee 1.",
      ],
      figure: "A five-line summary card.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u3-3-1.js.
  // Plain double-quoted strings where a line starts "${{": a template literal would read "${" as interpolation.
  intuition: {
    text: T`Going back one step multiplies the gradient by one factor. A factor of {{r}} leaves {{f.decay.0}} after {{ns.0}} steps and {{f.decay.1}} after {{ns.1}}, so the early words stop teaching the network. A factor of {{explodeF}} does the reverse and reaches {{f.exploded}} after {{explodeN}} steps. A forget gate of {{f1}} keeps {{f.gateShort}} over {{gateSteps}} steps.`,
    figure:
      "Two controls: the factor per step and the number of steps back. A log-scale chart plots the gradient left against steps back: a solid line for the plain RNN factor, a dashed line for the fixed forget gate, a dashed marker line for the chosen step count and a horizontal line at 0.01. Both values at the chosen step are printed under the chart. A second panel clips a gradient: two entry controls and a threshold, a plane with a dashed circle of radius tau, the gradient arrow dashed and the clipped arrow solid, with length, scale and clipped values printed.",
  },
  workItOut: {
    kind: "calc",
    question: T`An RNN has $w_{hh}$ = {{whh}} and four hidden states $h_1$ to $h_4$: {{hs.0}}, {{hs.1}}, {{hs.2}} and {{hs.3}}. Find the tanh slope of each step, the factor of each step and the product of the four factors, to four decimals, and say how much of the gradient is gone. Trap: a step's factor is the weight times the slope, not the slope alone.`,
    steps: [
      {
        label: "Pick the weight and the hidden values",
        calc: T`$w_{hh}$ = {{whh}}
$h_1$ = {{hs.0}}   $h_2$ = {{hs.1}}   $h_3$ = {{hs.2}}   $h_4$ = {{hs.3}}`,
        why: "Each step sends the gradient back through the same weight and through the slope of its own hidden value.",
      },
      {
        label: "Find the tanh slope at each step",
        formula: T`1-h_j^{2}`,
        inWords: "one minus the square of the hidden value at step j is the slope of tanh there.",
        calc: T`$1-h_1^2$ = 1 − ({{hs.0}})² = {{f.slopes.0}}
$1-h_2^2$ = 1 − ({{hs.1}})² = {{f.slopes.1}}
$1-h_3^2$ = 1 − ({{hs.2}})² = {{f.slopes.2}}
$1-h_4^2$ = 1 − ({{hs.3}})² = {{f.slopes.3}}`,
        why: "The tanh slope is one minus the square of its output, so it is at most one.",
      },
      {
        label: "Multiply each slope by the weight",
        formula: T`c_j=w_{hh}\,(1-h_j^{2})`,
        inWords: "the factor of a step is the recurrent weight times the tanh slope at that step.",
        calc: T`$c_1$ = {{whh}} × {{f.slopes.0}} = {{f.factors.0}}
$c_2$ = {{whh}} × {{f.slopes.1}} = {{f.factors.1}}
$c_3$ = {{whh}} × {{f.slopes.2}} = {{f.factors.2}}
$c_4$ = {{whh}} × {{f.slopes.3}} = {{f.factors.3}}`,
        why: "Both pieces are at most one for a tanh and a small weight, so each step shrinks the gradient.",
      },
      {
        label: "Multiply the factors",
        formula: T`\dfrac{\partial h_t}{\partial h_k}=\prod_{j=k+1}^{t}c_j`,
        inWords: "multiply the factors of every step between the early state k and the later state t.",
        calc: T`$\partial h_4/\partial h_0$ = {{f.factors.0}} × {{f.factors.1}} × {{f.factors.2}} × {{f.factors.3}} = {{f.product}}
about {{gonePercent}} percent of the gradient is gone after {{gap}} steps`,
        why: "{{gap}} factors below one compound: the product is smaller than any single factor, so the early steps learn almost nothing.",
      },
      {
        label: "Repeat one factor until it falls below the threshold",
        ask: T`A new factor of {{r}} repeats at every step. Find the first step at which the gradient falls below {{threshold}}.`,
        formula: T`r^{n}`,
        inWords: "repeating one factor n times gives that factor to the power n; look for the first n under the threshold.",
        calc: "${{r}}^{{{beforeBelow}}}$ = {{f.atBefore}}, still above {{threshold}}\n${{r}}^{{{firstBelow}}}$ = {{f.atFirst}}, below {{threshold}}\nso the first step below the threshold is step {{firstBelow}}",
        why: "A repeated factor is a power, and the threshold marks where the gradient is almost gone.",
      },
      {
        label: "Compare with a forget gate",
        ask: T`Compare a forget gate of {{f1}} with the RNN factor {{gateRnn}} over {{gateSteps}} steps.`,
        formula: T`f^{n}\ \text{versus}\ r^{n}`,
        inWords: "raise each to the power n and compare the two results.",
        calc: "${{f1}}^{{{gateSteps}}}$ = {{f.gateShort}} for a forget gate\n${{gateRnn}}^{{{gateSteps}}}$ = {{f.rnnShort}} for the RNN factor",
        why: "A factor close to one loses far less over the same number of steps.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start with the weight {{whh}} and the hidden values {{f.hs.0}}, {{f.hs.1}}, {{f.hs.2}} and {{f.hs.3}}." },
      { caption: "Each tanh slope is one minus the square of its hidden value: {{f.slopes.0}}, {{f.slopes.1}}, {{f.slopes.2}} and {{f.slopes.3}}." },
      { caption: "Multiply each slope by {{whh}} to get the factors {{f.factors.0}}, {{f.factors.1}}, {{f.factors.2}} and {{f.factors.3}}; all four are below 1." },
      { caption: "Multiplying the four factors leaves {{f.product}}, so about {{gonePercent}} percent of the gradient is gone." },
      { caption: "A belt of forget gates {{f.fs.0}}, {{f.fs.1}}, {{f.fs.2}} and {{f.fs.3}} over the same {{gap}} steps leaves {{f.lstmPath}}." },
      { caption: "A plain RNN path with the factors {{f.rnnFactors.0}}, {{f.rnnFactors.1}}, {{f.rnnFactors.2}} and {{f.rnnFactors.3}} leaves {{f.rnnPath}}, against {{f.lstmPath}} for the belt." },
    ],
  },
  check: [
    {
      q: "Each backward step of an RNN multiplies the gradient by {{r}}. What is left after {{ns.1}} steps?",
      options: [
        "{{f.dividedBy}}: the factor divided by {{ns.1}}",
        "{{f.decay.0}}: the value after only {{ns.0}} steps",
        "{{f.decay.1}}: the factor to the power {{ns.1}}",
        "{{f.gateAtN}}: the value for a factor of {{f1}}",
      ],
      answer: 2,
      why: [
        "Not correct: {{f.dividedBy}} divides the factor by {{ns.1}}. Steps combine by repeated multiplication, not by division.",
        "Not correct: {{f.decay.0}} is what is left after only {{ns.0}} steps. The question asks about {{ns.1}}, so more is lost.",
        "Correct: {{r}} is multiplied in once per step, so after {{ns.1}} steps it is raised to the power {{ns.1}}, which is {{f.decay.1}}.",
        "Not correct: {{f.gateAtN}} comes from a factor of {{f1}}, not {{r}}. A larger factor loses less over the same steps.",
      ],
    },
    {
      q: "Why does the gradient of a plain RNN shrink as the gap between the loss and an early step grows?",
      options: [
        "The loss is computed only at the last step, so almost no error is sent back to the earlier steps.",
        "Each step multiplies the gradient by a weight and a tanh slope, a factor that is usually below 1.",
        "A softmax at the output tends to squeeze the error toward zero before it is passed back in time.",
        "Every step adds a little noise to the gradient, and the noise can pile up until it drowns out the signal.",
      ],
      answer: 1,
      why: [
        "Not correct: the loss at the last step is exactly where the gradient starts, and it is sent back through every earlier step.",
        "Correct: one factor is multiplied in per step, so a product of many factors below 1 falls exponentially with the gap.",
        "Not correct: the gradient also vanishes without a softmax. The cause is the weight and tanh slope repeated inside the recurrence.",
        "Not correct: backpropagation adds no noise. The gradient shrinks because the same factors are multiplied again and again.",
      ],
    },
    {
      q: "What does gradient clipping do?",
      options: [
        "It cuts the sequence into short pieces so the gradient only travels a few steps back.",
        "It limits each weight to a maximum value, which keeps the factors from growing.",
        "It scales a tiny gradient up until it reaches the early steps, which cures vanishing gradients.",
        "It scales a gradient down once it passes a threshold, which tames exploding gradients.",
      ],
      answer: 3,
      why: [
        "Not correct: cutting the sequence into pieces is truncated backpropagation through time. Clipping keeps the whole gap and rescales the gradient.",
        "Not correct: clipping acts on the gradient, not on the weights. The weights stay as they are and only the size of the update is limited.",
        "Not correct: clipping only shrinks gradients that are too large. It never scales a tiny gradient up, so it cannot cure vanishing.",
        "Correct: when the size of the gradient passes the threshold it is scaled down, so one huge update cannot wreck training.",
      ],
    },
    {
      q: "An LSTM keeps its memory on a cell-state path with a forget gate on it. What does that guarantee about the gradient along the path?",
      options: [
        "It is exactly 1 at every step, so the gradient can never shrink anywhere along the path.",
        "It is mostly the tanh slope, so it tends to fade along the path as it does in a plain RNN.",
        "Nothing exact: the factor is the forget gate, which helps while the gate stays near 1.",
        "It tends to grow, because the gate can be set to a weight that is larger than 1.",
      ],
      answer: 2,
      why: [
        "Not correct: a gate comes from a sigmoid, so it is below 1 and never exactly 1. The LSTM only keeps the factor close to 1.",
        "Not correct: the factor along the cell-state path is the forget gate, not the tanh slope. That is why it can stay near 1 where the plain RNN factor cannot.",
        "Correct: the factor is the forget gate, between 0 and 1. It can sit near 1, but it is below 1 whenever the gate is partly closed.",
        "Not correct: a forget gate is a sigmoid output between 0 and 1, so the factor cannot be above 1.",
      ],
    },
    {
      q: "Each backward step of a plain RNN multiplies the gradient by {{input.factor}}. How much of the gradient is left after {{input.steps}} steps?",
      compute: true,
      options: [
        "The factor multiplied one time too many",
        "The factor multiplied once for each step",
        "The factor divided by the number of steps",
        "The factor times the number of steps",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.over}} is {{input.factor}} multiplied {{alt.plus}} times, one more than the {{input.steps}} steps asked.",
        "Correct: {{input.steps}} steps mean {{input.steps}} multiplications, and {{input.factor}} multiplied {{input.steps}} times is {{f.alt.right}}.",
        "Not correct: {{f.alt.divided}} is {{input.factor}} divided by {{input.steps}}. Steps combine by repeated multiplication, not by division.",
        "Not correct: {{f.alt.times}} is {{input.factor}} times {{input.steps}}. That treats the steps as repeated addition and gives a value above 1 for a gradient that only shrinks.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Explain why the gradient of a vanilla RNN vanishes over long sequences. An RNN has wₕₕ = 0.8 and hidden values h₁ = 0.5, h₂ = −0.4, h₃ = 0.3, h₄ = 0.6. Compute the factor at each step and the product ∂h₄/∂h₀. (10 marks)",
      parts: [
        {
          ask: "Explain why the gradient vanishes over long sequences.",
          marks: 3,
          answer:
            "1 mark: backpropagation through time multiplies one factor wₕₕ(1 − h²) per step. 1 mark: the tanh slope 1 − h² is at most 1, so when |wₕₕ| < 1 every factor is smaller than 1 in size. 1 mark: a product of many factors below 1 falls exponentially with the gap, so the gradient reaching early steps is almost zero and they cannot learn.",
        },
        {
          ask: "Compute the tanh slope 1 − h² at each step.",
          marks: 2,
          answer: "1 mark: the slope is 1 − h² at each step. 1 mark: 1 − 0.5² = 0.75; 1 − (−0.4)² = 0.84; 1 − 0.3² = 0.91; 1 − 0.6² = 0.64.",
          check: {
            label: "The four tanh slopes (4 numbers)",
            expectedKey: "slopes",
            steps: ["The slope is 1 − h² at each step, using the four hidden values {{hs.0}}, {{hs.1}}, {{hs.2}} and {{hs.3}}."],
          },
        },
        {
          ask: "Compute the factor wₕₕ(1 − h²) at each step.",
          marks: 2,
          answer: "1 mark: the factor is wₕₕ times the slope. 1 mark: 0.8 × 0.75 = 0.6000; 0.8 × 0.84 = 0.6720; 0.8 × 0.91 = 0.7280; 0.8 × 0.64 = 0.5120.",
          check: {
            label: "The four factors (4 numbers)",
            expectedKey: "factors",
            steps: ["The factor is {{whh}} times the slope at each step."],
          },
        },
        {
          ask: "Compute the product ∂h₄/∂h₀.",
          marks: 2,
          answer: "1 mark: multiply the four factors: 0.6000 × 0.6720 × 0.7280 × 0.5120 = 0.1503. 1 mark: about 85 percent of the gradient is gone after only four steps.",
          check: {
            label: "The product of the four factors (1 number)",
            expectedKey: "product",
            steps: ["Multiply the four factors together, first by second by third by fourth."],
          },
        },
        {
          ask: "If every factor stayed at 0.6, after how many steps would the product first fall below 0.01?",
          marks: 1,
          answer: "1 mark: 0.6⁹ = 0.0101 and 0.6¹⁰ = 0.0060, so after 10 steps.",
          check: {
            label: "Steps until the product first falls below 0.01 (1 number)",
            expectedKey: "firstBelow",
            steps: ["Multiply by {{r}} again and again until the product is under {{threshold}}."],
          },
        },
      ],
    },
    {
      prompt: "Explain the vanishing and exploding gradient problems in recurrent networks and list four ways to deal with them. (10 marks)",
      parts: [
        {
          ask: "Define vanishing and exploding gradients and say what causes them.",
          marks: 4,
          answer:
            "1 mark: in BPTT the gradient across a gap is a product of one factor per step. 1 mark: factors below 1 shrink the product toward 0 (vanishing): weights barely change and early inputs are not learned. 1 mark: factors above 1 make it grow exponentially (exploding): updates are huge, the loss diverges and NaN values can appear. 1 mark: saturated tanh and sigmoid units have small slopes, which makes vanishing common.",
        },
        {
          ask: "List four remedies and say what each does.",
          marks: 4,
          answer:
            "1 mark each for any four. Gradient clipping scales a gradient down when its length passes a threshold (explosion). Careful initialisation keeps the gradient size stable (orthogonal or identity for the recurrent matrix, Xavier or He for the other layers). Truncated BPTT sends the gradient back only k steps, so fewer factors multiply. LSTM and GRU give memory a gated, additive path whose factor can stay near 1. Skip connections let the gradient bypass layers. Attention and transformers avoid the long chain.",
        },
        {
          ask: "Which remedy is aimed at vanishing gradients in recurrent networks and why?",
          marks: 2,
          answer:
            "1 mark: the LSTM and the GRU. 1 mark: their cell update is additive, so the factor along the memory path is a gate value the network can learn to keep near 1, rather than a weight times a tanh slope that is usually below 1.",
        },
      ],
    },
    {
      title: "Gradient clipping",
      prompt:
        "Explain how gradient clipping by norm works and why it is used. At one update the gradient of a recurrent network is g = [3, 4] and the threshold is τ = 1. Compute the length of g, the scale factor and the clipped gradient, and say what happens if τ = 10. (10 marks)",
      parts: [
        {
          ask: "Explain what gradient clipping by norm does and which problem it addresses.",
          marks: 3,
          answer:
            "1 mark: exploding gradients make the updates huge and the loss diverge. 1 mark: when the length of the gradient passes the threshold τ, the whole gradient is multiplied by τ divided by its length. 1 mark: the direction is kept and only the length changes; a gradient already below τ is left alone. Clipping does not help vanishing gradients.",
        },
        {
          ask: "Compute the length ‖g‖.",
          marks: 2,
          answer: "1 mark: ‖g‖ = √(3² + 4²). 1 mark: = √25 = 5.",
          check: {
            label: "Length of the gradient (1 number)",
            expectedKey: "clipNorm",
            steps: ["Add the squares of the entries, {{clip.g.0}}² and {{clip.g.1}}², then take the square root."],
          },
        },
        {
          ask: "Compute the scale factor τ / ‖g‖ for τ = 1.",
          marks: 2,
          answer: "1 mark: the length 5 is above the threshold 1, so the gradient is clipped. 1 mark: the scale is 1 / 5 = 0.2.",
          check: {
            label: "Scale factor (1 number)",
            expectedKey: "clipScale",
            steps: ["Divide the threshold {{clip.tau}} by the length {{fc.norm}}."],
          },
        },
        {
          ask: "Compute the clipped gradient.",
          marks: 2,
          answer: "1 mark: multiply each entry by 0.2. 1 mark: the clipped gradient is [0.6, 0.8], and its length is 1.",
          check: {
            label: "Clipped gradient (2 numbers)",
            expectedKey: "clipped",
            steps: ["Multiply both entries by the scale {{fc.scale}}."],
          },
        },
        {
          ask: "What is the clipped gradient if the threshold is τ = 10?",
          marks: 1,
          answer: "1 mark: the length 5 is below 10, so nothing is clipped and the gradient stays [3, 4].",
          check: {
            label: "Gradient with threshold 10 (2 numbers)",
            expectedKey: "clipKept",
            steps: ["Compare the length {{fc.norm}} with the threshold {{clip.bigTau}}: clip only when the length is larger."],
          },
        },
      ],
    },
  ],
  trainer: {
    question:
      "Explain the vanishing gradient problem in a vanilla RNN and describe how an LSTM avoids it. Support your answer with the relevant formulas and a small numeric example.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "A vanilla RNN has hₜ = tanh(Wₕₕ hₜ₋₁ + Wₓₕ xₜ + b), with the same weights at every step. Backpropagation through time sends the gradient back through every step. The vanishing gradient problem is that this gradient shrinks toward 0 as it travels back, so early steps cannot be learned.",
        earn: "1 mark for the recurrence with the same weights at every step. 1 mark for the gradient shrinking toward zero so early steps are not learned.",
      },
      {
        name: "Formula",
        marks: 2,
        tex: T`\dfrac{\partial h_t}{\partial h_k}=\prod_{j=k+1}^{t}
\mathrm{diag}\!\left(1-h_j^{2}\right)W_{hh},
\dfrac{\partial C_t}{\partial C_k}\approx\prod_{j=k+1}^{t} f_j`,
        inWords: "the RNN gradient across a gap multiplies one tanh slope and one weight per step; along the LSTM cell path it multiplies one forget gate per step.",
        answer:
          "The RNN gradient across a gap is ∂hₜ/∂hₖ = ∏ from j = k+1 to t of diag(1 − hⱼ²) Wₕₕ, one factor per step. In the LSTM the cell-state gradient along the belt is ∂Cₜ/∂Cₖ ≈ ∏ fⱼ, a product of forget gates.",
        earn: "1 mark for the RNN product of one factor per step. 1 mark for the LSTM product of forget gates.",
      },
      {
        name: "Why",
        marks: 3,
        answer:
          "Each RNN factor is a weight times the tanh slope 1 − h², and the slope is at most 1. If the factors are below 1 the product falls exponentially with the gap (vanishing); above 1 it grows (exploding). The LSTM replaces the repeated weight-and-tanh with the additive update Cₜ = fₜ * Cₜ₋₁ + iₜ * C̃ₜ. The factor along the belt is then the forget gate, which the network can keep near 1.",
        earn: "1 mark for a repeated weight-times-slope factor that makes the product shrink or grow with the gap. 1 mark for the additive cell update. 1 mark for the forget gate as the factor, kept near 1.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "Over 4 steps the forget gates 0.9, 0.8, 0.9 and 0.7 multiply to 0.4536. The RNN factors w·(tanh slope), with w = 1.2 and slopes 0.6, 0.5, 0.8 and 0.4, are 0.72, 0.60, 0.96 and 0.48, and they multiply to 0.1991. Over longer gaps the difference grows: ten steps of 0.9 leave 0.3487, ten steps of 0.5 leave 0.0010.",
        earn: "1 mark for the product of the forget gates. 1 mark for the RNN factors and their product.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer:
          "A product of many factors below 1 vanishes. The LSTM keeps its factor near 1 through the forget gate, so its gradient survives much longer.",
        earn: "1 mark for linking a factor near 1 to a gradient that survives.",
      },
    ],
    mistakes: [
      "Saying the gradient vanishes only because of the sigmoid. In the RNN it is the repeated Wₕₕ and tanh slope factors.",
      "Forgetting that the same weights are used at every step, so the same factor repeats.",
      "Claiming an LSTM can never lose gradient. It keeps the cell-state path near fₜ, which can still be below 1.",
      "Mixing up vanishing (factors below 1) and exploding (factors above 1).",
      "Using clipping as a cure for vanishing gradients. It only shrinks gradients that are too long.",
      "Cutting each entry down to τ and calling it clipping by norm. Scale the whole vector by τ over its length instead.",
    ],
  },
  data: {
    factors: { r: 0.6, steps: [5, 10, 20], threshold: 0.01, explode: 1.5, explodeSteps: 10 },
    rnnExam: { whh: 0.8, hs: [0.5, -0.4, 0.3, 0.6] },
    path: { fs: [0.9, 0.8, 0.9, 0.7], ws: [1.2, 1.2, 1.2, 1.2], slopes: [0.6, 0.5, 0.8, 0.4] },
    gates: { f1: 0.9, f2: 0.99, rnn: 0.6, steps: 10, longSteps: 50 },
    clip: { g: [3, 4], tau: 1, bigTau: 10 },
    computed: {
      "clip.norm": "l2Norm(g) = 5 from js/core/clipping.js",
      "clip.scale": "clipByNorm(g, tau).scale = tau / norm = 0.2",
      "clip.clipped": "clipByNorm(g, tau).clipped = [0.6, 0.8]; byValue = clipByValue(g, tau) = [1, 1]",
      "clip.kept": "clipByNorm(g, bigTau).clipped = [3, 4], not clipped",
      "factors.pow": "cumProd(Array(n).fill(r)) for n = 5, 10, 20 from js/core/lstm.js",
      "factors.stepsToFall": "stepsToFall(0.6) = 9.0152, so the first whole step below 0.01 is 10",
      "factors.explode": "cumProd(Array(10).fill(1.5)).at(-1)",
      "rnnExam.slopes": "hs.map(tanhPrime)",
      "rnnExam.factors": "slopes.map(s => whh * s)",
      "rnnExam.product": "cumProd(factors).at(-1)",
      "path.lstm": "cellPath(fs, 0, fs.length)",
      "path.rnnFactors": "ws[j] * slopes[j]",
      "path.rnn": "cumProd(rnnFactors).at(-1)",
      "gates.curves": "gradientCurves({ f, w: 1, slope: rnn, n }) for f = 0.9 and 0.99",
    },
  },
};
