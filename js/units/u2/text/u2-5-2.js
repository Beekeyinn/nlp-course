// 2.5.2 Semantic similarity: meaning closeness, distance against angle, centring, analogy.
const T = String.raw;

export const subject = {
  id: "u2-5-2",
  title: "Semantic similarity",
  theory: [
    {
      label: "Meaning, not spelling",
      points: [
        "Semantic similarity measures closeness in meaning, not exact words.",
        "Car and automobile are very similar, doctor and physician high, happy and joyful high.",
        "Cat and dog are moderate because both are animals.",
        "Modern systems compute it with word or sentence embeddings and cosine similarity.",
      ],
      pitfalls: [
        {
          lead: "Similarity is not synonymy.",
          text: "Hot and cold are close because they share contexts. Closeness in vector space means related use, not same meaning.",
        },
        {
          lead: "Toy features are teaching tools.",
          text: "The Gender, Age and Royalty numbers are hand-made. Real embeddings are learned, and their dimensions do not have names.",
        },
      ],
      figure: "Word pairs as links of different thickness: car-automobile thickest, cat-dog medium, cat-airplane a thin dashed link.",
    },
    {
      label: "Distance or angle",
      points: [
        "Euclidean distance is the straight-line length between two vectors.",
        "Cosine ignores length, so the two can disagree.",
        "With Gender, Age, Royalty features boy = [1, 2, 1], girl = [9, 2, 1], queen = [9, 7, 8]: boy is closer to girl by distance (8 against 11.7473).",
        "By cosine boy is closer to queen (0.9086 against 0.6163).",
      ],
      formula: T`d(A,B)=\sqrt{\sum_i(A_i-B_i)^2},\qquad \cos(A,B)=\dfrac{A\cdot B}{\lVert A\rVert\lVert B\rVert}`,
      inWords: "distance asks how far apart the end points are; cosine asks whether the arrows point the same way.",
      pitfalls: [
        {
          lead: "Distance and cosine can rank differently.",
          text: "Do not switch between them mid-answer. State whether you are minimising distance or maximising cosine.",
        },
      ],
      figure: "Three points in 3D with two rankings printed beside them: by distance the order is girl then queen, by cosine queen then girl.",
    },
    {
      label: "Cost",
      points: [
        "Both measures cost about one pass over the vector.",
        "For a vector of n = 300 numbers a dot product needs 2n - 1 = 599 operations and a Euclidean distance 3n - 1 = 899.",
        "At search scale the saving matters.",
        "Unit-length vectors make cosine equal to a dot product.",
      ],
      formula: T`\text{dot product: }2n-1,\qquad \text{Euclidean distance: }3n-1`,
      inWords: "n multiplications and n - 1 additions for the dot product; n subtractions, n squarings and n - 1 additions, plus a root, for the distance.",
      figure: "Two operation counters for n = 300 filling up to 599 and 899 as the vectors are scanned.",
    },
    {
      label: "Centring changes the angles",
      points: [
        "Some treatments subtract the mean of all word vectors before taking angles.",
        "On the Gender-Age plane with mean [4.5, 4.625], boy is closer to child than infant before centring (cosine 0.7474 against 0.6139).",
        "After centring the order flips (0.4397 against 0.4851).",
        "Distances do not change.",
      ],
      pitfalls: [
        {
          lead: "Centre first, if the question says so.",
          text: "Centring changes angles but not distances. Plain cosine applies no centring, so state whether you centred.",
        },
      ],
      figure: "A 2D plane with eight words; the origin moves to the mean point and the arrows from the new origin re-angle, the cosines updating beside boy.",
    },
    {
      label: "Analogy by vector arithmetic",
      points: [
        "Relations appear as directions.",
        "Take king - man + woman with the three-feature table: [1, 8, 8] - [1, 7, 1] + [9, 7, 1] = [9, 8, 8].",
        "The nearest word is queen [9, 7, 8] at distance 1; princess is at distance 6.",
        "The input words are left out of the answer.",
      ],
      formula: T`\text{queen}\approx\text{king}-\text{man}+\text{woman}`,
      inWords: "remove the male part of king, add the female part, and you land near queen.",
      pitfalls: [
        {
          lead: "Leave out the input words.",
          text: "On real vectors the nearest word to king - man + woman is often king itself. Analogy answers exclude a, b and c.",
        },
      ],
      figure: "A parallelogram of arrows from man to king and from woman to the result, which lands next to queen.",
    },
  ],
  data: {
    royal: { man: [1, 7, 1], woman: [9, 7, 1], boy: [1, 2, 1], girl: [9, 2, 1], king: [1, 8, 8], queen: [9, 7, 8], prince: [1, 2, 8], princess: [9, 2, 8] },
    plane: { boy: [1, 2], child: [5, 2], infant: [5, 1], mean: [4.5, 4.625] },
    n: 300,
    computed: {
      boyGirlDistance: "euclidean(boy, girl): 8; euclidean(boy, queen): 11.7473",
      boyGirlCosine: "cosine(boy, girl): 0.6163; cosine(boy, queen): 0.9086",
      ops: "dotOps(300): 599; euclidOps(300): 899",
      rawCosines: "cosine(boy, child): 0.7474; cosine(boy, infant): 0.6139",
      centredCosines: "after subVec(., mean): 0.4397 and 0.4851",
      distances: "euclidean(boy, child): 4; euclidean(boy, infant): 4.1231 (unchanged by centring)",
      analogy: "analogyVector(man, king, woman): [9, 8, 8]; euclidean to queen 1, to princess 6",
    },
  },
};
