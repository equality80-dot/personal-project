import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ResultHeader } from "./result-header";
import type { UserStory } from "@/types/spec-forge";

const sampleStories: UserStory[] = [
  {
    id: "US-1",
    title: "할 일 추가",
    acceptanceCriteria: [{ id: "AC-1-1", text: "저장 시 나타난다", isAmbiguous: false }],
    testCases: [{ id: "TC-001", title: "추가 성공", precondition: "실행 중", steps: "저장", expectedResult: "나타난다" }],
  },
];

describe("ResultHeader", () => {
  it("renders download and reset buttons", () => {
    render(<ResultHeader stories={sampleStories} onReset={vi.fn()} />);
    expect(screen.getByRole("button", { name: /.md 다운로드/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /새로 시작/i })).toBeInTheDocument();
  });

  it("calls onReset when 새로 시작 is clicked", async () => {
    const user = userEvent.setup();
    const onReset = vi.fn();
    render(<ResultHeader stories={sampleStories} onReset={onReset} />);
    await user.click(screen.getByRole("button", { name: /새로 시작/i }));
    expect(onReset).toHaveBeenCalledOnce();
  });

  it("shows story count", () => {
    render(<ResultHeader stories={sampleStories} onReset={vi.fn()} />);
    expect(screen.getByText(/1/)).toBeInTheDocument();
  });
});
