// 1.4.2 NER and WSD. `data` has the numbers for a Step: BIO tags and simplified Lesk overlaps.
const T = String.raw;

const STOP = ["a", "an", "and", "by", "from", "he", "i", "in", "it", "of", "on", "or", "other", "she", "that", "the", "to", "was", "with"];

export const subject = {
  id: "u1-4-2",
  title: "Named entity recognition and word sense disambiguation",
  theory: [
    {
      label: "What NER does",
      points: [
        "Named entity recognition finds mentions of real-world things in text and labels their type.",
        "Typical types: person, organization, location, date, monetary value, percentage and product name.",
        "It turns unstructured text into structured facts for search, summaries and knowledge graphs.",
      ],
      pitfalls: [
        {
          lead: "Same name, different type.",
          text: "Jordan can be a person or a country, and Apple a company or a fruit. NER needs context, and NER mistakes are common even in standard tools.",
        },
      ],
      figure: "The Apple sentence with coloured underlines on each entity and a legend of entity types.",
    },
    {
      label: "BIO tags",
      points: [
        "An entity can span several words, so tagging works word by word.",
        "B-X marks the first word of an entity of type X, I-X a later word inside it, and O a word outside any entity.",
        "B starts every entity, so two neighbouring entities of the same type stay apart.",
      ],
      pitfalls: [
        {
          lead: "Tag a continuation with I, not B.",
          text: "Steve is B-PER and Jobs is I-PER. Writing B-PER twice means two different people. An I tag may never follow O or a different type.",
        },
      ],
      figure: "Three tag chips B-PER, I-PER, O with a one-line meaning each; a two-word name gets B then I.",
    },
    {
      label: "Worked example: BIO",
      points: [
        "Apple Inc. was founded by Steve Jobs in Cupertino in 1976. tokenizes into 12 tokens: B-ORG I-ORG O O O B-PER I-PER O B-LOC O B-DATE O.",
        "There are 4 B tags, so 4 entities, and 2 I tags.",
        "Entities are read off by joining each B with the I tags after it.",
      ],
      pitfalls: [
        {
          lead: "Count entities by B tags.",
          text: "The number of entities equals the number of B tags, not the number of non-O tokens. In the worked example that is 4 entities from 6 non-O tokens.",
        },
      ],
      figure: "Twelve token boxes with tag chips under them; entities bracketed above and counters 4 B, 2 I, 6 O.",
    },
    {
      label: "How NER is built",
      points: [
        "Rule-based: patterns and name lists.",
        "Machine learning: for example CRFs over BIO tags.",
        "Deep learning: BiLSTM or Transformer taggers.",
        "Pretrained tools still err: one NLTK output labels Musk an organization and one spaCy output labels SpaceX a person.",
      ],
      figure: "Three horizontal bands for rules, machine learning, deep learning, each with an example tool; below, two mislabelled outputs in red.",
    },
    {
      label: "What WSD does",
      points: [
        "Word sense disambiguation picks the intended meaning of a word from its context.",
        "I deposited money in the bank uses the money sense; The fisherman sat on the bank of the river uses the river sense.",
        "Three approaches: knowledge-based (WordNet), supervised learning and semi- or unsupervised learning.",
      ],
      figure: "The two bank sentences, each with an arrow to the matching sense bubble.",
    },
    {
      label: "Simplified Lesk",
      points: [
        "A knowledge-based method: score every sense by how many content words its dictionary gloss shares with the context.",
        "Pick the highest score.",
        "Remove stop words and the target word first.",
        "Ties and zero scores are common, because glosses are short.",
      ],
      pitfalls: [
        {
          lead: "Strip stop words and the target before Lesk.",
          text: "Otherwise the, of and the target word itself create false overlaps and every sense scores alike.",
        },
      ],
      formula: T`\hat s=\arg\max_{s}\ \big|\,\text{context}\cap\text{gloss}(s)\,\big|`,
      inWords: "count the content words shared by the context and each sense's gloss, then choose the sense with the largest count.",
      figure: "Context words as chips in the middle, gloss word lists for each sense on either side, shared words linked by lines and counted.",
    },
    {
      label: "Worked example: Lesk",
      points: [
        "Context of I deposited money in the bank: deposited, money.",
        "Gloss 1 (financial institution that accepts deposits and lends money) shares money: score 1.",
        "Gloss 2 (sloping land beside a river) shares nothing: score 0, so sense 1 wins.",
        "A stemmer would also match deposited with deposits, giving 2.",
      ],
      pitfalls: [
        {
          lead: "Exact match misses word forms.",
          text: "deposited and deposits do not match until a stemmer or lemmatizer is applied. Say whether you did, because it changes the scores.",
        },
      ],
      figure: "Overlap chips for sense 1 and sense 2, final scores 1 and 0, the winning sense outlined; a toggle shows the stemmed score of 2.",
    },
  ],
  exam: [
    {
      prompt: "BIO-tag a sentence. (10 marks)",
      parts: [
        {
          ask: "Tag each token of Sundar Pichai visited Kathmandu University in March 2025 . with BIO tags using the types PER, ORG and DATE.",
          marks: 5,
          answer: "Sundar B-PER; Pichai I-PER; visited O; Kathmandu B-ORG; University I-ORG; in O; March B-DATE; 2025 I-DATE; . O",
        },
        {
          ask: "How many entities are there, and how many tokens are tagged O?",
          marks: 2,
          answer: "3 entities (one per B tag: PER, ORG, DATE). 3 tokens are O: visited, in and the full stop.",
        },
        {
          ask: "Why does BIO need B as well as I? Give a short example.",
          marks: 3,
          answer:
            "B marks where a new entity starts. Without it, two adjacent entities of the same type would read as one: in Ram Sita arrived, B-PER B-PER gives two people, while B-PER I-PER would give a single name.",
        },
      ],
    },
    {
      prompt: "Apply simplified Lesk. (10 marks)",
      parts: [
        {
          ask: "Sentence: The bank by the river lends money to the fisherman. Sense 1 gloss: financial institution that accepts deposits and lends money. Sense 2 gloss: sloping land beside a river, stream or body of water. Stop words: a, and, by, of, or, that, the, to. List the context words after removing stop words and the target word bank.",
          marks: 3,
          answer: "river, lends, money, fisherman (4 words)",
        },
        {
          ask: "Give the overlap count of each sense.",
          marks: 4,
          answer: "Sense 1 shares lends and money: overlap 2. Sense 2 shares river: overlap 1.",
        },
        {
          ask: "Which sense does Lesk choose, and name one weakness of the method.",
          marks: 3,
          answer:
            "Sense 1 (financial), since 2 is larger than 1. Weaknesses: glosses are short, so overlaps are small or tied; exact matching misses word forms; word order and deeper context are ignored.",
        },
      ],
    },
  ],
  data: {
    bio: {
      tagTypes: ["PER", "ORG", "LOC", "DATE"],
      examples: [
        {
          id: "apple",
          sentence: "Apple Inc. was founded by Steve Jobs in Cupertino in 1976 .",
          tokens: ["Apple", "Inc.", "was", "founded", "by", "Steve", "Jobs", "in", "Cupertino", "in", "1976", "."],
          tags: ["B-ORG", "I-ORG", "O", "O", "O", "B-PER", "I-PER", "O", "B-LOC", "O", "B-DATE", "O"],
          entities: [
            { text: "Apple Inc.", type: "ORG", start: 0, end: 2 },
            { text: "Steve Jobs", type: "PER", start: 5, end: 7 },
            { text: "Cupertino", type: "LOC", start: 8, end: 9 },
            { text: "1976", type: "DATE", start: 10, end: 11 },
          ],
          counts: { B: 4, I: 2, O: 6 },
        },
        {
          id: "exam-sundar",
          sentence: "Sundar Pichai visited Kathmandu University in March 2025 .",
          tokens: ["Sundar", "Pichai", "visited", "Kathmandu", "University", "in", "March", "2025", "."],
          tags: ["B-PER", "I-PER", "O", "B-ORG", "I-ORG", "O", "B-DATE", "I-DATE", "O"],
          entities: [
            { text: "Sundar Pichai", type: "PER", start: 0, end: 2 },
            { text: "Kathmandu University", type: "ORG", start: 3, end: 5 },
            { text: "March 2025", type: "DATE", start: 6, end: 8 },
          ],
          counts: { B: 3, I: 3, O: 3 },
        },
      ],
    },
    lesk: {
      stopWords: STOP,
      senses: [
        { id: "bank-1", gloss: "financial institution that accepts deposits and lends money", content: ["financial", "institution", "accepts", "deposits", "lends", "money"] },
        { id: "bank-2", gloss: "sloping land beside a river, stream or body of water", content: ["sloping", "land", "beside", "river", "stream", "body", "water"] },
      ],
      examples: [
        {
          id: "deposit",
          sentence: "I deposited money in the bank.",
          target: "bank",
          context: ["deposited", "money"],
          overlap: { "bank-1": ["money"], "bank-2": [] },
          scores: { "bank-1": 1, "bank-2": 0 },
          chosen: "bank-1",
          stemmedScores: { "bank-1": 2, "bank-2": 0 },
        },
        {
          id: "exam-river",
          sentence: "The bank by the river lends money to the fisherman.",
          target: "bank",
          context: ["river", "lends", "money", "fisherman"],
          overlap: { "bank-1": ["lends", "money"], "bank-2": ["river"] },
          scores: { "bank-1": 2, "bank-2": 1 },
          chosen: "bank-1",
        },
      ],
    },
  },
};
