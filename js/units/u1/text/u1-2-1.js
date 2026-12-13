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
      formula: T`\text{TTR}=\dfrac{\#\text{distinct tokens}}{\#\text{tokens}}`,
      inWords: "divide the number of different words by the number of words.",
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
        "Subword tokenization sits between: common words stay whole, rare words split into pieces, so nothing is unknown.",
        "One common example splits hello as he, ll, o; byte-pair encoding, next, builds such pieces.",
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
