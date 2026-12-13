// Meaning colours of Unit 1 figures: which data-hue a value takes, and the colour keys. Tokens: css/tokens.css; rules: css/pages/u1.css.
// Colour is never the only carrier: every hue is printed beside its word (tag, type, relation) or listed in a key.

const TAG_CLASS = [
  [/^NN/, "noun"],
  [/^VB/, "verb"],
  [/^JJ/, "adj"],
  [/^RB/, "adv"],
  [/^(DT|PDT)$/, "det"],
  [/^(IN|TO)$/, "prep"],
  [/^(PRP|PRP\$|CC|MD|CD)$/, "other"],
];

/** Penn Treebank tag -> hue (noun verb adj adv det prep other); a list or an unknown tag gets none. */
export const tagHue = (tag) => TAG_CLASS.find(([re]) => re.test(tag ?? ""))?.[1];

/** Entity type -> hue; a type outside PER ORG LOC DATE is "misc". */
export const entHue = (type) => (["PER", "ORG", "LOC", "DATE"].includes(type) ? type.toLowerCase() : "misc");

const REL = { nsubj: "core", obj: "core", obl: "core", det: "mod", amod: "mod", nmod: "mod", case: "fn" };

/** Universal Dependencies label -> hue (core mod fn). */
export const relHue = (rel) => REL[rel] ?? "fn";

export const POS_LEGEND = [
  { t: "noun", hue: "noun" },
  { t: "verb", hue: "verb" },
  { t: "determiner", hue: "det" },
  { t: "adjective", hue: "adj" },
  { t: "adverb", hue: "adv" },
  { t: "preposition", hue: "prep" },
  { t: "pronoun, conjunction, modal, number", hue: "other" },
];

export const ENT_LEGEND = [
  { t: "PER person", hue: "per" },
  { t: "ORG organization", hue: "org" },
  { t: "LOC place", hue: "loc" },
  { t: "DATE", hue: "date" },
  { t: "B begins (outlined), I continues, O outside (grey)", hue: "base" },
];

export const REL_LEGEND = [
  { t: "subject, object", hue: "core" },
  { t: "modifier", hue: "mod" },
  { t: "function word link", hue: "fn" },
];

export const NODE_LEGEND = [
  { t: "phrase", hue: "phrase" },
  { t: "word tag", hue: "postag" },
];

export const ERA_LEGEND = [
  { t: "Era 1 rules", hue: "era1" },
  { t: "Era 2 statistics", hue: "era2" },
  { t: "Era 3 neural", hue: "era3" },
  { t: "Era 4 foundation models", hue: "era4" },
];
