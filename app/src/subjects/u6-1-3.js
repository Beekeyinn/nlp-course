// 6.1.3 binding (takes the loaded text subject): raw numbers at top level, 4-dp strings under values.f, display words under values.s. Every number comes from js/core.
import { labUsable, majorityVote, tutorPrice } from "../../../js/core/genai.js";
import { majorityVoteProb } from "../../../js/core/prompting.js";
import { fmtTree } from "./fmt-tree.js";

// Compute-question input: not the worked example. One chain right with chance 0.7, three chains vote.
const ALT = { p: 0.7, n: 3 };

const pct = (x) => Math.round(x * 100);
const list = (v) => v.join(", ");

// C(n, k) by the multiplicative rule; whole numbers while n is small.
const ways = (n, k) => Array.from({ length: k }, (_, i) => (n - i) / (i + 1)).reduce((a, x) => a * x, 1);

// Each way a majority can happen: exactly k of n chains right, k from the smallest majority up to n. The sum must match majorityVoteProb.
function majorityTerms(p, n) {
  const need = Math.floor(n / 2) + 1;
  const terms = [];
  for (let k = need; k <= n; k++) terms.push({ k, ways: Math.round(ways(n, k)), prob: ways(n, k) * p ** k * (1 - p) ** (n - k) });
  const sum = terms.reduce((t, x) => t + x.prob, 0);
  const whole = majorityVoteProb(p, n);
  if (Math.abs(sum - whole) > 1e-9) throw new Error(`6.1.3: majority terms ${sum} differ from majorityVoteProb ${whole}`);
  return { need, terms, sum: whole };
}

export function bind(subject) {
  const D = subject.data;
  const lab = { ...D.labProblem, ...labUsable(D.labProblem) };
  const hour = tutorPrice(D.tutor);
  const tutor = { ...D.tutor, discountPct: pct(D.tutor.discount), ...hour };
  const votes = D.samples;
  const n = votes.length;
  const vote = majorityVote(votes);
  const p = D.vote.p;
  const maj = majorityTerms(p, n);
  const pMajority = maj.sum;

  // Extra exam problem: a different batch problem and seven sampled chains, plus a three-chain vote.
  const E = D.examples;
  const exLab = { ...E.lab, ...labUsable(E.lab) };
  const exVote = majorityVote(E.votes);
  const exMaj = majorityTerms(E.p, E.n);
  const ex = { lab: exLab, votes: E.votes, n: E.votes.length, vote: exVote, p: E.p, chains: E.n, majority: exMaj.sum, majTerms: exMaj.terms.map((x) => x.prob), need: exMaj.need };

  // Compute question: each wrong option is a real slip.
  const altMaj = majorityTerms(ALT.p, ALT.n);
  const alt = {
    p: ALT.p,
    n: ALT.n,
    need: altMaj.need,
    single: ALT.p,
    twoRight: altMaj.terms[0].prob,
    allRight: altMaj.terms[1].prob,
    atLeastOne: 1 - (1 - ALT.p) ** ALT.n,
    majority: altMaj.sum,
  };

  const raw = {
    lab,
    tutor,
    n,
    vote,
    sharePct: pct(vote.share),
    p,
    pMajority,
    need: maj.need,
    terms: maj.terms,
    tallyAnswers: vote.tally.map((t) => String(t.answer)),
    tallyShares: vote.tally.map((t) => t.votes / n),
    ex,
    alt,
    // Intuition start values (the sliders begin on the worked example).
    pStart: p,
    nStart: n,
    // Exam checker keys: flat answers in the order each part asks.
    labUsable: lab.usable,
    tutorPay: tutor.pay,
    voteWinnerShare: [vote.winner, vote.share],
    exLabAnswer: [exLab.total, exLab.usable],
    exVoteWinnerShare: [exVote.winner, exVote.share],
    exMajority: exMaj.sum,
  };

  const s = {
    votes: list(votes),
    minor: vote.tally.slice(1).map((x) => x.answer).join(" and "),
    tally: vote.tally.map((t) => `${t.answer} × ${t.votes}`).join(", "),
    exVotes: list(E.votes),
    exTally: exVote.tally.map((t) => `${t.answer} × ${t.votes}`).join(", "),
  };

  return {
    values: { ...raw, f: fmtTree(raw, { plainIntegers: false }), s },
    compute: {
      input: { p: ALT.p, n: ALT.n },
      // Right answer first; then p alone, all three right, at least one right.
      options: [alt.majority, alt.single, alt.allRight, alt.atLeastOne],
      labels: { p: "chance one chain is right", n: "number of chains in the vote" },
    },
  };
}
