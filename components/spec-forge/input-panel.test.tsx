import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InputPanel } from "./input-panel";

const noop = () => {};
const asyncNoop = async () => {};

const defaultProps = {
  textInput: "",
  urlInput: "",
  urlAdditionalText: "",
  activeTab: "text" as const,
  isGenerating: false,
  error: null,
  onTextInputChange: noop,
  onUrlInputChange: noop,
  onUrlAdditionalTextChange: noop,
  onTabChange: noop,
  onGenerate: asyncNoop,
};

describe("InputPanel", () => {
  it("renders the generate button", () => {
    render(<InputPanel {...defaultProps} />);
    expect(screen.getByRole("button", { name: /srs 생성/i })).toBeInTheDocument();
  });

  it("shows text tab and url tab", () => {
    render(<InputPanel {...defaultProps} />);
    expect(screen.getByRole("tab", { name: /텍스트/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /url/i })).toBeInTheDocument();
  });

  it("calls onGenerate when button is clicked", async () => {
    const onGenerate = vi.fn().mockResolvedValue(undefined);
    render(<InputPanel {...defaultProps} onGenerate={onGenerate} />);
    fireEvent.click(screen.getByRole("button", { name: /srs 생성/i }));
    expect(onGenerate).toHaveBeenCalledOnce();
  });

  it("disables button and inputs when isGenerating is true", () => {
    render(<InputPanel {...defaultProps} isGenerating={true} />);
    expect(screen.getByRole("button", { name: /생성 중/i })).toBeDisabled();
  });

  it("shows error message when error is provided", () => {
    render(<InputPanel {...defaultProps} error="프로젝트 설명을 입력해주세요." />);
    expect(screen.getByText("프로젝트 설명을 입력해주세요.")).toBeInTheDocument();
  });

  it("calls onTextInputChange when textarea value changes", () => {
    const onTextInputChange = vi.fn();
    render(<InputPanel {...defaultProps} onTextInputChange={onTextInputChange} />);
    const textarea = screen.getByPlaceholderText(/프로젝트를 설명해주세요/i);
    fireEvent.change(textarea, { target: { value: "새 내용" } });
    expect(onTextInputChange).toHaveBeenCalledWith("새 내용");
  });

  it("calls onTabChange when URL tab is clicked", async () => {
    const user = userEvent.setup();
    const onTabChange = vi.fn();
    render(<InputPanel {...defaultProps} onTabChange={onTabChange} />);
    await user.click(screen.getByRole("tab", { name: /url/i }));
    expect(onTabChange).toHaveBeenCalledWith("url");
  });
});
