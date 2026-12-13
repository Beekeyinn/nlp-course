// 2.5.1 Cosine similarity. Exam focus (sample exam Q5: embeddings and cosine).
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
        "The length mostly reflects how frequent the word is.",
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
      formula: T`\cos(A,B)=\dfrac{A\cdot B}{\lVert A\rVert\,\lVert B\rVert}=\dfrac{\sum_iA_iB_i}{\sqrt{\sum_iA_i^2}\ \sqrt{\sum_iB_i^2}}`,
      inWords: "the dot product divided by both lengths: the cosine of the angle between the two vectors.",
      pitfalls: [
        {
          lead: "Do not drop the lengths.",
          text: "The dot product on its own is not the cosine. Divide by both lengths, or the answer depends on vector size.",
        },
        {
          lead: "A zero vector has no cosine.",
          text: "Its length is 0, so the division is not defined; it is not 0.",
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
          text: "Round late and quote cosines to 4 decimals. At 2 decimals you can land outside the exam's tolerance of 0.001. For cat and lion the exact value is 0.9985, which reads 0.99 at 2 decimals.",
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
            "cos(cat, dog) = 0.9827, cos(cat, car) = -0.2824, cos(cat, lion) = 0.9985. Lion is the most similar. (At 2 decimals cat and lion read 0.99; the exact value is 0.9985.)",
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
        },
        {
          ask: "What is cos(a, 3a) and why?",
          marks: 2,
          answer:
            "It is 1: a · 3a = 3|a|² and |a||3a| = 3|a|², so the lengths cancel. Scaling a vector does not change its cosine.",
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
      "Giving cosines to 2 decimals only and landing outside 0.001 of the key.",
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
