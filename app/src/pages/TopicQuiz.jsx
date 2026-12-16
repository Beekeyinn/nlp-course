import { useEffect, useRef, useState } from "react";
import { pageById, topicById } from "../../../js/curriculum.js";
import { isImportantTopic } from "../../../js/importance.js";
import { progress } from "../../../js/ui/progress.js";
import { TitleRow } from "../shell/ImportantTag.jsx";
import { isLoadFailure, reloadPage } from "../shell/loadFailure.js";
import { Check } from "../sections/Check.jsx";
import { SourceCount, TopicRef } from "./TopicRef.jsx";
import { SectionBoundary } from "../subject/SectionBoundary.jsx";
import { registry } from "../subjects/registry.js";
import { takeCarry } from "./unitFocus.js";
import "../sections/check.css";

/** Default loader. Registry entry = { load() -> { subject, bind }, figures }; absent = not migrated (null). */
async function defaultLoad(subjectId) {
  const entry = Object.hasOwn(registry, subjectId) ? registry[subjectId] : null;
  if (!entry) return null;
  const mod = await entry.load();
  if (!mod?.subject) return null;
  return { subject: mod.subject, bound: mod.bind(mod.subject) };
}

// Rejections may be falsy or non-Error: always yield an Error with a message.
const toError = (e) => (e instanceof Error && e.message ? e : new Error((e && String(e.message ?? e)) || "Questions could not be loaded."));

const hasChecks = (it) => Array.isArray(it.subject?.check) && it.subject.check.length > 0;

/** Check questions of every subject in a topic, in subject order, with one combined result. */
export function TopicQuiz({ topicId, load = defaultLoad }) {
  const topic = topicById[topicId];
  const ids = topic?.subjectIds ?? [];
  const [attempt, setAttempt] = useState(0);
  const key = `${topicId}#${attempt}`;
  const [res, setRes] = useState({ key: "", items: [], error: null });
  const [rights, setRights] = useState({}); // subjectId -> right count, set once that subject is fully answered
  const h1El = useRef(null);
  const retryFocus = useRef(false); // Try again button unmounts: keep focus on the page heading
  const loadRef = useRef(load);
  loadRef.current = load; // inline loader must not retrigger the effect

  useEffect(() => {
    let live = true;
    setRights({});
    Promise.all(
      ids.map(async (id) => {
        const r = await loadRef.current(id);
        return { id, subject: r?.subject ?? null, bound: r?.bound ?? null };
      }),
    ).then(
      (items) => live && setRes({ key, items, error: null }),
      (error) => live && setRes({ key, items: [], error: toError(error) }),
    );
    return () => {
      live = false;
    };
    // ids derives from topicId, which is already in key.
  }, [key]);

  const loading = res.key !== key;
  const counted = res.items.filter(hasChecks);
  const total = counted.reduce((s, it) => s + it.subject.check.length, 0);
  const all = counted.length > 0 && counted.every((it) => rights[it.id] !== undefined);
  const right = counted.reduce((s, it) => s + (rights[it.id] ?? 0), 0);

  // The lazy fallback's h1 held focus when the chunk arrived: keep focus on this page's heading.
  useEffect(() => {
    if (takeCarry()) retryFocus.current = true;
  }, []);

  useEffect(() => {
    if (!retryFocus.current) return;
    retryFocus.current = false;
    h1El.current?.focus();
  });

  // Old storage shape nlp.checks[topicId] = { right, total }; never marks a subject studied.
  useEffect(() => {
    if (all) progress.setCheck(topicId, right, total);
  }, [all, right, total, topicId]);

  if (!topic) {
    return (
      <div className="page topic-quiz">
        <h1>Check</h1>
        <p role="alert">This quiz does not exist.</p>
      </div>
    );
  }

  return (
    <div className="page topic-quiz">
      <header className="quiz-head">
        <TitleRow important={isImportantTopic(topicId)}>
          <h1 tabIndex={-1} ref={h1El}>
            {topic.title} · Check
            <SourceCount topicId={topicId} />
          </h1>
        </TitleRow>
        <TopicRef topicId={topicId} />
      </header>
      {loading ? (
        <p role="status">Loading questions…</p>
      ) : res.error ? (
        <div role="alert" className="quiz-error">
          <p>Questions could not be loaded.</p>
          <p>
            <code>{String(res.error.message ?? res.error)}</code>
          </p>
          <button type="button" className="ctl" onClick={() => {
              retryFocus.current = true;
              setAttempt((a) => a + 1);
            }}>
            Try again
          </button>
          {isLoadFailure(res.error) ? (
            <>
              {" "}
              <button type="button" className="ctl" onClick={reloadPage}>
                Reload the page
              </button>
            </>
          ) : null}
        </div>
      ) : (
        <>
          {res.items.map((it) => (
            <section key={it.id} className="quiz-subject" aria-labelledby={`${it.id}-quiz-h`}>
              <h2 id={`${it.id}-quiz-h`}>{pageById[it.id]?.title ?? it.subject?.title ?? it.id}</h2>
              {it.subject ? (
                <SectionBoundary id={it.id}>
                  <Check
                    questions={it.subject.check}
                    values={it.bound?.values}
                    compute={it.bound?.compute ?? null}
                    onComplete={(r) => setRights((p) => ({ ...p, [it.id]: r }))}
                    onReset={() =>
                      setRights((p) => {
                        const rest = { ...p };
                        delete rest[it.id];
                        return rest;
                      })
                    }
                  />
                </SectionBoundary>
              ) : (
                <p className="quiz-empty">Questions for this subject are not on the new site yet.</p>
              )}
            </section>
          ))}
          {all ? (
            <div className="quiz-result">
              <span className="quiz-result-label" aria-hidden="true">
                Topic result
              </span>
              <p role="status" aria-label="Topic result" className="quiz-score">
                {`${right} of ${total} correct`}
              </p>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
