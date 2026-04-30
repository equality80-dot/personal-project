import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StoryCard } from "./story-card";
import type { UserStory } from "@/types/spec-forge";

const sampleStory: UserStory = {
  id: "US-1",
  title: "사용자는 할 일을 추가할 수 있다",
  acceptanceCriteria: [
    { id: "AC-1-1", text: "제목 입력 후 저장 시 목록에 나타난다", isAmbiguous: false },
    { id: "AC-1-2", text: "시스템이 빠르게 반응해야 한다", isAmbiguous: true },
  ],
  testCases: [
    {
      id: "TC-001",
      title: "할 일 추가 성공",
      precondition: "앱이 실행 중이다",
      steps: "1. 제목 입력\n2. 저장 클릭",
      expectedResult: "목록에 항목이 추가된다",
    },
  ],
};

const noop = () => {};

describe("StoryCard", () => {
  it("renders the story title and id", () => {
    render(<StoryCard story={sampleStory} onRegenAmbiguousAC={noop} onEditTitle={noop} onEditAC={noop} />);
    expect(screen.getByText("사용자는 할 일을 추가할 수 있다")).toBeInTheDocument();
    expect(screen.getByText("US-1")).toBeInTheDocument();
  });

  it("renders all acceptance criteria", () => {
    render(<StoryCard story={sampleStory} onRegenAmbiguousAC={noop} onEditTitle={noop} onEditAC={noop} />);
    expect(screen.getByText("제목 입력 후 저장 시 목록에 나타난다")).toBeInTheDocument();
    expect(screen.getByText("시스템이 빠르게 반응해야 한다")).toBeInTheDocument();
  });

  it("shows warning badge for ambiguous AC", () => {
    render(<StoryCard story={sampleStory} onRegenAmbiguousAC={noop} onEditTitle={noop} onEditAC={noop} />);
    expect(screen.getByText(/모호/i)).toBeInTheDocument();
  });

  it("does not show warning badge for non-ambiguous AC", () => {
    const nonAmbiguousStory: UserStory = {
      ...sampleStory,
      acceptanceCriteria: [{ id: "AC-1-1", text: "명확한 기준", isAmbiguous: false }],
    };
    render(<StoryCard story={nonAmbiguousStory} onRegenAmbiguousAC={noop} onEditTitle={noop} onEditAC={noop} />);
    expect(screen.queryByText(/모호/i)).not.toBeInTheDocument();
  });

  it("renders test case table with correct columns", () => {
    render(<StoryCard story={sampleStory} onRegenAmbiguousAC={noop} onEditTitle={noop} onEditAC={noop} />);
    expect(screen.getByText("TC-001")).toBeInTheDocument();
    expect(screen.getByText("할 일 추가 성공")).toBeInTheDocument();
    expect(screen.getByText("앱이 실행 중이다")).toBeInTheDocument();
    expect(screen.getByText("목록에 항목이 추가된다")).toBeInTheDocument();
  });

  it("renders AC ids", () => {
    render(<StoryCard story={sampleStory} onRegenAmbiguousAC={noop} onEditTitle={noop} onEditAC={noop} />);
    expect(screen.getByText("AC-1-1")).toBeInTheDocument();
    expect(screen.getByText("AC-1-2")).toBeInTheDocument();
  });

  it("shows refinement textarea below ambiguous AC", () => {
    render(<StoryCard story={sampleStory} onRegenAmbiguousAC={noop} onEditTitle={noop} onEditAC={noop} />);
    expect(screen.getByPlaceholderText(/보완/i)).toBeInTheDocument();
  });

  it("shows regen button for ambiguous AC", () => {
    render(<StoryCard story={sampleStory} onRegenAmbiguousAC={noop} onEditTitle={noop} onEditAC={noop} />);
    expect(screen.getByRole("button", { name: /이 항목 재생성/i })).toBeInTheDocument();
  });

  it("calls onRegenAmbiguousAC with correct args when regen button is clicked", async () => {
    const user = userEvent.setup();
    const onRegenAmbiguousAC = vi.fn();
    render(<StoryCard story={sampleStory} onRegenAmbiguousAC={onRegenAmbiguousAC} onEditTitle={noop} onEditAC={noop} />);

    const textarea = screen.getByPlaceholderText(/보완/i);
    await user.type(textarea, "200ms 이내");

    await user.click(screen.getByRole("button", { name: /이 항목 재생성/i }));
    expect(onRegenAmbiguousAC).toHaveBeenCalledWith("US-1", "AC-1-2", "200ms 이내");
  });
});
