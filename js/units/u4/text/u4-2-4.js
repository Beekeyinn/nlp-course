// 4.2.4 Sinusoidal positional encoding. Plain data, no DOM. Numbers in text are listed in data.computed.
const T = String.raw;

export const subject = {
  id: "u4-2-4",
  title: "Sinusoidal positional encoding",
  theory: [
    {
      label: "Attention cannot see order",
      points: [
        "Self-attention treats a sentence as a set.",
        "Swap two tokens and the outputs swap with them, so nothing in the maths says which word came first.",
        "The model needs a position signal added to each token.",
      ],
      pitfalls: [
        {
          lead: "Start counting at 0.",
          text: "Position 0 gives [0, 1, 0, 1]. Starting positions or pairs at 1 shifts every value.",
        },
      ],
      figure: "Two sentences with the same words in different order give the same set of output vectors, shuffled; a question mark where order should appear.",
    },
    {
      label: "Add a position vector",
      points: [
        "Each token vector is the sum of its embedding and a position vector of the same length.",
        "Adding keeps the width at $d_{\\mathrm{model}}$; concatenating would widen it.",
      ],
      formula: T`z_p=\emb{E}(\text{token}_p)+\pos{PE}(p)`,
      inWords: "the embedding says which word; the position vector says where; their sum carries both.",
      pitfalls: [
        {
          lead: "Add, do not concatenate.",
          text: "The position vector is added to the embedding. Concatenating would change the width and is not what the Transformer does.",
        },
      ],
      figure: "Tokens The, cat, sat each with an embedding bar and a position bar added into one combined bar z0, z1, z2.",
    },
    {
      label: "The sinusoidal formula",
      points: [
        "Position pos and pair index i both start at 0.",
        "Even dimensions take a sine and odd dimensions the cosine of the same angle, in radians.",
        "For $d_{\\mathrm{model}}$ = 4 there are two pairs, with divisors 1 and 100, not 10000 and 10000.",
      ],
      formula: T`\pos{PE}_{(pos,2i)}=\sin\!\left(\dfrac{pos}{10000^{2i/d_{\text{model}}}}\right),\qquad \pos{PE}_{(pos,2i+1)}=\cos\!\left(\dfrac{pos}{10000^{2i/d_{\text{model}}}}\right)`,
      inWords: "even dimensions take a sine and odd dimensions the cosine of the same angle; the angle shrinks as the pair index i grows.",
      pitfalls: [
        {
          lead: "Radians, not degrees.",
          text: "sin 2 is 0.9093 in radians but 0.0349 in degrees. Put the calculator in radian mode before you compute.",
        },
        {
          lead: "The divisor for pair 1 is 100.",
          text: "For $d_{\\mathrm{model}}$ = 4, $10000^{2/4}$ = 100, not 10000. Only pair 0 uses the divisor 1.",
        },
        {
          lead: "Interleave, do not split.",
          text: "The vector is [sin, cos, sin, cos], not [sin, sin, cos, cos]. Some code stores all sines first, then all cosines; use the interleaved layout.",
        },
        {
          lead: "Another common notation",
          text: "d and $d_{\\mathrm{model}}$ both mean the embedding width.",
        },
      ],
      figure: "Row of d_model = 4 slots labelled sin, cos, sin, cos with the divisor 10000^(2i/d) shown under each pair: 1 and 100.",
    },
    {
      label: "Worked example: position 2, four dimensions",
      points: [
        "Pair 0: angle 2 / 1 = 2 rad, so sin 2 = 0.9093 and cos 2 = -0.4161.",
        "Pair 1: angle 2 / 100 = 0.02 rad, so sin 0.02 = 0.0200 and cos 0.02 = 0.9998.",
        "PE(2) = [0.9093, -0.4161, 0.0200, 0.9998].",
        "Position 1 gives [0.8415, 0.5403, 0.0100, 1.0000].",
      ],
      figure: "Unit circle for pair 0 with the point at angle 2 rad and its sine and cosine marked; a small second circle for pair 1 at angle 0.02; the four values collected into one bar.",
    },
    {
      label: "Fast and slow clocks",
      points: [
        "Each pair is a clock with its own speed.",
        "For $d_{\\mathrm{model}}$ = 4 the wavelengths are 6.2832 positions (fast) and 628.3185 positions (slow).",
        "The fast pair separates neighbours, the slow pair separates far-apart positions, and together every position gets its own code.",
      ],
      formula: T`\text{wavelength}_i=2\pi\cdot10000^{2i/d_{\text{model}}}`,
      inWords: "wavelength is how many positions pass before the wave repeats; a bigger i gives a longer wavelength.",
      figure: "Two sine curves over positions 0 to 20: the fast one repeats about three times, the slow one barely bends; a dot at position 2 on both.",
    },
    {
      label: "Why sinusoids",
      points: [
        "Values stay between -1 and 1, there are no parameters to learn, and any length works, even longer than in training.",
        "Shifting by k positions rotates each (sin, cos) pair by a fixed angle, so attention can learn relative offsets.",
        "Rotating PE(2) by k = 1 gives PE(3) = [0.1411, -0.9900, 0.0300, 0.9996].",
      ],
      formula: T`\begin{bmatrix}\sin\omega(p{+}k)\\\cos\omega(p{+}k)\end{bmatrix}=\begin{bmatrix}\cos\omega k&\sin\omega k\\-\sin\omega k&\cos\omega k\end{bmatrix}\begin{bmatrix}\sin\omega p\\\cos\omega p\end{bmatrix}`,
      inWords: "the angle-addition formulas say that moving k positions turns each pair by the angle ωk, whatever p is.",
      figure: "The point for position 2 on the unit circle turns by a fixed arc to land on position 3; the same arc applied from any other position.",
    },
    {
      label: "Other choices",
      points: [
        "Learned encodings keep a table with one trained vector per position.",
        "A model with 512 positions and $d_{\\mathrm{model}}$ = 512 stores 262,144 extra parameters and fails beyond position 512.",
        "Newer models use relative biases, rotary encodings (RoPE) or ALiBi. The original Transformer used sinusoids.",
      ],
      figure: "Three small cards: sinusoidal (no parameters), learned (a table of 512 rows), rotary (turns Q and K by position); only the first is highlighted.",
    },
  ],
  exam: [
    {
      prompt: "Worked example: positional encoding at position 2. (10 marks)",
      parts: [
        {
          ask: "Explain why transformers need positional encoding.",
          marks: 3,
          answer:
            "Self-attention treats the tokens as a set: shuffling the input just shuffles the output, so it cannot use word order. Positional encoding adds a position-dependent vector to every embedding so the model can tell where each token is.",
        },
        {
          ask: "Highlight the advantages of sinusoidal positional encodings.",
          marks: 3,
          answer:
            "Values stay in [-1, 1]. There are no parameters to learn. Waves of many wavelengths give every position a distinct code. It works for lengths beyond those in training. PE(pos + k) is a fixed rotation of PE(pos), so relative offsets are easy to learn.",
        },
        {
          ask: "Given PE(pos,2i) = sin(pos / $10000^{2i/d}$) and PE(pos,2i+1) = cos(pos / $10000^{2i/d}$), compute the positional encoding vector for pos = 2 and d = 4.",
          marks: 4,
          answer:
            "Pair 0: angle 2 / $10000^0$ = 2, giving sin 2 = 0.9093 and cos 2 = -0.4161. Pair 1: angle 2 / $10000^{2/4}$ = 2 / 100 = 0.02, giving sin 0.02 = 0.0200 and cos 0.02 = 0.9998. PE = [0.9093, -0.4161, 0.0200, 0.9998].",
        },
      ],
    },
    {
      prompt: "Positional encoding with 6 dimensions. (10 marks)",
      parts: [
        {
          ask: "For $d_{\\text{model}}$ = 6 there are three pairs. Give the divisor of each pair.",
          marks: 3,
          answer: "$10000^{2i/6}$ for i = 0, 1, 2: 1, 21.5443 and 464.1589.",
        },
        {
          ask: "Compute the three angles for pos = 1.",
          marks: 3,
          answer: "1 / 1 = 1, 1 / 21.5443 = 0.0464 and 1 / 464.1589 = 0.0022 radians.",
        },
        {
          ask: "Give the positional encoding vector for pos = 1.",
          marks: 4,
          answer: "PE(1) = [sin 1, cos 1, sin 0.0464, cos 0.0464, sin 0.0022, cos 0.0022] = [0.8415, 0.5403, 0.0464, 0.9989, 0.0022, 1.0000].",
        },
      ],
    },
    {
      prompt: "Frequencies for 8 dimensions. (10 marks)",
      parts: [
        {
          ask: "For $d_{\\text{model}}$ = 8 write the divisor $10000^{2i/8}$ of each of the four pairs.",
          marks: 3,
          answer: "i = 0, 1, 2, 3 give 1, 10, 100 and 1000.",
        },
        {
          ask: "Compute PE(3) for $d_{\\text{model}}$ = 8.",
          marks: 5,
          answer: "Angles 3, 0.3, 0.03 and 0.003. PE(3) = [sin 3, cos 3, sin 0.3, cos 0.3, sin 0.03, cos 0.03, sin 0.003, cos 0.003] = [0.1411, -0.9900, 0.2955, 0.9553, 0.0300, 0.9996, 0.0030, 1.0000].",
        },
        {
          ask: "Which pair changes fastest from one position to the next, and which slowest?",
          marks: 2,
          answer: "Pair 0 (angle = pos) changes fastest; pair 3 (angle = pos / 1000) changes slowest.",
        },
      ],
    },
  ],
  trainer: {
    question:
      "Explain why transformers need positional encoding and highlight the advantage of sinusoidal positional encodings. Given PE(pos,2i) = sin(pos / $10000^{2i/d}$) and PE(pos,2i+1) = cos(pos / $10000^{2i/d}$), compute the positional encoding vector for position 2 and model dimension 4.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "Attention treats a sentence as a set: shuffle the words and each word's output stays the same. Positional encoding adds a position-dependent vector to every embedding so the model can use word order.",
        earn: "1 mark for attention being order-blind. 1 mark for PE being added to the embeddings.",
      },
      {
        name: "Formula",
        marks: 2,
        tex: T`\pos{PE}_{(pos,2i)}=\sin\!\left(\dfrac{pos}{10000^{2i/d}}\right),\quad \pos{PE}_{(pos,2i+1)}=\cos\!\left(\dfrac{pos}{10000^{2i/d}}\right)`,
        inWords: "even dimensions take the sine, odd ones the cosine, of an angle that shrinks as i grows.",
        answer: "PE(pos,2i) = sin(pos / $10000^{2i/d}$); PE(pos,2i+1) = cos(pos / $10000^{2i/d}$).",
        earn: "1 mark for sine on even and cosine on odd dimensions. 1 mark for the $10000^{2i/d}$ term.",
      },
      {
        name: "Why sinusoids",
        marks: 3,
        answer:
          "Values stay in [-1, 1]. There are no parameters to learn. Every position gets a distinct code from waves of many wavelengths. It works for any length, even longer than training (extrapolation). PE(pos + k) is a fixed rotation of PE(pos), so attention can learn relative offsets easily.",
        earn: "1 mark for bounded and parameter-free. 1 mark for unique codes at many frequencies, any length. 1 mark for the rotation or relative-position property.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "pos = 2, d = 4. Pair i = 0: angle 2 rad gives sin = 0.9093, cos = -0.4161. Pair i = 1: angle 2 / 100 = 0.02 rad gives sin = 0.0200, cos = 0.9998. So PE = [0.9093, -0.4161, 0.0200, 0.9998].",
        earn: "1 mark for correct angles (radians, divisors 1 and 100). 1 mark for the 4 values.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Sinusoidal encodings give the model order information for free, bounded, and usable beyond the training length.",
        earn: "1 mark for a one-line conclusion tied to the advantage.",
      },
    ],
    mistakes: [
      "Using degrees instead of radians. Switch the calculator to radian mode.",
      "Using 10000 as the divisor for the second pair when d = 4; it is $10000^{2/4}$ = 100.",
      "Starting positions or pair indices at 1.",
      "Writing all sines first, then all cosines. The layout is interleaved.",
      "Saying the encoding is concatenated to the embedding. It is added.",
    ],
  },
  data: {
    examples: {
      q2: { pos: 2, d: 4 },
      d6: { pos: 1, d: 6 },
      d8: { pos: 3, d: 8 },
      learned: { maxLen: 512, d: 512 },
    },
    computed: {
      q2Angles: "[0, 1].map((i) => q2.pos * peOmega(i, q2.d))",
      q2Pe: "positionalEncoding(q2.pos, q2.d)",
      pos1Pe: "positionalEncoding(1, q2.d)",
      pos0Pe: "positionalEncoding(0, q2.d)",
      q2Wavelengths: "[0, 1].map((i) => peWavelength(i, q2.d))",
      q2Shifted: "peShift(positionalEncoding(2, q2.d), 1)",
      sinDeg2: "sinDeg(2)",
      d6Divisors: "[0, 1, 2].map((i) => 1 / peOmega(i, d6.d))",
      d6Angles: "[0, 1, 2].map((i) => d6.pos * peOmega(i, d6.d))",
      d6Pe: "positionalEncoding(d6.pos, d6.d)",
      d8Divisors: "[0, 1, 2, 3].map((i) => 1 / peOmega(i, d8.d))",
      d8Angles: "[0, 1, 2, 3].map((i) => d8.pos * peOmega(i, d8.d))",
      d8Pe: "positionalEncoding(d8.pos, d8.d)",
      learnedParams: "learnedPeParams(learned.maxLen, learned.d)",
    },
    steps: [
      { label: "Pick the pairs", caption: "$d_{\\text{model}}$ = 4 gives two sine-cosine pairs, i = 0 and i = 1.", latex: T`i\in\{0,1\}`, values: [], highlight: "two pairs" },
      { label: "Angles", caption: "Angle = pos / $10000^{2i/d}$: for pos = 2 the angles are 2 and 0.02 radians.", latex: T`\theta_i=\dfrac{pos}{10000^{2i/d}}`, values: ["q2Angles"], highlight: "angles" },
      { label: "Pair 0", caption: "Sine and cosine of 2 radians: 0.9093 and -0.4161.", latex: T`[\sin 2,\;\cos 2]`, values: ["q2Pe"], highlight: "first two slots" },
      { label: "Pair 1", caption: "Sine and cosine of 0.02 radians: 0.0200 and 0.9998.", latex: T`[\sin 0.02,\;\cos 0.02]`, values: ["q2Pe"], highlight: "last two slots" },
      { label: "Assemble", caption: "Interleave the pairs: PE(2) = [0.9093, -0.4161, 0.0200, 0.9998].", latex: T`\pos{PE}(2)=[\sin 2,\cos 2,\sin 0.02,\cos 0.02]`, values: ["q2Pe"], highlight: "whole vector" },
    ],
  },
};
