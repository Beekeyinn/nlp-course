// 2.5.2 Semantic similarity: meaning closeness, distance against angle, centring, analogy.
const T = String.raw;

export const subject = {
  id: "u2-5-2",
  title: "Semantic similarity",
  images: [
    {
      src: "u2/word-clusters.webp",
      alt: "Scatter plot of word vectors projected to two dimensions, with coloured clusters labelled city, food, travel, feeling, body part and relative.",
      caption: "Words with related meanings land close together, so distance in the space stands in for similarity of meaning.",
      source: "2.1_word_embedding.pptx, slide 2",
    },
  ],
  theory: [
    {
      label: "Meaning, not spelling",
      points: [
        "Semantic similarity measures closeness in meaning, not exact words.",
        "Car and automobile are very similar, doctor and physician high, happy and joyful high.",
        "Cat and dog score fairly high because both are animals, though lower than a synonym pair such as car and automobile.",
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
      figure: "Word pairs as links of different thickness: car-automobile thickest, cat-dog slightly thinner, cat-airplane a thin dashed link.",
    },
    {
      label: "Distance or angle",
      points: [
        "Euclidean distance is the straight-line length between two vectors.",
        "Cosine ignores length, so the two can disagree.",
        "Take boy = [1, 2, 1], girl = [9, 2, 1], queen = [9, 7, 8]: boy is closer to girl than to queen by distance (8 against 11.7473).",
        "By cosine boy is closer to queen than to girl (0.9086 against 0.6163).",
      ],
      formula: T`d(A,B)=\sqrt{\sum_i(A_i-B_i)^2},\qquad \cos(A,B)=\dfrac{A\cdot B}{\lVert A\rVert\lVert B\rVert}`,
      inWords: "distance asks how far apart the end points are; cosine asks whether the arrows point the same way.",
      symbols: [
        { sym: "$d(A,B)$", means: "Euclidean distance: straight-line gap between the end points of A and B" },
        { sym: "$A, B$", means: "the two vectors being compared" },
        { sym: "$A_i, B_i$", means: "the i-th entry of vector A and of vector B" },
        { sym: "$\\sum_i$", means: "add up the term over every position i" },
        { sym: "$\\sqrt{\\ }$", means: "square root" },
        { sym: "$\\cos(A,B)$", means: "cosine similarity: how closely A and B point the same way" },
        { sym: "$A\\cdot B$", means: "dot product: multiply matching entries and add them up" },
        { sym: "$\\lVert A\\rVert$", means: "length of vector A" },
      ],
      pitfalls: [
        {
          lead: "Distance and cosine can rank differently.",
          text: "Do not switch between them mid-answer. State whether you are minimising distance or maximising cosine. Girl against queen is only a pairwise choice: boy's nearest word overall is man by both measures.",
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
      symbols: [
        { sym: "$n$", means: "number of dimensions of the vectors" },
        { sym: "$\\text{dot product}$", means: "count of arithmetic operations to compute it" },
        { sym: "$\\text{Euclidean distance}$", means: "count of arithmetic operations to compute it, root included" },
      ],
      figure: "Two operation counters for n = 300 filling up to 599 and 899 as the vectors are scanned.",
    },
    {
      label: "Centring changes the angles",
      points: [
        "Some treatments subtract the mean of all word vectors before taking angles.",
        "On the Gender-Age plane with an assumed mean of [4.5, 4.625], boy is closer to child than infant before centring (cosine 0.7474 against 0.6139).",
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
      symbols: [
        { sym: "$\\text{king},\\text{man},\\text{woman}$", means: "the embedding vectors of those words" },
        { sym: "$\\text{queen}$", means: "the vector we expect to land near" },
        { sym: "$\\approx$", means: "approximately equal, nearest word to the result" },
      ],
      pitfalls: [
        {
          lead: "Leave out the input words.",
          text: "On real vectors the nearest word to king - man + woman is often king itself. Analogy answers exclude a, b and c.",
        },
      ],
      figure: "A parallelogram of arrows from man to king and from woman to the result, which lands next to queen.",
    },
  ],
  intuition: {
    text: T`Take boy = [{{royal.boy.0}}, {{royal.boy.1}}, {{royal.boy.2}}]. Girl is {{f.dGirl}} away and queen is {{f.dQueen}} away, so of these two words girl is closer by distance. Cosine compares directions instead: boy and queen score {{f.cosQueen}}, boy and girl only {{f.cosGirl}}, so of these two queen is closer by cosine. Distance asks how far apart the end points are; cosine asks whether the arrows point the same way. Pick a word and compare the two rankings.`,
    figure: "Radio buttons choose a word. Two ranked lists of the other seven words, one by distance (shorter bar is closer) and one by cosine (longer bar is closer). Each row shows the word's value and its rank in the other list. A line below says which word each measure puts first and last.",
  },
  workItOut: {
    kind: "calc",
    question: T`Words have three features, Gender, Age and Royalty: boy = [{{royal.boy.0}}, {{royal.boy.1}}, {{royal.boy.2}}], girl = [{{royal.girl.0}}, {{royal.girl.1}}, {{royal.girl.2}}] and queen = [{{royal.queen.0}}, {{royal.queen.1}}, {{royal.queen.2}}]. Find the Euclidean distance from boy to girl and to queen, then the cosine of boy with each, to four decimals. Say which word is closer to boy by distance and which by cosine.`,
    steps: [
      {
        label: "Write the three vectors",
        calc: T`$\text{boy}$ = [{{royal.boy.0}}, {{royal.boy.1}}, {{royal.boy.2}}]   (Gender, Age, Royalty)
$\text{girl}$ = [{{royal.girl.0}}, {{royal.girl.1}}, {{royal.girl.2}}]
$\text{queen}$ = [{{royal.queen.0}}, {{royal.queen.1}}, {{royal.queen.2}}]`,
        why: "Each word is a short list of feature values, and both measures read the same list.",
      },
      {
        label: "Distance from boy to girl",
        formula: T`d(A,B)=\sqrt{\sum_i(A_i-B_i)^2}`,
        inWords: "subtract the vectors entry by entry, square each gap, add the squares, then take the square root.",
        calc: T`A = boy, B = girl
gaps boy − girl = [{{diff.girl.0}}, {{diff.girl.1}}, {{diff.girl.2}}]
squared gaps [{{sq.girl.0}}, {{sq.girl.1}}, {{sq.girl.2}}] add up to {{sumSq.girl}}
distance = square root of {{sumSq.girl}} = {{f4.dGirl}}`,
        why: "Squaring makes every gap positive, so a gap in one direction cannot cancel a gap in the other.",
      },
      {
        label: "Distance from boy to queen",
        formula: T`d(A,B)=\sqrt{\sum_i(A_i-B_i)^2}`,
        inWords: "the same recipe with queen as the second vector.",
        calc: T`A = boy, B = queen
gaps boy − queen = [{{diff.queen.0}}, {{diff.queen.1}}, {{diff.queen.2}}]
squared gaps [{{sq.queen.0}}, {{sq.queen.1}}, {{sq.queen.2}}] add up to {{sumSq.queen}}
distance = square root of {{sumSq.queen}} = {{f4.dQueen}}`,
        why: "The same steps give a larger distance, because queen differs from boy in all three features.",
      },
      {
        ask: "Part 2: find the cosine of boy with girl and with queen.",
        label: "Cosine of boy and girl",
        formula: T`\cos(A,B)=\dfrac{A\cdot B}{\lVert A\rVert\,\lVert B\rVert}`,
        inWords: "divide the dot product of the two vectors by the product of their lengths.",
        calc: T`A = boy, B = girl
dot product = {{royal.boy.0}}·{{royal.girl.0}} + {{royal.boy.1}}·{{royal.girl.1}} + {{royal.boy.2}}·{{royal.girl.2}} = {{dotGirl}}
lengths: boy {{f.normBoy}}, girl {{f.normGirl}}
cosine = {{dotGirl}} / ({{f.normBoy}} × {{f.normGirl}}) = {{f.cosGirl}}`,
        why: "Dividing by both lengths leaves only the direction.",
      },
      {
        label: "Cosine of boy and queen",
        formula: T`\cos(A,B)=\dfrac{A\cdot B}{\lVert A\rVert\,\lVert B\rVert}`,
        inWords: "the same recipe with queen as the second vector.",
        calc: T`A = boy, B = queen
dot product = {{royal.boy.0}}·{{royal.queen.0}} + {{royal.boy.1}}·{{royal.queen.1}} + {{royal.boy.2}}·{{royal.queen.2}} = {{dotQueen}}
lengths: boy {{f.normBoy}}, queen {{f.normQueen}}
cosine = {{dotQueen}} / ({{f.normBoy}} × {{f.normQueen}}) = {{f.cosQueen}}`,
        why: "A bigger cosine means the arrows point closer to the same way.",
      },
      {
        ask: "Part 3: say which word is closer to boy by distance, and which by cosine.",
        label: "Compare the two rankings",
        calc: T`of these two words, by distance: girl {{f4.dGirl}} is below queen {{f4.dQueen}}, so girl is closer
of these two words, by cosine: queen {{f.cosQueen}} is above girl {{f.cosGirl}}, so queen is closer`,
        why: "A small distance and a large cosine both mean close, but they need not pick the same word.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Boy against girl: the gaps are [{{diff.girl.0}}, {{diff.girl.1}}, {{diff.girl.2}}], their squares add up to {{sumSq.girl}}, so the distance is {{f.dGirl}}." },
      { caption: "Boy against queen: the squared gaps add up to {{sumSq.queen}}, so the distance is {{f.dQueen}}, farther than girl." },
      { caption: "Cosine of boy and girl: the dot product {{dotGirl}} divided by {{f.normBoy}} times {{f.normGirl}} gives {{f.cosGirl}}." },
      { caption: "Cosine of boy and queen: the dot product {{dotQueen}} divided by {{f.normBoy}} times {{f.normQueen}} gives {{f.cosQueen}}, higher than girl." },
      { caption: "Compare: of these two words, distance picks girl ({{f.dGirl}} against {{f.dQueen}}) and cosine picks queen ({{f.cosQueen}} against {{f.cosGirl}})." },
    ],
  },
  check: [
    {
      q: "By distance boy is closer to girl ({{f.dGirl}}) than to queen ({{f.dQueen}}), but by cosine queen wins ({{f.cosQueen}} against {{f.cosGirl}}). Why can the two measures disagree?",
      options: [
        "One of them must be computed wrongly, because two words have only one true ranking.",
        "Cosine uses only the first feature, so it ignores the Age and Royalty numbers entirely.",
        "Distance compares where the end points sit; cosine compares which way the arrows point.",
        "Distance cannot be used with more than two features, so its ranking here is unreliable.",
      ],
      answer: 2,
      why: [
        "Not correct: both values are computed correctly. They answer different questions, so each can give its own ranking.",
        "Not correct: cosine uses all three features; the dot product {{dotQueen}} for boy and queen adds up all three products.",
        "Correct: queen's arrow points much like boy's (cosine {{f.cosQueen}}) yet its end point is far from boy's ({{f.dQueen}}). Girl is the other way round.",
        "Not correct: distance works for any number of features; the three-feature distances here are {{f.dGirl}} and {{f.dQueen}}.",
      ],
    },
    {
      q: T`Using king = [{{royal.king.0}}, {{royal.king.1}}, {{royal.king.2}}], man = [{{royal.man.0}}, {{royal.man.1}}, {{royal.man.2}}] and woman = [{{royal.woman.0}}, {{royal.woman.1}}, {{royal.woman.2}}], what is $\text{king}-\text{man}+\text{woman}$?`,
      options: [
        "[{{analogy.0}}, {{analogy.1}}, {{analogy.2}}]",
        "[{{royal.queen.0}}, {{royal.queen.1}}, {{royal.queen.2}}]",
        "[{{wrongSign.0}}, {{wrongSign.1}}, {{wrongSign.2}}]",
        "[{{kingMinusMan.0}}, {{kingMinusMan.1}}, {{kingMinusMan.2}}]",
      ],
      answer: 0,
      why: [
        "Correct: subtract and add entry by entry. The nearest word to the result is queen at distance {{analogyQueen}}, and princess is {{analogyPrincess}} away.",
        "Not correct: this is queen, the nearest word to the result, not the result itself. The arithmetic gives a vector one step away from it.",
        "Not correct: this adds man and subtracts woman, which is the wrong way round. The order is king minus man plus woman.",
        "Not correct: this stops after king minus man and never adds woman.",
      ],
    },
    {
      q: "On the Gender-Age plane an assumed mean of [{{plane.mean.0}}, {{plane.mean.1}}] is subtracted from boy, child and infant before cosines are taken. What changes?",
      options: [
        "The distances between the words change, but the angles between them stay the same.",
        "Nothing changes, because subtracting one vector from every word moves them all together.",
        "Every cosine becomes zero, because the vectors now average out to the origin.",
        "The angles and cosines change, but the distances between the words stay the same.",
      ],
      answer: 3,
      why: [
        "Not correct: it is the other way round. The gap between two words is the same before and after; boy and child stay {{distChild}} apart.",
        "Not correct: a shift keeps the distances but moves the origin the arrows start from, so angles change. Boy against child goes from {{f.cosChild}} to {{f.cosChildCentred}}.",
        "Not correct: averaging to the origin does not make vectors perpendicular. Boy and child still have cosine {{f.cosChildCentred}}.",
        "Correct: the distances stay, but moving the origin changes the angles. Boy against child falls from {{f.cosChild}} to {{f.cosChildCentred}} and boy against infant falls from {{f.cosInfant}} to {{f.cosInfantCentred}}, but child falls further, so the order flips.",
      ],
    },
    {
      q: "Two vectors have {{n}} numbers each. Counting every subtraction, multiplication, squaring and addition once and leaving the square root out, how many operations do a dot product and a Euclidean distance take?",
      options: [
        "{{n}} for each, one operation for every number in the vector",
        "{{dot300}} for the dot product and {{euclid300}} for the distance",
        "{{euclid300}} for the dot product and {{dot300}} for the distance",
        "{{dot300}} for each, because both read every number once",
      ],
      answer: 1,
      why: [
        "Not correct: one operation per number ignores the extra steps. A dot product alone needs {{n}} multiplications and {{nMinus1}} additions.",
        "Correct: the dot product has {{n}} multiplications and {{nMinus1}} additions, which makes {{dot300}}. The distance has {{n}} subtractions, {{n}} squarings and {{nMinus1}} additions, which makes {{euclid300}}.",
        "Not correct: these two are swapped. The distance does more work than the dot product, so its count is the larger one.",
        "Not correct: the distance also needs {{n}} subtractions and {{n}} squarings, so it cannot cost the same as the dot product.",
      ],
    },
    {
      q: "Two words have the feature vectors [{{input.a.0}}, {{input.a.1}}, {{input.a.2}}] and [{{input.b.0}}, {{input.b.1}}, {{input.b.2}}]. What is the Euclidean distance between them?",
      compute: true,
      options: [
        "The cosine of the two vectors",
        "The root of the summed squared gaps",
        "The sum of the absolute gaps",
        "The summed squared gaps, no root",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.cos}} is the cosine of the two vectors, which measures direction. The question asks for the distance.",
        "Correct: the gaps are [{{alt.diff.0}}, {{alt.diff.1}}, {{alt.diff.2}}], their squares add up to {{alt.sumSq}}, and the square root is {{f.alt.dist}}.",
        "Not correct: {{alt.manhattan}} adds the absolute gaps without squaring them. That is a different distance.",
        "Not correct: {{alt.sumSq}} is the sum of the squared gaps. The square root is the last step.",
      ],
    },
  ],
  // Exam numbers are {{placeholders}} filled from app/src/subjects/u2-5-2.js.
  exam: [
    {
      prompt: "Euclidean distance in three features. (5 marks)",
      parts: [
        {
          ask: "Words have three features, Gender, Age and Royalty: boy = [{{royal.boy.0}}, {{royal.boy.1}}, {{royal.boy.2}}], girl = [{{royal.girl.0}}, {{royal.girl.1}}, {{royal.girl.2}}] and queen = [{{royal.queen.0}}, {{royal.queen.1}}, {{royal.queen.2}}]. Compute the Euclidean distance from boy to girl and from boy to queen.",
          marks: 5,
          answer:
            "Gaps boy - girl = [{{diff.girl.0}}, {{diff.girl.1}}, {{diff.girl.2}}]; the squares add up to {{sumSq.girl}}; the square root is {{f.dGirl}}. Gaps boy - queen = [{{diff.queen.0}}, {{diff.queen.1}}, {{diff.queen.2}}]; the squares add up to {{sumSq.queen}}; the square root is {{f.dQueen}}. Of these two words, boy is closer to girl by distance.",
          check: {
            label: "Distance to girl, then distance to queen (2 numbers)",
            expectedKey: "boyDists",
            steps: [
              "Subtract entry by entry. The gaps to girl are [{{diff.girl.0}}, {{diff.girl.1}}, {{diff.girl.2}}] and the gaps to queen are [{{diff.queen.0}}, {{diff.queen.1}}, {{diff.queen.2}}].",
              "Square each gap and add them up: {{sumSq.girl}} for girl and {{sumSq.queen}} for queen. Then take each square root.",
            ],
          },
        },
      ],
    },
    {
      prompt: "Analogy by vector arithmetic. (5 marks)",
      parts: [
        {
          ask: "With man = [{{royal.man.0}}, {{royal.man.1}}, {{royal.man.2}}], king = [{{royal.king.0}}, {{royal.king.1}}, {{royal.king.2}}] and woman = [{{royal.woman.0}}, {{royal.woman.1}}, {{royal.woman.2}}], compute king - man + woman.",
          marks: 2,
          answer:
            "king - man = [{{kingMinusMan.0}}, {{kingMinusMan.1}}, {{kingMinusMan.2}}]. Adding woman gives [{{analogy.0}}, {{analogy.1}}, {{analogy.2}}].",
          check: {
            label: "King minus man plus woman (3 numbers)",
            expectedKey: "analogy",
            steps: [
              "Subtract man from king entry by entry: [{{kingMinusMan.0}}, {{kingMinusMan.1}}, {{kingMinusMan.2}}].",
              "Add woman to that result entry by entry.",
            ],
          },
        },
        {
          ask: "Find the Euclidean distance from the result to queen = [{{royal.queen.0}}, {{royal.queen.1}}, {{royal.queen.2}}] and to princess = [{{royal.princess.0}}, {{royal.princess.1}}, {{royal.princess.2}}], and say which word is nearer.",
          marks: 3,
          answer:
            "Distance to queen: {{analogyQueen}}. Distance to princess: {{analogyPrincess}}. Queen is nearer, so queen answers the analogy.",
          check: {
            label: "Distance to queen, then distance to princess (2 numbers)",
            expectedKey: "analogyDists",
            steps: [
              "The gaps from the result to queen are [{{analogyGap.queen.0}}, {{analogyGap.queen.1}}, {{analogyGap.queen.2}}] and to princess [{{analogyGap.princess.0}}, {{analogyGap.princess.1}}, {{analogyGap.princess.2}}].",
              "Square the gaps, add them up and take the square root for each word.",
            ],
          },
        },
      ],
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
