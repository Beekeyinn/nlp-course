// Heading numbers for the subject page, derived at render time. Never typed into content.

/** "u4-2-1" -> "4.2.1" for Units 1-4 and 6-9; null for any other id (Unit 5 renders unchanged until its session widens this). */
export function subjectNumber(subjectId) {
  const m = /^u([1-46-9])-(\d+)-(\d+)$/.exec(subjectId ?? "");
  return m ? `${m[1]}.${m[2]}.${m[3]}` : null;
}

/** Sub-topic number inside section `secNo` (1-based position among rendered sections): "1.2". */
export const subTopicNumber = (secNo, index) => `${secNo}.${index + 1}`;
