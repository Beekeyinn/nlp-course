// Toy data only: hand-made vectors and corpora. Every result shown is computed from these in js/core.

// Slide table, Gender-Age plane (2.1_word_embedding.pptx slides 19-20). Gender: 1 male .. 9 female. Age: 1 young .. 9 old.
export const SLIDE_WORDS = {
  grandfather: [1, 9],
  man: [1, 7],
  adult: [5, 7],
  woman: [9, 7],
  boy: [1, 2],
  child: [5, 2],
  girl: [9, 2],
  infant: [5, 1],
};

// Slide table with a third feature, Royalty (slides 6-10). man and woman carry Royalty 1.
export const ROYAL = {
  man: [1, 7, 1],
  woman: [9, 7, 1],
  boy: [1, 2, 1],
  girl: [9, 2, 1],
  king: [1, 8, 8],
  queen: [9, 7, 8],
  prince: [1, 2, 8],
  princess: [9, 2, 8],
};
export const ROYAL_FEATURES = ["Gender", "Age", "Royalty"];

// 2_exercises.pdf Ex 8-9 dense vectors.
export const PETS = {
  cat: [0.4, 0.2, 0.8],
  dog: [0.5, 0.1, 0.7],
  car: [-0.7, 0.8, -0.2],
  lion: [0.45, 0.25, 0.82],
};

// One skip-gram update at exam scale: d = 2, one negative.
export const SGNS_HAND = { e: [1, 0.5], up: [0.5, 1], un: [-1, 0.5], lr: 0.5 };

export const SGNS_TEXT = [
  "the cat drinks milk",
  "the dog drinks water",
  "the cat chases the mouse",
  "the dog chases the cat",
  "the man drinks tea",
  "the woman drinks coffee",
  "the man likes the dog",
  "the woman likes the cat",
].join("\n");

// Word Embeddings in NLP.pdf pp.13-14 (PB-embeddings-11).
export const GLOVE_TEXT = ["It is a nice evening", "Good Evening", "Is it a nice evening"].join("\n");

// Words for the FastText lab. Latin examples from the slides; Nepali (Devanagari) examples are plain code point strings.
export const SUBWORD_WORDS = ["playing", "played", "player", "plays", "running", "नेपाली", "नेपालमा", "नेपाल"];

// Six invented features for the limits lab. Toy values: they show the mechanism, not real meaning.
export const FEATURES = ["force", "container", "death", "secret", "cold", "worry"];
export const LEXICON = {
  kick: [1, 0, 0, 0, 0, 0],
  hit: [0.9, 0, 0.1, 0, 0, 0],
  bucket: [0, 1, 0, 0, 0, 0],
  pail: [0, 0.95, 0, 0, 0.05, 0],
  die: [0, 0, 1, 0, 0, 0],
  spill: [0.6, 0.4, 0, 0, 0, 0],
  beans: [0, 0.5, 0, 0, 0, 0],
  leak: [0.5, 0.5, 0, 0.3, 0, 0],
  reveal: [0, 0, 0, 1, 0, 0],
  tell: [0.1, 0, 0, 0.9, 0, 0],
  cold: [0, 0, 0, 0, 1, 0],
  feet: [0.5, 0, 0, 0, 0.1, 0.1],
  freezing: [0, 0, 0, 0, 1, 0.1],
  nervous: [0, 0, 0, 0, 0, 1],
  anxious: [0, 0, 0, 0, 0.1, 0.9],
};
// [phrase, parts, the meaning a speaker intends]. Source: Compositionality_Distributional_Semantics.pptx slides 2-4.
export const IDIOMS = [
  ["kick the bucket", ["kick", "bucket"], "die"],
  ["spill the beans", ["spill", "beans"], "reveal"],
  ["get cold feet", ["cold", "feet"], "nervous"],
];

// Two senses of one word, 4 features [money, water, building, nature].
export const SENSE_FEATURES = ["money", "water", "building", "nature"];
export const SENSES = {
  finance: [0.9, 0, 0.4, 0],
  river: [0, 0.9, 0, 0.4],
};
export const SENSE_NEIGHBOURS = {
  money: [1, 0, 0.1, 0],
  loan: [0.9, 0, 0.2, 0],
  river: [0, 1, 0, 0.6],
  shore: [0, 0.8, 0, 0.7],
  tree: [0, 0.1, 0, 1],
};
