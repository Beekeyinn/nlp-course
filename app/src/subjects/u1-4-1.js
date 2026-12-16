// 1.4.1 binding (walk subject, no core: plain counting). Raw integers at top level; values.s = display strings (word list, sentence), the only string values. No values.f: every number is a whole count.
const SENTENCE = "Every student read a book";
const STUDENTS = 3; // worked example class size
const READINGS = ["shared", "each"];

// Books a reading needs: shared = one book for all; each = one per student.
const books = (reading, students) => (reading === "shared" ? 1 : students);

// Compute input differs from the worked class size, so the answer cannot be recalled.
const ALT = { students: 5 };

export function bind() {
  const shared = books("shared", STUDENTS);
  const each = books("each", STUDENTS);

  const alt = {
    once: books("shared", ALT.students), // mistake: report the shared count, not the difference
    right: books("each", ALT.students) - books("shared", ALT.students),
    each: books("each", ALT.students), // mistake: forget the shared reading already has a book
    plus: books("each", ALT.students) + books("shared", ALT.students), // mistake: add instead of subtract
  };

  const words = SENTENCE.split(" ");
  const values = {
    students: STUDENTS,
    words: words.length,
    readings: READINGS.length,
    shared,
    each,
    extra: each - shared,
    alt,
    s: { sentence: SENTENCE, words: words.join(", ") },
  };

  // Ascending, so the correct value sits at index 1 (text answer: 1) for this input.
  const options = [alt.once, alt.right, alt.each, alt.plus].sort((a, b) => a - b);

  return { values, compute: { input: { ...ALT }, options, labels: { students: "students" } } };
}
