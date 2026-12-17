// 1.2.2 BPE. Wording copied from js/modules/preprocessing/text.js, split into beats only.
const T = String.raw;

export const subject = {
  id: "u1-2-2",
  title: "Byte-pair encoding",
  theory: [
    {
      label: "Merge the most frequent pair",
      points: [
        "BPE starts from single symbols.",
        "It repeatedly merges the most frequent neighbouring pair.",
        "Common words become one token; rare words stay in pieces.",
      ],
      formula: T`(a^{*},b^{*})=\arg\max_{(a,b)}\ \sum_{w}n_w\cdot\#(a,b\text{ in }w),\qquad |V|=|V_0|+\#\text{merges}`,
      inWords: "count each neighbouring pair weighted by its word's frequency, merge the winner into one new symbol; the vocabulary grows by one symbol per merge.",
      symbols: [
        { sym: "$(a^{*},b^{*})$", means: "the winning pair of neighbouring symbols to merge" },
        { sym: "$\\arg\\max$", means: "pick the choice that gives the largest value" },
        { sym: "$(a,b)$", means: "a candidate pair of neighbouring symbols" },
        { sym: "$\\sum_{w}$", means: "add up over every word w in the corpus" },
        { sym: "$n_w$", means: "how often word w occurs" },
        { sym: "$\\#(a,b\\text{ in }w)$", means: "how many times the pair appears inside word w" },
        { sym: "$|V|$", means: "vocabulary size after the merges" },
        { sym: "$|V_0|$", means: "starting vocabulary size, before any merge" },
        { sym: "$\\#\\text{merges}$", means: "number of merge steps done" },
      ],
      pitfalls: [
        {
          lead: "Ties in BPE.",
          text: "On the classic corpus 3 pairs tie at 9 (e+s, s+t, t+</w>). The tie rule decides which merges first: this page takes the pair seen first. Say your rule in an exam.",
        },
      ],
      figure: "BPE merge stepper: pair counts as bars, the winner highlighted, then the words redrawn with the merged symbol.",
    },
    {
      label: "Replay the merges",
      points: [
        "A new word is first split into single symbols.",
        "The learned merges are then applied in order, from the top of the list.",
      ],
      pitfalls: [
        {
          lead: "Unseen characters stay whole.",
          text: "With no merges, xyz is 4 separate symbols. A byte-level tokenizer never fails, but a character it has not seen costs several tokens.",
        },
      ],
      figure: "A new word split into symbols, with the learned merges applied one by one from the top of the list.",
    },
  ],
  // New-site fields; old site ignores them. {{x}} filled by app/src/subjects/u1-2-2.js (toy corpus, core BPE).
  intuition: {
    text: "Start from single letters. Count every neighbouring pair, weighted by how often its word appears, and glue the most frequent pair into one symbol. Here {{s.merge.0}} occurs {{mergeCounts.0}} times, so it becomes {{s.mergeSymbol.0}}. Repeat. After {{mergeCount}} merges the unseen word {{s.newWord}} is just {{encodedCount}} pieces: {{s.encoded}}. Move the slider to watch the pair counts and the words change merge by merge.",
    figure: "Slider and number box for the number of merges done. Bars for the five largest pair counts with the picked pair outlined and labelled, tied pairs labelled; the corpus words as symbol chips, merged symbols with a thick outline; symbols in the corpus, vocabulary size and the pieces of the new word printed.",
  },
  workItOut: {
    kind: "calc",
    question:
      "A corpus lists each word with its count: {{s.corpus}}. Split every word into letters plus an end marker </w> and count the symbols. Weighting pairs by word counts, merge the most frequent pair {{mergeCount}} times; a tie goes to the pair seen first. Give the five top pairs of round one, the merges, the vocabulary size and the pieces of the unseen word {{s.newWord}}.",
    steps: [
      {
        label: "Split every word into symbols",
        calc: `{{s.words.0}} ×{{wordCounts.0}}: {{s.split.0}}
{{s.words.1}} ×{{wordCounts.1}}: {{s.split.1}}
{{s.words.2}} ×{{wordCounts.2}}: {{s.split.2}}
{{s.words.3}} ×{{wordCounts.3}}: {{s.split.3}}
{{symbolsStart}} symbols in all
{{baseSymbols}} different symbols: {{s.baseList}}`,
        why: "Each word becomes its letters plus an end marker, so neighbouring pairs can be counted.",
      },
      {
        label: "Count the neighbouring pairs",
        formula: T`\sum_{w}n_w\cdot\#(a,b\text{ in }w)`,
        inWords: "multiply each word's count by how often the pair appears in it, then add over all the words.",
        calc: `{{s.pair.0}} = {{s.words.2}} ×{{wordCounts.2}} + {{s.words.3}} ×{{wordCounts.3}} = {{top.0}}
{{s.pair.1}} = {{top.1}}   {{s.pair.2}} = {{top.2}}
{{s.pair.3}} = {{top.3}}   {{s.pair.4}} = {{top.4}}
{{s.pairTie}} = {{pairTie}} as well; {{s.pair.4}} was seen first`,
        why: "A pair counts once for every time its word appears, so it is weighted by the word count.",
      },
      {
        label: "Pick the winner and merge it",
        formula: T`|V|=|V_0|+\#\text{merges}`,
        inWords: "the vocabulary starts with the single symbols and gains one new symbol for each merge.",
        calc: `{{tieCount}} pairs tie at {{tieTop}}: {{s.tied}}
first seen: {{s.merge.0}} → {{s.mergeSymbol.0}}
{{s.words.2}}: {{s.after1.2}}
vocabulary {{baseSymbols}} + 1 = {{vocab1}}`,
        why: "A tie goes to the pair seen first, and every merge adds one symbol.",
      },
      {
        label: "Repeat for every merge",
        formula: T`|V|=|V_0|+\#\text{merges}`,
        inWords: "the same sum with every merge counted: the starting symbols plus one new symbol per merge.",
        calc: `merges: {{s.mergeList}}
vocabulary {{baseSymbols}} + {{mergeCount}} = {{vocab}}
corpus {{symbolsStart}} → {{symbolsEnd}} symbols`,
        why: "The pairs are counted again after every merge, so later merges build on earlier ones.",
      },
      {
        label: "Encode a new word",
        calc: `{{s.newWord}} → {{s.replay.0}}
after {{s.merge.0}}: {{s.replay.1}}
after {{s.merge.1}}: {{s.replay.2}}
after {{s.merge.2}}: {{s.replay.3}}
after {{s.merge.3}}: {{s.replay.4}}
after {{s.merge.4}}: {{s.replay.5}}
{{encodedCount}} tokens`,
        why: "The learned merges are replayed in their learned order; nothing is counted again.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start from the corpus: {{distinctWords}} distinct words and {{wordTokens}} word tokens in all." },
      { caption: "Split every word into letters plus the end marker: {{symbolsStart}} symbols in all." },
      { caption: "Count each neighbouring pair, weighted by its word's count: {{tieCount}} pairs ({{s.tied}}) tie at {{tieTop}}." },
      { caption: "Pick the most frequent pair. The tie goes to the pair seen first, {{s.merge.0}}." },
      { caption: "Merge it everywhere: {{s.merge.0}} becomes {{s.mergeSymbol.0}}, and the corpus shrinks from {{symbolsStart}} to {{symbolsAfter1}} symbols." },
      { caption: "The merged corpus goes back to counting. Round 2 picks {{s.merge.1}} ({{mergeCounts.1}} times) and the corpus shrinks to {{symbolsByRound.1}} symbols." },
      { caption: "Round 3 picks {{s.merge.2}} ({{mergeCounts.2}} times): the corpus is {{symbolsByRound.2}} symbols." },
      { caption: "Round 4 picks {{s.merge.3}} ({{mergeCounts.3}} times): the corpus is {{symbolsByRound.3}} symbols." },
      { caption: "Round 5 picks {{s.merge.4}} ({{mergeCounts.4}} times). After {{mergeCount}} merges the vocabulary holds {{vocab}} symbols and the corpus {{symbolsEnd}}." },
      { caption: "Cut the new word {{s.newWord}} into letters and replay the merges in order: it becomes {{encodedCount}} tokens, {{s.encoded}}." },
    ],
  },
  check: [
    {
      q: "In the corpus {{s.corpus}}, {{tieCount}} pairs tie for the highest count. What should you do?",
      options: [
        "Merge all {{tieCount}} tied pairs in the same step, because they are equally frequent.",
        "Stop training, because BPE needs one clear winner before it can merge anything.",
        "Pick the pair whose symbols are longest, since longer pieces compress the text more.",
        "Apply a fixed tie rule, such as taking the pair seen first, and state it.",
      ],
      answer: 3,
      why: [
        "Not correct: BPE makes one merge per step. Merging {{tieCount}} pairs at once would change the counts that the next step depends on.",
        "Not correct: ties are normal. Training carries on once a fixed rule picks one of the tied pairs.",
        "Not correct: symbol length is not part of the rule. Only the pair count and a fixed tie rule decide which pair merges.",
        "Correct: the tied pairs ({{s.tied}}) all reach {{tieTop}}, so the order comes from a stated rule. Here the pair seen first, {{s.merge.0}}, goes first.",
      ],
    },
    {
      q: "Training starts with {{baseSymbols}} different symbols and makes {{mergeCount}} merges. How many symbols does the vocabulary hold at the end?",
      options: [
        "{{baseSymbols}}, because merging only rewrites the words, not the vocabulary.",
        "{{mergeCount}}, because only the new merged symbols count towards it.",
        "{{vocab}}, the starting symbols plus one new symbol for each merge.",
        "{{symbolsStart}}, the number of symbols in the whole corpus, repeats included.",
      ],
      answer: 2,
      why: [
        "Not correct: each merge adds a new symbol, such as {{s.mergeSymbol.0}}, so the vocabulary grows. The starting symbols stay in it.",
        "Not correct: the {{mergeCount}} merged symbols are new, but the {{baseSymbols}} starting symbols stay in the vocabulary too.",
        "Correct: {{baseSymbols}} + {{mergeCount}} = {{vocab}}. Each merge adds exactly one symbol.",
        "Not correct: {{symbolsStart}} counts every symbol in every word, repeats included. The vocabulary lists each distinct symbol once.",
      ],
    },
    {
      q: "The word {{s.newWord}} is not in the corpus, yet it ends as {{encodedCount}} tokens: {{s.encoded}}. How does BPE get there?",
      options: [
        "It cuts the word into letters, then replays the learned merges in order.",
        "It finds the word in a stored list of whole words and returns its saved pieces.",
        "It counts the pairs inside this one word and merges the most frequent pair again.",
        "It adds the whole word to the vocabulary as one new symbol and stops there.",
      ],
      answer: 0,
      why: [
        "Correct: the letters {{s.replay.0}} meet the merges in order and end as {{s.encoded}}, so an unseen word still gets known pieces.",
        "Not correct: {{s.newWord}} is not in the corpus, so no list holds it. The pieces come from the merges, not from a stored word.",
        "Not correct: encoding does not count again. The merge list is fixed after training and is only replayed on the new word.",
        "Not correct: training adds symbols, encoding never does. The vocabulary stays at {{vocab}} symbols.",
      ],
    },
    {
      q: "Every word gets an end-of-word marker before the pairs are counted. What does the marker make possible?",
      options: [
        "It makes every pair count twice, so the merges finish in fewer steps.",
        "It lets the learner tell a word ending from the same letters mid-word.",
        "It stands for a space and is deleted before the first merge is chosen.",
        "It is the first symbol of every word, so it always merges first of all.",
      ],
      answer: 1,
      why: [
        "Not correct: the marker adds one more pair to each word but does not double any count, and it does not shorten training.",
        "Correct: after {{s.mergeSymbol.1}} forms, the merge {{s.merge.2}} joins it to the marker and gives {{s.mergeSymbol.2}}, a word ending. The same letters inside a word stay a different symbol.",
        "Not correct: the marker stays as a real symbol and takes part in the pair counts, as the merge {{s.merge.2}} shows.",
        "Not correct: the marker is the last symbol of each word, and the first merge here, {{s.merge.0}}, does not involve it.",
      ],
    },
    {
      q: "A corpus is {{input.corpus}} (word*count, every word ends with the end-of-word marker). Count every neighbouring pair, weighted by word count. How many times does the most frequent pair occur?",
      compute: true,
      options: [
        "Count each word once, ignoring its count",
        "Read off the runner-up pair",
        "Add up the pair's count over every word that holds it",
        "Count the single letter instead of the pair",
      ],
      answer: 2,
      why: [
        "Not correct: {{alt.unweighted}} counts the words {{s.alt.words}} once each. A pair counts as often as its word appears.",
        "Not correct: {{alt.second}} is the count of the runner-up pair {{s.alt.secondPair}}. The top pair is {{s.alt.pair}}.",
        "Correct: {{s.alt.pair}} sits in {{s.alt.words}}, so {{alt.parts.0}} + {{alt.parts.1}} + {{alt.parts.2}} = {{alt.top}}.",
        "Not correct: the letter {{s.alt.letter}} occurs {{alt.letter}} times in all, but it also sits in other pairs such as {{s.alt.secondPair}}, so that is not the count of {{s.alt.pair}}.",
      ],
    },
  ],
  exam: [
    {
      title: "Byte-pair encoding and Nepali tokens",
      prompt: "Explain byte-pair encoding. Why does a Nepali sentence need more tokens than the same sentence in English? (10 marks)",
      parts: [
        {
          ask: "Explain how byte-pair encoding builds its vocabulary and why a pair's count is weighted by its word's frequency.",
          marks: 3,
          answer:
            "BPE builds a subword vocabulary from a corpus. It starts from single characters or bytes, counts every neighbouring pair weighted by how often its word occurs, merges the most frequent pair into one new symbol and repeats, keeping the merges in order. The weights make frequent words shape the merges. Common words become one token and rare words stay in pieces, so no word is unknown as long as every starting character or byte is in the vocabulary.",
        },
        {
          ask: "Why does a Nepali sentence need more tokens than the same sentence in English?",
          marks: 2,
          answer:
            "A byte-level tokenizer starts from bytes, and each Devanagari code point takes {{bytesPer}} bytes in UTF-8. Before any merge the Nepali sentence {{s.ne}} is {{neBytes}} byte tokens, against {{enBytes}} for its English counterpart {{s.en}} (not counting spaces). Merges follow the training text: a tokenizer trained only on English learned none for Devanagari, so the Nepali sentence stays long.",
        },
        {
          ask: "Train BPE on the corpus {{s.corpus}} (word*count, each word ends with the end-of-word marker). Give the counts of the first three merges.",
          marks: 3,
          answer:
            "The pairs {{s.tied}} tie at {{tieTop}}. The pair seen first, {{s.merge.0}}, merges first, then {{s.merge.1}}, then {{s.merge.2}}, with counts {{mergeCounts.0}}, {{mergeCounts.1}} and {{mergeCounts.2}}.",
          check: {
            label: "Counts of the first three merges (3 numbers)",
            expectedKey: "bpeCounts3",
            steps: [
              "Split each word into letters plus the end marker, then count every neighbouring pair, weighted by its word's count.",
              "Merge the most frequent pair, {{s.merge.0}}, with count {{mergeCounts.0}}. Where pairs tie, take the one seen first.",
              "Count again on the new corpus and merge the winner, {{s.merge.1}}.",
            ],
          },
        },
        {
          ask: "After {{mergeCount}} merges, how large is the vocabulary, and into how many tokens does the unseen word {{s.newWord}} split?",
          marks: 2,
          answer:
            "The vocabulary is the {{baseSymbols}} starting symbols plus {{mergeCount}} merges = {{vocab}}. The word {{s.newWord}} is cut into letters and the merges are replayed in order: {{s.encoded}}, {{encodedCount}} tokens.",
          check: {
            label: "Vocabulary size, then tokens of the new word (2 numbers)",
            expectedKey: "bpeVocabTokens",
            steps: [
              "The vocabulary is the starting symbols plus one new symbol per merge: {{baseSymbols}} + {{mergeCount}}.",
              "Replay the merges on the letters of {{s.newWord}} in learned order, then count the pieces left.",
            ],
          },
        },
      ],
    },
  ],
  trainer: {
    question:
      "Explain byte-pair encoding. Why does a Nepali sentence need more tokens than the same sentence in English? Then train BPE on {{s.corpus}} for {{mergeCount}} merges and encode the unseen word {{s.newWord}}.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "Byte-pair encoding (BPE) builds a subword vocabulary from a corpus. It starts from single characters or bytes and repeatedly merges the most frequent adjacent pair into a new symbol, keeping the list of merges.",
        earn: "1 mark for the start from characters or bytes. 1 mark for repeated merging of the most frequent pair.",
      },
      {
        name: "Formula",
        marks: 2,
        tex: T`(a^{*},b^{*})=\arg\max_{(a,b)}
\sum_{w}n_w\,\#(a,b\text{ in }w),
a^{*}\,b^{*}\to a^{*}b^{*}`,
        inWords: "count each neighbouring pair, weighted by how often its word occurs; the most frequent pair becomes one symbol. The vocabulary grows by one symbol per merge.",
        answer: "Choose the pair with the highest weighted count and replace it by one new symbol, then count again.",
        earn: "1 mark for the frequency-weighted pair count. 1 mark for the merge step.",
      },
      {
        name: "Why and why Nepali",
        marks: 3,
        answer:
          "Common words end up as one token and rare or unseen words as several pieces, so no word is unknown as long as every starting character or byte is in the vocabulary. Each Devanagari code point takes {{bytesPer}} bytes in UTF-8, and a byte-level tokenizer starts from bytes. It only learns Devanagari merges if Devanagari is in its training text. In a toy byte-level tokenizer with {{toyMerges}} merges learned from {{toySentences}} short English sentences, the Nepali sentence {{s.ne}} costs {{neToy}} tokens against {{enToy}} for its English counterpart {{s.en}}; trained on both languages, {{neMixed}}. More tokens means more compute, a fuller context window and a higher bill.",
        earn: "1 mark for subwords handling rare words. 1 mark for the bytes per Devanagari code point. 1 mark for merges following the training mix, with the cost.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "Corpus {{s.corpus}}. The first {{mergeCount}} merges are {{s.mergeList}}. The vocabulary has {{vocab}} symbols. The unseen word {{s.newWord}} becomes {{s.encoded}}.",
        earn: "1 mark for the merge order and counts. 1 mark for encoding the new word.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer: "BPE trades a fixed vocabulary for flexible pieces. The fairness cost is that scripts under-represented in training are cut into many more tokens.",
        earn: "1 mark for the trade-off and the language cost.",
      },
    ],
    mistakes: [
      "Describing BPE as splitting at spaces. It learns pieces from pair frequencies.",
      "Forgetting that pair counts are weighted by word frequency.",
      "Breaking ties differently without saying so. State the rule: the pair seen first.",
      "Saying Nepali needs more tokens because it is a harder language. The cause is the {{bytesPer}}-byte code points and the training mix.",
    ],
  },
};
