import { describe, it, expect } from "vitest";
import { serializeToMarkdown } from "./spec-forge-markdown";
import type { UserStory } from "@/types/spec-forge";

const sampleStories: UserStory[] = [
  {
    id: "US-1",
    title: "사용자는 할 일을 추가할 수 있다",
    acceptanceCriteria: [
      { id: "AC-1-1", text: "제목 입력 후 저장 시 목록에 나타난다", isAmbiguous: false },
      { id: "AC-1-2", text: "빈 제목은 저장되지 않는다", isAmbiguous: false },
    ],
    testCases: [
      {
        id: "TC-001",
        title: "할 일 추가 성공",
        precondition: "앱이 실행 중이다",
        steps: "1. 제목 입력\n2. 저장 클릭",
        expectedResult: "목록에 항목이 추가된다",
      },
      {
        id: "TC-002",
        title: "빈 제목 거부",
        precondition: "앱이 실행 중이다",
        steps: "1. 빈 제목으로 저장 클릭",
        expectedResult: "저장되지 않는다",
      },
    ],
  },
];

describe("serializeToMarkdown", () => {
  it("includes User Story title and id", () => {
    const md = serializeToMarkdown(sampleStories);
    expect(md).toContain("US-1");
    expect(md).toContain("사용자는 할 일을 추가할 수 있다");
  });

  it("includes all acceptance criteria", () => {
    const md = serializeToMarkdown(sampleStories);
    expect(md).toContain("AC-1-1");
    expect(md).toContain("제목 입력 후 저장 시 목록에 나타난다");
    expect(md).toContain("AC-1-2");
    expect(md).toContain("빈 제목은 저장되지 않는다");
  });

  it("includes test case table with all columns", () => {
    const md = serializeToMarkdown(sampleStories);
    expect(md).toContain("TC-001");
    expect(md).toContain("할 일 추가 성공");
    expect(md).toContain("앱이 실행 중이다");
    expect(md).toContain("목록에 항목이 추가된다");
  });

  it("returns a string with markdown table syntax", () => {
    const md = serializeToMarkdown(sampleStories);
    expect(md).toContain("|");
    expect(md).toContain("---");
  });

  it("handles multiple stories", () => {
    const twoStories: UserStory[] = [
      ...sampleStories,
      {
        id: "US-2",
        title: "사용자는 할 일을 삭제할 수 있다",
        acceptanceCriteria: [{ id: "AC-2-1", text: "삭제 클릭 시 목록에서 사라진다", isAmbiguous: false }],
        testCases: [{ id: "TC-003", title: "삭제 성공", precondition: "항목이 존재한다", steps: "삭제 클릭", expectedResult: "항목이 제거된다" }],
      },
    ];
    const md = serializeToMarkdown(twoStories);
    expect(md).toContain("US-2");
    expect(md).toContain("사용자는 할 일을 삭제할 수 있다");
  });

  it("marks ambiguous AC", () => {
    const storiesWithAmbiguous: UserStory[] = [
      {
        ...sampleStories[0],
        acceptanceCriteria: [
          { id: "AC-1-1", text: "시스템이 빠르게 응답해야 한다", isAmbiguous: true },
        ],
      },
    ];
    const md = serializeToMarkdown(storiesWithAmbiguous);
    expect(md).toContain("⚠️");
  });
});
