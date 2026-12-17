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
        "mBERT covers 104 languages in its main released checkpoint and XLM-R covers 100.",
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
      formula: T`q_l=\dfrac{p_l^{\alpha}}{\sum_k p_k^{\alpha}},\qquad p_l=\dfrac{n_l}{\sum_k n_k},\qquad \sum_k q_k=1`,
      inWords: "raise each language's share to a power below 1 and renormalise, which lifts small languages and trims large ones. The new shares add up to 1.",
      symbols: [
        { sym: "$q_l$", means: "the chance that a training sentence comes from language l after the shares are flattened" },
        { sym: "$p_l$", means: "the raw share of language l: its text divided by all the text" },
        { sym: "$n_l$", means: "the amount of text in language l" },
        { sym: "$n_k,\\ p_k,\\ q_k$", means: "the same three quantities for language k, the one the sums run over" },
        { sym: "$\\alpha$", means: "the exponent; at 1 the shares stay raw, and below 1 they are flattened" },
        { sym: "$k$", means: "the index that runs over every language inside the two sums" },
        { sym: "$\\sum$", means: "add up the terms for every language" },
      ],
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
        "Larger models and larger vocabularies push the limit back; XLM-R used 250,000 pieces, often explained this way.",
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
        { lead: "Languages do not get equal quality.", text: "A model with 100 languages is often strong on a few and weak on many. Report scores per language." },
      ],
    },
    {
      label: "mBERT and XLM-R side by side",
      reactOnly: true,
      points: [
        "Both are multilingual transformers. They differ in how they cut text, how many languages they cover and how they balance the languages.",
        "The entries describe the two released models as usually reported, not every multilingual model.",
      ],
      table: {
        caption: "mBERT and XLM-R compared",
        cols: ["Question", "mBERT", "XLM-R"],
        rows: [
          ["Tokeniser", "WordPiece", "SentencePiece"],
          ["Languages", "{{n.languages.mBERT}} languages", "{{n.languages.XLMR}} languages"],
          ["Vocabulary size", "About {{s.vocab.mBERT}} pieces", "{{s.vocab.XLMR}} pieces"],
          ["Training text", "Wikipedia pages", "Web pages filtered from a large crawl"],
          ["Language balancing", "Smoothed sampling with exponent $\\alpha$ = {{n.smooth.mBERT}}", "Smoothed sampling with exponent $\\alpha$ = {{n.smooth.XLMR}}"],
          ["Share of the smallest language when sizes are {{s.sizes}}", "{{n.mb.q.2}}", "{{n.xl.q.2}}"],
        ],
      },
      figure: "A three-column table: question, mBERT and XLM-R, with six rows; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "One model and one vocabulary serve every language.",
        "A shared vocabulary splits small scripts into more pieces.",
        "Raising shares to a power below 1 lifts small languages.",
        "Capacity is fixed, so too many languages lowers quality for each.",
        "Report scores per language, not only the average.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  data: {
    languages: { mBERT: 104, XLMR: 100 },
    // Illustrative names for the three sizes below (invented, not real languages' data).
    sampling: { sizes: [90, 9, 1], alphas: [1, 0.3], names: ["large language", "medium language", "small language"] },
    // Published model facts as usually reported (not computed): vocabulary pieces and the sampling exponent each model used.
    vocab: { mBERT: 110000, XLMR: 250000 },
    smoothing: { mBERT: 0.7, XLMR: 0.3 },
    // Illustrative input of the Check compute question (invented): two sizes and an exponent, not the worked example.
    exercise: { sizes: [64, 36], alpha: 0.5 },
    computed: {
      "sampling.alpha1": "q = [0.9, 0.09, 0.01]",
      "sampling.alpha03": "q = [0.568, 0.2847, 0.1473]; $p^{0.3}$ = [$0.9^{0.3}$, $0.09^{0.3}$, $0.01^{0.3}$] normalised",
      "sampling.alpha05": "q = [0.7034, 0.2224, 0.0741]",
    },
  },
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u7-2-1.js.
  intuition: {
    text: "Sampling by raw share starves small languages. Raise each share to the power α and renormalise: at α = {{n.a0}} the shares stay raw, and a smaller α flattens them. For sizes {{s.sizes}} the smallest language gets {{n.p.2}} of the samples at α = {{n.a0}} and {{n.q.2}} at α = {{n.a1}}. At α = 0 every language gets the same share. Drag α and watch the bars.",
    figure: "One control: a slider and number box for the exponent α from 0 to 1 in steps of 0.1. Two bar groups for three languages, raw shares at α = 1 and flattened shares at the chosen α, each bar with its value printed and the smallest language marked.",
  },
  workItOut: {
    kind: "calc",
    question: T`A multilingual model sees three languages with text sizes {{s.sizes}} (large, medium, small). It samples each language with probability proportional to its share raised to $\alpha$ = {{n.a1}}. Find the three raw shares, the three sampling probabilities to four decimals, and how many times more often the small language is sampled. Divide by the sum of the powered shares.`,
    steps: [
      {
        label: "List the language sizes",
        formula: T`\sum_k n_k`,
        inWords: "add the text of every language to get all the text there is.",
        calc: T`{{s.names.0}}: {{n.sizes.0}}
{{s.names.1}}: {{n.sizes.1}}
{{s.names.2}}: {{n.sizes.2}}
total = {{n.sizes.0}} + {{n.sizes.1}} + {{n.sizes.2}} = {{n.total}}`,
        why: "The total is all the text there is, so each language's share is a part of it.",
      },
      {
        label: "Find the raw shares",
        formula: T`p_l=\dfrac{n_l}{\sum_k n_k}`,
        inWords: "divide one language's text by the total.",
        calc: T`p = n / total
{{s.names.0}}: {{n.sizes.0}} / {{n.total}} = {{n.p.0}}
{{s.names.1}}: {{n.sizes.1}} / {{n.total}} = {{n.p.1}}
{{s.names.2}}: {{n.sizes.2}} / {{n.total}} = {{n.p.2}}`,
        why: "Sampling in these proportions would show the small language almost never.",
      },
      {
        label: "Raise each share to the power α",
        formula: T`p_l^{\alpha}`,
        inWords: "raise each raw share to the exponent, one language at a time.",
        calc: T`α = {{n.a1}}
{{n.p.0}}^{{n.a1}} = {{n.pow.0}}
{{n.p.1}}^{{n.a1}} = {{n.pow.1}}
{{n.p.2}}^{{n.a1}} = {{n.pow.2}}`,
        why: "A power below 1 raises a small share by a larger factor than a big one, so after dividing by the sum the shares sit closer together.",
      },
      {
        label: "Add the powered shares",
        formula: T`\sum_k p_k^{\alpha}`,
        inWords: "add the powered shares of every language into one total.",
        calc: T`{{n.pow.0}} + {{n.pow.1}} + {{n.pow.2}} = {{n.powSum}}`,
        why: "The powered shares no longer add up to 1, so they need a common divisor.",
      },
      {
        label: "Divide each by the sum",
        formula: T`q_l=\dfrac{p_l^{\alpha}}{\sum_k p_k^{\alpha}}`,
        inWords: "divide each powered share by the total of the powered shares.",
        calc: T`q = p^α / sum
{{s.names.0}}: {{n.pow.0}} / {{n.powSum}} = {{n.q.0}}
{{s.names.1}}: {{n.pow.1}} / {{n.powSum}} = {{n.q.1}}
{{s.names.2}}: {{n.pow.2}} / {{n.powSum}} = {{n.q.2}}`,
        why: "Dividing by the sum makes the three shares add to 1 again, so they are sampling probabilities.",
      },
      {
        label: "Compare before and after",
        formula: T`\dfrac{q_l}{p_l}\qquad\sum_k q_k=1`,
        inWords: "the new share over the old one says how much more often a language is sampled; the new shares still add to one.",
        calc: T`{{s.names.2}}: {{n.p.2}} becomes {{n.q.2}}, about {{s.lift}} times as often
{{s.names.0}}: {{n.p.0}} becomes {{n.q.0}}
check: {{n.q.0}} + {{n.q.1}} + {{n.q.2}} = {{n.qSum}}`,
        why: "The small language is sampled far more often and the large one less, and the shares still add to 1.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start with the text sizes: {{s.sizes}}, a total of {{n.total}}." },
      { caption: "Divide each size by the total to get the raw shares {{s.p}}." },
      { caption: "Raise each share to the power {{n.a1}}: {{s.pow}}." },
      { caption: "Add the powered shares: {{n.powSum}}." },
      { caption: "Divide each by the sum to get the flattened shares {{s.q}}." },
      { caption: "The small language moves from {{n.p.2}} to {{n.q.2}}, about {{s.lift}} times as often." },
    ],
  },
  check: [
    {
      q: "Compared with the raw shares, what does sampling with an exponent α below 1 do?",
      options: [
        "It leaves every share unchanged and only rescales the total number of samples.",
        "It gives large languages more of the samples and widens the gap to small ones.",
        "It lifts small languages and trims large ones, so the shares move toward equal.",
        "It drops a language from the mix once its share falls below a fixed cutoff.",
      ],
      answer: 2,
      why: [
        "Not correct: the shares change. In the worked example the smallest language goes from {{n.p.2}} to {{n.q.2}}.",
        "Not correct: this is the opposite. The large language falls from {{n.p.0}} to {{n.q.0}} and the gap narrows.",
        "Correct: a power below 1 raises a small share by a larger factor than a big one, so after dividing by the sum the shares sit closer together. At α = 0 all shares are equal.",
        "Not correct: no language is dropped. Every share stays above zero, and the smallest one grows.",
      ],
    },
    {
      q: "A team keeps adding languages to one model of fixed size. What can happen?",
      options: [
        "Quality for each language can fall once too many languages share the capacity.",
        "Every language keeps improving, because transfer can only add knowledge.",
        "Quality stays flat, because each language keeps its own private weights.",
        "Only the largest language is affected, because sampling protects the small ones.",
      ],
      answer: 0,
      why: [
        "Correct: capacity is fixed, so past a point each language gets less of it. This is the curse of multilinguality, and a larger model or vocabulary pushes the limit back.",
        "Not correct: adding languages helps low-resource ones at first, but it does not go on helping. Capacity runs out.",
        "Not correct: the weights are shared, not private. Every language of a model such as mBERT, with {{n.languages.mBERT}} of them, uses one set.",
        "Not correct: balanced sampling lifts small languages in the mix, but it does not stop them losing capacity to the others.",
      ],
    },
    {
      q: "A model is trained on languages of sizes {{input.sizes}} with exponent {{input.alpha}}. What is the sampling share of the smaller language?",
      compute: true,
      options: [
        "Report the raw share of the smaller language",
        "Treat the exponent as 0, so the shares are equal",
        "Raise to the power but skip the division by the sum",
        "Raise to the power, then divide by the sum",
      ],
      answer: 3,
      why: [
        "Not correct: {{f.alt.raw}} is the raw share. It ignores the exponent, so it is what you get at α = 1.",
        "Not correct: {{f.alt.uniform}} is what α = 0 gives, with every language equal. The exponent here is {{input.alpha}}.",
        "Not correct: {{f.alt.unnormalised}} stops after the power. The powered shares add to {{f.alt.powSum}}, not 1, so they must be divided by that sum.",
        "Correct: the powered shares are {{f.alt.pow.0}} and {{f.alt.pow.1}}, their sum is {{f.alt.powSum}}, and the smaller language gets {{f.alt.pow.1}} / {{f.alt.powSum}} = {{f.alt.right}}.",
      ],
    },
    {
      q: "A shared vocabulary is built mostly from English text. How is a Nepali word likely to be split?",
      options: [
        "Into the same few pieces as an English word, because a shared vocabulary treats scripts alike.",
        "Into more, smaller pieces, which costs extra tokens and uses up context.",
        "Into one piece, because the Devanagari letters are added to the vocabulary first.",
        "It is skipped, because text in an unseen script is removed before tokenising.",
      ],
      answer: 1,
      why: [
        "Not correct: the vocabulary is shared, but not shared evenly. A script with little training text gets few whole-word pieces.",
        "Correct: with few Nepali pieces in the vocabulary, a word breaks into many small ones. That raises fertility and uses more of the context window.",
        "Not correct: pieces are learned from the most frequent text, so a script with little text gets no early priority.",
        "Not correct: nothing is removed. The word is still split, just into many small pieces, down to single characters.",
      ],
    },
    {
      q: "Flattening helps small languages, so why not set α to 0 and sample every language equally often?",
      options: [
        "Because α = 0 leaves the shares raw, so the small language would be starved again.",
        "Because the shares would no longer add up to 1, so sampling would be impossible.",
        "Because the large language would be sampled far less than before and could suffer.",
        "Because the small language would stop receiving samples as soon as α reached 0.",
      ],
      answer: 2,
      why: [
        "Not correct: α = 0 gives equal shares, {{n.steps.0.q.2}} each, not the raw ones. The raw shares belong to α = {{n.a0}}.",
        "Not correct: dividing by the sum makes the shares add to 1 at every α, including 0.",
        "Correct: the large language falls from {{n.p.0}} of the samples to {{n.steps.0.q.0}} at α = 0. A smaller α trades large-language quality for small-language coverage, so pick a value between.",
        "Not correct: at α = 0 the small language gets {{n.steps.0.q.2}} of the samples, far more than its raw {{n.p.2}}.",
      ],
    },
  ],
};
