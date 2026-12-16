import { useEffect, useId, useRef, useState } from "react";
import { clearAttempt } from "../../../../js/focus/storage.js";
import { MOCK_ID, MOCK_RULES, MOCK_TITLE, drawMock, mockPaper, parseSeed, randomSeed, restoreMock } from "../../../../js/focus/mock.js";
import { PaperRules, PaperSheet } from "./FocusPaper.jsx";
import { Crumb } from "./parts.jsx";

const PREVIEW = { ...MOCK_RULES, id: MOCK_ID };

// Setup: the rules and an optional paper number. No question is in the page until Start.
function MockSetup({ onStart, focusHeading }) {
  const seedId = useId();
  const heading = useRef(null);
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  useEffect(() => {
    if (focusHeading) heading.current?.focus();
  }, [focusHeading]);
  const start = () => {
    const { ok, seed } = parseSeed(text);
    setBad(!ok);
    if (ok) onStart(seed ?? randomSeed());
  };
  return (
    <>
      <PaperRules paper={PREVIEW} count={MOCK_RULES.count} headingId="fm-rules-h" headingRef={heading} />
      <section id="start" className="fo-group" aria-labelledby="fm-start-h">
        <h2 id="fm-start-h">Start</h2>
        <p>
          Six questions are drawn from the sample questions: three explain-and-compute, then three theory, each on a different topic. Topics that carry an Important pill come up more often. The clock starts when you press Start. You can pause it; answers are locked while it is paused. Your answers are saved in this browser, so you can leave and come back.
        </p>
        <div className="fo-seed">
          <label htmlFor={seedId}>Paper number (optional)</label>
          <input
            id={seedId}
            className="ck-input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={text}
            aria-invalid={bad || undefined}
            aria-describedby={`${seedId}-h${bad ? ` ${seedId}-e` : ""}`}
            onChange={(e) => (setText(e.target.value), setBad(false))}
            onKeyDown={(e) => e.key === "Enter" && start()}
          />
          <p id={`${seedId}-h`} className="fo-hint">
            Leave it empty for a new paper. Type the same number later to get the same paper again; the number is shown on the sheet.
          </p>
          {bad ? (
            <p id={`${seedId}-e`} role="alert" className="fo-warn">
              Use whole digits only, up to 9 of them, or leave the box empty.
            </p>
          ) : null}
        </div>
        <p>
          <button type="button" className="ctl fo-primary" onClick={start}>
            Start the mock exam
          </button>
        </p>
      </section>
    </>
  );
}

/** #/focus-mock: a six-question paper drawn from a paper number, on the shared timed sheet. One saved attempt in this browser. */
export function FocusMock() {
  const [paper, setPaper] = useState(restoreMock);
  const [fresh, setFresh] = useState(false); // sheet just started from setup (no ready screen)
  const [back, setBack] = useState(false); // setup shown again after a discard or retake
  const begin = (seed) => {
    clearAttempt(MOCK_ID); // an unusable old record must not leak into the new sheet
    setPaper(mockPaper(seed, drawMock(seed).ids));
    setFresh(true);
  };
  const crumbs = [{ to: "/focus", label: "Exam focus" }, { to: "/focus-papers", label: "Sample papers" }];
  if (paper) {
    return (
      <PaperSheet
        key={paper.seed}
        paper={paper}
        autoStart={fresh}
        crumbs={crumbs}
        onRetake={() => (setPaper(null), setFresh(false), setBack(true))}
      />
    );
  }
  return (
    <div className="page focus">
      <Crumb items={crumbs} />
      <h1 tabIndex={-1}>{MOCK_TITLE}</h1>
      <MockSetup onStart={begin} focusHeading={back} />
    </div>
  );
}
