# Plan: multi-colour highlighting of what matters (Important topics, units, references)

Status: waiting for your verdict. Nothing is changed yet.

## What you asked for
"Update the design to use multi color, not only black and white, to ensure that the important are highlighted. Also include the use of the reference file in each unit topics."

## What the site looks like today (honest state)
- The chrome is neutral blue-grey with one teal accent. Colour is reserved for concepts (Q blue, K orange, V green, attention weights purple, gates red to green) and for verdicts.
- Design principle 1.4 #2 says: "Concept colour is the only loud colour." This request changes that principle on purpose, so the plan amends it and logs it (Section 11).
- "Important" is a small pill (word in plain ink, 14% gold tint, thin gold border). It is easy to miss, and nothing else on the row changes.
- Reference lines already exist under every topic heading on the unit pages and on the topic quiz pages ("Reference: file, pp. 3-4"). They are plain muted text, so they are easy to miss too. They are not on subject pages, by your content rule.

## Proposal in one picture

```mermaid
flowchart LR
  A[Three colour jobs] --> B[Importance: gold, strong]
  A --> C[Unit family colour: 5 hues, chrome only]
  A --> D[Reference chips: file-type colour]
  B --> E[Sidebar, unit lists, Home, headings, focus cards]
  C --> E
  D --> F[Unit and topic pages only]
```

### 1. Importance gets the loudest colour (gold, one job)
- The "Important" pill becomes a filled gold pill with dark text (word still visible, never colour alone).
- The row gets a clear gold cue: a gold dot marker beside the title and a faint gold tint on the whole row or card in the sidebar, unit lists, Home and focus cards. No side stripe (your design bans it).
- Home gets a highlighted "Start with the important topics" strip listing the 16 important topics, with progress.
- Gold is then reserved: it means Important only. The Note callout moves from gold to the teal accent family so the two meanings stop sharing a colour. (Your call: see decisions.)

### 2. Unit family colours (chrome only, never inside figures)
Nine different hues would collide with the concept colours, so the plan uses five families of units:

| Family | Units | Used on |
|---|---|---|
| Classical NLP | 1, 2 | unit card, sidebar group marker, unit page heading rule |
| Neural and attention | 3, 4 | same |
| Large language models | 5, 6 | same |
| Applications and evaluation | 7, 8 | same |
| Responsible AI | 9 | same |

- Each hue is picked by a script from candidates and must keep a CIEDE2000 distance of at least 20 from the core concept colours and from gold, and 4.5:1 (text) or 3:1 (shape) contrast on all three surfaces in both themes (DESIGN 2.2 and Appendix A rules).
- The unit number is always printed ("Unit 4"), so colour is a helper, not the signal.
- Family colour never appears inside a figure, formula or Check option, so it cannot be mistaken for Q, K, V, weights or gates.

### 3. Reference files used in each topic
- Reference lines become chips: one chip per source, with the file type shown as text (PDF, Slides, Word, Image) in a type colour, the file name, and the page or slide range. Same data as now (`js/topicMaterials.js`), same places (unit pages and topic quiz pages), still plain text with no link.
- On each topic heading in the unit list, a small "n sources" count sits beside the Important pill, so you can see at a glance which topics have material and which have none.
- Topics with no material still show nothing (never padded).
- Subject pages stay free of class-material wording (your rule).

### 4. Other places colour helps
- Studied marks: a teal tick (the accent), not the verdict green.
- Progress on Home: a two-part bar (studied in teal, important-not-yet-studied in gold), with the numbers printed.
- Focus topic cards in the Exam focus: gold for important topics, family colour for the group heading.
- Dark and light both stay supported; no gradients (principle kept).

## What does not change
Concept colours, verdict colours, the no-gradient rule, WCAG 2.2 AA, keyboard behaviour, and the rule that a figure never invents a colour.

## Work breakdown (five-agent cap, disjoint files)
1. Palette task: propose hues with a script, measure contrast and distances, add tokens to `tokens.css` and `tokens.js`, extend `tests/design/contrast.test.js`, update DESIGN 2.1 to 2.3, 1.4 #2 and Appendix A.7, Section 11 entry.
2. Importance styling: `ImportantTag`, sidebar rows, unit lists, subject and topic headings, Home strip and progress bar, focus cards.
3. Unit families: unit cards, sidebar group markers, unit page headings, focus group headings.
4. Reference chips and source counts: `TopicRef`, unit lists, tests.
5. Review and checks: real-browser sweep (all pages at 320, 375, 1280, dark and light), axe, colour-blind check (simulated deuteranopia and protanopia) so nothing relies on hue alone, UX review against the 17 principles.

## Decisions needed from you
1. **Unit colours:** five family colours (recommended) or nine unit colours?
2. **Gold:** make gold mean Important only and move the Note callout to teal (recommended), or keep the Note callout gold too?
3. **Importance strength:** filled pill plus faint row tint (recommended), or the filled pill only?
4. **References:** coloured chips with file type and a "n sources" count (recommended), or keep the plain line and only colour the label?
5. **Principle change:** OK to rewrite principle 1.4 #2 to "Concept colour is the only colour inside figures. Chrome uses gold for importance and five family colours for units."

Approve to start, or annotate any section to change it.
