import { useEffect } from "react";
import { Navigate } from "react-router";
import { MOCK_OLD_PAGE, MOCK_PAGE } from "../../../../js/focus/mockIds.js";
import { carry } from "../unitFocus.js";
import { FocusGroup, FocusOverview, FocusPapers } from "./FocusIndex.jsx";
import { FocusMock } from "./FocusMock.jsx";
import { FocusPaper } from "./FocusPaper.jsx";
import { FocusTopic } from "./FocusTopic.jsx";
import { focusView } from "./ids.js";
import "./focus.css";

// The old mock exam address keeps working: it lands on the new page.
const MockAlias = () => <Navigate to={`/${MOCK_PAGE}`} replace />;
const VIEWS = { overview: FocusOverview, group: FocusGroup, papers: FocusPapers, topic: FocusTopic, paper: FocusPaper, mock: FocusMock };

/** One Exam focus page by id (lazy: it holds the question bank and the live-value code). section = element id to scroll to. */
export function FocusRoute({ id, section }) {
  const View = id === MOCK_OLD_PAGE ? MockAlias : VIEWS[focusView(id)];
  // The Loading h1 held focus when it unmounted: carry it to this page's h1.
  useEffect(() => {
    if (!carry.v) return;
    carry.v = false;
    const h1 = document.querySelector("main h1");
    h1?.focus({ preventScroll: true });
  }, [id]);
  // Deep link #/focus-qkv/q2: bring that block into view once the page is drawn.
  useEffect(() => {
    if (section) document.getElementById(section)?.scrollIntoView();
  }, [id, section]);
  return View ? <View id={id} /> : null;
}
