// TopicQuiz default loader when a migrated module has no subject export: that subject gets the "not on the new site" note.
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { pageById, topicById } from "../../../js/curriculum.js";

vi.mock("../../../js/units/u4/text/u4-2-2.js", () => ({ subject: undefined })); // module with no subject

const { TopicQuiz } = await import("./TopicQuiz.jsx");

describe("TopicQuiz default loader (R52)", () => {
  it("a module without a subject export gives null for that subject only", async () => {
    render(<TopicQuiz topicId="u4-2" />);
    const broken = await screen.findByRole("region", { name: pageById["u4-2-2"].title });
    expect(within(broken).getByText("Questions for this subject are not on the new site yet.")).toBeInTheDocument();
    expect(within(broken).queryByRole("group")).toBeNull();
    const other = await screen.findByRole("region", { name: pageById["u4-2-1"].title });
    expect(within(other).getAllByRole("group").length).toBeGreaterThan(0);
    expect(topicById["u4-2"].subjectIds).toContain("u4-2-2");
  });
});
