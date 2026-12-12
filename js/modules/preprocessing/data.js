// Input data only (no computed results): training text for the toy tokenizers and values the slides print.

// Toy training sentences for the byte-level tokenizer demo. Same meaning in both languages, six sentences each.
export const EN_TRAIN = [
  "Nepal is a beautiful country",
  "Nepal is my country",
  "Kathmandu is the capital of Nepal",
  "I learn the Nepali language",
  "the mountain is beautiful",
  "the country is beautiful",
];

export const NE_TRAIN = [
  "नेपाल सुन्दर देश हो",
  "नेपाल मेरो देश हो",
  "काठमाडौं नेपालको राजधानी हो",
  "म नेपाली भाषा सिक्छु",
  "हिमाल सुन्दर छ",
  "देश सुन्दर छ",
];

export const TRAIN_TEXT = { en: EN_TRAIN.join(" "), both: [...EN_TRAIN, ...NE_TRAIN].join(" ") };

export const DEFAULT_NE = "नेपाल सुन्दर देश हो";
export const DEFAULT_EN = "Nepal is a beautiful country";

// Porter output printed in Embeddings_Fundamentals of NLP.pdf p.11 and 1-Complete_NLP_Intro_Classic.pdf p.7, 20. Quoted as printed, not re-run.
export const SLIDE_STEMS = {
  running: "run", flying: "fli", happily: "happili", organization: "organ", generalization: "gener", relational: "relat", troubling: "troubl", singing: "sing",
  studies: "studi", studied: "studi", runner: "runner", happiness: "happi",
};

// WordNet lemmatizer output printed in Embeddings_Fundamentals of NLP.pdf p.13 (no POS given, so noun) and 1-Complete_NLP_Intro_Classic.pdf p.8.
export const SLIDE_LEMMAS_N = {
  running: "running", flied: "flied", goes: "go", organization: "organization", generalizations: "generalization", relational: "relational", troubling: "troubling", singing: "singing",
};

export const DEFAULT_WORDS = "running flying happily organization generalization relational troubling singing studies better were goes";
export const DEFAULT_SENTENCE = "The cats were running faster than the other animals.";
export const TOKEN_TEXT = "newest lowest widest, don't stop.";
