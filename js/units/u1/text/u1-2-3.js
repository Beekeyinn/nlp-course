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
      figure: "Porter trace for one word: each step, the suffix tested, whether the condition on m held, and the new string.",
    },
  ],
};
