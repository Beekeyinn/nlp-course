// 2.5.1 Cosine similarity. Exam focus: embeddings and cosine.
const T = String.raw;

export const subject = {
  id: "u2-5-1",
  title: "Cosine similarity",
  theory: [
    {
      label: "Compare directions, not lengths",
      points: [
        "Cosine similarity measures the angle between two vectors rather than their length.",
        "Two embeddings pointing the same way are about the same kind of word.",
        "The length tends to correlate with how frequent the word is.",
        "Cat and dog score high, cat and airplane low.",
      ],
      figure: "Two arrows from the origin with the angle between them shaded; a second pair at the same angle but longer shows the same cosine.",
    },
    {
      label: "The formula",
      points: [
        "Multiply matching entries and add to get the dot product.",
        "Then divide by the two vector lengths.",
        "The result is the cosine of the angle between them.",
      ],
      formula: T`\cos(A,B)=\dfrac{A\cdot B}{\lVert A\rVert\,\lVert B\rVert}
=\dfrac{\sum_iA_iB_i}{\sqrt{\sum_iA_i^2}\ \sqrt{\sum_iB_i^2}}`,
      inWords: "the dot product divided by both lengths: the cosine of the angle between the two vectors.",
      symbols: [
        { sym: "$\\cos(A,B)$", means: "cosine similarity: how closely vectors A and B point the same way" },
        { sym: "$A, B$", means: "the two vectors being compared" },
        { sym: "$A\\cdot B$", means: "dot product: multiply matching entries and add them up" },
        { sym: "$\\lVert A\\rVert$", means: "length of vector A" },
        { sym: "$A_i, B_i$", means: "the i-th entry of vector A and of vector B" },
        { sym: "$\\sum_i$", means: "add up the term over every position i" },
        { sym: "$\\sqrt{\\ }$", means: "square root" },
      ],
      pitfalls: [
        {
          lead: "Do not drop the lengths.",
          text: "The dot product on its own is not the cosine. Divide by both lengths, or the answer depends on vector size.",
        },
        {
          lead: "A zero vector has no cosine.",
          text: "Its length is 0, so the division is not defined and the cosine is not 0. Libraries often return 0 by convention; state it if you use it.",
        },
      ],
      figure: "Two vectors with three chips below them: dot product, length of A, length of B, feeding a division sign and the result.",
    },
    {
      label: "Data flow: four steps",
      points: [
        "Vectors A and B come in.",
        "Take the dot product of the pair and the length of each vector.",
        "Divide the dot product by the two lengths.",
        "A number between -1 and 1 comes out.",
        "Each length is the square root of a vector's dot product with itself.",
      ],
      figure: "Boxes in a row: vector A and vector B, dot, two norms, divide, cosine and angle; a packet labelled with the running value moves through.",
    },
    {
      label: "Worked example: small numbers",
      points: [
        "p = [3, 0] and q = [4, 4].",
        "Dot product 3 x 4 + 0 x 4 = 12; lengths 3 and 5.6569.",
        "Cosine = 12 / (3 x 5.6569) = 0.7071, an angle of 45 degrees.",
        "q lies halfway between the p axis and the other axis.",
      ],
      pitfalls: [
        {
          lead: "Give 4 decimals.",
          text: "Round late and quote cosines to 4 decimals. For cat and lion the exact value is 0.9985. At 2 decimals it reads 1.00, which is 0.0015 away and outside the 0.001 that the site's checker accepts.",
        },
      ],
      figure: "Both arrows on a 2D grid with a 45 degree arc; the dot product and length chips display 12, 3 and 5.6569.",
    },
    {
      label: "What the number means",
      points: [
        "A cosine of 1 means the same direction (very similar).",
        "0 means at right angles (unrelated).",
        "-1 means opposite directions, which is possible when embeddings contain negative values.",
        "Cosine is a similarity, not a distance: bigger is closer.",
      ],
      formula: T`\theta=\operatorname{arccos}\bigl(\cos(A,B)\bigr)`,
      inWords: "the angle is the inverse cosine of the similarity; a cosine of 1 means the same direction, so the angle is 0.",
      symbols: [
        { sym: "$\\theta$", means: "angle between the two vectors, in degrees" },
        { sym: "$\\operatorname{arccos}$", means: "inverse cosine: the angle whose cosine is the number inside the brackets" },
      ],
      pitfalls: [
        {
          lead: "Cosine is not a distance.",
          text: "A bigger cosine means closer, while a smaller Euclidean distance means closer. Do not mix them when ranking.",
        },
      ],
      figure: "A semicircle dial from 1 on the right through 0 at the top to -1 on the left, with a needle that follows the angle slider.",
    },
    {
      label: "Embeddings: cat, dog, car",
      points: [
        "cat = [0.4, 0.2, 0.8], dog = [0.5, 0.1, 0.7], car = [-0.7, 0.8, -0.2].",
        "cat . dog = 0.78 with lengths 0.9165 and 0.8660, so cos = 0.9827 (angle 10.67 degrees).",
        "cat . car = -0.28, so cos = -0.2824.",
        "Cat is far closer to dog than to car.",
      ],
      figure: "Three arrows in 3D space, cat and dog nearly parallel, car pointing away; cosine labels sit on the arcs.",
    },
    {
      label: "Length does not matter",
      points: [
        "Stretching a vector leaves its cosine unchanged: cos([1, 2], [3, 6]) = 1, the same as cos([1, 2], [1, 2]).",
        "The dot product does change, from 5 to 15.",
        "This is why cosine is preferred for comparing words.",
      ],
      pitfalls: [
        {
          lead: "Cosine ignores length.",
          text: "cos(a, 3a) stays 1 while a . 3a is three times a . a. Cosine reads direction only.",
        },
      ],
      figure: "A vector and its stretched copy overlap with the same angle; a bar for the dot product grows while the cosine bar stays level.",
    },
  ],
  // New site fields (the old site ignores them). {{placeholders}} fill from app/src/subjects/u2-5-1.js.
  intuition: {
    text: "Picture each vector as an arrow from one point. Two arrows that point the same way describe similar things, however long they are. Here A = [{{small.p.0}}, {{small.p.1}}] and B = [{{small.q.0}}, {{small.q.1}}] sit {{pq.angle2}} degrees apart, so the cosine is {{f.pq.cos}}. Move the angle slider and the cosine moves between 1 and -1. Stretch B and the dot product grows, but the cosine stays put.",
    figure: "Two arrows from one point on a plane: A fixed along the horizontal axis, B turned by an angle slider and stretched by a second slider. An arc marks the angle. A table prints both vectors, the dot product, both lengths, the cosine and the angle live, and a short meter marks the cosine between -1 and 1.",
  },
  workItOut: {
    kind: "calc",
    question: T`Word embeddings are cat = [{{pets.cat.0}}, {{pets.cat.1}}, {{pets.cat.2}}], dog = [{{pets.dog.0}}, {{pets.dog.1}}, {{pets.dog.2}}] and car = [{{pets.car.0}}, {{pets.car.1}}, {{pets.car.2}}]. Compute the cosine similarity of cat and dog from the dot product and the two lengths, and the angle between them in degrees. Then compute the cosine of cat and car and say which word is closer to cat. Give cosines to four decimals and angles to two.`,
    steps: [
      {
        label: "Write the two vectors",
        calc: T`A = cat = [{{pets.cat.0}}, {{pets.cat.1}}, {{pets.cat.2}}]
B = dog = [{{pets.dog.0}}, {{pets.dog.1}}, {{pets.dog.2}}]`,
        why: "Both have the same length, so their entries pair up one to one.",
      },
      {
        label: "Multiply matching entries and add",
        formula: T`A\cdot B=\sum_iA_iB_i`,
        inWords: "multiply the entries of A and B that sit in the same place, then add the products.",
        calc: T`cat · dog = {{pets.cat.0}}·{{pets.dog.0}} + {{pets.cat.1}}·{{pets.dog.1}} + {{pets.cat.2}}·{{pets.dog.2}}
= {{f.cd.terms.0}} + {{f.cd.terms.1}} + {{f.cd.terms.2}} = {{f.cd.dot}}`,
        why: "The dot product is large when big entries sit in the same places.",
      },
      {
        label: "Find each length",
        formula: T`\lVert A\rVert=\sqrt{\sum_iA_i^2}\qquad\lVert B\rVert=\sqrt{\sum_iB_i^2}`,
        inWords: "square every entry of a vector, add the squares, then take the square root.",
        calc: T`|cat| = √({{f.cd.sqa.0}} + {{f.cd.sqa.1}} + {{f.cd.sqa.2}}) = √{{f.cd.sumsqa}} = {{f.cd.na}}
|dog| = √({{f.cd.sqb.0}} + {{f.cd.sqb.1}} + {{f.cd.sqb.2}}) = √{{f.cd.sumsqb}} = {{f.cd.nb}}`,
        why: "A vector's length is the square root of its dot product with itself.",
      },
      {
        label: "Divide by both lengths",
        formula: T`\cos(A,B)=\dfrac{A\cdot B}{\lVert A\rVert\,\lVert B\rVert}`,
        inWords: "divide the dot product by the product of the two lengths.",
        calc: T`$\cos(\text{cat},\text{dog})$ = {{f.cd.dot}} / ({{f.cd.na}} × {{f.cd.nb}}) = {{f.cd.dot}} / {{f.cd.prod}} = {{f.cd.cos}}`,
        why: "Dividing by both lengths removes the size and leaves only the direction.",
      },
      {
        label: "Read the angle",
        formula: T`\theta=\operatorname{arccos}\bigl(\cos(A,B)\bigr)`,
        inWords: "the angle is the inverse cosine of the similarity, read in degrees.",
        calc: T`angle = arccos({{f.cd.cos}}) = {{cd.angle2}} degrees`,
        why: "A small angle means the two vectors point almost the same way.",
      },
      {
        ask: "Part 2: repeat the calculation for cat and car, then name the word closer to cat.",
        label: "Repeat for car",
        formula: T`\cos(A,B)=\dfrac{A\cdot B}{\lVert A\rVert\,\lVert B\rVert}`,
        inWords: "the same three moves with B = car: dot product, the two lengths, then divide.",
        calc: T`B = car = [{{pets.car.0}}, {{pets.car.1}}, {{pets.car.2}}]
cat · car: products [{{f.cc.terms.0}}, {{f.cc.terms.1}}, {{f.cc.terms.2}}] add up to {{f.cc.dot}}
|car| = √({{f.cc.sqb.0}} + {{f.cc.sqb.1}} + {{f.cc.sqb.2}}) = √{{f.cc.sumsqb}} = {{f.cc.nb}}
$\cos(\text{cat},\text{car})$ = {{f.cc.dot}} / ({{f.cc.na}} × {{f.cc.nb}}) = {{f.cc.dot}} / {{f.cc.prod}} = {{f.cc.cos}}, an angle of {{cc.angle2}} degrees`,
        why: "The larger cosine marks the closer word, so cat sits far nearer to dog than to car. By hand, arccos of the printed {{f.cc.cos}} gives {{s.ccHand}} degrees; the exact cosine gives {{cc.angle2}}.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start with cat = [{{pets.cat.0}}, {{pets.cat.1}}, {{pets.cat.2}}] and dog = [{{pets.dog.0}}, {{pets.dog.1}}, {{pets.dog.2}}]." },
      { caption: "Pair up the entries, multiply and add: the dot product is {{f.cd.dot}}." },
      { caption: "Measure each vector: cat has length {{f.cd.na}} and dog has length {{f.cd.nb}}." },
      { caption: "Divide the dot product {{f.cd.dot}} by the product of the two lengths, {{f.cd.prod}}." },
      { caption: "The quotient is the cosine, {{f.cd.cos}}, which is an angle of {{cd.angle2}} degrees." },
    ],
  },
  check: [
    {
      q: "Why do embedding systems usually compare words with cosine similarity rather than the raw dot product?",
      options: [
        "The dot product cannot be computed once vectors have more than three numbers.",
        "Cosine always gives a larger number than the dot product does.",
        "Cosine divides out both lengths, so it compares direction and ignores size.",
        "Cosine needs fewer vectors in the vocabulary than the dot product does.",
      ],
      answer: 2,
      why: [
        "Not correct: the dot product works for vectors of any size, so size is not the obstacle.",
        "Not correct: the cosine never goes above 1, while the dot product of long vectors can be far larger. Which one is larger is not the point.",
        "Correct: stretching a vector changes the dot product but not the cosine, and length tends to correlate with how frequent a word is, not with its meaning.",
        "Not correct: both measures compare two vectors at a time, so the size of the vocabulary enters neither one.",
      ],
    },
    {
      q: "p = [{{small.p.0}}, {{small.p.1}}] and q = [{{small.q.0}}, {{small.q.1}}]. What is the cosine similarity of p and q?",
      options: ["{{f.pqL1}}", "{{f.pq.cos}}", "{{f.pqRound}}", "{{f.pqFirst}}"],
      answer: 1,
      why: [
        "Not correct: {{f.pqL1}} adds up the entries to get each length instead of squaring them, adding and taking the square root.",
        "Correct: the dot product is {{pq.dot}}, the lengths are {{pq.na}} and {{f.pq.nb}}, and {{pq.dot}} / ({{pq.na}} × {{f.pq.nb}}) = {{f.pq.cos}}, an angle of {{pq.angle2}} degrees.",
        "Not correct: {{f.pqRound}} cuts the length of q down to {{pqFloor}} before dividing. Keep {{f.pq.nb}} until the end.",
        "Not correct: {{f.pqFirst}} uses the first entry of q, {{small.q.0}}, as its length, so the second entry is ignored.",
      ],
    },
    {
      q: "What is the cosine of [{{stretch.a.0}}, {{stretch.a.1}}] and [{{stretch.b.0}}, {{stretch.b.1}}], and what does the value tell you?",
      options: [
        "One half, because the second vector is longer, so the match is weaker.",
        "Zero, because the two vectors have different entries and share nothing.",
        "Minus one, because the second vector is bigger and so points the other way.",
        "{{f.ab.cos}}, because both vectors point the same way; length is ignored.",
      ],
      answer: 3,
      why: [
        "Not correct: a longer vector raises the dot product and the lengths together, so length cancels and the cosine does not drop.",
        "Not correct: zero means the vectors are at right angles. Here the dot product is {{ab.dot}}, which is not zero.",
        "Not correct: minus one means exactly opposite directions. Both vectors have positive entries, so they point the same way.",
        "Correct: [{{stretch.b.0}}, {{stretch.b.1}}] is {{stretch.b.0}} × [{{stretch.a.0}}, {{stretch.a.1}}], so the lengths cancel and the cosine is {{f.ab.cos}}.",
      ],
    },
    {
      q: "What is the cosine similarity of a zero vector, such as [0, 0, 0], with any other vector?",
      options: [
        "It has no value, because the zero vector has length 0 and the division fails.",
        "It is zero, because the dot product of a zero vector with anything is zero.",
        "It is one, because a zero vector points in every direction at once.",
        "It is minus one, because a zero vector is the opposite of every vector.",
      ],
      answer: 0,
      why: [
        "Correct: the dot product is 0 and so is the product of the lengths, so the cosine is 0 / 0 and has {{s.zeroCos}}.",
        "Not correct: the top of the fraction is zero, but so is the bottom, and 0 / 0 is not 0. The cosine has no value.",
        "Not correct: a zero vector has no direction at all, so it cannot match every direction.",
        "Not correct: a zero vector has no direction, so it cannot be opposite to anything. The cosine has no value.",
      ],
    },
    {
      q: "p = [{{input.p.0}}, {{input.p.1}}] and q = [{{input.q.0}}, {{input.q.1}}]. What is the cosine similarity of p and q?",
      compute: true,
      options: [
        "The dot product over the squared lengths",
        "The dot product over both lengths",
        "The dot product over the length of q only",
        "The dot product on its own",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.squared}} divides by the squared lengths, {{alt.sumsqa}} × {{alt.sumsqb}}, instead of the lengths themselves, which makes the answer far too small.",
        "Correct: the dot product is {{alt.dot}}, the lengths are {{alt.na}} and {{f.alt.nb}}, and {{alt.dot}} / ({{alt.na}} × {{f.alt.nb}}) = {{f.alt.cos}}.",
        "Not correct: {{f.alt.onlyQ}} divides by the length of q only. The length of p, {{alt.na}}, belongs in the denominator too.",
        "Not correct: {{alt.dot}} is the dot product on its own. A cosine never goes above 1, so a larger value shows the lengths were left out.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Define embeddings and explain cosine similarity, with an example. (10 marks)",
      parts: [
        {
          ask: "Define embeddings in machine learning and NLP.",
          marks: 2,
          answer:
            "An embedding maps each word to a dense vector of d real numbers (usually 50 to 300), learned from text so that words used in similar contexts get nearby vectors. A one-hot vector has V entries and treats every pair of words as equally unrelated.",
        },
        {
          ask: "Write the cosine similarity formula and explain how it reflects semantic similarity.",
          marks: 4,
          answer:
            "cos(A, B) = A.B / (|A| |B|). Words used in similar contexts get vectors pointing in similar directions (the distributional hypothesis), and cosine compares direction while ignoring length, which mostly tracks frequency. A cosine near 1 means similar meaning, near 0 unrelated, near -1 opposite.",
        },
        {
          ask: "cat = [0.4, 0.2, 0.8], dog = [0.5, 0.1, 0.7], car = [-0.7, 0.8, -0.2]. Compute cos(cat, dog) and cos(cat, car).",
          marks: 4,
          answer:
            "cat.dog = 0.20 + 0.02 + 0.56 = 0.78. |cat| = sqrt(0.84) = 0.9165 and |dog| = sqrt(0.75) = 0.8660. cos(cat, dog) = 0.78 / (0.9165 x 0.8660) = 0.9827. cat.car = -0.28 + 0.16 - 0.16 = -0.28; |car| = 1.0817; cos(cat, car) = -0.2824. Cat is far closer to dog.",
          check: {
            label: "Cosine of cat with dog, then with car (2 numbers)",
            expectedKey: "catDogCar",
            steps: [
              "Multiply matching entries and add: cat · dog = {{f.cd.dot}} and cat · car = {{f.cc.dot}}.",
              "Divide each dot product by the two lengths: {{f.cd.na}} × {{f.cd.nb}} for dog and {{f.cc.na}} × {{f.cc.nb}} for car.",
            ],
          },
        },
      ],
    },
    {
      prompt: "Which word is most similar to cat? (5 marks)",
      parts: [
        {
          ask: "Using cat, dog and car above and lion = [0.45, 0.25, 0.82], find the cosine of cat with each other word and name the most similar one.",
          marks: 5,
          answer:
            "cos(cat, dog) = 0.9827, cos(cat, car) = -0.2824, cos(cat, lion) = 0.9985. Lion is the most similar. (Lion rounds to 1.00 at 2 decimals, but the exact value is 0.9985, so give 4 decimals.)",
          check: {
            label: "Cosine of cat with dog, car and lion (3 numbers)",
            expectedKey: "catAll",
            steps: ["Repeat the dot product and the two lengths for each word, then compare the three cosines: the largest is the closest."],
          },
        },
      ],
    },
    {
      prompt: "Dot product and cosine of small vectors. (5 marks)",
      parts: [
        {
          ask: "Compute the dot product and the cosine of a = [1, 2, 3] and b = [2, 0, 1].",
          marks: 3,
          answer:
            "a.b = 2 + 0 + 3 = 5. |a| = sqrt(14) = 3.7417 and |b| = sqrt(5) = 2.2361. cos = 5 / (3.7417 x 2.2361) = 0.5976.",
          check: {
            label: "Dot product, then cosine (2 numbers)",
            expectedKey: "intsDotCos",
            steps: [
              "Multiply matching entries and add: {{ints.a.0}}·{{ints.b.0}} + {{ints.a.1}}·{{ints.b.1}} + {{ints.a.2}}·{{ints.b.2}} = {{ii.dot}}.",
              "Divide the dot product by the two lengths {{f.ii.na}} and {{f.ii.nb}}.",
            ],
          },
        },
        {
          ask: "What is cos(a, 3a) and why?",
          marks: 2,
          answer:
            "It is 1: a · 3a = 3|a|² and |a||3a| = 3|a|², so the lengths cancel. Scaling a vector does not change its cosine.",
          check: {
            label: "Cosine of a with 3a (1 number)",
            expectedKey: "triple",
            steps: ["The dot product is three times a · a and the product of the lengths is also three times a · a, so the ratio is the same whatever the entries."],
          },
        },
      ],
    },
  ],
  trainer: {
    question:
      "Define embeddings in the context of machine learning and NLP, and explain how cosine similarity reflects semantic similarity between vectors. Support your answer with a worked example using cat = [0.4, 0.2, 0.8], dog = [0.5, 0.1, 0.7] and car = [-0.7, 0.8, -0.2].",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "An embedding maps each word to a dense vector of d real numbers (usually 50 to 300), learned from text so that words used in similar contexts get nearby vectors. A one-hot vector has V entries and treats every pair of words as equally unrelated.",
        earn: "1 mark: a word becomes a dense real vector. 1 mark: similar contexts give nearby vectors, in contrast with one-hot.",
      },
      {
        name: "Formula",
        marks: 2,
        answer:
          "cos(A, B) = A·B / (|A| |B|) = (Σ AᵢBᵢ) / (√(Σ Aᵢ²) √(Σ Bᵢ²)). In words: multiply matching entries and add, then divide by the two lengths. The result is the cosine of the angle between the vectors.",
        earn: "1 mark: dot product on top. 1 mark: both lengths below, range -1 to 1.",
      },
      {
        name: "Why it reflects meaning",
        marks: 3,
        answer:
          "The distributional hypothesis says a word is known by the company it keeps, so training places words with shared contexts in similar directions. Cosine compares direction and ignores length, and length mostly tracks how frequent a word is. A cosine near 1 means the same direction (similar meaning), near 0 unrelated, near -1 opposite.",
        earn: "1 mark: distributional hypothesis. 1 mark: cosine measures the angle and ignores length. 1 mark: meaning of 1, 0 and -1.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "cat.dog = 0.78, |cat| = 0.9165, |dog| = 0.8660, so cos(cat, dog) = 0.9827. cos(cat, car) = -0.2824. Cat is far closer to dog than to car.",
        earn: "1 mark: dot product and lengths. 1 mark: both cosines, within 0.001.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "Embeddings turn words into dense vectors, and cosine similarity turns 'similar meaning' into a number by comparing directions.",
        earn: "1 mark: one sentence linking vectors, direction and meaning.",
      },
    ],
    mistakes: [
      "Defining an embedding as 'a number for a word' with no mention of a dense vector or of context.",
      "Writing the cosine formula without the lengths in the denominator (that is only the dot product).",
      "Saying cosine measures distance. It measures the angle; a bigger cosine means closer.",
      "Claiming cosine uses vector length. Stretching a vector leaves its cosine unchanged.",
      "Skipping the distributional hypothesis, so the 'why' mark is lost.",
      "Giving cosines to 2 decimals only, which can land more than 0.001 from the exact value (cat and lion read 1.00 against 0.9985).",
    ],
  },
  data: {
    pets: { cat: [0.4, 0.2, 0.8], dog: [0.5, 0.1, 0.7], car: [-0.7, 0.8, -0.2], lion: [0.45, 0.25, 0.82] },
    small: { p: [3, 0], q: [4, 4] },
    ints: { a: [1, 2, 3], b: [2, 0, 1] },
    stretch: { a: [1, 2], b: [3, 6] },
    computed: {
      pq: "dot([3,0],[4,4]): 12; norm: 3 and 5.6569; cosine([3,0],[4,4]): 0.7071; angleDeg: 45",
      catDog: "dot(cat, dog): 0.78; norm(cat): 0.9165; norm(dog): 0.8660; cosine: 0.9827; angleDeg: 10.67",
      catCar: "dot(cat, car): -0.28; norm(car): 1.0817; cosine: -0.2824; angleDeg: 106.41",
      catLion: "cosine(cat, lion): 0.9985",
      ints: "dot(a, b): 5; norm(a): 3.7417; norm(b): 2.2361; cosine: 0.5976",
      stretch: "cosine([1,2],[3,6]): 1; dot([1,2],[1,2]): 5; dot([1,2],[3,6]): 15",
    },
  },
};
