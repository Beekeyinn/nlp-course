// 1.4.1 figure states: small diagrams as chip rows, plus one interactive row (cancel an implicature). Examples are from the beats.
import { h } from "../../../ui/dom.js";
import { toggleButton } from "../../../ui/forms.js";
import { chipEl, rowsFigure } from "./rows.js";

const on = (t, sub = "") => ({ t, sub, cls: "is-on" });
const win = (t, sub = "") => ({ t, sub, cls: "is-win" });

// A claim with its implication; the button withdraws the implication and shows that nothing contradicts.
function implicature() {
  const says = chipEl({ t: "Some students passed", sub: "what it says", cls: "is-on" });
  const implies = h("span");
  const note = h("p", { class: "u1-hint" });
  const paint = (cancelled) => {
    implies.replaceChildren(chipEl(cancelled ? { t: "not all passed", sub: "cancelled", cls: "is-off" } : { t: "not all passed", sub: "what it implies", cls: "is-sub" }));
    note.textContent = cancelled ? "Adding: in fact all of them did. No contradiction, so this was an implicature, not an entailment." : "An entailment could not be cancelled this way.";
  };
  paint(false);
  const btn = toggleButton("Cancel the implication", (v) => paint(v), { pressed: false });
  return h("div", { class: "u1-implic" }, h("div", { class: "u1-chips" }, says, implies), note, btn.el);
}

export function semanticsStates() {
  return [
    {
      rows: [
        { label: "Semantics: what the words mean", chips: [on("The dog barked", "one literal meaning")] },
        { label: "Context", chips: [on("said to a host", "situation")] },
        { label: "Pragmatics: what the speaker means", chips: [on("I'm cold", "literal: a state"), win("close the window", "intended")] },
      ],
      note: "Literal meaning below, speaker intent above.",
    },
    {
      rows: [
        { label: "bank: unrelated senses", chips: [on("a lender", "sense 1"), on("the edge of a river", "sense 2")] },
        { label: "head: related senses (polysemy)", chips: [on("part of a body", "sense 1"), on("leader of a company", "sense 2")] },
      ],
      note: "Senses of bank and head, each with a gloss.",
    },
    {
      rows: [
        { label: "Hypernym and hyponyms", chips: [win("animal", "hypernym"), on("dog", "hyponym"), on("cat", "hyponym")] },
        { label: "Synonyms", chips: [on("big"), on("large")] },
        { label: "Antonyms", chips: [on("hot"), on("cold")] },
      ],
    },
    {
      rows: [
        { label: "Dog bites man", chips: [on("Dog", "agent"), on("bites", "verb"), on("man", "patient")] },
        { label: "Man bites dog", chips: [on("man", "agent"), on("bites", "verb"), on("dog", "patient")] },
        { label: "An idiom breaks the rule", chips: [{ t: "kick the bucket", sub: "fixed sense: to die", cls: "is-miss" }] },
      ],
      note: "Same words, different structure, different roles.",
    },
    {
      rows: [
        { label: "Reading 1: one shared book", chips: [on("a book", "one"), on("every student read it", "all share it")] },
        { label: "Reading 2: a book each", chips: [on("every student", "each"), on("read a book of their own", "different books")] },
      ],
      note: "Two readings of one sentence.",
    },
    {
      rows: [
        { label: "Entailment", chips: [on("Asha bought a red car", "premise"), win("Asha bought a car", "must be true")] },
        { label: "Contradiction", chips: [on("Asha bought a red car", "premise"), { t: "Asha bought no car", sub: "cannot be true", cls: "is-miss" }] },
        { label: "Neutral", chips: [on("Asha bought a red car", "premise"), { t: "Asha likes tea", sub: "unrelated", cls: "is-sub" }] },
      ],
      note: "Test the pair in each direction.",
    },
    { rows: [{ el: implicature }], note: "Cancel the implied line to see what the words alone say." },
    {
      rows: [
        { label: "Speaker A, in Kathmandu, on Monday", chips: [on("I", "A"), on("here", "Kathmandu"), on("now", "Monday")] },
        { label: "Speaker B, in Pokhara, on Friday", chips: [on("I", "B"), on("here", "Pokhara"), on("now", "Friday")] },
        { label: "What an utterance can do", chips: ["assert", "ask", "request", "promise", "declare"].map((t) => on(t)) },
      ],
      note: "I am here now has the same words and different referents.",
    },
  ];
}

export const semanticsFigure = rowsFigure(() => semanticsStates());
