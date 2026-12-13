// 7.1.3 Machine translation. Theory and pitfalls depth. BLEU numbers verified with js/core/evaluation.js.
const T = String.raw;

export const subject = {
  id: "u7-1-3",
  title: "Machine translation",
  theory: [
    {
      label: "Translate one sequence into another",
      points: [
        "Machine translation turns a source sentence into a target sentence in another language.",
        "Length and word order can differ between the two.",
        "It is a sequence-to-sequence task: read the source, then write the target one word at a time.",
        "Each target word is conditioned on the source and on the words already written.",
      ],
      figure: "A source sentence on the left, an arrow through a model, and the target sentence building up word by word on the right.",
      pitfalls: [
        { lead: "Word-for-word is not translation.", text: "Word order, agreement and idioms differ. A model must reorder, not substitute." },
      ],
    },
    {
      label: "From rules to transformers",
      points: [
        "Rule-based systems used hand-written grammars and dictionaries.",
        "Statistical MT learned phrase tables from parallel text.",
        "Neural MT with an encoder and decoder replaced them, first with LSTMs, then with transformers.",
        "Each step needed less hand work and gave more fluent output, but needs many parallel sentences.",
      ],
      figure: "A four-step timeline: rules, statistical phrases, LSTM encoder-decoder, transformer, with a data-needed arrow growing along it.",
    },
    {
      label: "Cross-attention links the languages",
      points: [
        "The decoder uses causal self-attention over the target words written so far.",
        "It then uses cross-attention: queries come from the decoder, keys and values from the encoder output.",
        "When writing the French word for machine, cross-attention looks mainly at the source word machine.",
      ],
      figure: "An alignment heatmap with the target French words on the rows and the English source words on the columns; the bright cells follow the word correspondences.",
      pitfalls: [
        { lead: "Cross-attention is not self-attention.", text: "Cross-attention takes queries from the decoder and keys and values from the encoder. Self-attention takes all three from the same sequence." },
      ],
    },
    {
      label: "Scoring a translation",
      points: [
        "BLEU compares the candidate with human reference translations using clipped n-gram precision and a brevity penalty (Unit 8).",
        "For candidate I love Nepal a lot against reference I love Nepal very much: P1 = 3/5 = 0.6 and P2 = 2/4 = 0.5.",
        "With c = r = 5, BLEU-2 = $\\sqrt{0.6 \\times 0.5}$ = 0.5477.",
      ],
      formula: T`\text{BLEU-2}=\text{BP}\cdot\sqrt{p_1\,p_2}`,
      inWords: "take the geometric mean of the unigram and bigram precisions, then penalise a candidate that is too short.",
      figure: "The candidate and reference aligned word by word with matches highlighted, and the two precisions feeding a geometric mean.",
      pitfalls: [
        { lead: "BLEU is not meaning.", text: "A correct paraphrase that shares few words with the reference scores low. Use several references and human checks." },
      ],
    },
    {
      label: "Where translation fails",
      points: [
        "Word order differs between languages, so a word-by-word copy is wrong.",
        "Ambiguous words need context.",
        "Low-resource languages such as Nepali have little parallel text, so quality drops.",
        "Models may leave words out or add content that is not in the source.",
        "Human evaluation still catches problems that BLEU misses.",
      ],
      figure: "Four small cards: reordering, ambiguity, low-resource, omission or addition, each with an example and its safeguard.",
      pitfalls: [
        { lead: "Low-resource pairs are weak.", text: "A system trained on little parallel data produces fluent but unfaithful output. Check content, not only fluency." },
      ],
    },
  ],
  data: {
    bleu: { candidate: "I love Nepal a lot", reference: "I love Nepal very much", maxN: 2 },
    computed: {
      "bleu.precisions": "bleu(candidate, [reference], { maxN: 4 }).orders p = [0.6, 0.5, 0.3333, 0]",
      "bleu.bleu2": "bleu(candidate, [reference], { maxN: 2 }).bleu = 0.5477",
      "bleu.bleu4": "bleu(candidate, [reference], { maxN: 4 }).bleu = 0 because P4 = 0",
      "bleu.add1Bleu4": "bleu(candidate, [reference], { maxN: 4, smooth: 'add1' }).bleu = 0.4949",
    },
  },
};
