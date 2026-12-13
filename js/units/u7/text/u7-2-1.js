// 7.2.1 Multilingual transformers. Theory depth. Model sizes from the papers, unverified.
const T = String.raw;

export const subject = {
  id: "u7-2-1",
  title: "Multilingual transformers",
  theory: [
    {
      label: "One model, many languages",
      points: [
        "A multilingual transformer is trained on text in many languages with one shared vocabulary and one set of weights.",
        "The model has no language switch; it learns patterns that partly carry across languages.",
        "mBERT covers 104 languages and XLM-R covers 100.",
      ],
      figure: "One transformer block fed with sentences in several scripts; the output vectors for a sentence in each language land close together.",
    },
    {
      label: "A shared subword vocabulary",
      points: [
        "One subword tokeniser splits text in every language: WordPiece in mBERT, SentencePiece in XLM-R.",
        "Pieces shared across languages, such as digits, names and Latin roots, tie the languages together.",
        "Scripts with little training text split into many small pieces, so their fertility is high (see Devanagari tokenisation).",
      ],
      figure: "A vocabulary table with shared pieces highlighted in several language colours, and a Nepali word split into more pieces than an English one.",
      pitfalls: [
        { lead: "A shared vocabulary is shared unevenly.", text: "A script with little data is split into many pieces, which costs more tokens and context." },
      ],
    },
    {
      label: "Balance the languages",
      points: [
        "English text is far larger than Nepali, and training on raw proportions would drown small languages.",
        "Sample language l with probability proportional to its share of the data raised to the power α, with α below 1.",
        "For sizes 90, 9 and 1 the raw shares are 0.90, 0.09, 0.01.",
        "With α = 0.3 they become 0.568, 0.285, 0.147.",
      ],
      formula: T`q_l=\dfrac{p_l^{\alpha}}{\sum_k p_k^{\alpha}},\qquad p_l=\dfrac{n_l}{\sum_k n_k}`,
      inWords: "raise each language's share to a power below 1 and renormalise, which lifts small languages and trims large ones.",
      figure: "Two bar charts for three languages: raw shares 0.90, 0.09, 0.01 and flattened shares 0.568, 0.285, 0.147, with a slider for alpha.",
      pitfalls: [
        { lead: "Raw proportions starve small languages.", text: "Sample with an exponent below 1, such as 0.3, and do not use the raw shares." },
      ],
    },
    {
      label: "The curse of multilinguality",
      points: [
        "A model has fixed capacity.",
        "Adding languages helps low-resource ones by transfer, but past a point each language gets less capacity and quality per language falls.",
        "Larger models and larger vocabularies push the limit back; XLM-R used 250,000 pieces for this reason.",
      ],
      figure: "A curve of per-language accuracy rising then falling as languages are added, with a second, higher curve for a bigger model.",
      pitfalls: [
        { lead: "More languages is not always better.", text: "Capacity is fixed. Adding languages can lower quality for each, which is the curse of multilinguality." },
      ],
    },
    {
      label: "What multilingual training gives",
      points: [
        "One model replaces many, makes zero-shot transfer possible (next subject) and helps languages with little data.",
        "Costs: bigger models, uneven quality across languages, and tokenisation that favours scripts with more training text.",
        "Check each target language, not only the average.",
      ],
      figure: "A scoreboard with one row per language and a note that the average hides the weakest row.",
      pitfalls: [
        { lead: "Languages do not get equal quality.", text: "A model with 100 languages is strong on a few and weak on many. Report scores per language." },
      ],
    },
  ],
  data: {
    languages: { mBERT: 104, XLMR: 100 },
    sampling: { sizes: [90, 9, 1], alphas: [1, 0.3] },
    computed: {
      "sampling.alpha1": "q = [0.9, 0.09, 0.01]",
      "sampling.alpha03": "q = [0.568, 0.2847, 0.1473]; $p^{0.3}$ = [$0.9^{0.3}$, $0.09^{0.3}$, $0.01^{0.3}$] normalised",
      "sampling.alpha05": "q = [0.7034, 0.2224, 0.0741]",
    },
  },
};
