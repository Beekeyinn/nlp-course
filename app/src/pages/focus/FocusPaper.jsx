import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { clock, pacing } from "../../../../js/core/mockexam.js";
import { focusPageId, pageById } from "../../../../js/curriculum.js";
import { computeQuestion, focusTopics, paperById, questionById } from "../../../../js/focus/index.js";
import { KIND, letter, plural } from "../../../../js/focus/format.js";
import { clampMark, lostTopics, paperScore, questionMarks } from "../../../../js/focus/score.js";
import { ANSWER_MAX, clearAttempt, loadAttempt, saveAttempt } from "../../../../js/focus/storage.js";
import { MathText } from "../../math/MathText.jsx";
import { MarksPill } from "../../sections/Marks.jsx";
import { useConfirm } from "./ConfirmDialog.jsx";
import { ModelAnswer, SchemeAndMistakes } from "./QuestionCard.jsx";
import { Crumb } from "./parts.jsx";

const CRUMBS = [{ to: "/focus", label: "Exam focus" }, { to: "/focus-papers", label: "Sample papers" }];
// DESIGN 6.10: the mock exam's time-up message, said when each slot of the paper ends.
const slotUp = (slot, paper) => `Slot ${slot} of ${paper.attempt} is over. Time is up: ${paper.durationMinutes / paper.attempt} minutes used. Stop writing and check your marks. Move to the next question; the paper clock keeps running.`;
const PACE = { ahead: "ahead of the plan", "on pace": "on pace", behind: "behind the plan", "time up": "out of time" };
const NOT_SAVED = "Not saved. This browser blocked or filled its storage, so a refresh would lose your answers.";
const pad = (n) => String(n).padStart(2, "0");
const hhmm = () => `${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`;

// Saved record rebuilt against this paper: a changed question bank cannot break it.
function initial(paper, qs, fresh) {
  const saved = fresh ? null : loadAttempt(paper.id);
  const S = {
    phase: fresh ? "exam" : "ready",
    timeUp: false,
    resumed: false,
    elapsedMs: 0,
    answers: Object.fromEntries(qs.map((q) => [q.id, q.parts.map(() => "")])),
    skipped: {},
    marks: Object.fromEntries(qs.map((q) => [q.id, q.parts.map(() => 0)])),
  };
  if (!saved) return S;
  S.phase = saved.phase;
  S.timeUp = Boolean(saved.timeUp);
  S.resumed = true;
  S.elapsedMs = saved.elapsedMs;
  S.skipped = { ...saved.skipped };
  for (const q of qs) {
    S.answers[q.id] = q.parts.map((_, i) => String(saved.answers?.[q.id]?.[i] ?? "").slice(0, ANSWER_MAX));
    S.marks[q.id] = q.parts.map((p, i) => clampMark(saved.marks?.[q.id]?.[i], p.marks));
  }
  return S;
}

// Marks box. Emptied: keep last good, no alert. Present but invalid: alert, last good kept. Blur restores.
function MarkField({ label, value, max, onChange }) {
  const id = useId();
  const [draft, setDraft] = useState(String(value));
  const [bad, setBad] = useState(false);
  const edit = (text) => {
    setDraft(text);
    if (text.trim() === "") return setBad(false);
    const n = Number(text);
    const ok = Number.isFinite(n) && n >= 0 && n <= max && Number.isInteger(n * 2);
    setBad(!ok);
    if (ok) onChange(n);
  };
  return (
    <div className="fo-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className="ck-input fo-num"
        type="number"
        inputMode="decimal"
        min={0}
        max={max}
        step={0.5}
        value={draft}
        aria-invalid={bad || undefined}
        aria-describedby={bad ? `${id}-e` : undefined}
        onChange={(e) => edit(e.target.value)}
        onBlur={() => (setDraft(String(value)), setBad(false))}
      />
      {bad ? (
        <p id={`${id}-e`} role="alert" className="fo-warn">{`Enter a number from 0 to ${max} in steps of 0.5. The score keeps its last good value.`}</p>
      ) : null}
    </div>
  );
}

function AnswerField({ label, value, disabled, onChange }) {
  const id = useId();
  return (
    <div className="fo-field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} className="pr-text" rows={6} maxLength={ANSWER_MAX} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

const Ask = ({ p, i }) => (
  <p className="exam-ask">
    <strong>{`(${letter(i)})`}</strong> <MathText text={p.ask} /> <MarksPill n={p.marks} />
  </p>
);

const TOPIC_TITLE = Object.fromEntries(focusTopics.map((t) => [t.id, t.title]));

/** The facts, rules and time plan of a paper. count = number of questions (a mock paper is not drawn yet on its setup screen). */
export function PaperRules({ paper, count, headingId, headingRef }) {
  return (
    <section id="rules" className="fo-group" aria-labelledby={headingId}>
      <h2 id={headingId} ref={headingRef} tabIndex={-1}>
        The paper
      </h2>
      <dl className="fo-facts">
        {[
          ["Questions", `${count}, attempt any ${paper.attempt}`],
          ["Marks", `${paper.totalMarks}, about ${paper.totalMarks / paper.attempt} per question`],
          ["Time", `${paper.durationMinutes} minutes`],
        ].map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <ul className="fo-how">
        {paper.instructions.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p>
        <strong>Time plan. </strong>
        {paper.timePlan.note}
      </p>
    </section>
  );
}

/** Where marks were lost on the counted questions, worst first, each a link to that topic's page. Nothing lost: a short line. */
function LostTopics({ paper, skipped, marks }) {
  const rows = lostTopics(paper, { skipped, marks });
  if (!rows.length) return <p className="fp-lost">No marks lost on the questions that count.</p>;
  return (
    <div className="fp-lost">
      <h3>Where you lost marks</h3>
      <ul>
        {rows.map((r) => (
          <li key={r.moduleId}>
            <Link to={`/${focusPageId(r.moduleId)}`}>{TOPIC_TITLE[r.moduleId]}</Link>
            {`: ${plural(r.lost, "mark")} lost, ${r.questions.length === 1 ? "question" : "questions"} ${r.questions.join(", ")}.`}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** #/focus-paper-N: one practice paper on the shared sheet. */
export function FocusPaper({ id }) {
  return <PaperSheet paper={paperById[pageById[id].paper]} />;
}

/**
 * The timed sheet: ready (skipped when autoStart), then the clock and answers, then review and self-marking.
 * State is saved per paper.id in this browser. onRetake: called after a discard or retake instead of going back to ready.
 */
export function PaperSheet({ paper, autoStart = false, onRetake, crumbs = CRUMBS }) {
  const qs = useMemo(() => paper.questions.map((qid) => questionById[qid]), [paper]);
  const values = useMemo(() => Object.fromEntries(qs.map((q) => [q.id, computeQuestion(q)])), [qs]);
  const totalMs = paper.durationMinutes * 60000;
  const [S0] = useState(() => initial(paper, qs, autoStart));
  const slotMs = (paper.durationMinutes / paper.attempt) * 60000;

  const [phase, setPhase] = useState(S0.phase);
  const [timeUp, setTimeUp] = useState(S0.timeUp);
  const [resumed, setResumed] = useState(S0.resumed);
  const [answers, setAnswers] = useState(S0.answers);
  const [skipped, setSkipped] = useState(S0.skipped);
  const [marks, setMarks] = useState(S0.marks);
  const [elapsed, setElapsed] = useState(S0.elapsedMs);
  const [running, setRunning] = useState(autoStart);
  const [slotOver, setSlotOver] = useState(0); // slot number that just ended; 0 until one does
  const [saveInfo, setSaveInfo] = useState({ ok: true, at: "" });
  const [say, setSay] = useState({ n: 0, msg: autoStart ? `Paper started. ${paper.durationMinutes} minutes on the clock.` : "" });
  const [ask, dialog] = useConfirm();

  // Clock: ms used before this run, plus time since the run began. Reads Date.now, so ticks never drift.
  const base = useRef(S0.elapsedMs);
  const startedAt = useRef(autoStart ? Date.now() : 0);
  const elapsedNow = () => base.current + (startedAt.current ? Date.now() - startedAt.current : 0);
  const latest = useRef({});
  latest.current = { phase, timeUp, answers, skipped, marks };

  const announce = useCallback((msg) => setSay((s) => ({ n: s.n + 1, msg })), []);
  const okRef = useRef(true);
  const gone = useRef(false); // attempt cleared and the sheet is leaving: its unmount save must not write it back

  const persist = useCallback(() => {
    const L = latest.current;
    if (L.phase === "ready" || gone.current) return;
    // A drawn paper (mock) keeps its seed and question ids so a reload rebuilds the same sheet.
    const drawn = paper.seed == null ? {} : { seed: paper.seed, questionIds: paper.questions };
    const ok = saveAttempt(paper.id, { v: 1, phase: L.phase, elapsedMs: elapsedNow(), timeUp: L.timeUp, answers: L.answers, skipped: L.skipped, marks: L.marks, ...drawn });
    if (okRef.current !== ok) {
      okRef.current = ok;
      announce(ok ? "Saving works again." : NOT_SAVED);
    }
    setSaveInfo({ ok, at: hhmm() });
  }, [paper.id, paper.seed, paper.questions, announce]);

  // Debounced save after every edit and phase change.
  useEffect(() => {
    if (phase === "ready") return undefined;
    const t = setTimeout(persist, 400);
    return () => clearTimeout(t);
  }, [phase, answers, skipped, marks, timeUp, persist]);

  // Save on leave. A failed save also arms the leave prompt.
  useEffect(() => {
    const hide = () => persist();
    window.addEventListener("pagehide", hide);
    return () => {
      window.removeEventListener("pagehide", hide);
      persist();
    };
  }, [persist]);
  useEffect(() => {
    if (saveInfo.ok) return undefined;
    const guard = (e) => (e.preventDefault(), (e.returnValue = ""));
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [saveInfo.ok]);

  const lastLeft = useRef(Infinity);
  const lastSlot = useRef(Math.floor(S0.elapsedMs / slotMs)); // slot boundaries already passed
  const ticks = useRef(0);
  const endTime = useCallback(() => {
    base.current = totalMs;
    startedAt.current = 0;
    setElapsed(totalMs);
    setRunning(false);
    setTimeUp(true);
    announce("Time is up. Stop writing, finish the paper and mark yourself.");
  }, [totalMs, announce]);

  useEffect(() => {
    if (!running) return undefined;
    const t = setInterval(() => {
      const e = elapsedNow();
      if (e >= totalMs) return endTime();
      setElapsed((prev) => (Math.floor(prev / 1000) === Math.floor(e / 1000) ? prev : e));
      const left = Math.ceil((totalMs - e) / 60000);
      if ([10, 5, 1].includes(left) && left < lastLeft.current) announce(`${plural(left, "minute")} left.`);
      lastLeft.current = Math.min(lastLeft.current, left);
      // A slot boundary passed while the paper runs on: say so once. The last boundary is the paper's own time up.
      const slot = Math.floor(e / slotMs);
      if (slot > lastSlot.current) {
        lastSlot.current = slot;
        setSlotOver(slot);
        announce(slotUp(slot, paper));
      }
      if (++ticks.current >= 20) {
        ticks.current = 0;
        persist(); // every 5 s
      }
    }, 250);
    return () => clearInterval(t);
  }, [running, totalMs, slotMs, paper, endTime, announce, persist]);

  // Time up persists once the state has landed.
  useEffect(() => {
    if (timeUp) persist();
  }, [timeUp, persist]);

  const pause = () => {
    base.current = elapsedNow();
    startedAt.current = 0;
    setElapsed(base.current);
    setRunning(false);
  };
  const togglePause = () => {
    if (running) {
      pause();
      persist();
      announce("Timer paused. Answers are locked.");
    } else {
      startedAt.current = Date.now();
      setResumed(false);
      setRunning(true);
      announce("Timer running.");
    }
  };

  // Phase heading takes focus after a phase change, not on the first draw.
  const heading = useRef(null);
  const firstPhase = useRef(!autoStart); // autoStart: the sheet appears after a click elsewhere, so its heading takes focus at once
  useEffect(() => {
    if (firstPhase.current) {
      firstPhase.current = false;
      return;
    }
    heading.current?.focus();
  }, [phase]);

  const start = () => {
    base.current = 0;
    startedAt.current = Date.now();
    lastLeft.current = Infinity;
    lastSlot.current = 0;
    setSlotOver(0);
    setElapsed(0);
    setTimeUp(false);
    setResumed(false);
    setRunning(true);
    setPhase("exam");
    announce(`Paper started. ${paper.durationMinutes} minutes on the clock.`);
  };

  const reset = (say) => {
    base.current = 0;
    startedAt.current = 0;
    clearAttempt(paper.id);
    lastLeft.current = Infinity;
    lastSlot.current = 0;
    setSlotOver(0);
    setSaveInfo({ ok: true, at: "" });
    setRunning(false);
    setElapsed(0);
    setTimeUp(false);
    setResumed(false);
    setAnswers(Object.fromEntries(qs.map((q) => [q.id, q.parts.map(() => "")])));
    setSkipped({});
    setMarks(Object.fromEntries(qs.map((q) => [q.id, q.parts.map(() => 0)])));
    announce(say);
    if (onRetake) {
      gone.current = true;
      return onRetake();
    }
    setPhase("ready");
  };
  const startOver = async ({ title, body, confirm, say }) => {
    if (await ask({ title, body, confirm, cancel: "Keep it", danger: true })) reset(say);
  };

  const finish = async () => {
    if (!timeUp) {
      const blank = qs.filter((q) => !skipped[q.id] && !answers[q.id].some((t) => t.trim())).length;
      const body = `You still have ${clock(totalMs - elapsedNow())} on the clock. Finishing stops the timer and opens the model answers; you cannot return to writing.${blank ? ` ${plural(blank, "question")} not skipped and still blank.` : ""}`;
      if (!(await ask({ title: "Finish the paper?", body, confirm: "Finish and review", cancel: "Keep writing" }))) return;
    }
    pause();
    setPhase("review");
    announce("Paper finished. Compare each answer with the model answer and enter the marks you earned.");
  };

  const toggleSkip = (q, on) => {
    const next = { ...skipped };
    if (on) next[q.id] = true;
    else delete next[q.id];
    setSkipped(next);
    announce(ruleText(next));
  };
  const ruleText = (sk) => {
    const skippedN = qs.filter((q) => sk[q.id]).length;
    const attempted = qs.length - skippedN;
    if (attempted > paper.attempt) return `You are attempting ${attempted} questions. Only your best ${paper.attempt} will count; skip ${attempted - paper.attempt} or treat the extra as practice.`;
    if (attempted === paper.attempt) return `Attempting exactly ${paper.attempt}, as the exam asks.`;
    return `You skipped ${skippedN}: at most ${attempted * (paper.totalMarks / paper.attempt)} marks are available.`;
  };

  const locked = timeUp || !running;
  const finishBtn = useRef(null);
  const wasUp = useRef(timeUp);
  useEffect(() => {
    if (timeUp && !wasUp.current && phase === "exam") finishBtn.current?.focus(); // a locked sheet cannot keep focus
    wasUp.current = timeUp;
  }, [timeUp, phase]);

  // Sticky status bar from 40rem (css): publish its height so jumps land clear of it.
  const bar = useRef(null);
  useLayoutEffect(() => {
    const el = bar.current;
    if (phase !== "exam" || !el) return undefined;
    const root = document.documentElement;
    const sync = () => root.style.setProperty("--tabs-h", getComputedStyle(el).position === "sticky" ? `${el.offsetHeight}px` : "0px");
    sync();
    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(sync);
    ro?.observe(el);
    return () => {
      ro?.disconnect();
      root.style.setProperty("--tabs-h", "0px");
    };
  }, [phase]);

  const phaseHeading = (text) => (
    <h2 ref={heading} tabIndex={-1}>
      {text}
    </h2>
  );

  const answered = (q) => !skipped[q.id] && answers[q.id].some((t) => t.trim());
  const skippedN = qs.filter((q) => skipped[q.id]).length;
  // Slot plan from the old core's pacing(): which 18-minute slot the clock is in and whether the answers keep up. Whole minutes, not live.
  const pace = pacing(elapsed, qs.filter(answered).length, { minutes: paper.durationMinutes, slotMinutes: slotMs / 60000 });
  const paceText = `Slot ${pace.slot} of ${paper.attempt}: minutes ${pace.slotStartMin} to ${pace.slotEndMin}, ${plural(Math.ceil(pace.slotLeftMs / 60000), "minute")} left in this slot. You are ${PACE[pace.status]}.`;

  return (
    <div className="page focus">
      <Crumb items={crumbs} />
      <h1 tabIndex={-1}>{paper.title}</h1>
      <p role="status" className="sr-only">
        <span key={say.n}>{say.msg}</span>
      </p>

      {phase === "ready" ? (
        <>
          <PaperRules paper={paper} count={qs.length} headingId="fp-rules-h" headingRef={heading} />
          <section id="start" className="fo-group" aria-labelledby="fp-start-h">
            <h2 id="fp-start-h">Start</h2>
            <p>The clock starts when you press Start. You can pause it; answers are locked while it is paused. Your answers are saved in this browser, so you can leave and come back.</p>
            <p>
              <button type="button" className="ctl fo-primary" onClick={start}>
                Start the paper
              </button>
            </p>
          </section>
        </>
      ) : null}

      {phase === "exam" ? (
        <>
          {phaseHeading("Paper in progress")}
          <div className="fp-bar" role="group" aria-label="Paper status" ref={bar}>
            <output className="fp-clock" role="timer" aria-live="off" aria-label="Time remaining">
              {clock(totalMs - elapsed)}
            </output>
            {timeUp ? null : (
              <button type="button" className="ctl" onClick={togglePause}>
                {running ? "Pause timer" : "Resume timer"}
              </button>
            )}
            <span className="fp-counts">{`${qs.filter(answered).length} answered, ${skippedN} skipped.`}</span>
            <button ref={finishBtn} type="button" className="ctl fo-primary" onClick={finish}>
              Finish and review
            </button>
            <button type="button" className="ctl" onClick={() => startOver({ title: "Discard this attempt?", body: "Your answers and the timer are deleted from this browser. This cannot be undone.", confirm: "Discard attempt", say: "Attempt discarded. The paper is ready to start again." })}>
              Discard attempt
            </button>
            <span className={saveInfo.ok ? "fp-save" : "fp-save fo-warn"}>{saveInfo.ok ? (saveInfo.at ? `Saved ${saveInfo.at}` : "") : NOT_SAVED}</span>
          </div>
          {paper.seed == null ? null : <p className="fp-note">{`Paper number ${paper.seed}. Type it on the mock exam page to get this paper again.`}</p>}
          <p className="fp-rule">{ruleText(skipped)}</p>
          {timeUp ? null : <p className="fp-pace">{paceText}</p>}
          {slotOver && !timeUp ? <p className="fp-slot">{slotUp(slotOver, paper)}</p> : null}
          {timeUp ? (
            <p role="alert" className="fp-timeup">{`Time is up: ${paper.durationMinutes} minutes used. Stop writing and finish the paper to mark yourself.`}</p>
          ) : null}
          {!timeUp && !running ? (
            <p role="status" className="fp-note">
              {resumed ? `Welcome back. The timer is paused at ${clock(elapsed)}. Resume when you are ready to write.` : `Timer paused at ${clock(elapsed)}. Answers are locked until you resume.`}
            </p>
          ) : null}
          <fieldset className="fp-sheet" disabled={locked}>
            <legend className="sr-only">Answer sheet</legend>
            <ol className="fp-qs">
              {qs.map((q, n) => {
                const off = Boolean(skipped[q.id]);
                return (
                  <li key={q.id} className={off ? "fp-q is-skipped" : "fp-q"}>
                    <section id={`q${n + 1}`} aria-labelledby={`${q.id}-fh`}>
                      <h3 id={`${q.id}-fh`}>
                        {`Question ${n + 1}`}
                        <MarksPill n={q.marks} />
                        <span className="marks-pill">{KIND[q.kind] ?? q.kind}</span>
                      </h3>
                      <p className="fq-prompt">
                        <MathText text={q.prompt} />
                      </p>
                      {q.parts.map((p, i) => (
                        <div key={i} className="fp-part">
                          <Ask p={p} i={i} />
                          <AnswerField
                            label={`Your answer to question ${n + 1}, part (${letter(i)})`}
                            value={answers[q.id][i]}
                            disabled={off}
                            onChange={(v) => setAnswers((a) => ({ ...a, [q.id]: a[q.id].map((t, k) => (k === i ? v : t)) }))}
                          />
                        </div>
                      ))}
                      <div className="fo-skip">
                        <input id={`${q.id}-skip`} type="checkbox" className="fo-check" checked={off} onChange={(e) => toggleSkip(q, e.target.checked)} />
                        <label htmlFor={`${q.id}-skip`}>{`Skip question ${n + 1} (you attempt any ${paper.attempt} of ${qs.length})`}</label>
                      </div>
                    </section>
                  </li>
                );
              })}
            </ol>
          </fieldset>
        </>
      ) : null}

      {phase === "review" ? (
        <>
          {phaseHeading("Review and mark yourself")}
          <p>{`Compare each answer with the model answer and the marking scheme, then enter the marks you earned for every part. The best ${paper.attempt} of the questions you attempted count.`}</p>
          <p className="fp-scoreline" role="status">
            Score: <output>{`${paperScore(paper, { skipped, marks })} of ${paper.totalMarks}`}</output>
          </p>
          <LostTopics paper={paper} skipped={skipped} marks={marks} />
          <div className="fp-actions">
            <button type="button" className="ctl" onClick={() => startOver({ title: "Retake this paper?", body: "Your answers, marks and score for this paper are deleted from this browser. This cannot be undone.", confirm: "Retake paper", say: "Paper reset. It is ready to start again." })}>
              Retake this paper
            </button>
            <Link className="ctl fo-link" to="/focus">
              Back to the focus topics
            </Link>
          </div>
          {qs.map((q, n) => {
            const off = Boolean(skipped[q.id]);
            return (
              <section key={q.id} id={`q${n + 1}`} className="fq" aria-labelledby={`${q.id}-rh`}>
                <h3 id={`${q.id}-rh`}>
                  {`Question ${n + 1}`}
                  <span className="marks-pill">{off ? "Skipped" : `${questionMarks(q, marks[q.id])} of ${q.marks}`}</span>
                  <span className="marks-pill">{KIND[q.kind] ?? q.kind}</span>
                </h3>
                <p className="fq-prompt">
                  <MathText text={q.prompt} />
                </p>
                {off ? <p className="fp-note">You skipped this question. The model answer is shown for practice and is not marked.</p> : null}
                <ol className="fq-parts">
                  {q.parts.map((p, i) => {
                    const mine = answers[q.id][i];
                    return (
                      <li key={i} className="exam-part">
                        <Ask p={p} i={i} />
                        <p className="fo-lab">Your answer</p>
                        {mine.trim() ? <p className="fp-yours">{mine}</p> : <p className="fp-yours is-empty">No answer written.</p>}
                        <p className="fo-lab">Model answer</p>
                        <ModelAnswer q={q} i={i} values={values[q.id]} />
                        {off ? null : (
                          <MarkField
                            label={`Marks you earned for question ${n + 1}, part (${letter(i)}), out of ${p.marks}`}
                            value={marks[q.id][i]}
                            max={p.marks}
                            onChange={(v) => setMarks((m) => ({ ...m, [q.id]: m[q.id].map((x, k) => (k === i ? v : x)) }))}
                          />
                        )}
                      </li>
                    );
                  })}
                </ol>
                <SchemeAndMistakes q={q} />
              </section>
            );
          })}
        </>
      ) : null}
      {dialog}
    </div>
  );
}
