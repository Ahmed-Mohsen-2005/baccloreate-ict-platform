import { describe, expect, it } from "vitest";
import { FILE_COLUMNS, isBlank, questionStats, readQuestionFile, readTerms, tidy, toFileRow } from "@/lib/questions";

const row = (o: Partial<Record<(typeof FILE_COLUMNS)[number], unknown>>) => ({ "Question Text": "Q?", ...o });
const read = (...rows: Record<string, unknown>[]) => readQuestionFile([...FILE_COLUMNS], rows);
const mcq = { "Question Type": "Multiple Choice", "Option 1": "a", "Option 2": "b", "Option 3": "c" };

describe("the teacher's quiz file", () => {
  it("reads every question type", () => {
    const f = read(
      row({ ...mcq, "Correct Answer": 3, "Time in seconds": 45, "Answer explanation": "why" }),
      row({ ...mcq, "Question Type": "checkbox", "Correct Answer": "1, 3" }),
      row({ "Question Type": "Fill-in-the-Blank", "Option 1": 2, "Option 2": "٢" }),
      row({ "Question Type": "Fill in the blank", "Correct Answer": "public key | Public-Key" }),
      row({ "Question Type": "Open-Ended", "Answer explanation": "model" }),
    );
    expect(f.issues).toEqual([]);
    expect(f.drafts.map((d) => [d.type, d.answer, d.seconds])).toEqual([
      ["mcq", { correct: [2] }, 45],
      ["multi", { correct: [0, 2] }, 60],
      ["fill", { accept: ["2", "٢"] }, 60],
      ["fill", { accept: ["public key", "Public-Key"] }, 60],
      ["open", {}, 60],
    ]);
    expect(f.edition).toBe("en");
  });
  it("names the row and the reason when a question cannot be used", () => {
    const f = read(
      row({ "Question Type": "Essay" }),
      row({ ...mcq }),
      row({ ...mcq, "Correct Answer": 4 }),
      row({ ...mcq, "Correct Answer": "1,2" }),
      row({ ...mcq, "Option 2": "", "Correct Answer": 1 }),
      row({ "Question Type": "Multiple Choice", "Option 1": "a", "Correct Answer": 1 }),
      row({ ...mcq, "Question Text": "", "Correct Answer": 1 }),
      row({ ...mcq, "Correct Answer": 1, "Image Link": "https://x" }),
    );
    expect(f.issues.map((i) => [i.row, i.code, i.blocking])).toEqual([
      [2, "type", true], [3, "noAnswer", true], [4, "answerRange", true], [5, "oneAnswer", true], [6, "gap", true], [7, "fewOptions", true], [8, "noText", true], [9, "image", false],
    ]);
    expect(f.drafts).toHaveLength(1);
  });
  it("spots Arabic files, Arabic digits and missing columns", () => {
    const f = read(row({ ...mcq, "Question Text": "ما هو؟", "Correct Answer": "٢" }));
    expect(f.edition).toBe("ar");
    expect(f.drafts[0]!.answer).toEqual({ correct: [1] });
    expect(readQuestionFile(["Name"], [{ Name: "x" }]).missing).toEqual(["Question Text", "Question Type"]);
  });
  it("exports what it can import again", () => {
    const first = read(row({ ...mcq, "Correct Answer": 2 }), row({ ...mcq, "Question Type": "Checkbox", "Correct Answer": "1,2" }), row({ "Question Type": "Fill-in-the-Blank", "Correct Answer": "x|y" })).drafts;
    const again = read(...first.map((d) => Object.fromEntries(toFileRow(d).map((v, i) => [FILE_COLUMNS[i]!, v]))));
    expect(again.drafts).toEqual(first);
  });
});

it("reads key terms from a pasted table or typed lines", () => {
  const r = readTerms("Firewall\tBlocks traffic\tجدار حماية\n\nMFA | Two factors\nalone");
  expect(r.terms.map((t) => [t.term_en, t.definition_en, t.term_ar])).toEqual([["Firewall", "Blocks traffic", "جدار حماية"], ["MFA", "Two factors", ""]]);
  expect(r.bad).toEqual([4]);
});

it("small helpers", () => {
  expect([isBlank(null), isBlank({ pick: [] }), isBlank({ text: " " }), isBlank({ pick: [0] })]).toEqual([true, true, true, false]);
  expect([tidy("12.50"), tidy(null), tidy(0.1 + 0.2)]).toEqual([12.5, 0, 0.3]);
  expect(questionStats([{ question_id: "a", correct: true }, { question_id: "a", correct: false }, { question_id: "b", correct: null }])).toEqual(new Map([["a", { right: 1, total: 2 }]]));
});
