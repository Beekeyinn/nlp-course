// 7.1.4 Text summarization. Theory and pitfalls depth. Frequency-scoring numbers verified by hand script.
const T = String.raw;

export const subject = {
  id: "u7-1-4",
  title: "Text summarization",
  theory: [
    {
      label: "Short text, same meaning",
      points: [
        "Summarization shortens a document while keeping its main points.",
        "Extractive summaries select sentences from the original.",
        "Abstractive summaries write new sentences, as a person would.",
        "Extractive output is faithful to the text but may read badly; abstractive output reads well but can add facts.",
      ],
      figure: "A long document, with three highlighted sentences copied into a summary on the left and a rewritten summary on the right.",
    },
    {
      label: "Scoring sentences by word frequency",
      points: [
        "Count how often each content word occurs, ignoring stop words.",
        "Score a sentence by the average count of its content words and keep the top ones.",
        "In a 3-sentence text about Nepal the words nepal, many and mountains occur 2 times each and every other word 1.",
        "The sentence scores are 1.75, 1.4286 and 1.0.",
      ],
      formula: T`\text{score}(s)=\dfrac{1}{|C(s)|}\sum_{w\in C(s)}n_w`,
      inWords: "a sentence scores the average frequency of its content words, where $n_w$ is how often word $w$ occurs in the document, so sentences about the most repeated words rank first.",
      symbols: [
        { sym: "$\\text{score}(s)$", means: "the score of sentence s: the average count of its content words" },
        { sym: "$C(s)$", means: "the content words of sentence s, with stop words removed" },
        { sym: "$|C(s)|$", means: "how many content words sentence s has" },
        { sym: "$w$", means: "one content word of sentence s" },
        { sym: "$n_w$", means: "how many times word w occurs in the whole document" },
      ],
      figure: "Three sentences with each content word labelled by its count and a bar showing each sentence's average; the tallest bar is selected.",
      pitfalls: [
        { lead: "Stop words inflate scores.", text: "Counting the, is and of adds score without adding meaning and can lift a weak sentence. Remove stop words first." },
        { lead: "Averaging favours short sentences.", text: "A very short sentence of frequent words can outscore a long informative one. Add a length cut-off or position cue." },
      ],
    },
    {
      label: "Abstractive models",
      points: [
        "An encoder-decoder or a large language model reads the document and generates a summary word by word, as in translation.",
        "It can compress and rephrase, but it may state something the document does not say.",
        "Instructing the model to use only the supplied text reduces, but does not remove, that risk.",
      ],
      figure: "The document entering an encoder, a decoder writing the summary, and a check beside it comparing each summary claim to the source.",
      pitfalls: [
        { lead: "Fluent is not faithful.", text: "An abstractive summary can sound perfect and still add a claim. Check it against the source (see hallucination in Unit 9)." },
      ],
    },
    {
      label: "Evaluating summaries",
      points: [
        "ROUGE compares the summary with human summaries by n-gram and subsequence overlap, with recall emphasised (Unit 8).",
        "It misses meaning and faithfulness.",
        "Also check that each statement is supported by the source, no key point is missing and the length target is met.",
      ],
      formula: T`P=\dfrac{m}{n_{\mathrm{sum}}}\qquad R=\dfrac{m}{n_{\mathrm{ref}}}\qquad F=\dfrac{2PR}{P+R}`,
      inWords: "precision is the share of summary words found in the reference, recall the share of reference words found in the summary, and F their harmonic mean.",
      symbols: [
        { sym: "$P$", means: "ROUGE-1 precision: shared words over the words of the summary" },
        { sym: "$R$", means: "ROUGE-1 recall: shared words over the words of the reference" },
        { sym: "$F$", means: "the harmonic mean of precision and recall, between zero and one" },
        { sym: "$m$", means: "number of words the summary and the reference share, each counted at most as often as the reference holds it" },
        { sym: "$n_{\\mathrm{sum}}$", means: "number of words in the summary" },
        { sym: "$n_{\\mathrm{ref}}$", means: "number of words in the reference summary" },
      ],
      figure: "A summary and a reference with overlapping words highlighted for ROUGE, and a separate claim-by-claim support checklist.",
      pitfalls: [
        { lead: "High ROUGE is not high quality.", text: "ROUGE rewards matching words, not correctness. Pair it with a faithfulness check." },
      ],
    },
    {
      label: "Extractive and abstractive compared",
      reactOnly: true,
      points: [
        "Each kind of summary has its own strength and its own way to fail. The table sets them side by side.",
        "Treat it as a guide: results depend on the system and on the document.",
      ],
      table: {
        caption: "Extractive against abstractive summaries",
        cols: ["Aspect", "Extractive", "Abstractive"],
        rows: [
          ["How it is built", "Scores sentences and copies the best ones", "Generates new sentences word by word"],
          ["Faithfulness", "Usually faithful: every word comes from the source", "Can add or change a fact the source lacks"],
          ["Fluency", "Can read badly: copied sentences may not connect", "Usually reads smoothly, like a person's summary"],
          ["Usual metric", "ROUGE against a reference summary", "ROUGE plus a check of each claim"],
          ["Main risk", "Misses a point spread over several sentences", "A fluent claim that the document never made"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "Extractive summaries copy sentences; abstractive ones write new ones.",
        "A sentence scores the mean count of its content words; drop stop words first.",
        "Averaging can favour a short sentence, so add a length cue.",
        "A fluent abstractive summary can still add a claim: check the source.",
        "ROUGE counts shared words; it does not check meaning or faithfulness.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u7-1-4.js.
  intuition: {
    text: "An extractive summary keeps the sentence whose words the document repeats most. Count each content word, then score a sentence by the average count of its words. Sentence {{bestNo}} scores {{n.bestScore}}, the highest of {{n.scores.0}}, {{n.scores.1}} and {{n.scores.2}}, so it is kept. Stop words such as the and is are counted too unless you drop them; keeping them lifts the last sentence from {{n.scores.2}} to {{n.off.scores.2}}.",
    figure: "One checkbox, Drop stop words, on at first. Beneath it the counted words of each sentence with their counts, and one bar per sentence for its score with the sum, the number of words and the mean printed. The chosen sentence is marked in words. A polite live line repeats the scores.",
  },
  workItOut: {
    kind: "calc",
    question: T`Summarize the document "{{doc.0}} {{doc.1}} {{doc.2}}" by extraction. Drop the stop words ({{t.stops}}), count each other word, ignoring case, over the whole document, and score each sentence by the mean count of its content words, to four decimals. Keep the best sentence. A second part follows.`,
    steps: [
      {
        label: "Split the document into sentences",
        calc: T`1: {{doc.0}}
2: {{doc.1}}
3: {{doc.2}}`,
        why: "Each sentence is scored on its own, so the text is cut at its full stops first.",
      },
      {
        label: "Drop the stop words",
        calc: T`dropped: {{t.stops}}
sentence 1: {{t.kept.0}}
sentence 2: {{t.kept.1}}
sentence 3: {{t.kept.2}}`,
        why: "Words such as the, is and of are common everywhere. They add count without adding meaning, so they are left out.",
      },
      {
        label: "Count each content word over the whole document",
        calc: T`{{t.repeated}} (every other word: {{once}})`,
        why: "Counting over the whole document, not one sentence, is what makes a word look important.",
      },
      {
        label: "Add the counts of each sentence",
        formula: T`\sum_{w\in C(s)}n_w`,
        inWords: "add the document counts of the content words of one sentence.",
        calc: T`sentence 1: {{t.sum.0}} = {{sums.0}}
sentence 2: {{t.sum.1}} = {{sums.1}}
sentence 3: {{t.sum.2}} = {{sums.2}}`,
        why: "The sum grows with sentence length, so it cannot be compared yet.",
      },
      {
        label: "Divide by the number of content words",
        formula: T`\text{score}(s)=\dfrac{1}{|C(s)|}\sum_{w\in C(s)}n_w`,
        inWords: "divide that sum by how many content words the sentence has: the average count.",
        calc: T`sentence 1: {{sums.0}} / {{lens.0}} = {{n.scores.0}}
sentence 2: {{sums.1}} / {{lens.1}} = {{n.scores.1}}
sentence 3: {{sums.2}} / {{lens.2}} = {{n.scores.2}}`,
        why: "The mean removes the effect of length. It also lets a very short sentence of frequent words score high.",
      },
      {
        label: "Keep the highest score",
        calc: T`best score {{n.bestScore}} is sentence {{bestNo}}
summary: {{pick}}`,
        why: "An extractive summary copies the top sentence unchanged, so every word in it comes from the source.",
      },
      {
        ask: T`Second part: on every word, give the ROUGE-1 precision, recall and F of the kept sentence against the reference in this step, to four decimals.`,
        label: "Compare with a reference summary using ROUGE-1",
        formula: T`P=\dfrac{m}{n_{\mathrm{sum}}}\qquad R=\dfrac{m}{n_{\mathrm{ref}}}\qquad F=\dfrac{2PR}{P+R}`,
        inWords: "divide the shared words by the summary length for precision and by the reference length for recall; F is their harmonic mean.",
        calc: T`reference: {{reference}}
shared words: {{t.shared}} = {{rouge.match}}
precision = {{rouge.match}} / {{rouge.candLen}} = {{n.rouge.precision}}
recall = {{rouge.match}} / {{rouge.refLen}} = {{n.rouge.recall}}
F = 2 × {{n.rouge.precision}} × {{n.rouge.recall}} / ({{n.rouge.precision}} + {{n.rouge.recall}}) = {{n.rouge.f}}`,
        why: "ROUGE counts shared words only, so a high F does not show that the summary is faithful to the source.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Read the document: {{count}} sentences." },
      { caption: "Split it: the sentences have {{words.0}}, {{words.1}} and {{words.2}} words." },
      { caption: "Drop the stop words: {{lens.0}}, {{lens.1}} and {{lens.2}} content words are left." },
      { caption: "Count the content words over the whole document: {{t.repeated}}." },
      { caption: "Score each sentence by its mean count: {{n.scores.0}}, {{n.scores.1}} and {{n.scores.2}}." },
      { caption: "Keep the highest score: sentence {{bestNo}}, score {{n.bestScore}}." },
      { caption: "Compare it with the reference: {{rouge.match}} shared words, precision {{n.rouge.precision}}, recall {{n.rouge.recall}}, F {{n.rouge.f}}." },
    ],
  },
  check: [
    {
      q: "Which statement about extractive and abstractive summaries is correct?",
      options: [
        "Extractive summaries write new sentences, so they can add facts that the source does not contain.",
        "Extractive summaries copy sentences; abstractive ones write new text that may add unsupported facts.",
        "Abstractive summaries copy whole sentences from the source, so they always stay faithful to it.",
        "Both kinds are equally faithful to the document, because each starts from the same source text.",
      ],
      answer: 1,
      why: [
        "Not correct: this swaps the roles. An extractive summary only selects sentences, so every statement in it comes from the text.",
        "Correct: copying keeps the words of the source. Writing new text is what allows a claim that the source never made.",
        "Not correct: abstractive systems generate text, they do not copy. That is why their claims must be checked against the source.",
        "Not correct: starting from the same document does not make them equally faithful. Only the copied sentences are guaranteed to be in it.",
      ],
    },
    {
      q: "With stop words kept, the last sentence scores {{n.off.scores.2}} instead of {{n.scores.2}}. Why are stop words dropped before counting?",
      options: [
        "They are rare words, so counting them would make every score fall.",
        "They never appear in a summary, so no reference could ever match them.",
        "Keeping them changes nothing, since every score is divided by one length.",
        "Common words add count without meaning, so they can lift a weak sentence.",
      ],
      answer: 3,
      why: [
        "Not correct: the and is are among the most frequent words, not rare ones. Counting them lifts the last sentence here, from {{n.scores.2}} to {{n.off.scores.2}}, and lowers the others.",
        "Not correct: stop words can appear in a summary. The reason to drop them is to score sentences by their content, not to match a reference.",
        "Not correct: scores do change, from {{n.scores.2}} to {{n.off.scores.2}} for the last sentence, and by different amounts for each sentence.",
        "Correct: the word the occurs {{off.the}} times, so it adds count to the last sentence without adding meaning. Dropping stop words keeps the score about content.",
      ],
    },
    {
      q: "A document reads: {{input.document}} Stop words ({{input.stopWords}}) are dropped first, and each word is counted over the whole document. What is the score of the first sentence, the mean count of its content words?",
      compute: true,
      options: [
        "Add up the counts of its content words and stop there",
        "Divide the sum by every word of the sentence, stop word included",
        "Divide the sum of the counts by its number of content words",
        "Count each word inside this one sentence only, then divide",
      ],
      answer: 2,
      why: [
        "Not correct: this is the sum, {{alt.sum}}. A score is an average, so the sum must be divided by the number of content words.",
        "Not correct: this divides {{alt.sum}} by {{alt.words}} words and counts the stop word. That gives {{f.alt.wide}}; only content words belong in the mean.",
        "Correct: the counts over the whole text are {{alt.counts.0}}, {{alt.counts.1}}, {{alt.counts.2}} and {{alt.counts.3}}. Their sum is {{alt.sum}} and there are {{alt.n}} content words, so {{alt.sum}} / {{alt.n}} = {{f.alt.score}}.",
        "Not correct: inside one sentence every word occurs once, which gives {{f.alt.local}}. The counts must come from the whole document.",
      ],
    },
    {
      q: "An abstractive summary reads smoothly and sounds correct. What should you still do?",
      options: [
        "Check each claim against the source, since smooth text can still add a fact.",
        "Trust it, because a model that writes this well only repeats the document.",
        "Reject it, because every abstractive summary contains some false claim.",
        "Rely on ROUGE alone, since a high score shows each claim is supported.",
      ],
      answer: 0,
      why: [
        "Correct: fluency and faithfulness are separate. A summary can read perfectly and still state something the document does not say.",
        "Not correct: a model that writes well can still produce a claim that is not in the document. Smooth writing is not evidence.",
        "Not correct: many abstractive summaries are accurate. The point is that each one needs checking, not that all are wrong.",
        "Not correct: ROUGE counts shared words. A summary can score well and still contain an unsupported claim.",
      ],
    },
    {
      q: "The kept sentence has ROUGE-1 precision {{n.rouge.precision}} and recall {{n.rouge.recall}}. Why is recall the usual emphasis when judging a summary?",
      options: [
        "Recall shows how short the summary is, so a higher recall always means a shorter one.",
        "Recall ignores the reference, so it stays the same whatever words the summary uses.",
        "Recall shows how much of the reference content the summary kept, which a summary must cover.",
        "Precision cannot be computed for a summary, so recall is the only ratio that is left.",
      ],
      answer: 2,
      why: [
        "Not correct: recall divides the {{rouge.match}} shared words by the {{rouge.refLen}} reference words. It says nothing about how short the summary is.",
        "Not correct: recall is the share of reference words found in the summary, so it changes with the summary's words. Here it is {{n.rouge.recall}}.",
        "Correct: recall is {{rouge.match}} / {{rouge.refLen}} = {{n.rouge.recall}}, the share of the reference covered. Precision, {{n.rouge.precision}}, shows how much of the summary is on topic.",
        "Not correct: precision is computed the same way, {{rouge.match}} / {{rouge.candLen}} = {{n.rouge.precision}}. Both ratios exist; recall is usually stressed because a summary must cover the main points.",
      ],
    },
  ],
  data: {
    document: [
      "Nepal has many tall mountains.",
      "Many people in Nepal visit the mountains for trekking and climbing.",
      "Kathmandu is the capital.",
    ],
    stopWords: ["a", "an", "the", "is", "are", "was", "were", "has", "have", "for", "of", "in", "to", "and", "by", "it", "its", "with", "on", "as"],
    // Illustrative human summary, authored (not computed); the ROUGE-1 numbers against it are.
    reference: "Nepal is a land of tall mountains.",
    // Illustrative text for the Check compute question, authored (not the worked document).
    altDocument: "Rivers feed farms in Nepal. Farms need rivers and rain. Rain falls in summer.",
    computed: {
      "counts": "content-word counts = { nepal: 2, many: 2, mountains: 2, tall: 1, people: 1, visit: 1, trekking: 1, climbing: 1, kathmandu: 1, capital: 1 }",
      "scores.s1": "(2 + 2 + 1 + 2) / 4 = 1.75",
      "scores.s2": "(2 + 1 + 2 + 1 + 2 + 1 + 1) / 7 = 1.4286",
      "scores.s3": "(1 + 1) / 2 = 1.0",
      "summary.top1": "sentence 1, score 1.75",
    },
  },
};
