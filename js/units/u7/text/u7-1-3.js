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
        "For candidate I love Nepal a lot against reference I love Nepal very much: $p_1$ = 3/5 = 0.6 and $p_2$ = 2/4 = 0.5.",
        "With c = r = 5, BLEU-2 = $\\sqrt{0.6 \\times 0.5}$ = 0.5477.",
      ],
      formula: T`\text{BLEU-2}=\text{BP}\cdot\sqrt{p_1\,p_2}\qquad p_n=\dfrac{m_n}{t_n}`,
      inWords: "take the geometric mean of the unigram and bigram precisions, then penalise a candidate that is too short. Each precision is clipped matches over the candidate's runs of that length.",
      symbols: [
        { sym: "$\\text{BLEU-2}$", means: "the score of the candidate, from 0 to 1" },
        { sym: "$\\text{BP}$", means: "the brevity penalty: 1 for a long enough candidate, less when it is shorter than the reference" },
        { sym: "$p_1$", means: "clipped precision of single words" },
        { sym: "$p_2$", means: "clipped precision of word pairs" },
        { sym: "$p_n$", means: "clipped precision of runs of n words, so $p_1$ is for single words and $p_2$ for pairs" },
        { sym: "$m_n$", means: "number of the candidate's n-word runs that the reference holds, each capped at the reference count" },
        { sym: "$t_n$", means: "number of n-word runs in the candidate" },
      ],
      figure: "The candidate and reference aligned word by word with matches highlighted, and the two precisions feeding a geometric mean.",
      pitfalls: [
        { lead: "BLEU is not meaning.", text: "A correct paraphrase that shares few words with the reference scores low. Use several references and human checks." },
      ],
    },
    {
      label: "Penalising a short candidate",
      reactOnly: true,
      points: [
        "Precision alone rewards a very short candidate: one correct word is perfect precision.",
        "The brevity penalty compares the candidate length c with the reference length r.",
        "A zero precision at any order makes the geometric mean, and so BLEU, zero.",
        "Add-one smoothing adds one to the match and total counts of orders above one.",
      ],
      formula: T`\text{BP}=\min(1,\ \exp(1-\tfrac{r}{c}))\qquad\text{BLEU-4}=\text{BP}\,\sqrt[4]{p_1p_2p_3p_4}\qquad q_n=\dfrac{m_n+1}{t_n+1}`,
      inWords: "keep full credit when the candidate is at least as long as the reference, and scale it down when it is shorter. For four orders take the fourth root; smoothing replaces p by q.",
      symbols: [
        { sym: "$\\text{BP}$", means: "the brevity penalty, a factor up to 1 that multiplies the score" },
        { sym: "$c$", means: "length of the candidate in words" },
        { sym: "$r$", means: "length of the reference in words, or the closest reference length when there are several" },
        { sym: "$\\min$", means: "the smaller of the two values inside" },
        { sym: "$\\exp$", means: "the exponential function: e raised to the power of what is inside" },
        { sym: "$\\text{BLEU-4}$", means: "the score when single words, pairs, triples and four-word runs are all counted" },
        { sym: "$p_3$", means: "clipped precision of three-word runs" },
        { sym: "$p_4$", means: "clipped precision of four-word runs" },
        { sym: "$q_n$", means: "add-one smoothed precision of n-word runs, used for n of two or more: one added to matches and to total" },
      ],
      figure: "A short candidate with perfect precision beside a bar for its penalty factor, and the product shown as the final score.",
      pitfalls: [
        { lead: "Zero is not always a bad translation.", text: "On one short sentence BLEU-4 can be zero because no four-word run matched, even for a fair candidate. Smooth the precisions or score a whole test set." },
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
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "Translation reads a source and writes a target one word at a time.",
        "Cross-attention takes queries from the decoder and keys and values from the encoder.",
        "BLEU is a geometric mean of clipped precisions times a brevity penalty.",
        "A zero precision makes BLEU zero; a short candidate is scaled down.",
        "BLEU counts shared words, not meaning.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  data: {
    bleu: { candidate: "I love Nepal a lot", reference: "I love Nepal very much", maxN: 2 },
    // Illustrative, not learned: made-up alignment scores. One row per target word, softmaxed per row.
    attention: {
      source: ["I", "love", "machine", "learning"],
      target: ["J'aime", "l'apprentissage", "automatique"],
      logits: [[2.5, 2.5, 0, 0], [0, 0, 0.5, 3], [0, 0, 3, 0.5]],
    },
    // Compute-question input: not the worked pair, so the answer cannot be recalled.
    alt: { candidate: "the cat sat on mat", reference: "the cat sat on the mat" },
    computed: {
      "bleu.precisions": "bleu(candidate, [reference], { maxN: 4 }).orders p = [0.6, 0.5, 0.3333, 0]",
      "bleu.bleu2": "bleu(candidate, [reference], { maxN: 2 }).bleu = 0.5477",
      "bleu.bleu4": "bleu(candidate, [reference], { maxN: 4 }).bleu = 0 because P4 = 0",
      "bleu.add1Bleu4": "bleu(candidate, [reference], { maxN: 4, smooth: 'add1' }).bleu = 0.4949",
    },
  },
  // New site fields (old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u7-1-3.js.
  intuition: {
    text: "A translation is scored by the words it shares with a reference. Each candidate word counts at most as often as the reference holds it. For {{m.candidate}} against {{m.reference}}, {{bleu.o1.clipped}} of {{bleu.o1.total}} words and {{bleu.o2.clipped}} of {{bleu.o2.total}} word pairs match, so BLEU-2 is {{f.bleu.bleu2}}. Remove candidate words and watch the matches, the brevity penalty and the score move together.",
    figure: "One control: a checkbox per candidate word, all on at the start. Two token rows (candidate over reference) for single words, then the same for word pairs, each token marked match or no match with the clipped counts and P1 or P2 printed. Below: candidate and reference lengths, the brevity penalty and BLEU-2.",
  },
  workItOut: {
    kind: "calc",
    question: T`A system translates a sentence as "{{m.candidate}}", and the reference is "{{m.reference}}". Lowercase both and clip each word to its count in the reference. Find the clipped precisions $p_1$ and $p_2$, the brevity penalty BP and BLEU-2, to four decimals. A second part follows.`,
    steps: [
      {
        label: "Lowercase and split both sentences",
        calc: T`candidate: {{m.candidate}} ({{bleu.c}} words)
reference: {{m.reference}} ({{bleu.r}} words)`,
        why: "BLEU compares lowercase words, so case and punctuation do not matter.",
      },
      {
        label: "Count the clipped single-word matches",
        formula: T`p_n=\dfrac{m_n}{t_n}`,
        inWords: "clipped matches of the candidate's n-word runs, divided by how many such runs the candidate has.",
        calc: T`matching words: {{m.match1}}
$p_1$ = {{bleu.o1.clipped}} / {{bleu.o1.total}} = {{n.bleu.o1.p}}`,
        why: "A candidate word counts at most as often as the reference holds it. That cap is the clipping.",
      },
      {
        label: "Count the clipped word-pair matches",
        formula: T`p_n=\dfrac{m_n}{t_n}`,
        inWords: "the same ratio for runs of two words: matched pairs over the pairs the candidate has.",
        calc: T`matching pairs: {{m.match2}}
$p_2$ = {{bleu.o2.clipped}} / {{bleu.o2.total}} = {{n.bleu.o2.p}}`,
        why: "Pairs reward correct word order, which single words cannot. A sentence has one pair fewer than it has words.",
      },
      {
        label: "Check the length with the brevity penalty",
        formula: T`\text{BP}=\min(1,\ \exp(1-\tfrac{r}{c}))`,
        inWords: "full credit when the candidate is at least as long as the reference; a shorter one is scaled down.",
        calc: T`c = {{bleu.c}}, r = {{bleu.r}}
BP = min(1, exp(1 − {{bleu.r}} / {{bleu.c}})) = min(1, exp({{n.bleu.lg}})) = {{n.bleu.bp}}`,
        why: "Here c is not less than r, so the penalty is 1 and costs nothing.",
      },
      {
        label: "Combine into BLEU-2",
        formula: T`\text{BLEU-2}=\text{BP}\cdot\sqrt{p_1\,p_2}`,
        inWords: "multiply the two precisions, take the square root, then scale by the brevity penalty.",
        calc: T`BLEU-2 = {{n.bleu.bp}} × √({{n.bleu.o1.p}} × {{n.bleu.o2.p}}) = {{f.bleu.bleu2}}`,
        why: "The precisions are multiplied, so a zero in either one would make the whole score zero.",
      },
      {
        ask: T`Second part: take the orders up to $n$ = four and give BLEU-4, then BLEU-4 with add-one smoothing from order two, to four decimals.`,
        label: "Add two more orders",
        formula: T`\text{BLEU-4}=\text{BP}\,\sqrt[4]{p_1p_2p_3p_4}\qquad q_n=\dfrac{m_n+1}{t_n+1}`,
        inWords: "multiply the four precisions, take the fourth root, scale by BP; add-one smoothing swaps p for q from order two.",
        calc: T`$p_1$, $p_2$ = {{n.bleu.p.0}}, {{n.bleu.p.1}}
$p_3$ = {{bleu.o3.clipped}} / {{bleu.o3.total}} = {{n.bleu.o3.p}}
$p_4$ = {{bleu.o4.clipped}} / {{bleu.o4.total}} = {{n.bleu.o4.p}}
BLEU-4 = {{n.bleu.bp}} × ∜({{n.bleu.p.0}} × {{n.bleu.p.1}} × {{n.bleu.p.2}} × {{n.bleu.p.3}}) = {{n.bleu.bleu4}} because $p_4$ = {{n.bleu.p.3}}
$q_2$ = ({{bleu.o2.clipped}} + 1) / ({{bleu.o2.total}} + 1) = {{n.bleu.pAdd.1}}
$q_3$ = ({{bleu.o3.clipped}} + 1) / ({{bleu.o3.total}} + 1) = {{n.bleu.pAdd.2}}
$q_4$ = ({{bleu.o4.clipped}} + 1) / ({{bleu.o4.total}} + 1) = {{n.bleu.pAdd.3}}
smoothed BLEU-4 = {{n.bleu.bp}} × ∜({{n.bleu.p.0}} × {{n.bleu.pAdd.1}} × {{n.bleu.pAdd.2}} × {{n.bleu.pAdd.3}}) = {{f.bleu.add1}}`,
        why: "No four-word run matches, and a zero in the product makes the whole score zero. Smoothing keeps it above zero.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The encoder reads the source words {{m.source}} and keeps one vector for each." },
      { caption: "The decoder writes {{m.target.0}}; its illustrative attention weights over the source words are {{m.weights.0}}." },
      { caption: "It loops back with {{m.target.0}} written and writes {{m.target.1}}, with weights {{m.weights.1}}." },
      { caption: "It loops again and writes {{m.target.2}}, with weights {{m.weights.2}}." },
      { caption: "A separate English pair, {{m.candidate}} against {{m.reference}}, is scored by clipping: {{bleu.o1.clipped}} of {{bleu.o1.total}} words and {{bleu.o2.clipped}} of {{bleu.o2.total}} word pairs match." },
      { caption: "The brevity penalty is {{n.bleu.bp}}, so BLEU-2 = {{f.bleu.bleu2}}." },
    ],
  },
  check: [
    {
      q: "A friend says translation is just swapping each source word for its dictionary word, in the same order. Why does that fail?",
      options: [
        "Dictionaries hold too few words, so a larger dictionary would fix the whole problem.",
        "Word order, agreement and idioms differ, so a model must reorder, not only substitute.",
        "The target language always has more words than the source, so the lengths never match.",
        "Substitution works, but it is slower than writing the target out one word at a time.",
      ],
      answer: 1,
      why: [
        "Not correct: a bigger dictionary adds words but not the reordering, agreement and idiom handling that the target needs.",
        "Correct: the French example writes {{m.target.1}} (learning) before {{m.target.2}} (machine), the reverse of the source order, so the model must reorder and not only substitute.",
        "Not correct: target length varies. It can be shorter or longer, which is why BLEU has a brevity penalty.",
        "Not correct: substitution does not give a correct translation, so speed is not the issue.",
      ],
    },
    {
      q: "In the decoder's cross-attention, where do the queries, keys and values come from?",
      options: [
        "All three come from the decoder words written so far, as in self-attention.",
        "Queries come from the encoder; keys and values come from the decoder.",
        "All three come from the encoder output, so the decoder is not involved.",
        "Queries come from the decoder; keys and values come from the encoder output.",
      ],
      answer: 3,
      why: [
        "Not correct: that is causal self-attention over the target words. Cross-attention takes its keys and values from the other sequence.",
        "Not correct: the roles are reversed. The decoder asks the question and the encoder holds the answers.",
        "Not correct: with all three from the encoder this would be self-attention on the source, and the decoder would never look at it.",
        "Correct: the decoder's query asks which source words matter. For {{m.target.0}} the illustrative weights over {{m.source}} are {{m.weights.0}}.",
      ],
    },
    {
      q: "A system outputs {{input.candidate}} for the reference {{input.reference}}. What is its BLEU-2, with clipped precisions, the brevity penalty and no smoothing?",
      compute: true,
      options: [
        "Geometric mean of $p_1$ and $p_2$, times the brevity penalty",
        "Geometric mean of $p_1$ and $p_2$, with no brevity penalty",
        "Arithmetic mean of $p_1$ and $p_2$, times the brevity penalty",
        "Arithmetic mean of $p_1$ and $p_2$, with no brevity penalty",
      ],
      answer: 0,
      why: [
        "Correct: $p_1$ = {{alt.o1.clipped}}/{{alt.o1.total}} = {{n.alt.o1.p}} and $p_2$ = {{alt.o2.clipped}}/{{alt.o2.total}} = {{n.alt.o2.p}}. With c = {{alt.c}} and r = {{alt.r}}, BP = {{f.alt.bp}}, so BLEU-2 = {{f.alt.bp}} × √({{n.alt.o1.p}} × {{n.alt.o2.p}}) = {{f.alt.bleu}}.",
        "Not correct: this is {{f.alt.noBp}}, the geometric mean with the brevity penalty left out. The candidate is shorter than the reference, so BP = {{f.alt.bp}} must multiply it.",
        "Not correct: this is {{f.alt.amBp}}, which averages $p_1$ and $p_2$ with an arithmetic mean. BLEU uses the geometric mean.",
        "Not correct: this is {{f.alt.am}}, the arithmetic mean with no brevity penalty, so it makes both mistakes.",
      ],
    },
    {
      q: "For the worked pair, BLEU-2 is {{f.bleu.bleu2}} yet BLEU-4 is {{n.bleu.bleu4}}. Why?",
      options: [
        "The brevity penalty drops to zero at four orders, because the candidate is too short.",
        "Clipping removes every match once longer word runs are counted, whatever the sentence.",
        "No four-word run of the candidate is in the reference, so $p_4$ is zero and the product is zero.",
        "BLEU-4 needs at least two reference sentences, and this pair has only one reference.",
      ],
      answer: 2,
      why: [
        "Not correct: the brevity penalty is {{n.bleu.bp}} here, because the candidate and the reference both have {{bleu.c}} words.",
        "Not correct: clipping only caps repeated words. The pair still has {{bleu.o1.clipped}} word matches and {{bleu.o2.clipped}} pair matches.",
        "Correct: $p_4$ = {{n.bleu.p.3}}, and a geometric mean with a zero in it is zero. Add-one smoothing would give {{f.bleu.add1}}.",
        "Not correct: BLEU works with one reference, as here. Extra references raise the clipping caps and can change r.",
      ],
    },
    {
      q: "A fluent paraphrase of the reference shares few of its words. What does BLEU do with it?",
      options: [
        "It scores it high, since BLEU compares the meaning of the two sentences.",
        "It scores it low, since BLEU counts shared word runs and not shared meaning.",
        "It rejects it outright, since BLEU accepts only wording identical to the reference.",
        "It scores it high, since different wording earns a bonus from the brevity penalty.",
      ],
      answer: 1,
      why: [
        "Not correct: BLEU never looks at meaning. It only counts matching words and word runs.",
        "Correct: a paraphrase can mean the same and still match few words, so its BLEU is low, even exactly zero if an order has no match. That is why several references and human checks are used.",
        "Not correct: BLEU never rejects a candidate. It counts matches, so a paraphrase scores low, and exactly zero only when some order has no match.",
        "Not correct: the brevity penalty looks only at length. It gives no credit for different wording.",
      ],
    },
  ],
};
