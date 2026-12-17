import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { pageById } from "../../../js/curriculum.js";
import { isImportantSubject } from "../../../js/importance.js";
import { Check } from "../sections/Check.jsx";
import { Exam } from "../sections/Exam.jsx";
import { Practise } from "../sections/Practise.jsx";
import { SeeIt } from "../sections/SeeIt.jsx";
import { TitleRow } from "../shell/ImportantTag.jsx";
import { isLoadFailure, reloadPage } from "../shell/loadFailure.js";
import { SubjectPage } from "../subject/SubjectPage.jsx";
import { takeCarry } from "./unitFocus.js";

// Intuition renders its figure without Suspense: wrap a lazy one here. Cached so identity stays stable across renders.
const SUSPENDED = new WeakMap();
function suspended(Lazy) {
  if (!Lazy) return undefined;
  let Wrapped = SUSPENDED.get(Lazy);
  if (!Wrapped) {
    Wrapped = function IntuitionFigure(props) {
      return (
        <Suspense fallback={<p role="status">Loading figure…</p>}>
          <Lazy {...props} />
        </Suspense>
      );
    };
    SUSPENDED.set(Lazy, Wrapped);
  }
  return Wrapped;
}

// Rejections may be falsy or non-Error: always yield a readable message.
const messageOf = (e) => (e instanceof Error && e.message ? e.message : String((e && (e.message ?? e)) || "Unknown error"));

/** Loads one migrated subject (text module + binding) and renders its page. Parent keys it by id. */
export function SubjectView({ id, entry }) {
  const [attempt, setAttempt] = useState(0);
  const key = `${id}#${attempt}`;
  const [res, setRes] = useState({ key: "", subject: null, bound: null, error: null });
  const h1El = useRef(null);
  const focusH1 = useRef(false); // heading or retry button unmounts: carry keyboard focus to the heading that replaces it
  const entryRef = useRef(entry);
  entryRef.current = entry; // inline entry objects must not retrigger the load

  useEffect(() => {
    let live = true; // an old id's or unmounted load must never set state
    const { load } = entryRef.current;
    (async () => {
      const mod = await load(); // R72: resolves { subject, bind }; a failed text or bind import rejects here
      if (!mod?.subject) throw new Error("The subject text has no subject export.");
      if (typeof mod.bind !== "function") throw new Error("The subject has no bind function.");
      // R58: the page h1 and labels use the curriculum title, so they never disagree with nav/breadcrumb.
      return { subject: { ...mod.subject, title: pageById[id]?.title ?? mod.subject.title }, bound: mod.bind(mod.subject) };
    })().then(
        (r) => {
          if (!live) return;
          focusH1.current ||= document.activeElement === h1El.current;
          setRes({ key, subject: r.subject, bound: r.bound, error: null });
        },
        (error) => live && setRes({ key, subject: null, bound: null, error }),
      );
    return () => {
      live = false;
    };
  }, [key, id]);

  const loading = res.key !== key;

  // The lazy fallback's h1 held focus when the chunk arrived: queue the same hand-over as for a retry.
  useEffect(() => {
    if (takeCarry()) focusH1.current = true;
  }, []);

  useEffect(() => {
    if (!focusH1.current) return;
    focusH1.current = false;
    const h1 = document.querySelector("main h1") ?? document.querySelector("h1");
    if (h1) {
      h1.tabIndex = -1;
      h1.focus({ preventScroll: true });
    }
  });

  const { subject, bound } = res;
  const figures = useMemo(() => ({ intuition: suspended(entry.figures?.intuition) }), [entry]);
  const sections = useMemo(() => {
    if (!subject || !bound) return {};
    const values = bound.values;
    const s = {};
    if (subject.seeIt && entry.figures?.see) {
      s.see = <SeeIt steps={subject.seeIt.steps} Figure={entry.figures.see} values={values} label={`${subject.title}: step by step`} />;
    }
    if (Array.isArray(subject.check) && subject.check.length) {
      s.check = <Check questions={subject.check} values={values} compute={bound.compute ?? null} />;
    }
    if (Array.isArray(subject.exam) && subject.exam.length) s.exam = <Exam items={subject.exam} values={values} />;
    if (subject.trainer) s.practise = <Practise trainer={subject.trainer} values={values} />;
    return s;
  }, [subject, bound, entry]);

  if (!loading && !res.error && subject) {
    return <SubjectPage key={subject.id} subject={subject} bound={bound} figures={figures} sections={sections} />;
  }

  return (
    <div className="page">
      <TitleRow important={isImportantSubject(id)}>
        <h1 tabIndex={-1} ref={h1El}>
          {pageById[id]?.title ?? id}
        </h1>
      </TitleRow>
      {loading ? (
        <p role="status">Loading…</p>
      ) : (
        <div role="alert">
          <p>This subject could not be loaded.</p>
          <p>
            <code>{messageOf(res.error)}</code>
          </p>
          <button
            type="button"
            className="ctl"
            onClick={() => {
              focusH1.current = true;
              setAttempt((a) => a + 1);
            }}
          >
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
      )}
    </div>
  );
}
