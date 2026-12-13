// Shared text patterns and page helpers for e2e lints.

// Slide/lecture/class-material wording that must not reach students.
export const SLIDE_REF = /\b(slides?|lecture(s|r)?|class[ _]materials?|not covered in (the )?slides)\b/i;

// References to the class's sample exam (the 21.11.2025 paper and its six questions).
export const EXAM_REF = /\bsample (paper|exam)\b|\bexam Q[1-6]\b|\(Q[1-6]\)|\bQ[1-6] (in|of) the\b/i;

// The site's own titles that contain "sample" wording: the "Sample papers" feature and "sample questions" headings.
// Removed from text before the reference lints run; nothing else is exempt.
export const ALLOWED_TITLES = [/\bSample papers\b/g, /\bsample questions\b/gi];

// Raw TeX left in prose: $...$ pairs, or a lone $ touching \ _ or ^.
export const RAW_TEX = /\$[^$\s][^$]*\$|\$[\\_^]|[\\_^]\$/;

// Navigation chrome: sections bar, breadcrumbs, prev/next links, footer, sidebar. Hidden while a lint reads text.
const CHROME = "nav, footer, aside, .pagenav, .crumbs, .foot-links, .sidebar";
// Extra nodes skipped by the raw-TeX lint: rendered math, code, and form controls.
const MATH_CODE = ".katex, code, input, textarea";

/**
 * Visible student text of root (default main): chrome hidden during the read, and math, code and form controls too when math is true.
 * innerText already leaves out closed <details> and hidden panels.
 */
export function visibleText(page, root = "main", { math = false } = {}) {
  return page.evaluate(
    ({ root, skip }) => {
      const el = document.querySelector(root);
      if (!el) return "";
      const hidden = [...el.querySelectorAll(skip)];
      const saved = hidden.map((n) => n.style.display);
      hidden.forEach((n) => (n.style.display = "none"));
      try {
        return el.innerText;
      } finally {
        hidden.forEach((n, i) => (n.style.display = saved[i]));
      }
    },
    { root, skip: math ? `${CHROME}, ${MATH_CODE}` : CHROME },
  );
}

/** Slide or sample-exam wording in text, after the allowed titles are removed. Returns unique matches. */
export function refHits(text) {
  const clean = ALLOWED_TITLES.reduce((t, re) => t.replace(re, " "), text);
  const hits = [];
  for (const re of [SLIDE_REF, EXAM_REF]) {
    for (const m of clean.matchAll(new RegExp(re.source, "gi"))) hits.push(m[0]);
  }
  return [...new Set(hits)];
}

/** Lines of text that carry slide or sample-exam wording (trimmed, 120 chars), for failure messages. */
export function refLines(text) {
  const clean = ALLOWED_TITLES.reduce((t, re) => t.replace(re, " "), text);
  return clean
    .split("\n")
    .filter((l) => SLIDE_REF.test(l) || EXAM_REF.test(l))
    .map((l) => l.trim().slice(0, 120));
}

/** Lines of text that look like raw TeX (trimmed, 120 chars). */
export function rawTexLines(text) {
  return text
    .split("\n")
    .filter((l) => RAW_TEX.test(l))
    .map((l) => l.trim().slice(0, 120));
}

/**
 * Opens everything a student could click inside root, so hidden text reaches the lint: every details, every beat button,
 * every data-flow box, and every enabled "Reveal ..." button. Bounded: at most `max` clicks and 4 rounds.
 * Returns the number of clicks made.
 */
export function expandReveals(page, root, { max = 80 } = {}) {
  return page.evaluate(
    ({ root, max }) => {
      const r = document.querySelector(root);
      if (!r) return 0;
      const openDetails = () => r.querySelectorAll("details").forEach((d) => (d.open = true));
      let clicks = 0;
      for (let round = 0; round < 4 && clicks < max; round++) {
        openDetails();
        const first = round === 0; // beats and data-flow boxes are clicked once; reveals repeat until exhausted
        const targets = [
          ...(first ? r.querySelectorAll(".beat-btn, [data-df-box]") : []),
          ...[...r.querySelectorAll("button")].filter(
            (b) => /^Reveal\b/.test(b.textContent.trim()) && !b.disabled && b.getAttribute("aria-disabled") !== "true",
          ),
        ];
        if (targets.length === 0) break;
        for (const t of targets) {
          if (clicks >= max) break;
          t.click();
          clicks++;
        }
      }
      openDetails();
      return clicks;
    },
    { root, max },
  );
}
