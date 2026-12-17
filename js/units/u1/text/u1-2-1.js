// 1.2.1 Tokenization. `devanagari` is carried over from the old module; DESIGN 1.2 places it in Unit 7.
const T = String.raw;

export const subject = {
  id: "u1-2-1",
  title: "Tokenization",
  theory: [
    {
      label: "What a token is",
      points: [
        "A token is one unit a model reads: a word, a punctuation mark or a piece of a word.",
        "Tokenization cuts text into tokens.",
        "Common levels are character, subword, word and sentence.",
        "The unit you choose sets the vocabulary size and the sequence length.",
      ],
      pitfalls: [
        {
          lead: "Tokens are not words.",
          text: "The cats were running faster than the other animals. has 9 words but 10 tokens if the full stop counts. State whether punctuation counts.",
        },
      ],
      figure: "The sentence I love NLP. drawn four times, cut at character, subword, word and sentence level, with token counts.",
    },
    {
      label: "Whitespace or rules",
      points: [
        "Splitting at spaces keeps the dot glued on: I love NLP. gives I, love, NLP. with 3 tokens.",
        "A rule tokenizer splits punctuation off and gives I, love, NLP and the dot, 4 tokens.",
        "Another common convention drops the dot and writes [I] [love] [NLP].",
        "Say which convention you use.",
      ],
      pitfalls: [
        {
          lead: "Whitespace splitting glues punctuation on.",
          text: "NLP. and NLP become two different types, which inflates the vocabulary and splits counts.",
        },
      ],
      figure: "Two rows of boxes for the same sentence, whitespace on top, rule-based below, token counters 3 and 4.",
    },
    {
      label: "Hard cases need decisions",
      points: [
        "Rules must decide: is don't one token or two? Is well-known one? What of U.S.A. or an email address?",
        "The rule tokenizer on this site keeps don't and well-known whole but splits U.S.A. into six tokens.",
        "Any choice is a convention, so state it.",
      ],
      pitfalls: [
        {
          lead: "A dot is not always a boundary.",
          text: "Dr., 3.5 and U.S.A. all contain dots. The same trap breaks sentence splitting and token splitting.",
        },
      ],
      figure: "A short list of tricky strings, each cut by the rule tokenizer, with the resulting token count beside it.",
    },
    {
      label: "Tokens, types and n-grams",
      points: [
        "Tokens are all the words; types are the distinct words.",
        "The dog saw the cat and the bird. has 8 tokens and 6 types: the, dog, saw, cat, and, bird.",
        "A text of n tokens has n − 1 neighbouring pairs (bigrams) and n − 2 triples (trigrams): 7 and 6 here.",
      ],
      formula: T`\#\text{bigrams}=n-1,\qquad \#\text{trigrams}=n-2`,
      inWords: "a text of n tokens has n − 1 neighbouring pairs and n − 2 triples.",
      symbols: [
        { sym: "$\\#\\text{bigrams}$", means: "number of pairs of neighbouring tokens" },
        { sym: "$\\#\\text{trigrams}$", means: "number of triples of neighbouring tokens" },
        { sym: "$n$", means: "number of tokens in the text" },
      ],
      pitfalls: [
        {
          lead: "n tokens give n − 1 bigrams, not n.",
          text: "And n − 2 trigrams. With start and end markers added the bigram count becomes n + 1, so say whether you add them.",
        },
      ],
      figure: "Eight token boxes with brackets sliding along them: seven bigram brackets, then six trigram brackets.",
    },
    {
      label: "Type-token ratio",
      points: [
        "Dividing types by tokens gives the type-token ratio: 6 / 8 = 0.75 here.",
        "A low ratio means much repetition.",
        "Lower-case first, or The and the count as two types.",
      ],
      formula: T`\text{TTR}=\dfrac{\#\text{distinct tokens}}{\#\text{tokens}}
\text{TTR}=\dfrac{V}{n}`,
      inWords: "divide the number of different words by the number of words.",
      symbols: [
        { sym: "$\\text{TTR}$", means: "type-token ratio, how varied the vocabulary is" },
        { sym: "$\\#\\text{distinct tokens}$", means: "number of different words, counted once each" },
        { sym: "$\\#\\text{tokens}$", means: "total number of words, repeats counted" },
        { sym: "$V$", means: "number of types, the distinct tokens" },
        { sym: "$n$", means: "number of tokens, repeats counted" },
      ],
      pitfalls: [
        {
          lead: "The ratio depends on case and length.",
          text: "Skip lower-casing and The and the inflate the type count. A longer text repeats more words, so its ratio falls; compare only texts of similar length.",
        },
      ],
      figure: "Distinct words collapse into a short list beside the token row; the ratio 6 / 8 appears as a fraction and a bar.",
    },
    {
      label: "Why subwords",
      points: [
        "Word vocabularies are huge and still miss new words.",
        "Characters never miss but make sequences long.",
        "Subword tokenization sits between: common words stay whole, rare words split into pieces, so no word is unknown as long as every character is in the vocabulary.",
        "Byte-pair encoding, next, learns these pieces from a text by merging the most frequent neighbouring symbols.",
      ],
      figure: "Three horizontal bars compare vocabulary size and sequence length for word, subword and character tokenization.",
    },
    {
      label: "Tokens set the ceiling",
      points: [
        "Everything downstream sees only tokens.",
        "Counts, n-grams, TF-IDF and embeddings all depend on the boundaries you chose.",
        "A model must be used with the tokenizer it was trained with, or its inputs mean something else.",
      ],
      figure: "Tokenizer box feeding three downstream boxes: counts, n-grams, embeddings, each showing one affected number.",
    },
  ],
  // New site fields (the old site ignores them). Numbers and words are {{placeholders}} filled from app/src/subjects/u1-2-1.js.
  intuition: {
    text: "Cut the sentence {{s.level}} at different levels and the count changes: {{level.chars}} characters, {{level.subwords}} subword pieces (from a toy merge table), {{level.rule}} word tokens and {{level.sentences}} sentence. Splitting at spaces gives only {{level.spaces}}, because the dot stays glued to NLP. Type your own sentence and compare the rows.",
    figure: "Text box holding a sentence. Below it five rows cut the same sentence at character, subword, word-by-rules, word-at-spaces and sentence level. Each row prints its token count and shows its tokens as chips; punctuation tokens have a dashed outline.",
  },
  workItOut: {
    kind: "calc",
    question:
      "Take the text {{s.count}} Lower-case it and leave out the full stop, so the full stop is not a token and The and the are one type. Find the number of tokens, the number of types, the number of bigrams, the number of trigrams and the type-token ratio, to four decimals.",
    steps: [
      {
        label: "Cut the text into tokens",
        calc: T`text = {{s.count}}
lower-case it and leave out the dot
tokens = {{s.countWords}}
n = {{count.tokens}}`,
        why: "A token is one word here, and n counts them.",
      },
      {
        label: "Count the types",
        calc: T`different words = {{s.types}}
types V = {{count.types}}`,
        why: "A repeated word is counted once as a type.",
      },
      {
        label: "Count the bigrams",
        formula: T`\#\text{bigrams}=n-1`,
        inWords: "the number of neighbouring pairs is the number of tokens minus one.",
        calc: T`n − 1 = {{count.tokens}} − 1 = {{count.bigrams}}`,
        why: "A pair needs a token after it, so the last token cannot start one.",
      },
      {
        label: "Count the trigrams",
        formula: T`\#\text{trigrams}=n-2`,
        inWords: "the number of neighbouring triples is the number of tokens minus two.",
        calc: T`n − 2 = {{count.tokens}} − 2 = {{count.trigrams}}`,
        why: "A triple needs two tokens after it, so the last two tokens cannot start one.",
      },
      {
        label: "Divide types by tokens",
        formula: T`\text{TTR}=\dfrac{V}{n}`,
        inWords: "divide the number of different words by the number of words.",
        calc: T`V / n = {{count.types}} / {{count.tokens}} = {{f.count.ttr}}`,
        why: "A ratio below one means some words repeat.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Cut {{s.count}} into words, lower-case them and leave out the dot: {{count.tokens}} tokens." },
      { caption: "Keep one copy of each word: the word the appears {{count.the}} times but counts once, leaving {{count.types}} types." },
      { caption: "Move a window of two words along the row: {{count.tokens}} tokens give {{count.tokens}} − 1 = {{count.bigrams}} pairs." },
      { caption: "Move a window of three words along the row: {{count.tokens}} − 2 = {{count.trigrams}} triples." },
      { caption: "Divide the types by the tokens: {{count.types}} / {{count.tokens}} = {{f.count.ttr}}." },
    ],
  },
  check: [
    {
      q: "After lower-casing and leaving out the full stop, the text {{s.count}} has {{count.tokens}} tokens and {{count.types}} distinct words. What are its type-token ratio and its number of bigrams?",
      options: [
        "{{f.count.ttr}} and {{count.tokens}}",
        "{{f.count.inverse}} and {{count.bigrams}}",
        "{{f.count.ttr}} and {{count.bigrams}}",
        "{{f.count.ttr}} and {{count.trigrams}}",
      ],
      answer: 2,
      why: [
        "Not correct: {{f.count.ttr}} is the right ratio, but {{count.tokens}} is the token count. Neighbouring pairs number one fewer than the tokens, so {{count.bigrams}}.",
        "Not correct: {{f.count.inverse}} is {{count.tokens}} / {{count.types}}, tokens over types. The ratio is types over tokens.",
        "Correct: {{count.types}} / {{count.tokens}} = {{f.count.ttr}}, and {{count.tokens}} tokens give {{count.tokens}} − 1 = {{count.bigrams}} bigrams.",
        "Not correct: {{f.count.ttr}} is the right ratio, but {{count.trigrams}} is the number of trigrams, n − 2. Bigrams are n − 1.",
      ],
    },
    {
      q: "Why do modern models use subword tokenization such as byte-pair encoding instead of whole words?",
      options: [
        "It always gives fewer tokens than splitting at spaces, so inputs get shorter.",
        "Rare and unseen words are built from smaller pieces, so no word is unknown.",
        "It needs no vocabulary, because every piece is read straight from the text.",
        "It maps every word to its dictionary form, so related words share a token.",
      ],
      answer: 1,
      why: [
        "Not correct: subword tokenization usually gives more tokens than words, because rare words split into several pieces.",
        "Correct: a rare or new word is spelled from pieces already in the vocabulary, so nothing is unknown while the vocabulary stays small, provided every character is in the vocabulary.",
        "Not correct: a subword tokenizer still has a vocabulary of pieces, fixed when it is learned from text.",
        "Not correct: mapping words to dictionary forms is lemmatization; subword pieces are cut by frequency, not by meaning.",
      ],
    },
    {
      q: "Why does splitting at spaces inflate the vocabulary of a real text?",
      options: [
        "Every word is cut into characters, so there are more distinct symbols than words.",
        "It lower-cases every word, so NLP and nlp are merged and the counts get mixed up.",
        "It adds a start and an end marker to every word, so each word appears as two types.",
        "A word with a dot or comma stuck on it becomes a new type, so its counts are split.",
      ],
      answer: 3,
      why: [
        "Not correct: splitting at spaces keeps whole words; cutting into characters is a different level.",
        "Not correct: merging NLP and nlp would shrink the vocabulary, and splitting at spaces does not lower-case anything.",
        "Not correct: splitting at spaces adds nothing to a word; markers belong to n-gram counting, not to this step.",
        "Correct: NLP. and NLP become two types, so the vocabulary grows and one word's counts are shared between them.",
      ],
    },
    {
      q: "The text {{s.count}} has {{count.tokens}} tokens. A start marker and an end marker are added. How many bigrams does it have now?",
      options: [
        "{{marks.bigrams}}: the markers make {{marks.tokens}} tokens, which give {{marks.bigrams}} pairs",
        "{{count.bigrams}}: markers are not words, so they add no pairs",
        "{{count.tokens}}: there is one pair for every original token",
        "{{marks.tokens}}: every token, markers included, starts a pair",
      ],
      answer: 0,
      why: [
        "Correct: {{marks.tokens}} tokens give {{marks.tokens}} − 1 = {{marks.bigrams}} pairs, so the bigram count becomes n + 1.",
        "Not correct: for counting, the markers are tokens, and each one adds a pair, so the count rises from {{count.bigrams}}.",
        "Not correct: {{count.tokens}} would be one pair per original token, but the markers add two tokens and the last token has no successor.",
        "Not correct: the last token has no neighbour after it, so {{marks.tokens}} tokens give one pair fewer, {{marks.bigrams}}.",
      ],
    },
    {
      q: "Take the text {{input.sentence}} Lower-case it and leave out the full stop. What is its type-token ratio?",
      compute: true,
      options: [
        "Types over a token count that includes the full stop",
        "Types over tokens after lower-casing",
        "Types over tokens without lower-casing",
        "Tokens over types",
      ],
      answer: 1,
      why: [
        "Not correct: {{f.alt.dotTtr}} divides the {{alt.types}} types by {{alt.allTokens}}, which counts the full stop as a token. The full stop is left out, so there are {{alt.tokens}} tokens.",
        "Correct: there are {{alt.tokens}} tokens, and A and a are one type after lower-casing, so {{alt.types}} types. {{alt.types}} / {{alt.tokens}} = {{f.alt.ttr}}.",
        "Not correct: {{f.alt.noLowerTtr}} is {{alt.noLowerTypes}} / {{alt.tokens}}. Without lower-casing, A and a count as two types, one too many.",
        "Not correct: {{f.alt.inverse}} is tokens over types, upside down. A type-token ratio is types over tokens and never exceeds one.",
      ],
    },
  ],
  exam: [
    {
      title: "Token statistics of a sentence",
      prompt: "Describe the levels of tokenization and why text is normalised before modelling. (10 marks)",
      parts: [
        {
          ask: "Describe the levels of tokenization (character, subword, word, sentence). For each, say what the unit is and how it changes the vocabulary size and the sequence length.",
          marks: 4,
          answer:
            "Character: one symbol per token, so the vocabulary is tiny but sequences are long. Subword: common words stay whole and rare words split into pieces, so the vocabulary and the sequences are medium-sized and no word is unknown if every character is in the vocabulary. Word: one token per word, so sequences are short but the vocabulary is huge and still misses new words. Sentence: one token per sentence, used to cut a document before words are cut. The unit chosen sets the vocabulary size and the sequence length, and every later count depends on it.",
        },
        {
          ask: "Give two reasons why text is normalised (for example lower-cased, with punctuation split off) before modelling.",
          marks: 2,
          answer:
            "Normalising makes variants of one word count as one type, such as The and the, or NLP. and NLP, so counts are not split and the vocabulary stays small. It also makes the result repeatable: anyone who tokenizes the same text with the same stated convention gets the same tokens, types and n-grams.",
        },
        {
          ask: "Tokenize {{s.practice}} into words (leave out the full stop and lower-case it). Give the number of tokens, the number of distinct words, the number of bigrams, the number of trigrams and the type-token ratio.",
          marks: 4,
          answer:
            "Tokens: {{s.practiceWords}}, so {{practice.tokens}} tokens. The word the appears {{practice.the}} times, so {{practice.types}} distinct words. Bigrams: {{practice.tokens}} − 1 = {{practice.bigrams}}. Trigrams: {{practice.tokens}} − 2 = {{practice.trigrams}}. Type-token ratio: {{practice.types}} / {{practice.tokens}} = {{f.practice.ttr}}. (Counting the full stop as a token would give {{practice.allTokens}} tokens, so say which convention you use.)",
          check: {
            label: "Tokens, distinct words, bigrams, trigrams, type-token ratio (5 numbers)",
            expectedKey: "practiceChain",
            steps: [
              "Lower-case the sentence and leave out the full stop: {{practice.tokens}} tokens.",
              "The word the appears {{practice.the}} times, so the distinct words are {{practice.types}}.",
              "{{practice.tokens}} tokens give {{practice.tokens}} − 1 = {{practice.bigrams}} bigrams and {{practice.tokens}} − 2 = {{practice.trigrams}} trigrams; the ratio is {{practice.types}} / {{practice.tokens}}.",
            ],
          },
        },
      ],
    },
    {
      title: "Tokens with and without the full stop",
      prompt: "Describe tokenization levels (character, word, subword). (10 marks)",
      parts: [
        {
          ask: "Describe character, word and subword tokenization. Say when each is a good choice and give one weakness of each.",
          marks: 4,
          answer:
            "Character tokens: nothing is ever unknown and the vocabulary is tiny, but sequences are long and a single letter carries little meaning. Word tokens: short sequences and meaningful units, but the vocabulary is huge and any unseen word is unknown. Subword tokens: common words stay whole and rare words split into known pieces, so no word is unknown with a medium vocabulary, provided every character or byte is covered; the weakness is that the pieces must be learned from a corpus and used with the model they were learned for.",
        },
        {
          ask: "Count the tokens of {{s.count}} with the full stop left out, then with the full stop counted, then the distinct lower-cased words, the bigrams, the trigrams and the type-token ratio (full stop left out).",
          marks: 6,
          answer:
            "Without the full stop: {{count.tokens}} tokens. With it: {{count.allTokens}} tokens. Distinct words: {{s.types}}, so {{count.types}}. Bigrams: {{count.tokens}} − 1 = {{count.bigrams}}. Trigrams: {{count.tokens}} − 2 = {{count.trigrams}}. Type-token ratio: {{count.types}} / {{count.tokens}} = {{f.count.ttr}}.",
          check: {
            label: "Tokens without the full stop, tokens with it, distinct words, bigrams, trigrams, ratio (6 numbers)",
            expectedKey: "dogChain",
            steps: [
              "Without the full stop there are {{count.tokens}} tokens; the full stop is one more token, so {{count.allTokens}} with it.",
              "The word the appears {{count.the}} times and counts once, so the distinct words are {{count.types}}.",
              "Bigrams are n − 1 and trigrams are n − 2, with n = {{count.tokens}}; the ratio is {{count.types}} / {{count.tokens}}.",
            ],
          },
        },
      ],
    },
  ],
};

// Old-module material on Devanagari. Move to the Unit 7 subject when it is written.
export const devanagari = {
  theory: [
    {
      label: "Letters are several code points",
      points: [
        "Devanagari letters are several code points: a consonant, a vowel sign, a virama.",
        "One grapheme cluster is what a reader sees as one letter.",
        "In UTF-8 each code point costs 3 bytes, which a byte-level tokenizer must first merge back.",
      ],
      formula: T`\text{fertility}=\dfrac{\#\text{tokens}}{\#\text{words}},\qquad \text{bytes}=3\times\#\text{Devanagari code points}`,
      inWords: "the average number of tokens per word; a language costs more when its text has a higher fertility.",
      symbols: [
        { sym: "$\\text{fertility}$", means: "average number of tokens needed per word" },
        { sym: "$\\#\\text{tokens}$", means: "total number of tokens after splitting" },
        { sym: "$\\#\\text{words}$", means: "number of whole words in the text" },
        { sym: "$\\text{bytes}$", means: "storage size of the text in UTF-8" },
        { sym: "$\\#\\text{Devanagari code points}$", means: "number of Devanagari characters, each taking three bytes" },
      ],
      pitfalls: [
        {
          lead: "Code points, clusters and bytes differ.",
          text: "The Nepali word नेपाल has 5 code points, 3 grapheme clusters and 15 UTF-8 bytes. Say which one you count.",
        },
      ],
      figure: "Nepali word नेपाल split into code-point cards grouped by grapheme cluster, each card showing its UTF-8 bytes.",
    },
  ],
};
