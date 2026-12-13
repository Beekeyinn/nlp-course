// 1.2.2 BPE. Wording copied from js/modules/preprocessing/text.js, split into beats only.
const T = String.raw;

export const subject = {
  id: "u1-2-2",
  title: "Byte-pair encoding",
  theory: [
    {
      label: "Merge the most frequent pair",
      points: [
        "BPE starts from single symbols.",
        "It repeatedly merges the most frequent neighbouring pair.",
        "Common words become one token; rare words stay in pieces.",
      ],
      formula: T`(a^{*},b^{*})=\arg\max_{(a,b)}\ \sum_{w}n_w\cdot\#(a,b\text{ in }w),\qquad |V|=|V_0|+\#\text{merges}`,
      inWords: "count each neighbouring pair weighted by its word's frequency, merge the winner into one new symbol; the vocabulary grows by one symbol per merge.",
      pitfalls: [
        {
          lead: "Ties in BPE.",
          text: "On the classic corpus 3 pairs tie at 9 (e+s, s+t, t+</w>). The tie rule decides which merges first: this page takes the pair seen first. Say your rule in an exam.",
        },
      ],
      figure: "BPE merge stepper: pair counts as bars, the winner highlighted, then the words redrawn with the merged symbol.",
    },
    {
      label: "Replay the merges",
      points: [
        "A new word is first split into single symbols.",
        "The learned merges are then applied in order, from the top of the list.",
      ],
      pitfalls: [
        {
          lead: "Unseen characters stay whole.",
          text: "With no merges, xyz is 4 separate symbols. A byte-level tokenizer never fails, but a character it has not seen costs several tokens.",
        },
      ],
      figure: "A new word split into symbols, with the learned merges applied one by one from the top of the list.",
    },
  ],
};
