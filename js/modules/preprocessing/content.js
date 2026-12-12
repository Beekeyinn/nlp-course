// Glossary and Python bridges for the preprocessing module. expect() reads js/core with the same inputs as the snippets.
import { DEFAULT_HMM, bpeEncode, bpeTrain, initWords, obsIndex, parseCorpus, ruleTokenize, textUnits, tokenStats, viterbi } from "../../core/preprocessing.js";

export const glossary = {
  nlp: "Natural language processing: getting computers to read, understand and produce human language.",
  pipeline: "A chain of processing steps where each step's output feeds the next, here from raw text to normalised tokens.",
  corpus: "A collection of text used to learn from or to measure.",
  token: "One unit of text a model reads: a word, a punctuation mark or a piece of a word.",
  tokenization: "Cutting text into tokens.",
  "whitespace tokenization": "Splitting text at spaces only, so punctuation stays glued to words.",
  "rule-based tokenization": "Splitting text with hand-written rules, for example keeping words whole and making each punctuation mark its own token.",
  "subword tokenization": "Cutting words into smaller pieces that are common across words, so rare and unseen words still have a spelling in the vocabulary.",
  bpe: "Byte-pair encoding: start from single symbols, repeatedly merge the most frequent neighbouring pair into a new symbol, and keep the merge list.",
  symbol: "One piece of a word during BPE: at first a single character or byte, later a merged chunk.",
  merge: "Replacing every adjacent pair a, b with one new symbol ab.",
  vocabulary: "The set of tokens a tokenizer can output.",
  "merge rule": "One learned pair a + b that BPE replays, in order, when it encodes new text.",
  "end-of-word marker": "A special symbol, written </w>, that records where a word ends so word-final pieces differ from word-inner pieces.",
  "code point": "The number Unicode gives to one character, written like U+0928.",
  grapheme: "One user-perceived letter. It can be several code points, such as a consonant plus a vowel sign.",
  "grapheme cluster": "The Unicode name for a user-perceived letter: a base code point plus the marks that attach to it.",
  unicode: "The standard that gives every character in every script a code point.",
  "utf-8": "A way to store code points as bytes: 1 byte for ASCII, 3 bytes for each Devanagari code point.",
  devanagari: "The script used for Nepali, Hindi and Sanskrit. Consonants carry a built-in vowel; vowel signs and viramas modify them.",
  virama: "The sign, also called halant, that cancels a consonant's built-in vowel so it can join the next consonant into a conjunct.",
  conjunct: "A cluster of consonants joined by viramas and drawn as one shape, such as न्द.",
  "byte-level bpe": "BPE whose starting symbols are the 256 byte values, so any text can be encoded but characters outside the training data cost several tokens.",
  fertility: "Average number of tokens a tokenizer spends per word. Higher means longer sequences for the same text.",
  morphology: "The study of how words are built from smaller meaningful parts.",
  morpheme: "The smallest piece of a word that carries meaning, such as un, happy and ness in unhappiness.",
  stemming: "Cutting word endings by fixed rules to reach a common stem. The stem may not be a real word.",
  stemmer: "A program that does stemming.",
  "porter stemmer": "A classic rule-based English stemmer that strips suffixes in ordered steps.",
  lemmatization: "Finding the dictionary form (lemma) of a word using a lexicon and the word's part of speech.",
  lemmatizer: "A program that does lemmatization.",
  lemma: "The dictionary form of a word, such as go for goes, going and went.",
  lexicon: "A dictionary a program looks words up in.",
  "over-stemming": "A stemmer merging words that are not related, such as organization and organ.",
  "under-stemming": "A stemmer failing to merge related words, such as runner and run.",
  "part of speech": "The grammatical class of a word, such as noun, verb or adjective. Also called a POS tag.",
  "pos tagging": "Giving every word in a sentence its part of speech.",
  tag: "A label such as NN (noun) or VB (verb) from the Penn Treebank tag set.",
  "rule-based tagging": "Tagging with a lexicon and hand-written rules, such as 'ends in -ly means adverb'.",
  hmm: "Hidden Markov model: a model with hidden states that follow a Markov chain and visible outputs each state emits.",
  "hidden state": "A state we cannot see directly. For tagging, the hidden states are the tags.",
  "transition probability": "The chance that one tag follows another, written a_ij.",
  "emission probability": "The chance that a tag produces a given word, written b_j(w).",
  "markov assumption": "The next state depends only on the current state, not on the whole history.",
  "viterbi algorithm": "A dynamic program that finds the single most probable tag sequence by keeping, for each tag at each word, only the best path into it.",
  trellis: "The grid with one column per word and one node per tag that Viterbi fills in.",
  "back-pointer": "For each trellis node, the previous tag that gave the best score. Following them backwards recovers the best path.",
  "dynamic programming": "Solving a big problem by storing and reusing the answers to its smaller overlapping parts.",
  "log probability": "The natural logarithm of a probability. Products become sums, which avoids numbers too small for a computer.",
  underflow: "A number so close to zero that the computer rounds it to exactly 0.",
  "forward algorithm": "Like Viterbi but adds the paths instead of taking the best, giving the total probability of the words.",
  ner: "Named entity recognition: finding names of people, places, organisations and dates in text.",
  wsd: "Word sense disambiguation: deciding which meaning of a word is intended, such as bank of a river or a bank for money.",
  parsing: "Working out the grammatical structure of a sentence.",
  "type-token ratio": "Distinct words divided by total words. Low means a lot of repetition.",
  bigram: "A pair of neighbouring tokens.",
  "rule-based system": "A system driven by hand-written rules instead of learned from data.",
  transformer: "A neural network that reads a whole sentence at once using attention instead of reading word by word.",
  normalisation: "Making different forms of a word comparable, for example by stemming, lemmatizing or lower-casing.",
};

const CLASSIC = "low*5 lower*2 newest*6 widest*3";
const NEPALI = "नेपाल सुन्दर देश हो";
const SENTENCE = "The cats were running faster than the other animals.";

export const bridges = [
  {
    id: "bpe-merges",
    title: "BPE: five merges on the classic corpus",
    numpy: `import json
from collections import Counter

corpus = {"low": 5, "lower": 2, "newest": 6, "widest": 3}
words = {tuple(w) + ("</w>",): n for w, n in corpus.items()}


def merge(symbols, a, b):
    out, i = [], 0
    while i < len(symbols):
        if i + 1 < len(symbols) and symbols[i] == a and symbols[i + 1] == b:
            out.append(a + b)
            i += 2
        else:
            out.append(symbols[i])
            i += 1
    return tuple(out)


base = {s for sym in words for s in sym}
merges, counts = [], []
for _ in range(5):
    pairs = Counter()
    for sym, n in words.items():
        for a, b in zip(sym, sym[1:]):
            pairs[(a, b)] += n
    (a, b), c = max(pairs.items(), key=lambda kv: kv[1])  # first maximum wins on ties
    words = {merge(sym, a, b): n for sym, n in words.items()}
    merges.append([a, b])
    counts.append(c)

lowest = tuple("lowest") + ("</w>",)
for a, b in merges:
    lowest = merge(lowest, a, b)
print(json.dumps({"merges": merges, "counts": counts, "vocabSize": len(base) + len(merges), "lowest": list(lowest)}))
`,
    torch: `import json
from tokenizers import Tokenizer, models, pre_tokenizers, trainers

# Hugging Face tokenizers trains BPE with the same idea (library not run by the tests).
tok = Tokenizer(models.BPE(unk_token="[UNK]", end_of_word_suffix="</w>"))
tok.pre_tokenizer = pre_tokenizers.Whitespace()
trainer = trainers.BpeTrainer(vocab_size=16, special_tokens=["[UNK]"], end_of_word_suffix="</w>")
tok.train_from_iterator(["low"] * 5 + ["lower"] * 2 + ["newest"] * 6 + ["widest"] * 3, trainer)
print(json.dumps(tok.encode("lowest").tokens))
`,
    expect: () => {
      const r = bpeTrain(initWords(parseCorpus(CLASSIC)), 5);
      return { merges: r.merges.map((m) => m.pair), counts: r.merges.map((m) => m.count), vocabSize: r.vocabSize, lowest: bpeEncode("lowest", r.merges) };
    },
  },
  {
    id: "viterbi-pos",
    title: "Viterbi: tags for 'they can fish'",
    numpy: `import json
import numpy as np

vocab = ["they", "can", "fish", "run"]
pi = np.array([0.6, 0.1, 0.3])  # PRP, VB, NN
A = np.array([[0.05, 0.7, 0.25], [0.2, 0.5, 0.3], [0.1, 0.6, 0.3]])  # A[i, j] = P(tag j | tag i)
B = np.array([[1, 0, 0, 0], [0, 0.4, 0.35, 0.25], [0, 0.2, 0.5, 0.3]])  # B[j, o] = P(word o | tag j)
obs = [vocab.index(w) for w in ["they", "can", "fish"]]

T, N = len(obs), len(pi)
delta = np.zeros((T, N))
psi = np.zeros((T, N), dtype=int)
delta[0] = pi * B[:, obs[0]]
for t in range(1, T):
    cand = delta[t - 1][:, None] * A  # cand[i, j] = delta[t-1, i] * A[i, j]
    psi[t] = cand.argmax(axis=0)  # first maximum wins on ties
    delta[t] = cand.max(axis=0) * B[:, obs[t]]
path = [int(delta[-1].argmax())]
for t in range(T - 1, 0, -1):
    path.append(int(psi[t][path[-1]]))
path.reverse()
print(json.dumps({"delta": delta.tolist(), "psi": psi[1:].tolist(), "path": path, "best": float(delta[-1].max())}))
`,
    torch: `import json
import torch

vocab = ["they", "can", "fish", "run"]
pi = torch.tensor([0.6, 0.1, 0.3])
A = torch.tensor([[0.05, 0.7, 0.25], [0.2, 0.5, 0.3], [0.1, 0.6, 0.3]])
B = torch.tensor([[1, 0, 0, 0], [0, 0.4, 0.35, 0.25], [0, 0.2, 0.5, 0.3]])
obs = [vocab.index(w) for w in ["they", "can", "fish"]]

delta = pi * B[:, obs[0]]
psi = []
for o in obs[1:]:
    cand = delta[:, None] * A
    best, arg = cand.max(dim=0)  # torch returns the index of a maximum; ties may differ from NumPy
    psi.append(arg)
    delta = best * B[:, o]
path = [int(delta.argmax())]
for arg in reversed(psi):
    path.append(int(arg[path[-1]]))
path.reverse()
print(json.dumps({"path": path, "best": float(delta.max())}))
`,
    expect: () => {
      const hmm = DEFAULT_HMM;
      const v = viterbi(hmm, obsIndex(hmm, ["they", "can", "fish"]));
      return { delta: v.delta, psi: v.psi.slice(1), path: v.path, best: v.bestProb };
    },
  },
  {
    id: "devanagari-units",
    title: "Nepali sentence: words, code points, bytes",
    numpy: `import json

text = "${NEPALI}"
print(json.dumps({"words": len(text.split()), "codePoints": len(text), "bytes": len(text.encode("utf-8"))}))
`,
    torch: `import json
import regex  # pip install regex: supports \\X, a full grapheme cluster

text = "${NEPALI}"
print(json.dumps({"graphemeClusters": len(regex.findall(r"\\X", text))}))
`,
    expect: () => {
      const u = textUnits(NEPALI);
      return { words: u.words, codePoints: u.codePoints, bytes: u.bytes };
    },
  },
  {
    id: "token-stats",
    title: "Tokens, types, bigrams and type-token ratio",
    numpy: `import json
import re

text = "${SENTENCE}"
words = re.findall(r"[A-Za-z]+(?:['-][A-Za-z]+)*", text)
n = len(words)
types = len({w.lower() for w in words})
print(json.dumps({"tokens": n, "types": types, "bigrams": n - 1, "trigrams": n - 2, "ttr": types / n}))
`,
    torch: `import json
import torch

# Counting words needs no tensors; this shows the same counts with a vocabulary index (not run by the tests).
words = "${SENTENCE}".lower().replace(".", "").split()
vocab = {w: i for i, w in enumerate(dict.fromkeys(words))}
ids = torch.tensor([vocab[w] for w in words])
print(json.dumps({"tokens": len(ids), "types": len(vocab)}))
`,
    expect: () => tokenStats(ruleTokenize(SENTENCE), { dropPunct: true }),
  },
];
