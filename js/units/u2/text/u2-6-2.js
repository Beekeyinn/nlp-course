// 2.6.2 Limits of static embeddings. Toy features are invented; the mechanism is the point.
export const subject = {
  id: "u2-6-2",
  title: "Limits of static embeddings",
  theory: [
    {
      label: "Six limitations",
      points: [
        "Polysemy: one word, several senses. Homonymy: same spelling, unrelated meanings.",
        "No world knowledge and no true reasoning.",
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
};
