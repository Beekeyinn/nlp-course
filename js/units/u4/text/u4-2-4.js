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
      symbols: [
        { sym: "$z_p$", means: "input vector for the token at position p" },
        { sym: "$\\emb{E}(\\text{token}_p)$", means: "embedding of the token at position p" },
        { sym: "$\\pos{PE}(p)$", means: "position vector for position p" },
      ],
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
      formula: T`\pos{PE}_{(pos,2i)}=\sin\!\left(\dfrac{pos}{10000^{2i/d_{\mathrm{model}}}}\right),\qquad \pos{PE}_{(pos,2i+1)}=\cos\!\left(\dfrac{pos}{10000^{2i/d_{\mathrm{model}}}}\right)`,
      inWords: "even dimensions take a sine and odd dimensions the cosine of the same angle; the angle shrinks as the pair index i grows.",
      symbols: [
        { sym: "$\\pos{PE}_{(pos,2i)}$", means: "position encoding at position pos, even dimension 2i" },
        { sym: "$\\pos{PE}_{(pos,2i+1)}$", means: "position encoding at position pos, odd dimension 2i+1" },
        { sym: "$pos$", means: "position of the token in the sentence" },
        { sym: "$i$", means: "index of the dimension pair" },
        { sym: "$\\sin, \\cos$", means: "sine and cosine, with the angle in radians" },
        { sym: "$d_{\\mathrm{model}}$", means: "width of each token vector" },
        { sym: "$\\theta_i$", means: "angle of pair i in radians: the position divided by that pair's divisor" },
      ],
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
      formula: T`\text{wavelength}_i=2\pi\cdot10000^{2i/d_{\mathrm{model}}}`,
      inWords: "wavelength is how many positions pass before the wave repeats; a bigger i gives a longer wavelength.",
      symbols: [
        { sym: "$\\text{wavelength}_i$", means: "number of positions before pair i repeats" },
        { sym: "$\\pi$", means: "pi, the circle constant" },
        { sym: "$i$", means: "index of the dimension pair" },
        { sym: "$d_{\\mathrm{model}}$", means: "width of each token vector" },
      ],
      figure: "Two sine curves over positions 0 to 20: the fast one repeats about three times, the slow one barely bends; a dot at position 2 on both.",
    },
    {
      label: "Why sinusoids",
      points: [
        "Values stay between -1 and 1, nothing is learned, and any length can be computed (the paper says it may allow longer inputs).",
        "Shifting by k positions rotates each (sin, cos) pair by a fixed angle, so attention can learn relative offsets.",
        "Rotating PE(2) by k = 1 gives PE(3) = [0.1411, -0.9900, 0.0300, 0.9996].",
      ],
      formula: T`\begin{aligned}
\begin{bmatrix}\sin\omega(p{+}k)\\\cos\omega(p{+}k)\end{bmatrix}\\
&=\begin{bmatrix}\cos\omega k&\sin\omega k\\-\sin\omega k&\cos\omega k\end{bmatrix}\\
&\phantom{=}\begin{bmatrix}\sin\omega p\\\cos\omega p\end{bmatrix}
\end{aligned}`,
      inWords: "the angle-addition formulas say that moving k positions turns each pair by the angle ωk, whatever p is.",
      symbols: [
        { sym: "$\\sin, \\cos$", means: "sine and cosine, with the angle in radians" },
        { sym: "$\\omega$", means: "angular frequency: radians per position for this pair" },
        { sym: "$p$", means: "a position in the sentence" },
        { sym: "$k$", means: "the number of positions we move forward" },
      ],
      figure: "The point for position 2 on the unit circle turns by a fixed arc to land on position 3; the same arc applied from any other position.",
    },
    {
      label: "Three ways to give position",
      points: [
        "Sinusoidal: a fixed formula, no parameters, added to the embeddings.",
        "Learned: one trained vector per position, so maxLen · $d_{\\mathrm{model}}$ parameters ({{c.learnedParams}} here), no row past maxLen.",
        "Rotary (RoPE): nothing is added; q and k are turned by an angle that grows with position.",
        "Sinusoidal and learned are absolute (where a token is); RoPE is relative (the gap between tokens).",
      ],
      pitfalls: [
        {
          lead: "Relative biases and ALiBi are other relative choices.",
          text: "They add a position-dependent term to the attention scores instead of changing the embeddings.",
        },
      ],
      figure: "A comparison table of the three methods with the parameter count printed.",
    },
    {
      label: "Rotary encoding (RoPE) in one line",
      points: [
        "Cut q and k into pairs and turn pair i at position m by the angle m · $\\theta_i$.",
        "The score between positions m and n then depends only on the gap n − m.",
      ],
      formula: T`\langle R_m\,\q{q},\;R_n\,\k{k}\rangle=\langle \q{q},\;R_{n-m}\,\k{k}\rangle`,
      inWords: "turning the query to position m and the key to position n gives the same score as turning only the key by the gap n − m.",
      symbols: [
        { sym: "$\\langle \\cdot,\\cdot\\rangle$", means: "dot product of two vectors" },
        { sym: "$R_m, R_n$", means: "rotation matrices for positions m and n" },
        { sym: "$\\q{q}$", means: "query vector" },
        { sym: "$\\k{k}$", means: "key vector" },
        { sym: "$m, n$", means: "positions of the query and of the key" },
        { sym: "$R_{n-m}$", means: "rotation by the gap between the two positions" },
      ],
      pitfalls: [
        {
          lead: "RoPE is not added to the embedding.",
          text: "It rotates q and k inside every attention layer. The embeddings stay as they are.",
        },
      ],
      figure: "Two arrows q and k on a plane, each turned by its own position; the angle between them shown as the gap.",
    },
    {
      label: "Worked example: rotary, one pair",
      points: [
        "Take q = k = [1, 0] and a turn of {{rope.theta}} radian per position.",
        "Position {{rope.m}} turns q to [cos {{rope.m}}, sin {{rope.m}}] = [{{f.rope.q.0}}, {{f.rope.q.1}}]. Position {{rope.n}} turns k to [{{f.rope.k.0}}, {{f.rope.k.1}}].",
        "Their dot product is cos({{rope.m}} − {{rope.n}}) = {{f.rope.dot}}.",
        "Positions {{rope.m2}} and {{rope.n2}} have the same gap, so they give {{f.rope.dotShifted}} too.",
      ],
      figure: "Two arrows turned by 3 and 1 radians with the gap of 2 radians marked; a second pair turned by 5 and 3 with the same gap.",
    },
    {
      label: "Remember",
      points: [
        "Start pos and i at 0; use radians; divisors are 1 and 100 for $d_{\\mathrm{model}}$ = 4.",
        "Layout is interleaved: sin, cos, sin, cos.",
        "The position vector is added to the embedding, never joined.",
        "Sinusoidal: no parameters; learned: maxLen · $d_{\\mathrm{model}}$; RoPE: turns q and k.",
      ],
      figure: "Not drawn: a short revision list.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u4-2-4.js.
  // Never write ${ + {{ in a T template: use a plain string, as in step 1 of Work it out.
  intuition: {
    text: T`Each pair of slots is a clock hand with its own speed. With $d_{\mathrm{model}}$ = {{d}}, the fast hand turns once every {{g.wavelengths.0}} positions and the slow hand once every {{g.wavelengths.1}}. Neighbouring positions differ on the fast hand; far-apart ones differ on the slow hand. Together the hands give position {{pos}} the reading [{{f.pe.0}}, {{f.pe.1}}, {{f.pe.2}}, {{f.pe.3}}].`,
    figure: "Slider for the position, with a choice of model dimension. A plot of the sine curve of every pair over many positions: the first pair wiggles fast, later pairs bend slowly. A marker line sits at the chosen position, with a dot on each curve. Beside it a table lists each pair's wavelength, angle, sine and cosine, and the full position code, all live.",
  },
  workItOut: {
    kind: "calc",
    question: T`Given $\pos{PE}_{(pos,2i)}=\sin\!\big(pos/{{base}}^{2i/d_{\mathrm{model}}}\big)$ and $\pos{PE}_{(pos,2i+1)}=\cos\!\big(pos/{{base}}^{2i/d_{\mathrm{model}}}\big)$, compute the positional encoding vector for position {{pos}} with model dimension {{d}}. Show the divisor and the angle of each pair. Give four decimals, with the angles in radians.`,
    steps: [
      {
        label: "Pick the pairs and their divisors",
        formula: T`\text{divisor}_i={{base}}^{2i/d_{\mathrm{model}}}`,
        inWords: "the base raised to 2i over the model size. A later pair gets a larger divisor, so it turns more slowly.",
        calc: "$d_{\\mathrm{model}}$ = {{d}}, so {{pairs}} pairs: $i$ = 0 and $i$ = 1\ndivisor = ${{base}}^{2i/d_{\\mathrm{model}}}$\n$i$ = 0: ${{base}}^{{{exps.0}}}$ = {{g.divisors.0}}\n$i$ = 1: ${{base}}^{{{exps.1}}}$ = {{g.divisors.1}}",
        why: "Each pair has its own divisor, and the divisor grows with the pair index.",
      },
      {
        label: "Find the angles",
        formula: T`\theta_i=\dfrac{pos}{\text{divisor}_i}`,
        inWords: "divide the position by the pair's divisor. The result is an angle in radians.",
        calc: T`angle = pos / divisor
$i$ = 0: {{pos}} / {{g.divisors.0}} = {{g.angles.0}} radians
$i$ = 1: {{pos}} / {{g.divisors.1}} = {{g.angles.1}} radians`,
        why: "The angle is the position divided by the divisor, measured in radians.",
      },
      {
        label: "Fill pair 0",
        formula: T`\pos{PE}_{(pos,2i)}=\sin\theta_i,\qquad \pos{PE}_{(pos,2i+1)}=\cos\theta_i`,
        inWords: "the even entry is the sine of the pair's angle and the odd entry is the cosine. Here i is 0.",
        calc: T`$\sin {{g.angles.0}}$ = {{f.pe.0}}
$\cos {{g.angles.0}}$ = {{f.pe.1}}`,
        why: "Pair 0 turns fastest, so its angle is the largest.",
      },
      {
        label: "Fill pair 1",
        formula: T`\pos{PE}_{(pos,2i)}=\sin\theta_i,\qquad \pos{PE}_{(pos,2i+1)}=\cos\theta_i`,
        inWords: "the same rule with the next pair's angle. Here i is 1.",
        calc: T`$\sin {{g.angles.1}}$ = {{f.pe.2}}
$\cos {{g.angles.1}}$ = {{f.pe.3}}`,
        why: "Pair 1 turns slowly, so its angle is small and its sine stays close to the angle itself.",
      },
      {
        label: "Assemble the vector",
        formula: T`\pos{PE}(pos)=\big[\pos{PE}_{(pos,0)},\;\pos{PE}_{(pos,1)},\;\dots,\;\pos{PE}_{(pos,d_{\mathrm{model}}-1)}\big]`,
        inWords: "list the entries from dimension 0 upwards: sine, cosine, sine, cosine, one pair after another.",
        calc: T`PE({{pos}}) = [{{f.pe.0}}, {{f.pe.1}}, {{f.pe.2}}, {{f.pe.3}}]
order: sine, cosine, sine, cosine`,
        why: "The sine and cosine of each pair alternate, so the pairs are interleaved, not stacked.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "A model width of {{d}} gives {{pairs}} sine-cosine pairs, with divisors {{g.divisors.0}} and {{g.divisors.1}}." },
      { caption: "Divide the position {{pos}} by each divisor: the angles are {{g.angles.0}} and {{g.angles.1}} radians." },
      { caption: "Pair 0: the sine and cosine of {{g.angles.0}} radians are {{f.pe.0}} and {{f.pe.1}}." },
      { caption: "Pair 1: the sine and cosine of {{g.angles.1}} radians are {{f.pe.2}} and {{f.pe.3}}." },
      { caption: "Interleave the pairs: the position code is [{{f.pe.0}}, {{f.pe.1}}, {{f.pe.2}}, {{f.pe.3}}]." },
      { caption: "Add the position code to the embedding of {{token}}, [{{g.embedding.0}}, {{g.embedding.1}}, {{g.embedding.2}}, {{g.embedding.3}}]: the sum is [{{f.embedPe.0}}, {{f.embedPe.1}}, {{f.embedPe.2}}, {{f.embedPe.3}}], still {{d}} numbers." },
    ],
  },
  check: [
    {
      q: T`For position {{pos}} and $d_{\mathrm{model}}$ = {{d}}, what is the divisor in the angle of the second sine-cosine pair (i = 1)?`,
      options: [
        "{{g.divisors.0}}, the base raised to the power 0",
        "{{pos}}, the position of the word being encoded",
        "{{g.divisors.1}}, the base raised to the power 2i/d",
        "{{base}}, the base itself, with the exponent left out",
      ],
      answer: 2,
      why: [
        "Not correct: {{g.divisors.0}} is the divisor of the first pair (i = 0), where the exponent is zero. The second pair has i = 1.",
        "Not correct: {{pos}} is the position, the number being divided, not the divisor.",
        "Correct: the divisor is {{base}} raised to 2i/d, which for i = 1 and d = {{d}} is {{base}} to the power {{exps.1}}, so {{g.divisors.1}}. The angle is {{pos}} / {{g.divisors.1}} = {{g.angles.1}} radians.",
        "Not correct: {{base}} is the base of the power. The exponent 2i/d must still be applied to it.",
      ],
    },
    {
      q: "Two sentences use the same words in a different order, and no position signal is added. What does self-attention do with them?",
      options: [
        "It favours the first word, so the two sentences get clearly different outputs.",
        "It reads the words from left to right, so it can recover the order by itself.",
        "It finds the order in the word embeddings, which already carry each word's place.",
        "It gives each word the same output as before, just shuffled, so order is invisible.",
      ],
      answer: 3,
      why: [
        "Not correct: attention has no favourite place. Each word is compared with every other word in the same way, wherever it stands.",
        "Not correct: attention is not a left-to-right reader. Every word is scored against every word at once.",
        "Not correct: an embedding says which word it is, not where it stands. The same word has the same embedding in any place.",
        "Correct: swapping two words only swaps their outputs, so the set of outputs is unchanged. That is why a position signal has to be added.",
      ],
    },
    {
      q: "A token embedding has {{d}} numbers and the position vector also has {{d}} numbers. How are they combined, and what width results?",
      options: [
        "Joined end to end, giving {{dConcat}} numbers per token.",
        "Added slot by slot, giving {{d}} numbers per token.",
        "Multiplied slot by slot, giving {{d}} numbers per token.",
        "The position vector replaces the embedding, giving {{d}} numbers per token.",
      ],
      answer: 1,
      why: [
        "Not correct: joining would widen every token to {{dConcat}} numbers, and the layers expect the width {{d}}.",
        "Correct: adding keeps the width at {{d}}, and the sum carries both which word it is and where it stands.",
        "Not correct: multiplying would shrink or flip the embedding instead of adding a signal to it. The encoding is added.",
        "Not correct: replacing the embedding would lose which word it is. The position vector is added to the embedding, not swapped for it.",
      ],
    },
    {
      q: "For {{d}} dimensions the first pair repeats every {{g.wavelengths.0}} positions and the second every {{g.wavelengths.1}}. Which statement is correct?",
      options: [
        "The second pair separates close positions, because its smaller angle changes the most per step.",
        "Both pairs repeat together, so the second pair adds nothing.",
        "The first pair separates close positions; the second separates far-apart ones.",
        "The first pair separates far-apart positions, because its wavelength is shorter.",
      ],
      answer: 2,
      why: [
        "Not correct: the second pair has the longer wavelength, so its angle moves slowly from one position to the next. It cannot tell neighbours apart.",
        "Not correct: the wavelengths {{g.wavelengths.0}} and {{g.wavelengths.1}} differ, so the pairs do not repeat together. The slow pair keeps far-apart positions distinct.",
        "Correct: the fast pair gives neighbours different readings, and the slow pair keeps far-apart positions different after the fast pair has wrapped around.",
        "Not correct: a shorter wavelength means a faster clock, which repeats sooner. It is best at telling neighbours apart, not far-apart positions.",
      ],
    },
    {
      q: T`For position {{input.pos}} and $d_{\mathrm{model}}$ = {{input.d}}, what number goes in dimension 0 of the position vector?`,
      compute: true,
      // Displayed options come from bind().compute.options, sorted ascending; this text order matches that sorted order.
      options: [
        "The sine of the first angle in radians",
        "The sine of the second angle",
        "The sine of the first angle taken as degrees",
        "The cosine of the first angle",
      ],
      answer: 0,
      why: [
        "Correct: dimension 0 is the sine of the first angle, {{input.pos}} / {{g.alt.divisors.0}} = {{g.alt.angle.0}} radians, and its sine is {{f.alt.pe.0}}.",
        "Not correct: {{f.alt.pe.2}} is the sine of the second angle, {{g.alt.angle.1}} radians. That value sits in dimension 2, not dimension 0.",
        "Not correct: {{f.alt.sinDeg}} comes from reading {{input.pos}} as degrees. The angle is in radians, so the calculator must be in radian mode.",
        "Not correct: {{f.alt.pe.1}} is the cosine of {{input.pos}} radians. It sits in dimension 1; dimension 0 holds the sine.",
      ],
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
            "1 mark: self-attention treats the tokens as a set, so shuffling the input just shuffles the output. 1 mark: it therefore cannot use word order. 1 mark: positional encoding adds a position-dependent vector to every embedding so the model can tell where each token is.",
        },
        {
          ask: "Highlight the advantages of sinusoidal positional encodings.",
          marks: 3,
          answer:
            "1 mark: values stay in [-1, 1] and there are no parameters to learn. 1 mark: waves of many wavelengths give every position a distinct code, computed at any length (the original paper says it may allow longer inputs than in training). 1 mark: PE(pos + k) is a fixed rotation of PE(pos), so relative offsets are easy to learn.",
        },
        {
          ask: "Given PE(pos,2i) = sin(pos / $10000^{2i/d}$) and PE(pos,2i+1) = cos(pos / $10000^{2i/d}$), compute the positional encoding vector for pos = 2 and d = 4.",
          marks: 4,
          answer:
            "1 mark: pair 0 has angle 2 / $10000^0$ = 2, giving sin 2 = 0.9093 and cos 2 = -0.4161. 1 mark: pair 1 has angle 2 / $10000^{2/4}$ = 2 / 100 = 0.02, giving sin 0.02 = 0.0200 and cos 0.02 = 0.9998. 2 marks: PE = [0.9093, -0.4161, 0.0200, 0.9998].",
          check: {
            label: "PE(2), four numbers (radians)",
            expectedKey: "pe",
            steps: [
              "Divide the position {{pos}} by the divisors {{g.divisors.0}} and {{g.divisors.1}}: the angles are {{g.angles.0}} and {{g.angles.1}} radians.",
              "With the calculator in radian mode, take the sine then the cosine of the first angle, then of the second.",
            ],
          },
        },
      ],
    },
    {
      prompt: "Positional encoding with 6 dimensions. (10 marks)",
      parts: [
        {
          ask: "For $d_{\\mathrm{model}}$ = 6 there are three pairs. Give the divisor of each pair.",
          marks: 3,
          answer: "1 mark per pair: $10000^{2i/6}$ for i = 0, 1, 2 gives 1, 21.5443 and 464.1589.",
          check: { label: "Divisors of the three pairs (3 numbers)", expectedKey: "d6Divisors", tol: 0.01 },
        },
        {
          ask: "Compute the three angles for pos = 1.",
          marks: 3,
          answer: "1 mark per angle: 1 / 1 = 1, 1 / 21.5443 = 0.0464 and 1 / 464.1589 = 0.0022 radians.",
          check: { label: "Angles for pos = 1 (3 numbers)", expectedKey: "d6Angles" },
        },
        {
          ask: "Give the positional encoding vector for pos = 1.",
          marks: 4,
          answer: "2 marks: PE(1) = [sin 1, cos 1, sin 0.0464, cos 0.0464, sin 0.0022, cos 0.0022] (sine then cosine of each angle, interleaved). 2 marks: = [0.8415, 0.5403, 0.0464, 0.9989, 0.0022, 1.0000].",
          check: {
            label: "PE(1) for six dimensions (6 numbers)",
            expectedKey: "d6Pe",
            steps: ["The angles are {{g.d6Angles.0}}, {{g.d6Angles.1}} and {{g.d6Angles.2}} radians: take the sine then the cosine of each, in that order."],
          },
        },
      ],
    },
    {
      prompt: "Frequencies for 8 dimensions. (10 marks)",
      parts: [
        {
          ask: "For $d_{\\mathrm{model}}$ = 8 write the divisor $10000^{2i/8}$ of each of the four pairs.",
          marks: 3,
          answer: "1 mark for the method, 2 marks for the values: i = 0, 1, 2, 3 give 1, 10, 100 and 1000.",
          check: { label: "Divisors of the four pairs (4 numbers)", expectedKey: "d8Divisors" },
        },
        {
          ask: "Compute PE(3) for $d_{\\mathrm{model}}$ = 8.",
          marks: 5,
          answer: "2 marks: the angles are 3, 0.3, 0.03 and 0.003. 3 marks: PE(3) = [sin 3, cos 3, sin 0.3, cos 0.3, sin 0.03, cos 0.03, sin 0.003, cos 0.003] = [0.1411, -0.9900, 0.2955, 0.9553, 0.0300, 0.9996, 0.0030, 1.0000].",
          check: {
            label: "PE(3) for eight dimensions (8 numbers)",
            expectedKey: "d8Pe",
            steps: ["The angles are {{g.d8Angles.0}}, {{g.d8Angles.1}}, {{g.d8Angles.2}} and {{g.d8Angles.3}} radians: take the sine then the cosine of each, in that order."],
          },
        },
        {
          ask: "Which pair changes fastest from one position to the next, and which slowest?",
          marks: 2,
          answer: "1 mark: pair 0 (angle = pos) changes fastest. 1 mark: pair 3 (angle = pos / 1000) changes slowest.",
        },
      ],
    },
    {
      prompt: "Adding a position vector to an embedding. (10 marks)",
      parts: [
        {
          ask: "For $d_{\\mathrm{model}}$ = {{add1.d}}, compute the position vector PE({{add1.pos}}).",
          marks: 3,
          answer: "1 mark: the angles are {{add1.pos}} / 1 = {{g.add1.angle.0}} and {{add1.pos}} / 100 = {{g.add1.angle.1}} radians. 2 marks: PE({{add1.pos}}) = [sin {{g.add1.angle.0}}, cos {{g.add1.angle.0}}, sin {{g.add1.angle.1}}, cos {{g.add1.angle.1}}] = [{{f.add1.pe.0}}, {{f.add1.pe.1}}, {{f.add1.pe.2}}, {{f.add1.pe.3}}].",
          check: { label: "PE(1) for four dimensions (4 numbers)", expectedKey: "add1Pe", steps: ["Pair 0 has the divisor 1 and pair 1 has the divisor 100; take the sine then the cosine of each angle in radians."] },
        },
        {
          ask: "The word {{add1Token}} at position {{add1.pos}} has the embedding {{m.add1Embedding}}. Give its input vector to the first layer.",
          marks: 4,
          answer: "2 marks: add slot by slot, embedding plus position vector. 2 marks: [{{f.add1.embedding.0}} + {{f.add1.pe.0}}, {{f.add1.embedding.1}} + {{f.add1.pe.1}}, {{f.add1.embedding.2}} + {{f.add1.pe.2}}, {{f.add1.embedding.3}} + {{f.add1.pe.3}}] = [{{f.add1.z.0}}, {{f.add1.z.1}}, {{f.add1.z.2}}, {{f.add1.z.3}}].",
          check: { label: "Input vector, embedding plus position (4 numbers)", expectedKey: "add1Z", steps: ["Add each slot of the embedding to the same slot of PE({{add1.pos}}); the width stays {{add1.d}}."] },
        },
        {
          ask: "Say what would change if the two vectors were joined instead of added, and name one cost of a learned position table.",
          marks: 3,
          answer: "1 mark: joining gives {{add1.dConcat}} numbers per token instead of {{add1.d}}, so every later layer would need a wider input. 1 mark: a learned table stores maxLen · $d_{\\mathrm{model}}$ parameters ({{c.learnedParams}} for {{maxLen}} and {{learnedD}}). 1 mark: and it has no row past maxLen, so longer inputs cannot be encoded.",
        },
      ],
    },
    {
      prompt: "Rotary encoding with one pair. (10 marks)",
      parts: [
        {
          ask: "q = k = {{m.ropeQ}}, and every position turns a vector by {{rope.theta}} radian. Give q turned to position {{rope.m}} and k turned to position {{rope.n}}.",
          marks: 4,
          answer: "2 marks: q at position {{rope.m}} is [cos {{rope.m}}, sin {{rope.m}}] = [{{f.rope.q.0}}, {{f.rope.q.1}}]. 2 marks: k at position {{rope.n}} is [cos {{rope.n}}, sin {{rope.n}}] = [{{f.rope.k.0}}, {{f.rope.k.1}}].",
          check: { label: "Turned q, then turned k (4 numbers)", expectedKey: "ropeRot", steps: ["A turn by an angle a sends [1, 0] to [cos a, sin a]; the angle is the position times {{rope.theta}}."] },
        },
        {
          ask: "Compute the dot product of the two turned vectors.",
          marks: 3,
          answer: "2 marks: {{f.rope.q.0}} · {{f.rope.k.0}} + {{f.rope.q.1}} · {{f.rope.k.1}}. 1 mark: = {{f.rope.dot}}, which is cos({{rope.m}} − {{rope.n}}).",
          check: { label: "Dot product (1 number)", expectedKey: "ropeDot" },
        },
        {
          ask: "Now turn q to position {{rope.m2}} and k to position {{rope.n2}}. Give the dot product and say what it shows.",
          marks: 3,
          answer: "1 mark: the dot product is cos({{rope.m2}} − {{rope.n2}}) = {{f.rope.dotShifted}}. 2 marks: it equals the first dot product because the gap is the same, so the score depends on the distance between positions, not on the positions themselves.",
          check: { label: "Dot product at the second pair of positions (1 number)", expectedKey: "ropeDotShifted" },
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
        tex: T`\begin{aligned}
\pos{PE}_{(pos,2i)}&=\sin\!\left(\dfrac{pos}{10000^{2i/d}}\right),\\
\pos{PE}_{(pos,2i+1)}&=\cos\!\left(\dfrac{pos}{10000^{2i/d}}\right)
\end{aligned}`,
        inWords: "even dimensions take the sine, odd ones the cosine, of an angle that shrinks as i grows.",
        answer: "PE(pos,2i) = sin(pos / $10000^{2i/d}$); PE(pos,2i+1) = cos(pos / $10000^{2i/d}$).",
        earn: "1 mark for sine on even and cosine on odd dimensions. 1 mark for the $10000^{2i/d}$ term.",
      },
      {
        name: "Why sinusoids",
        marks: 3,
        answer:
          "Values stay in [-1, 1]. There are no parameters to learn. Every position gets a distinct code from waves of many wavelengths. The code can be computed at any length; the original paper says it may allow longer inputs than in training (extrapolation). PE(pos + k) is a fixed rotation of PE(pos), so attention can learn relative offsets easily.",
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
      q2: { pos: 2, d: 4, token: "sat", embedding: [1, 0, 1, 0] }, // word at position 2 of "The cat sat", and its embedding row
      d6: { pos: 1, d: 6 },
      d8: { pos: 3, d: 8 },
      learned: { maxLen: 512, d: 512 },
      // O4: add a position vector to an embedding; one rotary pair.
      add1: { pos: 1, d: 4, token: "cat", embedding: [0.5, -1, 2, 0.25] },
      rope: { q: [1, 0], k: [1, 0], m: 3, n: 1, m2: 5, n2: 3 },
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
      { label: "Pick the pairs", caption: "$d_{\\mathrm{model}}$ = 4 gives two sine-cosine pairs, i = 0 and i = 1.", latex: T`i\in\{0,1\}`, values: [], highlight: "two pairs" },
      { label: "Angles", caption: "Angle = pos / $10000^{2i/d}$: for pos = 2 the angles are 2 and 0.02 radians.", latex: T`\theta_i=\dfrac{pos}{10000^{2i/d}}`, values: ["q2Angles"], highlight: "angles" },
      { label: "Pair 0", caption: "Sine and cosine of 2 radians: 0.9093 and -0.4161.", latex: T`[\sin 2,\;\cos 2]`, values: ["q2Pe"], highlight: "first two slots" },
      { label: "Pair 1", caption: "Sine and cosine of 0.02 radians: 0.0200 and 0.9998.", latex: T`[\sin 0.02,\;\cos 0.02]`, values: ["q2Pe"], highlight: "last two slots" },
      { label: "Assemble", caption: "Interleave the pairs: PE(2) = [0.9093, -0.4161, 0.0200, 0.9998].", latex: T`\pos{PE}(2)=[\sin 2,\cos 2,\sin 0.02,\cos 0.02]`, values: ["q2Pe"], highlight: "whole vector" },
    ],
  },
};
