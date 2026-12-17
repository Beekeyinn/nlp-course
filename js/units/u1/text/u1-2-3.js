// 1.2.3 Stemming and lemmatization. Wording copied from js/modules/preprocessing/text.js, split into beats only.
const T = String.raw;

export const subject = {
  id: "u1-2-3",
  title: "Stemming and lemmatization",
  theory: [
    {
      label: "Stem or lemma",
      points: [
        "A stemmer strips endings by ordered rules and can return a non-word.",
        "A lemmatizer looks the word up with its part of speech and returns a real lemma.",
      ],
      pitfalls: [
        {
          lead: "A stem is not a word.",
          text: "studies becomes studi, happily happili, flying fli. Do not show stems to a user; use them as keys.",
        },
        {
          lead: "Rules misfire.",
          text: "was becomes wa and goes goe. Over-stemming joins unrelated words (organization to organ); under-stemming misses related ones (runner stays runner).",
        },
        {
          lead: "A lemmatizer needs the part of speech.",
          text: "running gives running as a noun but run as a verb; better gives good only if you say it is an adjective. Without a tag, WordNet-style lemmatization treats the word as a noun, so goes becomes go but running stays running.",
        },
        {
          lead: "Teaching subsets, not NLTK.",
          text: "The stemmer and lemmatizer on this page are small teaching versions. They do not claim to print exactly what NLTK prints for every word.",
        },
      ],
      figure: "Same word list run through a stemmer and a lemmatizer, outputs side by side, non-words marked.",
    },
    {
      label: "Porter's rules",
      points: [
        "The Porter rules depend on how many vowel-consonant groups m the stem keeps.",
        "A rule fires only if its condition on m or on a vowel in the stem holds.",
      ],
      pitfalls: [
        {
          lead: "Another common reading of the y rule.",
          text: "Some sources print flying as fli and happily as happili. A strict reading of the original Porter rule keeps the y when the stem has no vowel, which would give fly. This page uses an NLTK-style rule for a final y.",
        },
      ],
      formula: T`[C](VC)^{m}[V],\qquad \text{ies}\to\text{i},\quad \text{ing}\to\varnothing\ (\text{if the stem has a vowel}),\qquad \text{lemma}=\text{lexicon}(w,\text{pos})`,
      inWords: "m counts vowel-then-consonant groups in the stem; a rule fires only if its condition holds; a lemma needs the word and its tag.",
      symbols: [
        { sym: "$C$", means: "a consonant group" },
        { sym: "$V$", means: "a vowel group" },
        { sym: "$(VC)^{m}$", means: "a vowel group then a consonant group, repeated m times" },
        { sym: "$m$", means: "the measure: how many vowel-consonant groups the stem has" },
        { sym: "$[\\,]$", means: "square brackets mark an optional part" },
        { sym: "$\\to$", means: "is rewritten as" },
        { sym: "$\\varnothing$", means: "nothing: the ending is removed" },
        { sym: "$\\text{lexicon}(w,\\text{pos})$", means: "dictionary lookup using the word w and its tag" },
        { sym: "$w$", means: "the word being processed" },
      ],
      figure: "Porter trace for one word: each step, the suffix tested, whether the condition on m held, and the new string.",
    },
  ],
  // New site fields (old site ignores them). {{placeholders}} fill from app/src/subjects/u1-2-3.js (strings sit in values.s).
  intuition: {
    text: "Type a word and pick its part of speech. The stemmer cuts endings by rule and ignores the tag, so {{s.demo.word}} always becomes {{s.demo.stem}}. The lemmatizer looks the word up with its tag: as a {{s.demo.posA}} it gives {{s.demo.lemmaA}}, as a {{s.demo.posB}} it gives {{s.demo.lemmaB}}. A stem such as {{s.demo.nonWord}} may not be a word at all.",
    figure: "A word box with six quick-pick buttons and three part-of-speech radios (noun, verb, adjective). Two cards side by side: the stemmer card shows the stem, the rules that fired and whether the stem is in the small word list; the lemmatizer card shows the lemma and how the lookup found it. Both are printed as words, so nothing depends on colour.",
  },
  workItOut: {
    kind: "calc",
    question:
      "The words with their tags are {{s.given}} (n noun, v verb, a adjective). Stem each word with the Porter rules and name the rule that fires (1a, 1b or 1c, or none); a final y after a consonant becomes i. Look up each lemma with its tag. Then count the distinct stems, the distinct lemmas and the stems that are not real words.",
    steps: [
      {
        label: "List the words with their tags",
        calc: "{{s.given}}",
        why: "Tags are n for noun, v for verb and a for adjective. The stemmer will ignore them; the lemmatizer needs them.",
      },
      {
        label: "Stem each word with the ordered rules",
        calc: `{{s.w.0}} → {{s.stem.0}}   ({{s.rule.0}})
{{s.w.1}} → {{s.stem.1}}   ({{s.rule.1}})
{{s.w.2}} → {{s.stem.2}}   ({{s.rule.2}})
{{s.w.3}} → {{s.stem.3}}   ({{s.rule.3}})
{{s.w.4}} → {{s.stem.4}}   ({{s.rule.4}})
{{s.w.5}} → {{s.stem.5}}   ({{s.rule.5}})`,
        why: "Each word runs through the rules in order and stops when none applies. The result is a key, not always a word.",
      },
      {
        label: "Look up each lemma with its tag",
        formula: T`\text{lemma}=\text{lexicon}(w,\text{pos})`,
        inWords: "the lemma comes from looking the word up in the lexicon together with its tag.",
        calc: `{{s.w.0}} as {{s.posName.0}} → {{s.lemma.0}}   ({{s.how.0}})
{{s.w.1}} as {{s.posName.1}} → {{s.lemma.1}}   ({{s.how.1}})
{{s.w.2}} as {{s.posName.2}} → {{s.lemma.2}}   ({{s.how.2}})
{{s.w.3}} as {{s.posName.3}} → {{s.lemma.3}}   ({{s.how.3}})
{{s.w.4}} as {{s.posName.4}} → {{s.lemma.4}}   ({{s.how.4}})
{{s.w.5}} as {{s.posName.5}} → {{s.lemma.5}}   ({{s.how.5}})`,
        why: "The lemmatizer checks irregular forms first, then the word list, then tries to cut an ending; the tag picks which lists it uses.",
      },
      {
        label: "Count the distinct results",
        calc: `stems: {{s.stemList}}  →  {{counts.distinctStems}} distinct of {{counts.words}} words
lemmas: {{s.lemmaList}}  →  {{counts.distinctLemmas}} distinct of {{counts.words}} words
stems not in the word list: {{counts.badStems}} of {{counts.words}}`,
        why: "No two of these words share a stem or a lemma, so both counts equal the word count. Three of the stems are keys that are not words.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Start from {{s.trace.word}}. The stemmer tries its rule steps in order and ignores the tag." },
      { caption: "Step {{s.trace.rule.0}}. {{s.trace.from.0}} becomes {{s.trace.to.0}}: the stem it keeps has m = {{trace.m.0}} and this step needs m above {{trace.need.0}}." },
      { caption: "Step {{s.trace.rule.1}}. {{s.trace.from.1}} becomes {{s.trace.to.1}}: the stem it keeps has m = {{trace.m.1}} and this step needs m above {{trace.need.1}}." },
      { caption: "Step {{s.trace.rule.2}}. {{s.trace.from.2}} becomes {{s.trace.to.2}}: the stem it keeps has m = {{trace.m.2}} and this step needs m above {{trace.need.2}}." },
      { caption: "A lemmatizer looks {{s.trace.word}} up instead and finds {{s.trace.lemma}} ({{s.trace.how}}). The stem was {{s.trace.stem}}." },
    ],
  },
  check: [
    {
      q: "A stemmer turns {{s.w.0}} into {{s.stem.0}}. Why is that acceptable?",
      options: [
        "A stemmer looks each word up in a dictionary, so {{s.stem.0}} must be a real word I have not met.",
        "A stemmer cuts endings by rule, so related words only need one shared key, not a real word.",
        "A stemmer always returns the lemma, so {{s.stem.0}} must be the dictionary form of {{s.w.0}}.",
        "It is not acceptable: a stemmer should return {{s.lemma.0}}, so this output is a bug in the code.",
      ],
      answer: 1,
      why: [
        "Not correct: a stemmer has no dictionary. It applies ordered suffix rules, and here the rule {{s.rule.0}} gives {{s.stem.0}}.",
        "Correct: the rule {{s.rule.0}} gives {{s.stem.0}}. A stem is a key shared by related forms, so it does not need to be a word.",
        "Not correct: returning the lemma is the lemmatizer's job. The lemma of {{s.w.0}} is {{s.lemma.0}}, a different string from the stem.",
        "Not correct: returning {{s.lemma.0}} is what a lemmatizer does. A stemmer that outputs {{s.stem.0}} is working as designed.",
      ],
    },
    {
      q: "What breaks if the lemmatizer is given the wrong part of speech for {{s.demo.word}}?",
      options: [
        "Nothing changes: the lemma depends only on the spelling, so the tag is ignored.",
        "The lemmatizer fails with an error, because it has no stem to cut when the tag is wrong.",
        "The result changes: the verb gives {{s.demo.lemmaA}} but the noun gives {{s.demo.lemmaB}}, so tag the word first.",
        "It returns the same output as the stemmer for either tag, so no information is lost.",
      ],
      answer: 2,
      why: [
        "Not correct: the same spelling has different lemmas by tag, {{s.demo.lemmaA}} for the verb and {{s.demo.lemmaB}} for the noun.",
        "Not correct: a wrong tag does not raise an error. The lemmatizer returns a different answer, or the word unchanged.",
        "Correct: the lemma depends on the tag, so the part of speech has to be known before lemmatizing. A stemmer needs no tag; a lemmatizer does.",
        "Not correct: the stemmer gives {{s.demo.stem}} for every tag, but the noun lemma is {{s.demo.lemmaB}}, so the two outputs differ.",
      ],
    },
    {
      q: "Porter turns {{s.over.word}} into {{s.over.stem}} and leaves {{s.under.word}} as {{s.under.stem}}. What are these two errors called, in that order?",
      options: [
        "Over-stemming, then under-stemming.",
        "Under-stemming, then over-stemming.",
        "Lemmatization errors, both times.",
        "Tokenization errors, both times.",
      ],
      answer: 0,
      why: [
        "Correct: {{s.over.word}} and {{s.over.stem}} are unrelated, so the rules joined words that should stay apart. {{s.under.word}} and {{s.under.related}} are related, but the rules left them apart.",
        "Not correct: this swaps the names. Joining unrelated words is over-stemming, and the join of {{s.over.word}} to {{s.over.stem}} comes first.",
        "Not correct: lemmatization is a dictionary lookup. Both outputs here came from the stemmer's suffix rules.",
        "Not correct: tokenization cuts text into tokens. Both errors happen after that, inside the stemmer's rules.",
      ],
    },
    {
      q: "Which job suits a stemmer better than a lemmatizer?",
      options: [
        "Showing readers the dictionary form of each word in a vocabulary list",
        "Telling the verb {{s.demo.word}} from the noun {{s.demo.word}} in a grammar checker",
        "Turning {{s.w.3}} into {{s.lemma.3}} so that a reader sees the standard word",
        "Matching word forms in a search index quickly, when a shared key is enough",
      ],
      answer: 3,
      why: [
        "Not correct: a reader needs real words, and a stem such as {{s.stem.0}} is not one. A lemmatizer returns {{s.lemma.0}}.",
        "Not correct: the tag decides here, and a stemmer ignores it: {{s.demo.word}} gives {{s.demo.stem}} for both. A lemmatizer separates {{s.demo.lemmaA}} from {{s.demo.lemmaB}}.",
        "Not correct: a stemmer leaves {{s.w.3}} as {{s.stem.3}}. Only a lemmatizer given the adjective tag reaches {{s.lemma.3}}.",
        "Correct: a stemmer is fast, needs no tag and gives related forms one key, such as {{s.stem.1}} for {{s.w.1}}. A search index only needs that key.",
      ],
    },
    {
      q: "The words {{input.words}} are given with their tags. The stemmer ignores the tags. What is the number of distinct stems divided by the number of words?",
      compute: true,
      options: [
        "Every word collapses into one single stem",
        "Distinct lemmas, not stems, divided by the words",
        "Distinct stems divided by the words",
        "Every word keeps its own stem",
      ],
      answer: 2,
      why: [
        "Not correct: {{f.alt.oneStem}} would mean all {{alt.words}} words share one stem. The stems are {{s.alt.stemList}}, which is {{alt.stems}} different strings.",
        "Not correct: {{f.alt.lemmaRatio}} counts distinct lemmas ({{s.alt.lemmaList}}), which is {{alt.lemmas}}. The stemmer cannot join an irregular form with its base the way the lemmatizer does.",
        "Correct: the stems are {{s.alt.stemList}}, which is {{alt.stems}} distinct strings. {{alt.stems}} divided by {{alt.words}} is {{f.alt.ratio}}.",
        "Not correct: {{f.alt.none}} would mean no two words share a stem, but {{s.alt.w.0}} and {{s.alt.w.1}} both cut down to {{s.alt.stem.0}}.",
      ],
    },
  ],
  exam: [
    {
      prompt: "Explain stemming and lemmatization with examples. State how they differ and when to use each. (10 marks)",
      parts: [
        {
          ask: "Explain stemming and lemmatization, and give one example of each.",
          marks: 3,
          answer:
            "Stemming cuts word endings with ordered rules to reach a stem, for example studies becomes {{s.stemOf.studies}}. The stem need not be a word. Lemmatization looks the word up in a lexicon and, using its part of speech, returns the dictionary form, the lemma, for example studies gives {{s.lemmaOf.studiesV}}.",
        },
        {
          ask: "State how the two differ, including the errors a stemmer makes.",
          marks: 2,
          answer:
            "A stemmer uses suffix rules with no dictionary and no tag, so it is fast but can return a non-word. It makes two kinds of error: over-stemming joins unrelated words ({{s.over.word}} becomes {{s.over.stem}}) and under-stemming keeps related words apart ({{s.under.word}} stays {{s.under.stem}}). A lemmatizer returns valid words but needs the part of speech: running gives {{s.lemmaOf.runningV}} as a verb and {{s.lemmaOf.runningN}} as a noun.",
        },
        {
          ask: "Say when you would use each.",
          marks: 2,
          answer:
            "Use stemming for speed where exact words do not matter, such as search indexing. Use lemmatization where meaning and valid words matter, and tag the part of speech first.",
        },
        {
          ask: "Each word below is followed by its part of speech (n noun, v verb, a adjective): {{s.exam.given}}. Apply the stemmer and the lemmatizer. How many distinct stems and how many distinct lemmas are there?",
          marks: 3,
          answer:
            "Stems: {{s.exam.stemList}}, so {{exam.distinctStems}} distinct. Lemmas: {{s.exam.lemmaList}}, so {{exam.distinctLemmas}} distinct. The lemmatizer joins better and best into {{s.exam.lemma.0}}, and goes and going into {{s.exam.lemma.2}}. The stemmer cannot: it gives {{s.exam.stem.2}} and {{s.exam.stem.3}}.",
          check: {
            label: "Distinct stems, then distinct lemmas (2 numbers)",
            expectedKey: "examCounts",
            steps: [
              "Stem each word with the suffix rules and ignore the tags: {{s.exam.stemPairs}}.",
              "Lemmatize each word using its tag: {{s.exam.lemmaPairs}}.",
            ],
          },
        },
      ],
    },
  ],
  trainer: {
    question: "Explain stemming and lemmatization with examples. State how they differ and when to use each. Apply both to the words {{s.exam.given}}.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "Stemming cuts word endings with fixed rules to reach a stem; the Porter stemmer turns studies into {{s.stemOf.studies}}. The stem need not be a word. Lemmatization looks the word up in a lexicon and, using its part of speech, returns the dictionary form, the lemma: studies gives {{s.lemmaOf.studiesV}}.",
        earn: "1 mark for stemming as rule-based ending removal. 1 mark for lemmatization as lexicon lookup giving a valid word.",
      },
      {
        name: "Formula",
        marks: 2,
        tex: T`\text{stem: }\ \text{ies}\to\text{i},\quad \text{ing}\to\varnothing\ (\text{if the stem has a vowel});\qquad \text{lemma}=\text{lexicon}(w,\ \text{pos})`,
        inWords: "a stemmer is an ordered list of suffix rules with conditions; a lemmatizer is a dictionary lookup keyed by the word and its part of speech.",
        answer: "Stem: ies becomes i, and ing is removed if the stem has a vowel. Lemma = lexicon(word, part of speech).",
        earn: "1 mark for a suffix rule with its condition. 1 mark for the lookup key (word, part of speech).",
      },
      {
        name: "Why they differ",
        marks: 3,
        answer:
          "Stemming is fast and needs no linguistic knowledge, but stems can be non-words ({{s.stemOf.studies}}) and the rules make two kinds of error: over-stemming, joining unrelated words ({{s.over.word}} and {{s.over.stem}}), and under-stemming, missing related ones ({{s.under.word}} stays {{s.under.stem}} while running becomes {{s.stemOf.running}}). Lemmatization returns valid words and keeps meaning (better becomes {{s.lemmaOf.betterA}}), but it is slower and needs the part of speech: running is {{s.lemmaOf.runningV}} as a verb and {{s.lemmaOf.runningN}} as a noun.",
        earn: "1 mark for stems that are not words. 1 mark for lemmas that are valid words and need the part of speech. 1 mark for the speed against accuracy trade-off or an over- or under-stemming example.",
      },
      {
        name: "Worked numeric",
        marks: 2,
        answer:
          "Words with tags: {{s.exam.given}}. Stems: {{s.exam.stemList}}, so {{exam.distinctStems}} distinct. Lemmas: {{s.exam.lemmaList}}, so {{exam.distinctLemmas}} distinct. The lemmatizer merges better and best into {{s.exam.lemma.0}} and goes and going into {{s.exam.lemma.2}}; the stemmer cannot.",
        earn: "1 mark for the stems. 1 mark for the lemmas with the right part of speech.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer:
          "Use stemming for speed where exact words do not matter, such as search indexing. Use lemmatization where meaning and valid words matter, and tag the part of speech first.",
        earn: "1 mark for matching each method to a use.",
      },
    ],
    mistakes: [
      "Saying a stem is always a dictionary word. The teaching stemmer gives {{s.stemOf.studies}}, {{s.stemOf.goes}} and {{s.stemOf.was}}.",
      "Forgetting that lemmatization needs the part of speech: running as a noun stays {{s.lemmaOf.runningN}}.",
      "Giving definitions with no example. Two words with their outputs earn the worked marks.",
      "Writing stemmer output from memory as if every version agrees. The teaching stemmer gives flying as {{s.stemOf.flying}}; a stricter reading of the original Porter rules would keep fly.",
    ],
  },
};
