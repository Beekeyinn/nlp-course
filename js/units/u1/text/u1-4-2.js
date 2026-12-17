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
      formula: T`n_B+n_I+n_O=n\qquad \#\text{entities}=n_B`,
      inWords: "every token has one tag, so the three tag counts add up to the token count; each entity opens with exactly one B.",
      symbols: [
        { sym: "$n_B$", means: "number of tokens tagged B, the first word of an entity" },
        { sym: "$n_I$", means: "number of tokens tagged I, a later word inside an entity" },
        { sym: "$n_O$", means: "number of tokens tagged O, outside every entity" },
        { sym: "$n$", means: "number of tokens in the sentence" },
        { sym: "$\\#\\text{entities}$", means: "number of entities found" },
      ],
      figure: "Twelve token boxes with tag chips under them; entities bracketed above and counters 4 B, 2 I, 6 O.",
    },
    {
      label: "How NER is built",
      points: [
        "Rule-based: patterns and name lists.",
        "Machine learning: for example CRFs over BIO tags.",
        "Deep learning: BiLSTM or Transformer taggers.",
        "Pretrained tools still err: a tool can label a person as an organization, or a company as a person.",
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
      symbols: [
        { sym: "$\\hat s$", means: "the chosen sense of the word" },
        { sym: "$\\arg\\max_{s}$", means: "the sense s that gives the largest value" },
        { sym: "$s$", means: "one candidate sense of the word" },
        { sym: "$\\text{context}$", means: "the content words around the target word" },
        { sym: "$\\text{gloss}(s)$", means: "the dictionary definition words of sense s" },
        { sym: "$\\cap$", means: "the words the two sets share" },
        { sym: "$|\\,\\cdot\\,|$", means: "count of the items inside" },
      ],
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
  // New site fields (old site ignores them). {{x}} fills from app/src/subjects/u1-4-2.js; no "${{" in templates.
  intuition: {
    text: "Take the words Ram Sita arrived. Tag them B-PER, B-PER, O and the tagger finds {{ram.twoCount}} people. Tag them B-PER, I-PER, O and it finds {{ram.oneCount}} person with a two-word name. Only a B tag opens an entity, so the entity count follows the B tags, not the number of words that are not O. Change a tag below and watch the entities split or join.",
    figure: "Three words Ram, Sita, arrived, each with a select for its BIO tag (O, B-PER, I-PER, B-ORG, I-ORG). Below, the tokens grouped into entities with the type printed as a word and a different outline style per type, the B, I and entity counts, and a note when an I tag has no matching B or I before it.",
  },
  workItOut: {
    kind: "calc",
    question: T`BIO-tag the sentence {{s.appleSentence}} Treat Inc. as one token and the final full stop as one token. Use the types {{s.tagTypes}}. Give the tag of each token, then count the B, I and O tags and the entities. Two more parts follow.`,
    steps: [
      {
        label: "Tag every token",
        calc: `Sentence: {{s.appleSentence}}
{{apple.n}} tokens, tagged: {{s.tagged}}`,
        why: "B opens an entity, I continues it and O is outside every entity.",
      },
      {
        label: "Count the tags",
        formula: T`n_B+n_I+n_O=n`,
        inWords: "the tokens tagged B, I and O together make up all the tokens.",
        calc: `B: {{apple.counts.B}}   I: {{apple.counts.I}}   O: {{apple.counts.O}}
{{apple.counts.B}} + {{apple.counts.I}} + {{apple.counts.O}} = {{apple.n}} tokens`,
        why: "A total that differs from the token count means a token was skipped or tagged twice, so it checks step 1.",
      },
      {
        label: "Read off the entities",
        formula: T`\#\text{entities}=n_B`,
        inWords: "each entity opens with exactly one B, so counting the B tags counts the entities.",
        calc: `Entities = number of B tags = {{apple.entities}}
{{s.entities}}
Tokens that are not O: {{apple.nonO}}`,
        why: "Counting the tokens that are not O gives {{apple.nonO}}, too many: a two-word name has one B and one I but is one entity.",
      },
      {
        ask: "Part 2: with the senses and stop words listed in this step, apply simplified Lesk to the word {{dep.target}}.",
        label: "List the context words",
        calc: `Sense 1: {{senses.0.gloss}}
Sense 2: {{senses.1.gloss}}
Stop words: {{s.stopWords}}
Sentence: {{s.depSentence}}
Remove the stop words and the target {{dep.target}}
Context: {{s.depContext}}`,
        why: "Stop words and the target word would create overlaps that mean nothing.",
      },
      {
        label: "Count the overlap with each gloss",
        formula: T`\text{score}(s)
=\big|\,\text{context}\cap\text{gloss}(s)\,\big|`,
        inWords: "the score of sense s is the number of words that the context and the gloss of s both hold.",
        calc: `Sense 1 shares {{s.depShared1}}: overlap {{dep.score1}}
Sense 2 shares {{s.depShared2}}: overlap {{dep.score2}}`,
        why: "A context word counts only when the gloss holds the very same word; a word that merely resembles it does not match yet.",
      },
      {
        label: "Choose the larger",
        formula: T`\hat s=\arg\max_{s}\ \text{score}(s)`,
        inWords: "choose the sense whose gloss shares the most words with the context.",
        calc: `{{dep.score1}} > {{dep.score2}}, so sense {{dep.chosenNo}} wins`,
        why: "If the senses tie, or every score is zero, Lesk has no clear winner, because glosses are short.",
      },
      {
        ask: "Part 3: match word forms with a stemmer, then give the overlap of each sense again.",
        label: "Match word forms",
        formula: T`\text{score}(s)
=\big|\,\text{stem}(\text{context})
\quad\cap\,\text{stem}(\text{gloss}(s))\,\big|`,
        inWords: "the same count, made on stems instead of words, so two forms of one word match.",
        calc: `{{s.depStemPair}} share the stem {{s.depStemWord}}
Sense 1: {{dep.score1}} ({{s.depShared1}}) + {{dep.gain}} ({{s.depStemWord}}) = {{dep.stem1}}
Sense 2 still shares nothing: {{dep.stem2}}
The overlaps become {{dep.stem1}} and {{dep.stem2}}`,
        why: "Say whether you used a stemmer, because it changes the scores: sense 1 rises from {{dep.score1}} to {{dep.stem1}}.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The sentence has {{apple.n}} tokens." },
      { caption: "B starts an entity, I continues it and O is outside: {{apple.counts.B}} B, {{apple.counts.I}} I, {{apple.counts.O}} O." },
      { caption: "Count the B tags: {{apple.entities}} entities, not the {{apple.nonO}} tokens that are not O." },
      { caption: "Sentence: {{s.depSentence}} Remove the stop words and the target {{dep.target}}: the context is {{s.depContext}}." },
      { caption: "Sense 1 shares {{s.depShared1}} with the context: overlap {{dep.score1}}." },
      { caption: "Sense 2 shares {{s.depShared2}} with the context: overlap {{dep.score2}}." },
      { caption: "Choose the larger overlap: {{dep.score1}} against {{dep.score2}}, so sense {{dep.chosenNo}} wins." },
      { caption: "Matching word forms, {{s.depStemPair}} count as one match: the overlaps become {{dep.stem1}} and {{dep.stem2}}." },
    ],
  },
  check: [
    {
      q: "Which is a valid BIO tagging for the tokens Elon Musk founded SpaceX?",
      options: ["I-PER B-PER O B-ORG", "B-PER B-PER O B-ORG", "B-PER I-ORG O B-ORG", "B-PER I-PER O B-ORG"],
      answer: 3,
      why: [
        "Not correct: Elon is tagged I-PER and Musk B-PER. An I tag may only follow a B or I tag of the same type, so the name would start in the middle.",
        "Not correct: B-PER twice reads as two separate people, Elon and Musk, but this is one person with a two-word name.",
        "Not correct: I-ORG after B-PER mixes the types, so Musk would not continue the person that Elon opened.",
        "Correct: B-PER opens the person, I-PER continues it, O marks founded, and B-ORG opens the company SpaceX.",
      ],
    },
    {
      q: "Simplified Lesk: the context words are {{s.riverContext}}. Gloss 1 holds {{s.content1}}. Gloss 2 holds {{s.content2}}. Which sense wins?",
      options: [
        "Sense 1, overlap {{river.score1}} against {{river.score2}}",
        "Sense 2, overlap {{river.score1}} against {{river.score2}}",
        "A tie, overlap {{river.score2}} against {{river.score2}}",
        "Sense 1, overlap {{river.contextSize}} against 0",
      ],
      answer: 0,
      why: [
        "Correct: sense 1 shares {{s.riverShared1}}, overlap {{river.score1}}, and sense 2 shares only {{s.riverShared2}}, overlap {{river.score2}}, so sense 1 wins.",
        "Not correct: the counts are right, but the sense with the larger count wins, and that is sense 1, which shares {{s.riverShared1}}.",
        "Not correct: sense 1 shares {{s.riverShared1}} ({{river.score1}} words) and sense 2 shares only {{s.riverShared2}}, so the scores differ and there is no tie.",
        "Not correct: {{river.contextSize}} is the number of context words. The overlap counts only the context words a gloss shares, and sense 2 shares {{river.score2}}, not 0.",
      ],
    },
    {
      q: "A tagged sentence has {{apple.n}} tokens, of which {{apple.nonO}} are not O and {{apple.counts.B}} carry a B tag. How many entities does it hold?",
      options: [
        "{{apple.nonO}} entities: the non-O tokens",
        "{{apple.counts.I}} entities: the I tags",
        "{{apple.counts.B}} entities: the B tags",
        "{{apple.n}} entities: every token",
      ],
      answer: 2,
      why: [
        "Not correct: a two-word name has one B and one I, so counting every non-O token counts that name twice.",
        "Not correct: I tags only continue an entity, and a one-word entity has no I tag at all.",
        "Correct: every entity opens with exactly one B tag, so {{apple.counts.B}} B tags give {{apple.counts.B}} entities. The I tags only extend them.",
        "Not correct: that counts the {{apple.counts.O}} O tokens as well, and they belong to no entity.",
      ],
    },
    {
      q: "Take the sentence: {{s.depSentence}} Exact matching gives sense 1 of {{dep.target}} an overlap of {{dep.score1}}. What happens to that overlap if a stemmer is applied to the context and the gloss first?",
      options: [
        "It falls to 0, because stems are not words and cannot match gloss words.",
        "It stays {{dep.score1}}, because a stemmer never changes which words match.",
        "It rises, because the target word now counts as a shared word.",
        "It rises to {{dep.stem1}}, because two different word forms share one stem.",
      ],
      answer: 3,
      why: [
        "Not correct: stems are not dictionary words, but both sides are stemmed the same way, so equal stems still match.",
        "Not correct: deposited and deposits are different words with the same stem, so stemming adds a match and the overlap changes.",
        "Not correct: the target word is removed before scoring, and stemming does not bring it back.",
        "Correct: {{s.depStemPair}} both reduce to {{s.depStemWord}}, so they match and the overlap rises from {{dep.score1}} to {{dep.stem1}}.",
      ],
    },
    {
      q: "Use simplified Lesk with the two senses of {{input.target}}. Sense 1: {{senses.0.gloss}}. Sense 2: {{senses.1.gloss}}. Stop words: {{s.stopWords}}. Remove the stop words and the target word from the sentence first. What is the overlap count of sense 2?",
      compute: true,
      options: [
        "The overlap of sense 1",
        "Shared words after removing the stop words and the target",
        "Shared words with the stop words left in",
        "The number of context words",
      ],
      answer: 1,
      why: [
        "Not correct: {{alt.score1}} is the overlap of sense 1, the money sense, which shares nothing with the context {{s.altContext}}. The question asks about sense 2.",
        "Correct: after removing the stop words and {{input.target}} the context is {{s.altContext}}. Sense 2 shares {{s.altShared2}}, so its overlap is {{alt.score2}}.",
        "Not correct: {{alt.keepStops2}} comes from leaving the stop words in, so {{s.altKeepShared}} all count as shared. Remove the stop words first.",
        "Not correct: {{alt.contextSize}} is the number of context words. The overlap counts only the context words the gloss also holds.",
      ],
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
          check: {
            label: "Number of entities, then number of O tokens (2 numbers)",
            expectedKey: "sundarCounts",
            steps: [
              "Count the B tags: {{sundar.counts.B}} B tags, so {{sundar.entities}} entities.",
              "Count the tokens tagged O, including the full stop: {{sundar.counts.O}}.",
            ],
          },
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
          check: {
            label: "Overlap of sense 1, then of sense 2 (2 numbers)",
            expectedKey: "riverOverlap",
            steps: [
              "Compare each gloss with the context words {{s.riverContext}}.",
              "Sense 1 shares {{s.riverShared1}}: {{river.score1}}. Sense 2 shares {{s.riverShared2}}: {{river.score2}}.",
            ],
          },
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
