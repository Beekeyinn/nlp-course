// 6.1.3 Chain-of-thought prompting (focus topic). Plain data, no DOM. Numbers: hand arithmetic from the lab example; majority vote.
const T = String.raw;

export const subject = {
  id: "u6-1-3",
  title: "Chain-of-thought prompting",
  theory: [
    {
      label: "What it is",
      points: [
        "Chain-of-thought (CoT) prompting asks the model to write intermediate reasoning steps before its final answer.",
        "It is aimed at multi-step problems, where several linked operations must be done in order.",
        "Wei et al. (2022) showed it can raise accuracy on multi-step reasoning tasks such as arithmetic.",
      ],
      figure: "Two answer paths from one question: a direct arrow to a single number, and a staircase of labelled steps ending in the same number, the staircase carrying a check tick.",
    },
    {
      label: "Worked example",
      points: [
        "Problem: a lab runs 7 batches of 18 samples and 12 fail quality control; how many remain usable?",
        "Prompt: “Solve with brief calculation steps, then give the final number.”",
        "Scaffold: “1) total = 18 × 7 = 126; 2) usable = 126 − 12 = 114. Final answer: 114 samples.”",
      ],
      formula: T`u=b\times s-f`,
      inWords: "do the multiplication first, then the subtraction; each line is one easy step that the next line builds on.",
      symbols: [
        { sym: "$u$", means: "usable samples left at the end" },
        { sym: "$b$", means: "number of batches run" },
        { sym: "$s$", means: "samples in each batch" },
        { sym: "$f$", means: "samples that fail quality control" },
      ],
      figure: "Question card on the left; two step cards appear in order with their results 126 and 114, the second step reading the first step's number.",
      pitfalls: [
        {
          lead: "Keep the final answer separate",
          text: "Ask for steps and then a clearly marked final answer, so the result can be read and checked without scanning the whole reasoning.",
        },
      ],
    },
    {
      label: "Few-shot or zero-shot CoT",
      points: [
        "Few-shot CoT puts worked examples with their reasoning in the prompt so the model copies the style.",
        "Zero-shot CoT adds one cue such as “Let us think step by step” (Kojima et al. 2022).",
        "Few-shot costs more tokens and gives more control; zero-shot is quick to try.",
      ],
      figure: "Two prompt cards: one with a worked question, its steps and answer followed by the new question; one with the new question and the cue sentence only.",
      pitfalls: [
        {
          lead: "Few-shot CoT needs worked examples",
          text: "Zero-shot CoT only adds a cue like think step by step. Do not describe the cue as examples.",
        },
      ],
    },
    {
      label: "Why it can help",
      points: [
        "Writing steps makes the decomposition explicit.",
        "Each step is a small prediction conditioned on the earlier text.",
        "The written intermediate result is available to the next step like scratch paper.",
        "This helps tasks needing several linked operations, such as arithmetic, logic, planning and multi-constraint decisions.",
      ],
      figure: "A long jump from question to answer broken into three short hops, each hop landing on a written result that the next hop reads.",
    },
    {
      label: "When not to use it",
      points: [
        "For simple extraction or classification, extra reasoning adds latency, token cost and unnecessary text. Use direct prompting there.",
        "Start simple, add examples, and add reasoning only when the task benefits.",
        "Ask for concise steps or a verification checklist when you do use it.",
      ],
      figure: "Two task chips, extract a date and plan a schedule; the first routes to a short direct answer, the second to a stepped answer.",
      pitfalls: [
        {
          lead: "Do not use CoT everywhere",
          text: "Simple lookups and classification gain nothing and pay in time and tokens. Say which tasks benefit: multi-step arithmetic, logic and planning.",
        },
        {
          lead: "Agent designs rely on more than CoT",
          text: "In agent design, explicit task state, structured actions and clear stopping rules are often preferred to treating chain-of-thought as a required production design.",
        },
      ],
    },
    {
      label: "Failure modes",
      points: [
        "Steps can sound sensible but be wrong, and a small arithmetic slip carries into the final answer.",
        "The written reasoning may not match how the model really arrived at the answer, so it is not proof.",
        "Longer outputs cost more and can wander off the task.",
      ],
      figure: "A chain of step cards where the second is marked red with a wrong sum; the red value flows down into the final answer card.",
      pitfalls: [
        {
          lead: "CoT does not guarantee correctness",
          text: "Good-looking steps can contain a wrong operation. Check the arithmetic, use a calculator tool for numbers, and verify against the source.",
        },
        {
          lead: "The reasoning is not proof of how the model decided",
          text: "It is text the model generated. Treat it as an aid to inspect, not a faithful record of internal computation.",
        },
      ],
    },
    {
      label: "Checks and self-consistency",
      points: [
        "Add a verification step: list the numbers, solve, then check each against the source.",
        "Self-consistency samples several reasoning chains and takes the majority answer.",
        "If five samples give 114, 114, 126, 114 and 112, the answer 114 wins with 3 of 5 votes, 60%.",
      ],
      formula: T`\hat a=\arg\max_a\ \#\{\text{chains ending in }a\}\qquad\text{share}=\dfrac{\text{votes for }\hat a}{n}`,
      inWords: "run the reasoning several times and trust the answer that most chains agree on; its share is its votes over the number of chains.",
      symbols: [
        { sym: "$\\hat a$", means: "the answer the vote returns" },
        { sym: "$a$", means: "one candidate final answer" },
        { sym: "$\\#\\{\\text{chains ending in }a\\}$", means: "how many sampled chains end in that answer" },
        { sym: "$\\arg\\max_a$", means: "pick the answer $a$ with the largest count" },
        { sym: "$n$", means: "number of sampled chains" },
      ],
      figure: "Five chain strands ending in five answer chips (114, 114, 126, 114, 112); a ballot box counts three 114s and highlights the winner.",
    },
    {
      label: "Why more votes help",
      points: [
        "If each chain is right with chance $p$ and chains err independently, the majority of $n$ chains is right more often than one chain, when one chain is right more often than not.",
        "With $p$ = {{p}} and $n$ = {{n}}, the vote is right with chance {{f.pMajority}}.",
        "Each extra chain costs a full extra answer: $n$ chains cost about $n$ times the tokens.",
      ],
      formula: T`P(\text{majority right})=\sum_{k=m}^{n}\dfrac{n!}{k!\,(n-k)!}\,p^{k}(1-p)^{n-k}`,
      inWords: "add the chances of exactly $m$ chains being right, then $m+1$, and so on up to all $n$.",
      symbols: [
        { sym: "$P(\\text{majority right})$", means: "chance that the vote returns the correct answer" },
        { sym: "$p$", means: "chance that one chain is right" },
        { sym: "$n$", means: "number of sampled chains" },
        { sym: "$k$", means: "how many of the chains are right in one case" },
        { sym: "$m$", means: "smallest majority: more than half of the chains" },
        { sym: "$\\dfrac{n!}{k!\\,(n-k)!}$", means: "number of ways to choose which $k$ of the $n$ chains are the right ones" },
      ],
      pitfalls: [
        {
          lead: "Voting does not fix a shared mistake",
          text: "If every chain makes the same slip, the vote repeats it. Chains from one prompt can err together, so the independence the formula assumes is only approximate. Still check the arithmetic.",
        },
      ],
      figure: "A row of n chain dots, k of them filled as right; beside it the chance of the majority being right rising from the chance of one chain as n grows, for a chain right more often than not.",
    },
    {
      label: "A price problem with a discount",
      points: [
        "The same layout carries a price problem: each line uses the line above it.",
        "First the hours over all the weeks, then the price before the discount, then the discount, then the price to pay.",
      ],
      formula: T`g=r\,h\,w\qquad c=g-\delta\,g`,
      inWords: "the price before the discount is rate times hours a week times weeks; the price to pay takes the discount share off it.",
      symbols: [
        { sym: T`$g$`, means: "price before the discount" },
        { sym: T`$r$`, means: "price for one hour" },
        { sym: T`$h$`, means: "hours each week" },
        { sym: T`$w$`, means: "number of weeks" },
        { sym: T`$c$`, means: "price to pay after the discount" },
        { sym: T`$\delta$`, means: "the discount written as a fraction of the price" },
      ],
      figure: "Four stacked lines: hours, price before the discount, the discount, price to pay; each line reads the number above it.",
    },
    {
      label: "Remember",
      points: [
        "Chain-of-thought writes the steps before the answer; each step reads the one before it.",
        "It suits multi-step problems and wastes tokens on simple lookups.",
        "Few-shot chain-of-thought shows worked examples; zero-shot adds a cue.",
        "Written steps can be wrong or unfaithful; check the arithmetic.",
        "Self-consistency takes the majority of several chains and costs more tokens.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u6-1-3.js.
  intuition: {
    text: T`A single reasoning chain can slip, so sample several and let them vote. Here {{n}} chains end with {{s.votes}}. The answer {{vote.winner}} holds {{vote.votes}} of {{n}} votes, a {{sharePct}} percent share. If each chain is right with chance $p$, the vote is right more often than one chain, as long as one chain is right more often than not and the chains err independently. Move the sliders to see the chance that the majority is right.`,
    figure: "A table of the vote on the five sampled chains: one row per distinct answer with its vote share printed and a bar, the winner marked with the word chosen. Two sliders: the chance one chain is right (tenths from five tenths up) and the number of chains (odd, one to nine). Under them the chance that the majority is right at those two settings, and a small table of that chance for one, three, five, seven and nine chains at the chosen chance. Every number is printed as text.",
  },
  workItOut: {
    kind: "calc",
    question: T`A lab runs $b$ = {{lab.batches}} batches of $s$ = {{lab.perBatch}} samples, and $f$ = {{lab.failed}} samples fail quality control. Write the chain-of-thought steps and find two numbers: the total, then the usable samples $u$. Give the total its own line before you subtract. Further parts follow.`,
    steps: [
      {
        label: "Step 1: total",
        formula: T`b\times s`,
        inWords: "multiply the number of batches by the samples in each batch.",
        calc: T`$b$ = {{lab.batches}} batches, $s$ = {{lab.perBatch}} samples each
total = {{lab.batches}} × {{lab.perBatch}} = {{lab.total}}`,
        why: "The first step is one easy multiplication, and its result is written down.",
      },
      {
        label: "Step 2: subtract the failures",
        formula: T`u=b\times s-f`,
        inWords: "the usable samples are the total from step 1 minus the samples that failed.",
        calc: T`$f$ = {{lab.failed}} failed
$u$ = {{lab.total}} − {{lab.failed}} = {{lab.usable}}`,
        why: "The second step reads the number written in step 1, like scratch paper.",
      },
      {
        ask: T`Part 2: a tutor charges {{tutor.rate}} an hour, {{tutor.hoursPerWeek}} hours a week for {{tutor.weeks}} weeks, with {{tutor.discountPct}}% off the total. Find the price to pay.`,
        label: "A discount problem in steps",
        formula: T`g=r\,h\,w\qquad c=g-\delta\,g`,
        inWords: "the price before the discount is rate times hours a week times weeks; the price to pay takes the discount share off it.",
        calc: T`$r$ = {{tutor.rate}} an hour, $h$ = {{tutor.hoursPerWeek}} hours a week, $w$ = {{tutor.weeks}} weeks, $\delta$ = {{tutor.discountPct}}% = {{tutor.discount}}
hours = $h\times w$ = {{tutor.hoursPerWeek}} × {{tutor.weeks}} = {{tutor.hours}}
$g$ = {{tutor.rate}} × {{tutor.hours}} = {{tutor.gross}}
$\delta\,g$ = {{tutor.discount}} × {{tutor.gross}} = {{tutor.saving}}
$c$ = {{tutor.gross}} − {{tutor.saving}} = {{tutor.pay}}`,
        why: "Each line uses the line above it, so one slip is easy to spot.",
      },
      {
        ask: T`Part 3: {{n}} chains for the lab problem end with {{s.votes}}. Which answer wins the vote, and with what share?`,
        label: "Sample several chains and count",
        formula: T`\hat a=\arg\max_a\ \#\{\text{chains with }a\}\qquad\text{share}=\dfrac{\text{votes for }\hat a}{n}`,
        inWords: "count how many chains end in each answer and take the largest count; the share is its votes over the number of chains.",
        calc: T`$n$ = {{n}} chains, ending with {{s.votes}}
tally: {{s.tally}}
{{vote.winner}} has {{vote.votes}} of {{n}} votes: {{vote.votes}} / {{n}} = {{vote.share}}`,
        why: "The most common answer wins; the odd ones are treated as slips in single chains.",
      },
      {
        ask: T`Part 4: each chain is right with chance $p$ = {{p}} and the chains err independently. What is the chance that the majority is right?`,
        label: "How often is the majority right?",
        formula: T`P(\text{majority right})\qquad{}=\sum_{k=m}^{n}\dfrac{n!}{k!\,(n-k)!}\,p^{k}(1-p)^{n-k}`,
        inWords: "for each count of right chains from the smallest majority up to all, multiply the ways by its chance, then add.",
        calc: T`$p$ = {{p}}, $n$ = {{n}} chains, so a majority needs at least $m$ = {{need}} right
exactly {{terms.0.k}} right: {{terms.0.ways}} ways, chance {{f.terms.0.prob}}
exactly {{terms.1.k}} right: {{terms.1.ways}} ways, chance {{f.terms.1.prob}}
exactly {{terms.2.k}} right: {{terms.2.ways}} way, chance {{f.terms.2.prob}}
total = {{f.terms.0.prob}} + {{f.terms.1.prob}} + {{f.terms.2.prob}} = {{f.pMajority}}`,
        why: "Add the chances of every way a majority can happen; it is higher than the chance for one chain.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "Read the problem: {{lab.batches}} batches of {{lab.perBatch}} samples, and {{lab.failed}} fail quality control." },
      { caption: "Step 1 multiplies: {{lab.batches}} × {{lab.perBatch}} = {{lab.total}}, and that number is written down." },
      { caption: "Step 2 reads the written total and subtracts the failures: {{lab.total}} − {{lab.failed}} = {{lab.usable}}." },
      { caption: "The chain ends with a marked final answer: {{lab.usable}} samples." },
      { caption: "Ask the same question again for {{n}} chains; they end with {{s.votes}}." },
      { caption: "Count the votes: {{s.tally}}." },
      { caption: "{{vote.winner}} wins with {{vote.votes}} of {{n}} votes; if one chain is right with chance {{p}}, the majority is right with chance {{f.pMajority}}." },
    ],
  },
  check: [
    {
      q: "In the lab example the chain writes the total {{lab.total}} before it subtracts {{lab.failed}}. Why does writing the total help?",
      options: [
        "It lets the model skip the subtraction, because the total already holds the final answer.",
        "The written total is now part of the text, so the next step can read it like scratch paper.",
        "It makes the model look the answer up in a table of past lab problems that it stored.",
        "It guarantees the final number is right, because every written line is checked as it appears.",
      ],
      answer: 1,
      why: [
        "Not correct: the total is not the answer. The subtraction is still needed, and the result of it is {{lab.usable}}.",
        "Correct: each step is a small prediction conditioned on the earlier text, so the written result of step 1 is available to step 2.",
        "Not correct: the model does not look anything up. It predicts the next words from the text so far, including the steps it has written.",
        "Not correct: nothing checks the lines as they appear. A wrong line would be carried on, so the arithmetic still needs checking.",
      ],
    },
    {
      q: "Five chains end with {{s.votes}}, and the vote returns {{vote.winner}}. Why does the vote return that answer?",
      options: [
        "It returns the answer of the last chain, because that chain has seen all the others.",
        "It averages the answers, so the result lies between the smallest and the largest.",
        "The answer that most chains end with wins, so a few slipped chains are outvoted.",
        "It keeps the largest number, because bigger answers come from longer reasoning.",
      ],
      answer: 2,
      why: [
        "Not correct: the chains are sampled separately and do not see each other. Position in the list plays no part.",
        "Not correct: the vote counts answers and does not average them. An average of these answers would not be one of them.",
        "Correct: {{vote.winner}} appears {{vote.votes}} times out of {{n}}, so the single answers {{s.minor}} are treated as slips in single chains.",
        "Not correct: size has no role. A chain with a longer calculation can still be wrong, and the vote only counts agreement.",
      ],
    },
    {
      q: "A chain writes clear steps that end in the right answer. What can you conclude about how the model reached it?",
      options: [
        "The steps are an exact printout of its internal computation, so they prove the method.",
        "The steps show that the model understood the problem, so no checking is needed.",
        "The steps were checked by a built-in verifier before the answer was printed.",
        "Nothing is proven: the steps are only generated text, so check them rather than trust them.",
      ],
      answer: 3,
      why: [
        "Not correct: the steps are text the model generated. They may not match what happened inside the network.",
        "Not correct: fluent steps do not show understanding, and plausible steps can hide a wrong operation.",
        "Not correct: there is no built-in verifier. Checking is done by the reader, a calculator tool or a verification step.",
        "Correct: the reasoning is an aid to inspect, not a faithful record. Check the arithmetic and the source.",
      ],
    },
    {
      q: "A task asks only for the date in one sentence. Which choice fits best?",
      options: [
        "Chain-of-thought with a long scaffold, because every task is solved better with steps.",
        "A direct prompt, since a lookup needs no linked steps and steps would add tokens.",
        "Few-shot chain-of-thought with many examples, so the date is reasoned out twice.",
        "Self-consistency with many chains, because voting makes an extraction certain.",
      ],
      answer: 1,
      why: [
        "Not correct: steps help multi-step problems. For a simple lookup they only add latency, tokens and extra text.",
        "Correct: start simple. Add examples or reasoning only when the task needs it.",
        "Not correct: worked examples cost tokens on every call and give no gain for a one-step extraction.",
        "Not correct: voting multiplies the cost by the number of chains and still does not make an answer certain.",
      ],
    },
    {
      q: "One chain is right with chance {{input.p}}. {{input.n}} independent chains vote. What is the chance that the majority is right?",
      compute: true,
      options: [
        "Add the chance of exactly two right and the chance of all three right",
        "Use the chance for one chain alone and ignore the vote",
        "Take the chance that all three chains are right",
        "Take the chance that at least one chain is right",
      ],
      answer: 0,
      why: [
        "Correct: a majority of {{input.n}} needs at least {{alt.need}} right. Exactly two right has chance {{f.alt.twoRight}}, all three right {{f.alt.allRight}}, and together {{f.alt.majority}}.",
        "Not correct: {{f.alt.single}} is the chance for one chain alone. With {{input.n}} chains the vote changes the odds.",
        "Not correct: {{f.alt.allRight}} is the chance that all three are right. It leaves out the cases with exactly two right, which still win the vote.",
        "Not correct: {{f.alt.atLeastOne}} is the chance that at least one chain is right, but a vote needs at least {{alt.need}} right.",
      ],
    },
  ],
  exam: [
    {
      title: "Three prompting passes for an abstract summary",
      marks: 10,
      prompt: "Summarise a scientific abstract in exactly 3 bullets, preserving every numeric result. Write the prompt for each of three passes: zero-shot, few-shot, and a reasoning scaffold with a numeric-fidelity check.",
      parts: [
        {
          ask: "Pass 1: zero-shot prompt.",
          marks: 2,
          answer: "1 mark: the instruction, for example: Summarise the abstract below for a non-expert research group in exactly 3 bullets. Abstract: <text>. 1 mark: the constraints, exactly 3 bullets and every numerical result kept. This gives the baseline; a zero-shot answer sometimes drops a number.",
        },
        {
          ask: "Pass 2: few-shot prompt.",
          marks: 3,
          answer: "1 mark: add one or two worked examples of an abstract and its 3-bullet summary, then the new abstract. 1 mark: control the format, for example Problem | Method | Result, so the bullet style is fixed. 1 mark: name the benefit: the examples show what keeping the numbers looks like.",
        },
        {
          ask: "Pass 3: reasoning scaffold with a check.",
          marks: 3,
          answer: "1 mark: first list every number in the abstract. 1 mark: then write the 3 bullets and check that each listed number appears in one. 1 mark: fix any number that is missing before giving the final bullets.",
        },
        {
          ask: "Compare the three and say which gives the best trade-off.",
          marks: 2,
          answer: "1 mark: compare the outputs for bullet count and numbers kept: zero-shot is shortest but least reliable, few-shot controls style, and the scaffold gives the best numeric fidelity at the cost of a longer prompt and output. 1 mark: choose the lightest pass that meets the requirement; no weights change in any pass.",
        },
      ],
    },
    {
      title: "Chain-of-thought on a lab problem",
      marks: 5,
      prompt: "A lab processes 18 samples per batch and runs 7 batches. 12 samples fail quality control. How many usable samples remain? Write a chain-of-thought prompt and show the reasoning it should produce.",
      parts: [
        {
          ask: "Write the prompt.",
          marks: 2,
          answer: "1 mark: the full question: A lab processes 18 samples per batch and runs 7 batches. 12 samples fail quality control. How many usable samples remain? 1 mark: the instruction to show steps and then the final number: Solve with brief calculation steps, then give the final number.",
        },
        {
          ask: "Show the steps and the final answer.",
          marks: 3,
          answer: "1 mark: step 1, total = 18 × 7 = 126. 1 mark: step 2, usable = 126 − 12 = 114. 1 mark: a clearly marked final answer: 114 samples.",
          check: {
            label: "Usable samples (1 number)",
            expectedKey: "labUsable",
            steps: ["{{lab.perBatch}} × {{lab.batches}} = {{lab.total}}.", "{{lab.total}} − {{lab.failed}} = {{lab.usable}}."],
          },
        },
      ],
    },
    {
      title: "Chain-of-thought with a discount, and a vote",
      marks: 5,
      prompt: "A tutor charges 15 per hour for 3 hours a week over 6 weeks and gives a 20% discount on the total. Then five sampled reasoning chains for a different problem end with 114, 114, 126, 114 and 112.",
      parts: [
        {
          ask: "Work out the price with steps.",
          marks: 3,
          answer: "1 mark: hours = 3 × 6 = 18 and gross = 15 × 18 = 270. 1 mark: discount = 0.20 × 270 = 54. 1 mark: pay = 270 − 54 = 216.",
          check: {
            label: "Price to pay (1 number)",
            expectedKey: "tutorPay",
            steps: ["Hours {{tutor.hours}}, gross {{tutor.gross}}.", "Discount {{tutor.saving}}; pay {{tutor.gross}} − {{tutor.saving}} = {{tutor.pay}}."],
          },
        },
        {
          ask: "What does self-consistency return for the five chains and with what share of the votes?",
          marks: 2,
          answer: "1 mark: the majority answer is 114. 1 mark: 3 of 5 chains agree: 3/5 = 0.60, or 60%; the odd answers 126 and 112 are treated as errors in single chains.",
          check: {
            label: "Winning answer and its share of votes (2 numbers)",
            expectedKey: "voteWinnerShare",
            steps: ["{{vote.winner}} has {{vote.votes}} of {{n}} votes: {{vote.share}}."],
          },
        },
      ],
    },
    {
      title: "Chain-of-thought and a vote on new numbers",
      marks: 10,
      prompt: "A pharmacy has {{ex.lab.batches}} boxes of {{ex.lab.perBatch}} tablets, and {{ex.lab.failed}} tablets are found expired. Seven sampled reasoning chains for a different question end with {{s.exVotes}}.",
      parts: [
        {
          ask: "Write the chain-of-thought steps for the number of usable tablets, and the final answer.",
          marks: 3,
          answer: "1 mark: step 1, total = {{ex.lab.batches}} × {{ex.lab.perBatch}} = {{ex.lab.total}}. 1 mark: step 2, usable = {{ex.lab.total}} − {{ex.lab.failed}} = {{ex.lab.usable}}. 1 mark: a clearly marked final answer: {{ex.lab.usable}} tablets.",
          check: {
            label: "Total, then usable tablets (2 numbers)",
            expectedKey: "exLabAnswer",
            steps: ["Multiply the boxes by the tablets in each box.", "Subtract the expired tablets from that total."],
          },
        },
        {
          ask: "Say why writing the steps helps here, and name one risk.",
          marks: 2,
          answer: "1 mark: each step is a small prediction that reads the written result of the step before, so the subtraction uses the total that is already on the page. 1 mark: a risk: a plausible step can hide a slip such as a wrong product, and the final number then inherits it, so check the arithmetic.",
        },
        {
          ask: "What does self-consistency return for the seven chains, and with what share of the votes?",
          marks: 3,
          answer: "1 mark: tally the answers: {{s.exTally}}. 1 mark: the majority answer is {{ex.vote.winner}} with {{ex.vote.votes}} of {{ex.n}} votes. 1 mark: the share is {{ex.vote.votes}} / {{ex.n}} = {{f.ex.vote.share}}.",
          check: {
            label: "Winning answer and its share of votes (2 numbers)",
            expectedKey: "exVoteWinnerShare",
            steps: ["Count how many chains end with each answer.", "Share = votes for the winner divided by the number of chains."],
          },
        },
        {
          ask: "Each chain is right with chance {{ex.p}}. With {{ex.chains}} independent chains, what is the chance that the majority is right?",
          marks: 2,
          answer: "1 mark: a majority of {{ex.chains}} needs at least {{ex.need}} right: exactly {{ex.need}} right, plus all {{ex.chains}} right. 1 mark: add the two chances: {{f.ex.majTerms.0}} + {{f.ex.majTerms.1}} = {{f.ex.majority}}.",
          check: {
            label: "Chance that the majority is right (1 number)",
            expectedKey: "exMajority",
            steps: ["Add the chance of exactly two right and the chance of all three right."],
          },
        },
      ],
    },
    {
      title: "Chain-of-thought, its limits and self-consistency",
      marks: 10,
      prompt: "Explain chain-of-thought prompting and its limits. Cover how it works, when to use it and when not to, and how self-consistency changes cost and reliability.",
      parts: [
        {
          ask: "Define chain-of-thought prompting and tell zero-shot from few-shot chain-of-thought.",
          marks: 3,
          answer: "1 mark: chain-of-thought prompting asks the model to write intermediate reasoning steps before its final answer. 1 mark: few-shot chain-of-thought puts worked examples with their reasoning in the prompt. 1 mark: zero-shot chain-of-thought adds only a cue such as think step by step.",
        },
        {
          ask: "Explain why it helps and when you would not use it.",
          marks: 3,
          answer: "1 mark: each written step is a small prediction that can read the result before it, so a multi-step task is broken into easy pieces. 1 mark: it suits arithmetic, logic and planning. 1 mark: do not use it for simple extraction or classification, where steps only add latency, tokens and extra text.",
        },
        {
          ask: "Describe two failure modes and one mitigation for each.",
          marks: 2,
          answer: "1 mark: plausible but wrong steps, or an arithmetic slip that carries into the answer; mitigate with a verification step or a calculator tool. 1 mark: written reasoning that does not match the real computation, so it is not proof; mitigate by checking the answer against the source instead of trusting the text.",
        },
        {
          ask: "Explain self-consistency and what it costs.",
          marks: 2,
          answer: "1 mark: sample several chains and return the majority answer, which outvotes a few slipped chains when the errors are independent. 1 mark: the cost: n chains cost about n times the tokens and time, so use it where the accuracy gain justifies the price.",
        },
      ],
    },
  ],
  trainer: {
    question: "Explain chain-of-thought prompting, give an example prompt with the reasoning it should produce, and say when you would not use it. (10 marks, about 18 minutes)",
    marks: 10,
    parts: [
      {
        name: "Definition",
        marks: 2,
        answer: "Chain-of-thought prompting asks the language model to write intermediate reasoning steps before the final answer. It suits multi-step problems such as arithmetic, logic and planning.",
        earn: "1 mark for steps before the answer. 1 mark for the kind of task it fits.",
      },
      {
        name: "Example",
        marks: 3,
        answer: "Prompt: A lab processes 18 samples per batch and runs 7 batches. 12 fail quality control. How many usable samples remain? Solve with brief calculation steps, then give the final number. Reasoning: 1) 18 × 7 = 126. 2) 126 − 12 = 114. Final answer: 114 samples.",
        earn: "1 mark for the prompt with the step instruction. 1 mark for correct steps. 1 mark for the marked final answer.",
      },
      {
        name: "Why it helps",
        marks: 2,
        answer: "It makes decomposition explicit: each step is a small prediction that can use the written result of the previous step, which helps tasks that need several linked operations. Few-shot CoT shows worked examples; zero-shot CoT adds a cue like think step by step.",
        earn: "1 mark for decomposition. 1 mark for the two variants.",
      },
      {
        name: "When not to use it and failure modes",
        marks: 3,
        answer: "Not for simple extraction or classification, where steps only add latency, tokens and unnecessary text. Failure modes: plausible but wrong steps, arithmetic slips, and reasoning that does not reflect the true computation. Mitigate with a verification checklist, a calculator tool and self-consistency voting.",
        earn: "1 mark for when not to use it. 1 mark for failure modes. 1 mark for mitigations.",
      },
    ],
    mistakes: [
      "Presenting CoT as always better; it is wasteful for simple tasks.",
      "Writing a prompt that does not ask for steps.",
      "Giving a reasoning chain with an arithmetic error and not checking it.",
      "Confusing zero-shot CoT (a cue) with few-shot CoT (worked examples).",
      "Claiming the written reasoning proves how the model decided.",
    ],
  },
  data: {
    labProblem: { perBatch: 18, batches: 7, failed: 12 },
    tutor: { rate: 15, hoursPerWeek: 3, weeks: 6, discount: 0.2 },
    samples: [114, 114, 126, 114, 112],
    vote: { p: 0.6 },
    examples: {
      lab: { perBatch: 24, batches: 5, failed: 9 },
      votes: [111, 120, 111, 105, 111, 111, 117],
      p: 0.8,
      n: 3,
    },
    computed: {
      total: "18 * 7 = 126",
      usable: "126 - 12 = 114",
      tutorGross: "15 * 3 * 6 = 270",
      tutorDiscount: "0.20 * 270 = 54",
      tutorPay: "270 - 54 = 216",
      votes: "count(114 in [114, 114, 126, 114, 112]) = 3",
      voteShare: "3 / 5 = 0.60",
    },
  },
};
