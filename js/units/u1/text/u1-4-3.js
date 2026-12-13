// 1.4.3 Rule-based systems and their limits.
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
          text: "The rule remove ing turns playing into play and running into run. Applied literally, running gives runn. A second rule for a doubled consonant is needed, and more rules follow.",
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
          lead: "Rules are precise but not complete.",
          text: "They are often right when they fire and silent on many inputs. That is high precision with low recall, which is why coverage is the main limit.",
        },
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
};
