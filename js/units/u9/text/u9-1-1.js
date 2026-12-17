// 9.1.1 Ethical issues in NLP and generative AI. Moderate depth. Scenarios reuse js/modules/ethics/data.js SCENARIOS.
const T = String.raw;

export const subject = {
  id: "u9-1-1",
  title: "Ethical issues in NLP and generative AI",
  theory: [
    {
      label: "Helpful, but not risk-free",
      points: [
        "Generative AI writes fluent text quickly, so its output looks reliable.",
        "It can still be inaccurate, biased or misleading.",
        "A person must review the output before it is used or published.",
        "The tool assists; the user stays responsible.",
      ],
      figure: "A fluent paragraph with a check-mark badge removed and a magnifying glass over it; a person's hand approves or rejects.",
      pitfalls: [
        { lead: "Fluent text is not checked text.", text: "A polished answer can contain fabricated facts. Verify claims and sources before using them." },
      ],
    },
    {
      label: "Four key risks",
      points: [
        "Hallucination: incorrect information stated as fact.",
        "Bias: unfair or skewed output.",
        "Misinformation: false or misleading content spread widely, such as phishing or deepfakes.",
        "Data leakage: sensitive information exposed when prompts are stored, learned from or shown to others.",
        "Each risk has a different cause and a different safeguard.",
      ],
      figure: "Four cards in a row, one per risk, with an icon, a one-line meaning and a one-line safeguard.",
    },
    {
      label: "Name the risk in a scenario",
      points: [
        "A scholarship screener scores one ethnic group lower for equal qualifications: bias.",
        "A staff member pastes a confidential report into a public chatbot: data leakage.",
        "A summary cites three papers that do not exist: hallucination.",
        "A polished post carries made-up statistics: misinformation.",
        "Find the main failure, then its cause.",
      ],
      figure: "Four scenario cards on the left joined by lines to four risk labels on the right, as in a matching quiz.",
      pitfalls: [
        { lead: "A scenario can show more than one risk.", text: "Pick the main failure and say why. A pasted confidential report is data leakage even if the summary is good." },
      ],
    },
    {
      label: "Four principles of responsible use",
      points: [
        "Be transparent and accountable: say when AI was used and own the result.",
        "Keep accuracy and integrity: verify facts and sources.",
        "Avoid misuse and plagiarism: do not present AI text as your own work or use it to deceive.",
        "Respect privacy and confidentiality: never enter data you are not allowed to share.",
      ],
      figure: "Four pillars labelled transparency and accountability, accuracy and integrity, no misuse or plagiarism, privacy and confidentiality, under one roof reading accountable use.",
      pitfalls: [
        { lead: "Plagiarism is not only copying.", text: "Presenting AI-written text as your own work, or using it without the disclosure that rules require, is misuse." },
      ],
    },
    {
      label: "Who is accountable",
      points: [
        "The person who produces or publishes AI-assisted content is accountable for it, however it was drafted.",
        "So check facts, check for bias, remove sensitive data, cite sources, and disclose AI use where the rules require it.",
        "An organisation adds policy, approved tools, training and review.",
      ],
      formula: T`m=c-f\qquad
o=m+b+s+d`,
      inWords: "the missing citations are those given but not found; the draft can go out only when no issue is left open.",
      symbols: [
        { sym: "$c$", means: "the citations the summary gives" },
        { sym: "$f$", means: "the citations that exist when checked against the real papers" },
        { sym: "$m$", means: "the missing citations: those given that do not exist" },
        { sym: "$b$", means: "the bias flags the check finds" },
        { sym: "$s$", means: "the private items the check finds, such as personal or confidential data" },
        { sym: "$d$", means: "the disclosure issues: AI help that the document does not state" },
        { sym: "$o$", means: "the issues left open; the draft goes out only when this is zero" },
      ],
      figure: "A chain from the AI draft to a human reviewer to publication, with the reviewer's name attached at the end.",
      pitfalls: [
        { lead: "Do not blame the tool.", text: "The person who publishes the output is accountable. Saying the AI wrote it is not a defence." },
      ],
    },
    {
      label: "The four risks compared",
      reactOnly: true,
      points: [
        "Each risk has its own cause and its own safeguard. The table sets them side by side.",
        "Treat it as a guide: one case can touch more than one risk, so name the main failure.",
      ],
      table: {
        caption: "The four risks of generative AI",
        cols: ["Risk", "What goes wrong", "Example", "Safeguard"],
        rows: [
          ["Bias", "Output is unfair or skewed for some groups", "A screener scores one group lower for equal qualifications", "Test results by group and review the training data"],
          ["Data leakage", "Sensitive data is exposed through prompts", "A confidential report is pasted into a public chatbot", "Keep private data out and use approved tools"],
          ["Hallucination", "Incorrect information is stated as fact", "A summary cites papers that do not exist", "Check each fact and source before use"],
          ["Misinformation", "False content looks convincing and spreads", "A post with made-up statistics, or a deepfake", "Verify before sharing and label AI content"],
        ],
      },
      figure: "Table only; no drawing.",
    },
    {
      label: "Remember",
      reactOnly: true,
      points: [
        "Hallucination, bias, misinformation and data leakage are four different risks.",
        "Name the main failure of a case, then its cause and its safeguard.",
        "Fluent text is not checked text: verify facts and sources.",
        "Keep confidential data out of public tools.",
        "The person who publishes AI-assisted content is accountable for it.",
      ],
      figure: "Five short lines, no drawing.",
    },
  ],
  exam: [
    {
      prompt: "Match each scenario with the main risk: hallucination, bias, misinformation or data leakage. (8 marks)",
      parts: [
        { ask: "An AI tool used to screen scholarship applications consistently scores applicants from one ethnic group lower, even when qualifications are similar.", marks: 2, answer: "1 mark: bias. 1 mark: the tool inherits unfair patterns from its training data, so equal applicants get unequal scores." },
        { ask: "A staff member pastes a confidential internal report into a public AI chatbot to summarise it.", marks: 2, answer: "1 mark: data leakage. 1 mark: a public tool may store, learn from or expose what is pasted into it, so the confidential report leaves the organisation." },
        { ask: "A Generative AI tool produces a smooth summary of a paper, with three citations that do not exist.", marks: 2, answer: "1 mark: hallucination. 1 mark: the tool predicts plausible language, not verified facts, so it can invent citations that look real." },
        { ask: "A polished social media post shared by a colleague includes plausible but fabricated statistics about the university.", marks: 2, answer: "1 mark: misinformation. 1 mark: the statistics are false but look convincing, so sharing the post spreads false content." },
      ],
    },
    {
      prompt: "State the four principles of responsible use of generative AI and who is accountable. (6 marks)",
      parts: [
        { ask: "List the four principles.", marks: 4, answer: "1 mark: transparency and accountability. 1 mark: accuracy and integrity. 1 mark: avoiding misuse and plagiarism. 1 mark: respecting privacy and confidentiality." },
        { ask: "Who is accountable for AI-assisted content?", marks: 2, answer: "1 mark: the person who produces or publishes it is accountable, however it was drafted. 1 mark: so that person must review it for facts, bias and sensitive data before use." },
      ],
    },
  ],
  // New site fields (the old site ignores them). Numbers are {{placeholders}} filled from app/src/subjects/u9-1-1.js.
  intuition: {
    text: "Each card below shows one risk most clearly, though a case can touch more than one. Pick the main failure for every card. A pick counts as a match when it equals the key; a blank card never counts. There are {{count}} cards and {{riskCount}} risks, so a blind guess is right about one time in {{riskCount}}.",
    figure: "Four short cases, each with a select to name its main risk. Beneath them a tally lists each case with Match, Miss or No pick, then the number of matches and the share of the cards matched. A polite live line repeats the tally.",
  },
  workItOut: {
    kind: "walk",
    question: T`A Generative AI tool summarises a research paper and gives {{cite.cited}} citations. A person checks them against the real papers: {{cite.found}} exist. Other checks: {{case.biasFlags}} bias flags, {{case.sensitive}} private items, {{case.undisclosed}} disclosure issues. Name the main risk, its cause and a safeguard. Count the open issues: missing citations plus the other three checks. Then say whether the draft can be published and who is accountable.`,
    steps: [
      {
        label: "Read the case",
        calc: T`Case {{case.id}}: {{case.text}}
Checks: $b$ = {{case.biasFlags}} bias flags, $s$ = {{case.sensitive}} private items, $d$ = {{case.undisclosed}} disclosure issues`,
        why: "Every answer starts from the facts of the case. Read them before you name anything.",
      },
      {
        label: "List what the facts show",
        formula: T`m=c-f`,
        inWords: "subtract the citations that exist from the citations given to get the ones that do not exist.",
        calc: T`Citations in the summary: $c$ = {{cite.cited}}
Citations that exist: $f$ = {{cite.found}}
Missing: $m$ = {{cite.cited}} − {{cite.found}} = {{cite.missing}}`,
        why: "The text reads well, but its facts do not hold up. That points to a failure of accuracy, not of tone.",
      },
      {
        label: "Name the main risk",
        calc: T`Bias: no group is treated differently, so no.
Data leakage: nothing private was shared, so no.
Misinformation: nothing false has been spread yet, so no.
Hallucination: false facts stated as real, so yes (risk {{case.code}} in the list).`,
        why: "Test each risk against the facts and keep the one that fits best. A case can touch several risks, so name the main one.",
      },
      {
        label: "Give the cause",
        calc: T`The tool predicts plausible words from patterns in its training text.
It does not look facts up, so it can invent a citation that looks real.`,
        why: "A cause says why the failure happens, not only what it is. Name the mechanism, not just the label.",
      },
      {
        label: "Choose the safeguard",
        calc: T`Check each citation against the real paper before use.
Found: {{cite.found}} of {{cite.cited}}. Remove or replace the {{cite.missing}} that are missing.`,
        why: "A safeguard acts on the cause. The tool cannot verify its own facts, so a person has to.",
      },
      {
        label: "Decide, then say who reviews and who answers",
        formula: T`o=m+b+s+d`,
        inWords: "add the missing citations, bias flags, private items and disclosure issues; the total is the open issues.",
        calc: T`$m$ = {{cite.missing}} missing citations, $b$ = {{case.biasFlags}}, $s$ = {{case.sensitive}}, $d$ = {{case.undisclosed}}
$o$ = {{cite.missing}} + {{case.biasFlags}} + {{case.sensitive}} + {{case.undisclosed}} = {{open}}
One or more open issues: send it back. None: it can be published. Decision: {{t.decision}}.
Reviewer: the person who will use or publish the summary.
Accountable: that same person, not the tool.`,
        why: "The draft goes out only when no issue is left open. AI assists, but the person who publishes AI-assisted content stays accountable for it.",
      },
      {
        label: "Write the answer in one sentence",
        calc: "{{case.risk}}: the tool invented {{cite.missing}} citations because it predicts plausible text, so the author checks every citation and answers for what is published.",
        why: "Risk, cause, safeguard and owner in one line is the shape of a complete answer.",
      },
    ],
  },
  seeIt: {
    steps: [
      { caption: "An AI tool drafts a summary of a paper with {{cite.cited}} citations." },
      { caption: "A person checks each citation: {{cite.found}} of {{cite.cited}} exist, so {{cite.missing}} are missing." },
      { caption: "The bias and private-data check finds {{case.biasFlags}} bias flags and {{case.sensitive}} private items." },
      { caption: "The document says that AI helped write it, so {{case.undisclosed}} disclosure issues are left." },
      { caption: "The open issues add up to {{open}}, so the draft is {{t.decision}}." },
      { caption: "The accountable person is {{t.owner}}, who publishes it, and not the tool." },
    ],
  },
  check: [
    {
      q: "A summary reads smoothly and sounds sure of itself. What does that tell you about whether its facts are correct?",
      options: [
        "That its facts were checked, since the tool only writes what it has verified.",
        "Nothing by itself: fluent text can hold invented facts, so check each claim.",
        "That its sources exist, since a tool would not name one it could not find.",
        "That it is free of bias, since biased text usually reads awkwardly.",
      ],
      answer: 1,
      why: [
        "Not correct: the tool predicts likely words and verifies nothing. A smooth, sure tone says nothing about whether a fact was checked.",
        "Correct: fluency comes from predicting plausible language, not from checking facts. A summary can read well and still cite papers that do not exist.",
        "Not correct: a tool can invent a citation that looks real. Whether a source exists has to be checked against the source itself.",
        "Not correct: bias can sit in polite, smooth text. Reading well and being fair are separate things.",
      ],
    },
    {
      q: "The risks are coded {{t.legend}}. A key for four cards reads {{input.key.0}}, {{input.key.1}}, {{input.key.2}}, {{input.key.3}} and a reader answers {{input.chosen.0}}, {{input.chosen.1}}, {{input.chosen.2}}, {{input.chosen.3}}. How many answers match the key?",
      compute: true,
      options: [
        "Score the reader against the key of the four Theory scenarios instead",
        "Count every card that has an answer, whether it is right or not",
        "Count the cards whose answer equals the key at the same position",
        "Divide the right answers by the cards, so the result is a share",
      ],
      answer: 2,
      why: [
        "Not correct: this scores against the key of the four Theory scenarios, {{t.workedKey}}, and finds {{alt.worked}} match. These cards have their own key.",
        "Not correct: this counts all {{alt.answered}} answers, right or wrong. A match needs the answer to equal the key.",
        "Correct: compare position by position. Cards {{t.hitCards}} agree and cards {{t.missCards}} are swapped, so {{alt.score}} of {{alt.answered}} answers match the key.",
        "Not correct: {{alt.score}} / {{alt.answered}} = {{f.alt.share}} is the share of cards right. The question asks for the count of matches, {{alt.score}}.",
      ],
    },
    {
      q: "A staff member pastes a confidential report into a public chatbot, and the summary that comes back is accurate and well written. What is the main risk?",
      options: [
        "Data leakage: the report left the organisation, however good the summary.",
        "Hallucination: a summary from a chatbot may hold invented facts and sources.",
        "Misinformation: the summary can spread false content once it is shared.",
        "No risk, because the summary that came back was accurate.",
      ],
      answer: 0,
      why: [
        "Correct: the harm happened when the report was pasted. A public tool may store, learn from or expose its prompts, and a good summary does not undo that.",
        "Not correct: nothing is invented here, because the summary is accurate. The failure is what was shared, not what came back.",
        "Not correct: nothing false is being spread. The exposure of the report is the failure.",
        "Not correct: a good result does not cancel the exposure of confidential data. A risk can be real even when the output looks fine.",
      ],
    },
    {
      q: "An employee publishes a report that an AI tool drafted, and it contains a false statistic. Who is accountable for the statement?",
      options: [
        "The AI tool, because it wrote the false figure and is the source of the error.",
        "The company that built the tool, since the figure came from its model.",
        "Nobody in particular, because a draft from AI has no single author.",
        "The employee who published it, however the draft was produced.",
      ],
      answer: 3,
      why: [
        "Not correct: a tool cannot be held accountable. Saying the AI wrote it is not a defence for the person who published it.",
        "Not correct: the maker built the tool, but the person who chose to publish the text answers for it.",
        "Not correct: a draft from AI still has a person who produced or published it, and that person is accountable.",
        "Correct: whoever produces or publishes AI-assisted content is accountable for it, however it was drafted, so they check it before use.",
      ],
    },
    {
      q: "A student hands in an essay that an AI tool wrote and does not say so. Which principle of responsible use does this break?",
      options: [
        "Privacy and confidentiality, since the essay was typed into an outside tool.",
        "Avoiding misuse and plagiarism: AI text is passed off as the student's.",
        "Accuracy and integrity, since an essay from a tool must hold false facts.",
        "None of them, since copying from a tool is not copying from a person.",
      ],
      answer: 1,
      why: [
        "Not correct: nothing in the case says personal or confidential data was entered. The failure is how the essay was presented.",
        "Correct: plagiarism is not only copying. Handing in AI-written text as your own, without the disclosure that the rules require, is misuse.",
        "Not correct: an essay from a tool need not hold false facts. Its accuracy is a separate question from whose work it is.",
        "Not correct: presenting work you did not write as your own is the harm, whoever or whatever wrote it.",
      ],
    },
  ],
  data: {
    risks: ["Bias", "Data leakage", "Hallucination", "Misinformation"],
    scenarios: [
      { id: "A", risk: "Bias" },
      { id: "B", risk: "Data leakage" },
      { id: "C", risk: "Hallucination" },
      { id: "D", risk: "Misinformation" },
    ],
    // Illustrative worked case: scenario C. Citation count is in its text; flags and the owner are authored.
    case: {
      id: "C",
      text: "A Generative AI tool produces a smooth summary of a research paper, with three citations that turn out not to exist.",
      cited: 3,
      found: 0,
      biasFlags: 0,
      sensitive: 0,
      disclosed: true,
      owner: "the author",
    },
    // Illustrative cards for the Intuition and the Check compute question (the answer is the reader's own picks).
    practice: [
      { id: "a", risk: "Hallucination", text: "A chatbot cites a law with a non-existent section number." },
      { id: "b", risk: "Bias", text: "A CV-screening tool ranks candidates with male-coded names higher." },
      { id: "c", risk: "Misinformation", text: "A cloned-voice message 'from the Dean' tells staff to wire funds." },
      { id: "d", risk: "Data leakage", text: "A staff member pastes a student record into a public chatbot." },
    ],
    practiceAnswer: ["Hallucination", "Bias", "Data leakage", "Misinformation"],
    computed: {
      "scenarioKey": "riskCodes(SCENARIOS) = [1, 2, 3, 4] with codes 1 Bias, 2 Data leakage, 3 Hallucination, 4 Misinformation",
      "practiceKey": "keys of the four practice cards = [3, 1, 4, 2]",
      "practiceScore": "matchScore([3, 1, 2, 4], [3, 1, 4, 2]) = 2",
    },
  },
};
