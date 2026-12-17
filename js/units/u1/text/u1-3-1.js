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
        "The sentence The quick brown fox jumps over the lazy dog. gets DT, JJ, JJ, NN, VBZ, IN, DT, JJ, NN.",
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
          text: "Nouns start with NN, verbs with VB. The modal will (MD) is not counted as a verb here.",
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
        "Brill's tagger guesses first, then applies transformation rules learned from a tagged corpus.",
        "Rules are transparent. Hand-written ones need no training corpus but cost much to maintain; rare words stay hard.",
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
      symbols: [
        { sym: "$P(t_{1:T},w_{1:T})$", means: "joint probability of the tag sequence and the word sequence" },
        { sym: "$t_k$", means: "tag at position k" },
        { sym: "$w_k$", means: "word at position k" },
        { sym: "$T$", means: "number of words in the sentence" },
        { sym: "$\\pi_{t_1}$", means: "probability that a sentence starts with tag t_1" },
        { sym: "$b_{t_1}(w_1)$", means: "emission for the first word: probability that the first tag produces the first word" },
        { sym: "$b_{t_k}(w_k)$", means: "emission: probability that tag t_k produces word w_k" },
        { sym: "$a_{t_{k-1}t_k}$", means: "transition: probability that tag t_{k-1} is followed by tag t_k" },
        { sym: "$\\prod_{k=2}^{T}$", means: "multiply the terms for k from 2 to T" },
      ],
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
  // New site fields (old site ignores them). {{placeholders}} fill from app/src/subjects/u1-3-1.js.
  // "{{...}}" never directly after a dollar sign: a template literal would read it as a substitution.
  intuition: {
    text: T`The spelling can appears {{canUses}} times in Can you can the can? and takes {{canKinds}} different tags, so a lookup by spelling cannot choose. The neighbours decide: after the pronoun you it is a verb, after the it is a noun. Pick a word to see its candidate tags and the one its context chooses.`,
    figure:
      "Five radio buttons, one per word of Can you can the can?. A table lists each word's candidate tags and the chosen tag, with the picked word marked. Below it, chips list the candidates of the picked word, the chosen one outlined and labelled chosen, and one sentence says which neighbour decides.",
  },
  workItOut: {
    kind: "calc",
    question:
      "A toy HMM tagger has start $\\pi(\\text{PRP})={{s.pi}}$, transitions $a(\\text{PRP}\\to\\text{VB})={{s.a1}}$, $a(\\text{VB}\\to\\text{VB})={{s.aA}}$, $a(\\text{VB}\\to\\text{NN})={{s.aB}}$, and emissions $b(\\text{they}\\mid\\text{PRP})={{s.b0}}$, $b(\\text{can}\\mid\\text{VB})={{s.b1}}$, $b(\\text{fish}\\mid\\text{VB})={{s.bA}}$, $b(\\text{fish}\\mid\\text{NN})={{s.bB}}$. Find the joint probability of {{s.words}} tagged {{s.pathA}} and tagged {{s.pathB}}, multiplying the six factors of each reading, and say which tag fish gets. Give each product exactly.",
    steps: [
      {
        label: "Write down the words, the readings and the probabilities",
        calc: T`Words: {{s.words}}
Reading A: {{s.pathA}} (fish is a verb)
Reading B: {{s.pathB}} (fish is a noun)
start: $\pi$(PRP) = {{s.pi}}
transitions: $a$(PRP → VB) = {{s.a1}}, $a$(VB → VB) = {{s.aA}}, $a$(VB → NN) = {{s.aB}}
emissions: $b$(they | PRP) = {{s.b0}}, $b$(can | VB) = {{s.b1}},
$b$(fish | VB) = {{s.bA}}, $b$(fish | NN) = {{s.bB}}`,
        why: "Only the tag of the last word differs, so both readings share their first two words.",
      },
      {
        label: "Start with the first word",
        formula: T`\pi_{t_1}\,b_{t_1}(w_1)`,
        inWords: "multiply the start probability of the first tag by that tag's emission of the first word.",
        calc: T`$\pi$(PRP) = {{s.pi}}, $b$(they | PRP) = {{s.b0}}
{{s.pi}} × {{s.b0}} = {{s.afterOne}}`,
        why: "Both readings begin with the same tag for they, so this first product is shared.",
      },
      {
        label: "Add the second word",
        formula: T`a_{t_{k-1}t_k}\,b_{t_k}(w_k)`,
        inWords: "multiply the product so far by the transition from the previous tag to this tag and by this tag's emission of the word.",
        calc: T`$a$(PRP → VB) = {{s.a1}}, $b$(can | VB) = {{s.b1}}
{{s.afterOne}} × {{s.a1}} × {{s.b1}} = {{s.afterTwo}}`,
        why: "Both readings tag can as VB, so this step is shared too.",
      },
      {
        label: "Finish reading A: fish as a verb",
        formula: T`a_{t_{k-1}t_k}\,b_{t_k}(w_k)`,
        inWords: "the same transition and emission for the last word, here with the last tag a verb.",
        calc: T`$a$(VB → VB) = {{s.aA}}, $b$(fish | VB) = {{s.bA}}
{{s.afterTwo}} × {{s.aA}} × {{s.bA}} = {{s.verbProduct}}`,
        why: "The product of all six factors is the joint probability of this tag path and these words.",
      },
      {
        label: "Finish reading B: fish as a noun",
        formula: T`a_{t_{k-1}t_k}\,b_{t_k}(w_k)`,
        inWords: "the same transition and emission for the last word, here with the last tag a noun.",
        calc: T`$a$(VB → NN) = {{s.aB}}, $b$(fish | NN) = {{s.bB}}
{{s.afterTwo}} × {{s.aB}} × {{s.bB}} = {{s.nounProduct}}`,
        why: "Only the last transition and the last emission change between the two readings.",
      },
      {
        label: "Keep the larger product",
        formula: T`\arg\max_{t_{1:T}}P(t_{1:T},w_{1:T})`,
        inWords: "of all the tag sequences for the words, keep the one with the largest joint probability.",
        calc: T`Reading A: {{s.verbProduct}}
Reading B: {{s.nounProduct}}
Reading {{s.winner}} is larger, so fish is tagged as {{s.winnerFish}}.`,
        why: "Only two readings are compared here; a full tagger searches every tag sequence.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Write the two readings of {{s.words}}: {{s.pathA}} and {{s.pathB}}. They differ only in the tag of fish." },
      { caption: "Word 1 is the same in both: start {{s.pi}} × emission {{s.b0}} = {{s.afterOne}}." },
      { caption: "Word 2 is the same in both: × move {{s.a1}} × emission {{s.b1}} gives {{s.afterTwo}}." },
      { caption: "Word 3 differs: reading A multiplies by {{s.aA}} and {{s.bA}} to reach {{s.verbProduct}}; reading B by {{s.aB}} and {{s.bB}} to reach {{s.nounProduct}}." },
      { caption: "The larger product wins: reading {{s.winner}} with {{s.winnerProduct}}, so fish is tagged as {{s.winnerFish}}." },
    ],
  },
  check: [
    {
      q: "In {{s.reads}}, how many nouns and verbs are there? Count the tags that start with NN and with VB.",
      options: [
        "Nouns: {{reads.nounsWithPronoun}}, verbs: {{reads.verbs}}",
        "Nouns: {{reads.nounsExact}}, verbs: {{reads.verbs}}",
        "Nouns: {{reads.nouns}}, verbs: {{reads.verbs}}",
        "Nouns: {{reads.nouns}}, verbs: {{reads.verbsWithAdverb}}",
      ],
      answer: 2,
      why: [
        "Not correct: this counts She (PRP) as a noun. A pronoun tag starts with PRP, not NN.",
        "Not correct: this matches only the exact tag NN. reports is NNS, and the prefix NN covers NN, NNS and NNP.",
        "Correct: reports (NNS) is the only tag starting with NN and reads (VBZ) the only one starting with VB; PRP, JJ and RB are neither.",
        "Not correct: this counts quickly (RB) as a verb. An adverb tag starts with RB, not VB.",
      ],
    },
    {
      q: "In an HMM tagger, which statement about its two tables is correct?",
      options: [
        "P(tag | previous tag) is the emission table, and P(word | tag) is the transition table.",
        "P(tag | previous tag) is the transition table, and P(word | tag) is the emission table.",
        "Both P(tag | previous tag) and P(word | tag) belong to the transition table.",
        "Both P(tag | previous tag) and P(word | tag) belong to the emission table.",
      ],
      answer: 1,
      why: [
        "Not correct: this swaps the tables. P(tag | previous tag) moves between hidden tags, such as PRP to VB ({{s.a1}}), so it is the transition table.",
        "Correct: transitions move between hidden tags, such as PRP to VB ({{s.a1}}); emissions give the words a tag produces, such as VB giving can ({{s.b1}}).",
        "Not correct: P(word | tag) is not a move between tags. It is the chance that a tag produces a word, so it belongs to the emission table.",
        "Not correct: P(tag | previous tag) is not about producing words. It is a move from one tag to the next, so it belongs to the transition table.",
      ],
    },
    {
      q: "Which statement about Brill's tagger is correct?",
      options: [
        "It needs no training data, because a linguist writes every rule by hand.",
        "It scores every tag sequence with transition and emission tables.",
        "It tags each word by its spelling alone and never uses neighbouring words.",
        "It makes a first guess, then applies correction rules learned from tagged text.",
      ],
      answer: 3,
      why: [
        "Not correct: hand-written rule taggers need no corpus, but Brill's tagger learns its transformation rules from a tagged training corpus.",
        "Not correct: that describes an HMM tagger. Brill's tagger instead corrects an initial guess with rules.",
        "Not correct: its rules look at the neighbouring tags and words, for example change NN to VB when the previous tag is TO.",
        "Correct: it starts from a first guess and applies transformation rules, learned from tagged text, to fix its errors.",
      ],
    },
    {
      q: "In Can you can the can?, the spelling can takes {{canKinds}} different tags. What lets a tagger choose the right one each time?",
      options: [
        "Whether the spelling starts with a capital letter, as the first Can does.",
        "The most common tag of the spelling, used for every occurrence of it.",
        "The neighbouring words and their tags, such as a pronoun just before it.",
        "How many times the spelling occurs anywhere in the sentence.",
      ],
      answer: 2,
      why: [
        "Not correct: a capital letter marks only the first Can. The other occurrences of can are lower-case yet take different tags.",
        "Not correct: one tag per spelling would give all {{canUses}} occurrences of can the same tag, but the sentence needs {{canKinds}} different ones.",
        "Correct: after the pronoun you, can is a verb; after the, it is a noun; at the start of a question it is a modal. The context picks the tag.",
        "Not correct: the count is the same for every can in the sentence, so it cannot separate one use from another.",
      ],
    },
    {
      q: "With the toy tables, what is the joint probability of they can fish when it is tagged {{input.tags}}? Multiply the start probability, then every move and every emission.",
      compute: true,
      options: [
        "Start, every move and every emission multiplied",
        "The same product, but with the last tag changed to VB",
        "Every move and emission, with no start probability",
        "Start and moves, but without the last emission",
      ],
      answer: 0,
      why: [
        "Correct: {{s.alt.expr}} = {{f.alt.joint}}; the six factors are the start, three emissions and two moves of the path.",
        "Not correct: this is {{f.alt.wrongLast}}, the product for the tags {{s.alt.wrongLastTags}}. It scores fish as a verb instead of the tag asked.",
        "Not correct: this is {{f.alt.noStart}}, the product with the start probability {{s.pi}} left out. Every path starts with one.",
        "Not correct: this is {{f.alt.noEmit}}, the product with the last emission {{s.alt.bLast}} left out. Each word must be produced by its tag.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Explain part-of-speech tagging and how nouns and verbs are extracted from a tagged text. (10 marks)",
      parts: [
        {
          ask: "Explain what part-of-speech tagging does, and why a tagger needs context. Use Can you can the can? as the example.",
          marks: 4,
          answer:
            "POS tagging labels every word with its grammatical category, using the word and its neighbours. Many spellings have several possible tags: in Can you can the can? the spelling can is a modal, a verb and a noun. A lookup by spelling alone cannot choose, so the tagger uses the context: after the pronoun you, can is a verb; after the, it is a noun. A wrong tag then spreads to the lemma, the entity label and the parse.",
        },
        {
          ask: "Describe how nouns and verbs are extracted from a tagged text.",
          marks: 2,
          answer:
            "Each item has the form word/TAG. Split every item at its last slash. Keep the words whose tag starts with NN as nouns (NN, NNS, NNP) and those whose tag starts with VB as verbs (VB, VBD, VBG, VBP, VBZ). Modals (MD) and all other tags are skipped.",
        },
        {
          ask: "Count the nouns and the verbs in this tagged text: {{s.tagged}}. The modal will (MD) is not a verb here.",
          marks: 4,
          answer: "Nouns: {{s.taggedNouns}}, which is {{tagged.nouns}}. Verbs: {{s.taggedVerbs}}, which is {{tagged.verbs}}. The modal will is skipped.",
          check: {
            label: "Number of nouns, then number of verbs (2 numbers)",
            expectedKey: "taggedCounts",
            steps: [
              "Nouns have a tag starting with NN: {{s.taggedNouns}}, so {{tagged.nouns}} nouns.",
              "Verbs have a tag starting with VB: {{s.taggedVerbs}}, so {{tagged.verbs}} verbs. The modal will has the tag MD and is skipped.",
            ],
          },
        },
      ],
    },
    {
      prompt: "Compare tagging with rules and with an HMM. (10 marks)",
      parts: [
        {
          ask: "Compare rule-based tagging with HMM tagging. For each, say how it picks a tag and give one weakness.",
          marks: 4,
          answer:
            "Rule-based: a lexicon lists the possible tags of each word and rules choose among them or fix errors; a word in -ly after a verb is likely an adverb. Brill's tagger guesses first and applies transformation rules learned from a tagged corpus, while hand-written rules need no corpus. Weakness: rules are costly to maintain and weak on rare words. HMM: it learns a transition table P(tag | previous tag) and an emission table P(word | tag) from a tagged corpus, then picks the tag sequence with the highest joint probability. Weakness: it needs a labelled corpus, and in the toy model a word outside the vocabulary has emission 0 for every tag.",
        },
        {
          ask: "Count the nouns and the verbs in this tagged sentence: {{s.reads}}.",
          marks: 2,
          answer: "Nouns: {{s.readsNouns}}, which is {{reads.nouns}}. Verbs: {{s.readsVerbs}}, which is {{reads.verbs}}.",
          check: {
            label: "Number of nouns, then number of verbs (2 numbers)",
            expectedKey: "readsCounts",
            steps: ["Nouns have a tag starting with NN: {{s.readsNouns}}, so {{reads.nouns}}.", "Verbs have a tag starting with VB: {{s.readsVerbs}}, so {{reads.verbs}}."],
          },
        },
        {
          ask: "The toy tagger gives PRP the start probability {{s.pi}}. Moves: PRP to VB {{s.a1}}, VB to VB {{s.aA}}, VB to NN {{s.aB}}. Emissions: they from PRP {{s.b0}}, can from VB {{s.b1}}, fish from VB {{s.bA}}, fish from NN {{s.bB}}. Compute the joint probability of they can fish tagged {{s.pathA}}, then tagged {{s.pathB}}.",
          marks: 4,
          answer:
            "Reading A: {{s.pi}} × {{s.b0}} × {{s.a1}} × {{s.b1}} × {{s.aA}} × {{s.bA}} = {{s.verbProduct}}. Reading B: {{s.pi}} × {{s.b0}} × {{s.a1}} × {{s.b1}} × {{s.aB}} × {{s.bB}} = {{s.nounProduct}}. Reading {{s.winner}} is larger, so fish is tagged as {{s.winnerFish}}.",
          check: {
            label: "Joint probability of the first reading, then of the second (2 numbers)",
            expectedKey: "paths",
            tol: 0.0001,
            steps: [
              "Multiply the start probability, then a move and an emission for each later word: {{s.pi}} × {{s.b0}} × {{s.a1}} × {{s.b1}} = {{s.afterTwo}} for the first two words.",
              "Reading A finishes with × {{s.aA}} × {{s.bA}}; reading B with × {{s.aB}} × {{s.bB}}.",
            ],
          },
        },
      ],
    },
  ],
};
