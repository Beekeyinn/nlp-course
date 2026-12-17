// 1.4.3 Rule-based systems and their limits. Plain data, no DOM.
const T = String.raw;

export const subject = {
  id: "u1-4-3",
  title: "Rule-based systems and their limits",
  theory: [
    {
      label: "Hand-written rules",
      points: [
        "A rule-based system processes language with manually defined rules.",
        "Example: if a word ends in s, classify it as plural.",
        "Example: if a sentence contains hello or hi, classify it as a greeting.",
        "A rule is an IF condition on the text and a THEN action, and the system applies the rules in order.",
      ],
      pitfalls: [
        {
          lead: "A simple rule hides a second rule.",
          text: "The rule remove ing turns playing into play. Applied literally, running gives runn, not run. A second rule for a doubled consonant is needed, and more rules follow.",
        },
        {
          lead: "Order of rules matters.",
          text: "If two rules fire on the same word, the one applied first wins. Say how conflicts are resolved.",
        },
      ],
      figure: "Two rule cards (IF ... THEN ...) with example sentences passing through and matching or failing.",
    },
    {
      label: "Regular expressions",
      points: [
        "A regular expression describes a text pattern.",
        "The pattern four digits, a hyphen, two digits, a hyphen, two digits matches a date such as 2026-11-21 in Exam on 2026-11-21 at 17:30.",
        "Regexes suit fixed formats: dates, phone numbers, ids.",
        "They cannot judge meaning.",
      ],
      figure: "A sentence with the matched date highlighted and the pattern shown above it in segments, each segment lighting up as it matches.",
    },
    {
      label: "Gazetteers",
      points: [
        "A gazetteer is a list of known names.",
        "A system that looks each word up in a list of places labels Kathmandu a location without learning anything.",
        "It is fast and exact for known names.",
        "It misses new names and cannot tell Jordan the person from Jordan the country.",
      ],
      figure: "A word list on the left; a sentence on the right where Kathmandu is tagged LOC and a new town name stays untagged.",
    },
    {
      label: "Hand-written grammars and ELIZA",
      points: [
        "Grammars written by linguists list the legal sentence patterns, as in the CFG rules of parsing.",
        "ELIZA (1966) used pattern rules in the style: if the user says I am X, reply How long have you been X?",
        "It held a conversation by matching patterns, without understanding the language.",
      ],
      figure: "A short ELIZA-style exchange with the matched pattern and the fill-in template shown beside each reply.",
    },
    {
      label: "Strengths",
      points: [
        "Rules are easy to interpret: you can read a rule and see why the system acted.",
        "They suit narrow, well-defined domains, need no training data and can be patched directly.",
        "A form-checker or a date extractor is often best done with rules.",
      ],
      figure: "Three short check marks: readable, no data needed, fast to patch; each links to the example rule it describes.",
    },
    {
      label: "Brittleness and coverage",
      points: [
        "Rules break on cases their author did not foresee.",
        "The rule if good then positive fails on The movie is not good.",
        "Every exception needs another rule, rules begin to conflict, and each new language needs its own set.",
        "Coverage grows slowly and the effort is large.",
      ],
      pitfalls: [
        {
          lead: "A rule trades precision against recall.",
          text: "A narrow rule is usually right when it fires but silent on inputs its author never listed: high precision, low recall. A broad rule such as if good then positive fires on more inputs, negated ones included, so its precision falls. Either way coverage is the main limit.",
        },
      ],
      formula: T`P=\dfrac{\text{TP}}{\text{TP}+\text{FP}}\qquad R=\dfrac{\text{TP}}{\text{TP}+\text{FN}}\qquad C=\dfrac{\text{TP}+\text{FP}}{n}`,
      inWords: "precision is the share of positive calls that are right, recall the share of real positives found, coverage the share of sentences answered.",
      symbols: [
        { sym: "$P$", means: "precision: share of the rule's positive calls that are right" },
        { sym: "$R$", means: "recall: share of the real positives that the rule finds" },
        { sym: "$C$", means: "coverage: share of the test sentences the rule answers at all" },
        { sym: "$\\text{TP}$", means: "right positive calls" },
        { sym: "$\\text{FP}$", means: "wrong positive calls, made on a negative sentence" },
        { sym: "$\\text{FN}$", means: "missed positives: positive sentences the rule left silent" },
        { sym: "$n$", means: "number of test sentences" },
      ],
      figure: "Sentence stream where each unseen case turns red, with a counter of rules needed rising per case.",
    },
    {
      label: "Ambiguity and informal text",
      points: [
        "Rules struggle with ambiguity and context: a rule that tags -ly words as adverbs labels friendly wrongly.",
        "They also fail on new slang, spelling variants and mixed-language text, which no author listed.",
        "Rule-based systems are not adaptive to new or informal language.",
      ],
      pitfalls: [
        {
          lead: "-ly does not guarantee an adverb.",
          text: "friendly and family end in ly. The rule gives adverbs often, not always.",
        },
      ],
      figure: "Three failing examples: friendly tagged as adverb, a slang word unknown, a mixed English-Nepali sentence unmatched.",
    },
    {
      label: "Why statistics took over",
      points: [
        "Statistical and neural models learn patterns from large corpora instead of having them written by hand.",
        "They adapt to new data, handle ambiguity through probabilities and scale across tasks and languages.",
        "Rules survive where precision and transparency matter, often combined with a learned model.",
      ],
      pitfalls: [
        {
          lead: "Rule-based is not obsolete.",
          text: "Do not claim statistics replaced rules everywhere. Say statistics took over open-ended tasks and rules remain for narrow, regular ones.",
        },
      ],
      figure: "Two curves over the number of cases: rule effort rising linearly, learned model error falling with data.",
    },
  ],
  // New site fields (the old site ignores them). Numbers and sentences are {{placeholders}} filled from app/src/subjects/u1-4-3.js.
  intuition: {
    text: T`A rule is an IF and a THEN written by hand. Type a sentence and watch each rule fire or stay silent. The rule if good then positive fires on "{{s.fine}}" and is right. It fires on "{{s.negated}}" too and is wrong, because it cannot see the not. Each exception like this needs one more rule.`,
    figure: "Text box with a sample picker, then four numbered rule rows (plural, greeting, date, sentiment). Each row shows the IF and THEN, the word Fires or Silent, and what matched. When the text is a stored test sentence, a line gives its correct label and whether the sentiment rule was right.",
  },
  workItOut: {
    kind: "calc",
    question: T`A rule labels a sentence positive if it contains good, and stays silent otherwise. Step 1 lists {{n}} test sentences with their correct labels. Run the rule on each sentence, count the right positive calls, the wrong positive calls and the missed positives, then find precision, recall and coverage to four decimals. Silence is not a positive call.`,
    steps: [
      {
        label: "Write the rule and the correct labels",
        calc: T`rule: IF the text contains good THEN label it positive
{{s.sentences.0}}: {{s.gold.0}}
{{s.sentences.1}}: {{s.gold.1}}
{{s.sentences.2}}: {{s.gold.2}}
{{s.sentences.3}}: {{s.gold.3}}
{{s.sentences.4}}: {{s.gold.4}}`,
        why: "The correct label is what a person would write; the rule is scored against it.",
      },
      {
        label: "Run the rule on each sentence",
        calc: T`{{s.sentences.0}}: {{s.said.0}}
{{s.sentences.1}}: {{s.said.1}}
{{s.sentences.2}}: {{s.said.2}}
{{s.sentences.3}}: {{s.said.3}}
{{s.sentences.4}}: {{s.said.4}}`,
        why: "The rule looks for the word good and nothing else, so it cannot see the not.",
      },
      {
        label: "Sort the positive calls",
        calc: T`right positive calls: {{tp}}
wrong positive calls: {{fp}}
missed positives: {{fn}}`,
        why: "A wrong positive call lands on a negative sentence; a missed positive is a positive sentence the rule left silent.",
      },
      {
        label: "Precision",
        formula: T`P=\dfrac{\text{TP}}{\text{TP}+\text{FP}}`,
        inWords: "the right positive calls divided by all the positive calls the rule made.",
        calc: T`$P$ = {{tp}} / ({{tp}} + {{fp}}) = {{f.precision}}`,
        why: "Each wrong positive call lowers it: the rule also fires on the negated sentences, so {{fp}} of its {{fired}} calls are wrong.",
      },
      {
        label: "Recall",
        formula: T`R=\dfrac{\text{TP}}{\text{TP}+\text{FN}}`,
        inWords: "the right positive calls divided by all the sentences that really are positive.",
        calc: T`$R$ = {{tp}} / ({{tp}} + {{fn}}) = {{f.recall}}`,
        why: "The rule misses no positive here, so recall is {{f.recall}} even though {{fp}} of its calls are wrong; recall ignores wrong calls.",
      },
      {
        label: "Coverage",
        formula: T`C=\dfrac{\text{TP}+\text{FP}}{n}`,
        inWords: "the sentences the rule answers, right or wrong, divided by all the test sentences.",
        calc: T`$C$ = ({{tp}} + {{fp}}) / {{n}} = {{f.coverage}}`,
        why: "Coverage does not check the answers: a rule can answer most sentences and still be wrong on many of them.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "The rule is: if the text contains good, label it positive. It will be checked on {{n}} test sentences against their correct labels." },
      { caption: "\"{{s.sentences.0}}\": the rule says {{s.said.0}}, the correct label is {{s.gold.0}}, so the rule is {{s.verdict.0}}. Wrong so far: {{running.1}}." },
      { caption: "\"{{s.sentences.1}}\": the rule says {{s.said.1}}, the correct label is {{s.gold.1}}, so the rule is {{s.verdict.1}}. Wrong so far: {{running.2}}." },
      { caption: "\"{{s.sentences.2}}\": the rule says {{s.said.2}}, the correct label is {{s.gold.2}}, so the rule is {{s.verdict.2}}. Wrong so far: {{running.3}}." },
      { caption: "\"{{s.sentences.3}}\": the rule says {{s.said.3}}, the correct label is {{s.gold.3}}, so the rule is {{s.verdict.3}}. Wrong so far: {{running.4}}." },
      { caption: "\"{{s.sentences.4}}\": the rule says {{s.said.4}}, the correct label is {{s.gold.4}}, so the rule is {{s.verdict.4}}. Wrong so far: {{running.5}}." },
      { caption: "Score the rule: {{tp}} right positive calls, {{fp}} wrong, {{fn}} missed. Precision is {{f.precision}}, recall {{f.recall}}, coverage {{f.coverage}}." },
    ],
  },
  check: [
    {
      q: "A rule says: if a review contains good, label it positive. Why does it fail on \"{{s.negated}}\"?",
      options: [
        "A rule is not allowed to test for a single word such as good.",
        "The rule cannot see the negation, so each exception needs a new rule.",
        "A rule-based system must be trained on labelled data before it runs.",
        "Good is a stop word, so the rule never sees it in the sentence.",
      ],
      answer: 1,
      why: [
        "Not correct: a rule can test any word. Testing good is what makes it fire, wrongly, on the negated sentence too.",
        "Correct: good is in the sentence, so the rule says positive and never sees the not. Patching that case takes another rule, and so on.",
        "Not correct: hand-written rules need no training data. They only run the IF and THEN their author wrote down.",
        "Not correct: good is not a stop word, and the rule does see it. That is exactly why it fires on the negated sentence.",
      ],
    },
    {
      q: "The rule if good then positive calls {{fired}} of the {{n}} test sentences positive, and {{fp}} of those are really negative. Which score do those {{fp}} wrong calls lower?",
      options: [
        "Recall: the share of real positives that the rule finds.",
        "Coverage: the share of sentences the rule answers at all.",
        "Precision: the share of its positive calls that are right.",
        "Nothing: the rule still finds every one of the real positives.",
      ],
      answer: 2,
      why: [
        "Not correct: recall asks how many real positives were found. The rule found {{tp}} of the {{realPos}}, so recall stays {{f.recall}}.",
        "Not correct: coverage counts sentences the rule answers, right or wrong. It answered {{fired}} of {{n}}, which is {{f.coverage}}, whatever the labels are.",
        "Correct: precision is {{tp}} right calls out of {{fired}} calls, which is {{f.precision}}. The {{fp}} wrong calls pull it down.",
        "Not correct: finding every real positive only keeps recall at {{f.recall}}. The {{fp}} wrong positive calls still lower precision.",
      ],
    },
    {
      q: "Why did statistical models take over open-ended tasks such as judging the sentiment of free text?",
      options: [
        "They need no data at all, so they cost less to start than rules.",
        "They stay fully readable, so each output traces to one written rule.",
        "They never mislabel negated, slang or mixed-language sentences.",
        "They learn patterns from many examples, so they reach unlisted cases.",
      ],
      answer: 3,
      why: [
        "Not correct: statistical models need large amounts of data. Rules are the approach that needs none.",
        "Not correct: readability is a strength of rules. Learned models are usually harder to read, so this cannot explain why they took over.",
        "Not correct: learned models still make mistakes on negation, slang and mixed language. They make fewer of them, but not none.",
        "Correct: a model trained on many examples can handle sentences no author wrote a rule for, and that is where coverage limits rules.",
      ],
    },
    {
      q: "A gazetteer lists Kathmandu, Pokhara and Jordan as locations, and a system looks every word up in it. What happens on the sentence Jordan scored a goal?",
      options: [
        "It labels Jordan a location, because the lookup ignores the context.",
        "It labels Jordan a person, because the sentence has a verb after it.",
        "It leaves Jordan untagged, because the word starts the sentence.",
        "It asks for training data, because names need a learned model.",
      ],
      answer: 0,
      why: [
        "Correct: Jordan is in the list, so the lookup tags it a location. Here it is a person, and a list cannot tell the two uses apart.",
        "Not correct: a lookup does not read the verb, it only checks the word against the list. Using the verb would need extra rules.",
        "Not correct: where the word sits in the sentence does not matter to a lookup. Jordan is in the list, so it gets a tag.",
        "Not correct: a gazetteer is a hand-made list and needs no training data. Its weakness is context and names that are not listed.",
      ],
    },
    {
      q: "A rule says a word that ends in s is plural. The plural words are {{input.plural}} and the singular words are {{input.singular}}. What is the precision of the rule when it looks for plural words?",
      compute: true,
      options: [
        "The share of the rule's plural calls that are wrong",
        "The share of all words the rule handled correctly",
        "The share of the rule's plural calls that are right",
        "The share of real plural words the rule found",
      ],
      answer: 2,
      why: [
        "Not correct: this is {{alt.fp}} wrong calls out of {{alt.fired}}, the error share, which is the opposite of precision.",
        "Not correct: this is {{alt.right}} words out of {{alt.n}} handled correctly, which is accuracy. Precision looks only at the words the rule called plural.",
        "Correct: the rule called {{alt.fired}} words plural and {{alt.tp}} of them are plural, so precision is {{alt.tp}} / {{alt.fired}} = {{f.alt.precision}}.",
        "Not correct: this is recall, {{alt.tp}} of the {{alt.realPos}} real plural words. Precision divides by the words the rule called plural.",
      ],
    },
  ],
  trainer: {
    question:
      "Explain rule-based NLP systems. Give two examples, state their strengths and limitations, and say why statistical methods took over open-ended tasks.",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer:
          "A rule-based system processes language with manually defined rules. Each rule is an IF condition on the text and a THEN action, and the system applies the rules in order.",
        earn: "1 mark for hand-written rules. 1 mark for the IF condition and THEN action applied in order.",
      },
      {
        name: "Examples",
        marks: 2,
        answer:
          "If a word ends in s, classify it as plural. If a sentence contains hello or hi, classify it as a greeting. A regular expression for a date such as {{s.dateMatch}} is a rule over characters, and ELIZA replied to I am X with How long have you been X? by pattern matching.",
        earn: "1 mark for each example, stated with its IF and THEN.",
      },
      {
        name: "Strengths",
        marks: 2,
        answer:
          "Rules are easy to interpret, need no training data, can be patched directly and suit narrow, well-defined domains such as dates, ids and form checks.",
        earn: "1 mark for readability or needing no training data. 1 mark for a narrow-domain use.",
      },
      {
        name: "Limitations",
        marks: 3,
        tex: T`\text{precision}=\dfrac{\text{TP}}{\text{TP}+\text{FP}},\qquad \text{recall}=\dfrac{\text{TP}}{\text{TP}+\text{FN}}`,
        inWords: "precision asks how many of the rule's positive calls are right; recall asks how many of the real positives it finds.",
        answer:
          "Rules break on cases their author did not foresee. The rule if good then positive finds {{tp}} of the {{realPos}} real positives (recall {{f.recall}}) but also labels {{fp}} negative sentences positive, so its precision is only {{f.precision}}. Each exception needs another rule, rules begin to conflict and each language needs its own set. They also struggle with ambiguity (friendly ends in ly but is not an adverb), slang and mixed-language text.",
        earn: "1 mark for failure on an unseen case, with an example. 1 mark for the cost: more rules, conflicts, a set per language. 1 mark for ambiguity, slang or mixed language.",
      },
      {
        name: "Conclusion",
        marks: 1,
        answer:
          "Statistical and neural models learn patterns from large corpora, adapt to new data and handle ambiguity through probabilities, so they took over open-ended tasks. Rules remain for narrow, regular tasks, often combined with a learned model.",
        earn: "1 mark for learning from data replacing hand-written coverage, with rules kept for narrow tasks.",
      },
    ],
    mistakes: [
      "Calling rule-based systems obsolete: say statistics took over open-ended tasks and rules remain for narrow, regular ones.",
      "Giving strengths but no limitations, or the reverse: the question asks for both.",
      "Naming a limitation without a case: say that if good then positive fires on a negated sentence.",
      "Saying rules are simply inaccurate: a narrow rule is often right when it fires, and the weakness is coverage and context.",
      "Leaving out the order of rules: when two rules fire on the same word, say which one wins.",
    ],
  },
};
