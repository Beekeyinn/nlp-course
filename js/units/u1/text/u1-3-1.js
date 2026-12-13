// 1.3.1 POS tagging. Toy HMM numbers match DEFAULT_HMM in js/core (PRP, VB, NN).
const T = String.raw;

export const subject = {
  id: "u1-3-1",
  title: "Part-of-speech tagging",
  theory: [
    {
      label: "What tagging does",
      points: [
        "POS tagging labels every word with its grammatical category, using both the word and its context.",
        "The quick brown fox sentence gets DT, JJ, JJ, NN, VBZ, IN, DT, JJ, NN.",
        "Tags feed NER, parsing, translation, question answering and word sense disambiguation.",
      ],
      pitfalls: [
        {
          lead: "Tag errors travel.",
          text: "A wrong tag changes the lemma, the entity label and the parse. Check tags before you trust anything built on them.",
        },
      ],
      figure: "The sample sentence The quick brown fox jumps over the lazy dog. with a tag chip under each word.",
    },
    {
      label: "The Penn Treebank tags",
      points: [
        "Nouns: NN noun, NNP proper noun, NNS plural noun.",
        "Verbs: VB base verb, VBD past, VBG -ing form, VBZ third-person present.",
        "Modifiers: JJ adjective, RB adverb.",
        "Function words and numbers: DT determiner, IN preposition, PRP pronoun, MD modal, CC conjunction, CD number.",
      ],
      pitfalls: [
        {
          lead: "Count nouns and verbs by tag prefix.",
          text: "Nouns start with NN, verbs with VB. The modal will (MD) is not counted as a verb in this course's tasks.",
        },
        {
          lead: "Say which tag set.",
          text: "Penn Treebank has dozens of tags; coarse sets have a handful. A toy HMM with PRP, VB, NN is a simplification, not the Penn set.",
        },
      ],
      figure: "Legend of the fifteen tags, each with an example word; hovering a chip in the sentence highlights its legend row.",
    },
    {
      label: "Why it is hard",
      points: [
        "Many words have several possible tags.",
        "In Can you can the can? the same spelling is a modal, a verb and a noun.",
        "The tagger must use context: after a pronoun, can is a modal or verb; after the, it is a noun.",
      ],
      pitfalls: [
        {
          lead: "Tag by context, not spelling.",
          text: "book can be NN or VB; can can be MD, VB or NN. A lookup table alone cannot choose.",
        },
      ],
      figure: "Can you can the can? with each can showing its candidate tags and the one chosen by its neighbours.",
    },
    {
      label: "Rule-based tagging",
      points: [
        "Start from a lexicon that lists each word's possible tags, then apply hand-written rules.",
        "A word in -ly after a verb is likely an adverb (RB).",
        "Brill's tagger guesses first and applies transformation rules to fix errors.",
        "It is transparent and needs no training data, but costly to maintain and weak on rare words.",
      ],
      pitfalls: [
        {
          lead: "-ly is not always an adverb.",
          text: "friendly is an adjective. Rules give often, not always; that is why exceptions grow.",
        },
      ],
      figure: "Lexicon lookup gives a default tag per word; then a rule fires and one tag flips, with the rule shown.",
    },
    {
      label: "Statistical tagging: the HMM",
      points: [
        "An HMM tagger treats tags as hidden states and words as what each tag emits.",
        "Two tables are learned from a tagged corpus: transition P(tag | previous tag) and emission P(word | tag).",
        "It picks the tag sequence with the highest joint probability.",
      ],
      formula: T`P(t_{1:T},w_{1:T})=\pi_{t_1}\,b_{t_1}(w_1)\prod_{k=2}^{T}a_{t_{k-1}t_k}\,b_{t_k}(w_k)`,
      inWords: "multiply the start probability, then for each later word the chance of the tag following the previous tag and of that tag producing the word.",
      figure: "Two small tables (transition, emission) feeding a chain of tag nodes above a row of words.",
    },
    {
      label: "Worked example: they can fish",
      points: [
        "With the toy tables, they can fish as PRP, VB, VB scores 0.6 × 1 × 0.7 × 0.4 × 0.5 × 0.35 = 0.0294.",
        "Changing fish to NN scores 0.6 × 1 × 0.7 × 0.4 × 0.3 × 0.5 = 0.0252, so the verb reading wins.",
        "The coarse set has no MD, so can is VB.",
      ],
      figure: "Two candidate paths drawn over the three words, each factor labelled; the larger product is outlined.",
    },
    {
      label: "CRFs and neural taggers",
      points: [
        "A CRF models the tags given the words and can use features such as suffixes and capitals.",
        "A BiLSTM reads left to right and right to left; BERT uses self-attention over the whole sentence.",
        "Neural taggers need no hand-made features and are most accurate, but need more compute and labelled data.",
      ],
      figure: "Three stacked panels: CRF with features, BiLSTM with two reading directions, BERT with attention lines across the sentence.",
    },
  ],
};
