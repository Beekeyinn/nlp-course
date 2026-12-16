// 2.6.2 Limits of static embeddings. Toy features are invented; the mechanism is the point.
const T = String.raw;

export const subject = {
  id: "u2-6-2",
  title: "Limits of static embeddings",
  theory: [
    {
      label: "Six limitations",
      points: [
        "Polysemy: one word, several related senses.",
        "Homonymy: same spelling, unrelated meanings.",
        "No world knowledge.",
        "No true reasoning.",
        "Bias copied from the text.",
        "Context independence: a static vector ignores the sentence the word sits in.",
      ],
      pitfalls: [
        {
          lead: "Name the limitation precisely.",
          text: "Polysemy means related senses of one word, homonymy unrelated words with one spelling. Context independence is the shared cause of both in static embeddings.",
        },
      ],
      figure: "Six labelled cards in a grid, each with a one-line example; context independence is highlighted as the one the next beats solve.",
    },
    {
      label: "One vector, two senses",
      points: [
        "A static embedding gives bank one vector, whether it is a river bank or a money bank.",
        "With toy features [money, water, building, nature], finance = [0.9, 0, 0.4, 0] and river = [0, 0.9, 0, 0.4] are at cosine 0.",
        "A 50-50 blend, [0.45, 0.45, 0.2, 0.2], is at 0.7071 from both and close to neither.",
      ],
      pitfalls: [
        {
          lead: "The toy numbers are invented.",
          text: "The feature values here show the mechanism. Do not quote them as measured facts about real word meanings.",
        },
      ],
      figure: "Two sense arrows at right angles with their blend between them at 45 degrees; neighbour words money, loan, river, shore plotted around.",
    },
    {
      label: "Same spelling, different words",
      points: [
        "Homonymy is the extreme case.",
        "Bat the flying mammal and bat the sports equipment are unrelated words that share a spelling.",
        "An older embedding gives them one vector, because context-free training cannot tell them apart.",
      ],
      figure: "Two sentences, each with the word bat; arrows from both converge into a single vector box labelled 'one vector per spelling'.",
    },
    {
      label: "Meaning is not the sum of parts",
      points: [
        "Idioms break compositionality.",
        "The mean of kick and bucket, [0.5, 0.5, 0, 0, 0, 0], has cosine 0 with die.",
        "kick the bucket means die, but nothing in the vectors of kick or bucket points to it.",
        "The same holds for spill the beans and cold feet.",
      ],
      pitfalls: [
        {
          lead: "Averaging does not fix idioms.",
          text: "Adding the vectors of the parts of an idiom gives the literal reading, not the figurative one. kick plus bucket is not die.",
        },
      ],
      figure: "Two word arrows summed into a phrase arrow; the idiom's true meaning arrow, die, points off in a different direction with a 90 degree mark.",
    },
    {
      label: "Knowledge, reasoning and bias",
      points: [
        "Birds can fly and penguins are birds, so a co-occurrence model may infer that penguins fly: it uses statistics, not facts.",
        "Embeddings show associations, not logic or cause.",
        "They also copy social and cultural stereotypes present in the training text.",
      ],
      pitfalls: [
        {
          lead: "Closeness is not logic.",
          text: "Hot and cold have close vectors because they share contexts. Cosine near 1 does not mean same meaning or logical equivalence.",
        },
        {
          lead: "Bias is in the data.",
          text: "Embeddings copy the stereotypes of their text. The model is not neutral. Bias and fairness are covered in the later units on responsible AI.",
        },
      ],
      figure: "A word cloud around penguin pulled toward fly, with a red cross over the inference; beside it a biased association pair is marked.",
    },
    {
      label: "The remedy: context",
      points: [
        "“He sat by the bank” and “She went to the bank to deposit money” give bank the same static vector.",
        "Contextual models such as BERT compute a different vector for each use of a word, from the whole sentence.",
        "That is the subject of the later units.",
      ],
      figure: "Two sentences with bank highlighted; below a static model gives one fixed vector while a contextual model gives two different arrows.",
    },
  ],
  data: {
    features: ["money", "water", "building", "nature"],
    senses: { finance: [0.9, 0, 0.4, 0], river: [0, 0.9, 0, 0.4] },
    neighbours: { money: [1, 0, 0.1, 0], loan: [0.9, 0, 0.2, 0], river: [0, 1, 0, 0.6], shore: [0, 0.8, 0, 0.7], tree: [0, 0.1, 0, 1] },
    idiom: { phrase: "kick the bucket", parts: ["kick", "bucket"], meaning: "die", vectors: { kick: [1, 0, 0, 0, 0, 0], bucket: [0, 1, 0, 0, 0, 0], die: [0, 0, 1, 0, 0, 0] } },
    computed: {
      senseCosine: "cosine(finance, river): 0",
      blend: "mixVectors(finance, river, 0.5): [0.45, 0.45, 0.2, 0.2]",
      blendCosines: "cosine(blend, finance): 0.7071; cosine(blend, river): 0.7071",
      blendNeighbours: "cosine(blend, money) 0.6715, loan 0.6931, river 0.7018, shore 0.6754, tree 0.3501",
      idiomMean: "composeVectors([kick, bucket], 'mean'): [0.5, 0.5, 0, 0, 0, 0]",
      idiomDie: "cosine(mean, die): 0",
    },
  },
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u2-6-2.js.
  intuition: {
    text: "One static vector has to serve every sense of a word. Take a finance sense and a river sense that share no features: their cosine is {{senseCos}}. Use each sense half the time and the single vector sits at cosine {{f.blendFin}} from both, so it describes neither sense well. Move the weight toward one sense and watch the two cosines and the ranking of the neighbour words change.",
    figure: "Slider (and number box) for the share of the finance sense in the one static vector, 0 to 100 percent. Two bars show the cosine of the blend with the finance sense and with the river sense. Below, the five neighbour words are re-ranked by cosine with the blend, each bar printing its number. A live line names the closest word.",
  },
  workItOut: {
    kind: "calc",
    steps: [
      {
        label: "Write the two sense vectors",
        calc: T`features: {{s.features}}
finance = [{{finance.0}}, {{finance.1}}, {{finance.2}}, {{finance.3}}]
river = [{{river.0}}, {{river.1}}, {{river.2}}, {{river.3}}]`,
        why: "Each sense gets its own vector, with invented feature values that show the mechanism.",
      },
      {
        label: "Compare the two senses",
        calc: T`finance · river = {{senseDot}}
$\cos$(finance, river) = {{senseDot}} / ({{f.financeLen}} · {{f.riverLen}}) = {{senseCos}}`,
        why: "A cosine of zero means no shared features: the two senses point in unrelated directions.",
      },
      {
        label: "Blend them into one vector",
        calc: T`{{share}} · finance + {{rest}} · river
= [{{blend.0}}, {{blend.1}}, {{blend.2}}, {{blend.3}}]`,
        why: "One static vector mixes the senses in the proportion they are used, here half and half.",
      },
      {
        label: "Measure the blend against each sense",
        calc: T`|blend| = {{f.blendLen}}
$\cos$(blend, finance) = {{f.blendDotFin}} / ({{f.blendLen}} · {{f.financeLen}}) = {{f.blendFin}}
$\cos$(blend, river) = {{f.blendDotRiv}} / ({{f.blendLen}} · {{f.riverLen}}) = {{f.blendRiv}}`,
        why: "The two cosines are equal because the senses get equal weight and have the same length.",
      },
      {
        label: "Rank the neighbour words",
        calc: T`$\cos$(blend, river) = {{f.near.river}}
$\cos$(blend, loan) = {{f.near.loan}}
$\cos$(blend, shore) = {{f.near.shore}}
$\cos$(blend, money) = {{f.near.money}}
$\cos$(blend, tree) = {{f.near.tree}}`,
        why: "Money, loan, river and shore land close together, so the blend favours neither sense.",
      },
      {
        label: "Average the parts of an idiom",
        calc: T`({{s.part0}} + {{s.part1}}) / 2 = [{{idiomMean.0}}, {{idiomMean.1}}, {{idiomMean.2}}, {{idiomMean.3}}, {{idiomMean.4}}, {{idiomMean.5}}]
$\cos$(mean, {{s.meaning}}) = {{idiomDie}}`,
        why: "The mean points between the literal words, not toward the meaning of the phrase.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Two senses of one word, finance and river, have cosine {{senseCos}}: they share no features." },
      { caption: "One static vector mixes them {{share}} and {{rest}}: [{{blend.0}}, {{blend.1}}, {{blend.2}}, {{blend.3}}], at cosine {{f.blendFin}} from each sense." },
      { caption: "Ranked by cosine with the blend, {{s.nearest}} comes first at {{f.nearTop}} and {{s.farthest}} last at {{f.nearLow}}." },
      { caption: "Now an idiom: average the vectors of {{s.part0}} and {{s.part1}} into [{{idiomMean.0}}, {{idiomMean.1}}, {{idiomMean.2}}, {{idiomMean.3}}, {{idiomMean.4}}, {{idiomMean.5}}]." },
      { caption: "The mean has cosine {{idiomDie}} with {{s.meaning}}, so the parts alone do not give the meaning of the phrase." },
    ],
  },
  check: [
    {
      q: "A static embedding gives bank a single vector. Why is that a problem for the river bank and the money bank?",
      options: [
        "The vector has too few dimensions to store two separate meanings.",
        "One vector blends the two senses, so neither is matched well.",
        "Static vectors cannot be compared with each other using cosine.",
        "Seeing both senses makes the word too frequent to train on.",
      ],
      answer: 1,
      why: [
        "Not correct: every word gets a vector of the same size. The trouble is that two senses share one vector, not that the vector is short.",
        "Correct: one vector must serve both senses, so it ends up between them. In the toy example the senses have cosine {{senseCos}} and the blend sits at {{f.blendFin}} from each.",
        "Not correct: cosine works on any two vectors of the same length, static or not. The problem is what the one vector stands for.",
        "Not correct: frequency is not the issue. The vector is shared by the senses whether the word is common or rare.",
      ],
    },
    {
      q: "The vectors of kick and bucket are averaged to stand for kick the bucket, which means die. The mean has cosine {{idiomDie}} with die. What does that show?",
      options: [
        "The die vector was trained badly and must be rebuilt later.",
        "A phrase vector needs more dimensions than a word vector does.",
        "Averaging cannot be done on vectors of two different words.",
        "An idiom's meaning is not built from its separate parts.",
      ],
      answer: 3,
      why: [
        "Not correct: the die vector is fine. The zero cosine comes from kick and bucket, which share no features with die.",
        "Not correct: the mean already has {{idiomDims}} numbers, the same as its parts. More dimensions would not make kick and bucket point at die.",
        "Not correct: any vectors of the same length can be averaged. Here the mean is [{{idiomMean.0}}, {{idiomMean.1}}, {{idiomMean.2}}, {{idiomMean.3}}, {{idiomMean.4}}, {{idiomMean.5}}].",
        "Correct: the mean points between kick and bucket (cosine {{f.idiomKick}} with kick), not toward die. Idioms break compositionality.",
      ],
    },
    {
      q: "Birds can fly and penguins are birds, so a model built from word co-occurrence may infer that penguins fly. Which limitation is this?",
      options: [
        "Polysemy: one word that carries several related senses",
        "Homonymy: one spelling shared by unrelated words",
        "Missing world knowledge: statistics instead of facts",
        "Context independence: the same vector in every sentence",
      ],
      answer: 2,
      why: [
        "Not correct: penguin does not have several senses here. The error comes from facts the model lacks.",
        "Not correct: no spelling is shared by two unrelated words in this example. The error is about what is known of penguins.",
        "Correct: the model counts words that appear together and has no explicit fact that penguins are an exception to birds flying.",
        "Not correct: context independence is about one vector for a word in every sentence. The penguin error is about missing facts, not about which sentence the word sits in.",
      ],
    },
    {
      q: "Which change addresses context independence, where bank always gets the same vector?",
      options: [
        "A contextual model, such as BERT, that reads the sentence",
        "Using longer one-hot vectors for each word in the vocabulary",
        "Removing the stop words from the text before training starts",
        "A smaller window when training the vectors with Word2Vec",
      ],
      answer: 0,
      why: [
        "Correct: a contextual model computes a different vector for each use of bank, from the whole sentence, so the two bank sentences get different vectors.",
        "Not correct: a one-hot vector is still one fixed vector per word, so it cannot depend on the sentence either.",
        "Not correct: stop words are removed from the text, but every remaining word still gets one fixed vector.",
        "Not correct: a smaller window changes which neighbours are counted, but the result is still one vector per word.",
      ],
    },
    {
      q: "Two senses of a word sit at [1, 0] and [0, 1]. One static vector weights them {{input.firstSense}} and {{input.secondSense}}. What is the cosine of that vector with the first sense?",
      compute: true,
      options: [
        "The cosine with the second sense",
        "The cosine of an evenly mixed vector with the first sense",
        "The weight given to the first sense",
        "The cosine of the blend with the first sense",
      ],
      answer: 3,
      why: [
        "Not correct: {{f.alt.cosSecond}} is the cosine with the second sense. The question asks about the first sense, which has the larger weight.",
        "Not correct: {{f.alt.even}} is the cosine of an evenly mixed vector. Here the first sense counts more, so the blend leans toward it.",
        "Not correct: {{input.firstSense}} is the weight, not the cosine. The cosine divides the dot product by the lengths of both vectors, and the blend is not a unit vector.",
        "Correct: the blend is [{{f.alt.blend.0}}, {{f.alt.blend.1}}]. Its dot product with the first sense is {{f.alt.dot}} and its length is {{f.alt.len}}, so the cosine is {{f.alt.dot}} / {{f.alt.len}} = {{f.alt.cosFirst}}.",
      ],
    },
  ],
};
