import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { InlineEdit } from "./inline-edit";

describe("InlineEdit", () => {
  it("renders the current value as text by default", () => {
    render(<InlineEdit value="초기 텍스트" onSave={vi.fn()} />);
    expect(screen.getByText("초기 텍스트")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("switches to input mode when clicked", async () => {
    const user = userEvent.setup();
    render(<InlineEdit value="초기 텍스트" onSave={vi.fn()} />);
    await user.click(screen.getByText("초기 텍스트"));
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("shows confirm and cancel buttons in edit mode", async () => {
    const user = userEvent.setup();
    render(<InlineEdit value="초기 텍스트" onSave={vi.fn()} />);
    await user.click(screen.getByText("초기 텍스트"));
    expect(screen.getByRole("button", { name: /확인/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /취소/i })).toBeInTheDocument();
  });

  it("calls onSave with new value when confirm is clicked", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<InlineEdit value="초기 텍스트" onSave={onSave} />);

    await user.click(screen.getByText("초기 텍스트"));
    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "수정된 텍스트");
    await user.click(screen.getByRole("button", { name: /확인/i }));

    expect(onSave).toHaveBeenCalledWith("수정된 텍스트");
    expect(screen.getByText("수정된 텍스트")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("restores original value when cancel is clicked", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<InlineEdit value="초기 텍스트" onSave={onSave} />);

    await user.click(screen.getByText("초기 텍스트"));
    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "임시 입력");
    await user.click(screen.getByRole("button", { name: /취소/i }));

    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByText("초기 텍스트")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("calls onSave when Enter is pressed (single-line mode)", async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    render(<InlineEdit value="초기 텍스트" onSave={onSave} />);

    await user.click(screen.getByText("초기 텍스트"));
    const input = screen.getByRole("textbox");
    await user.clear(input);
    await user.type(input, "엔터로 저장{Enter}");

    expect(onSave).toHaveBeenCalledWith("엔터로 저장");
  });

  it("exits edit mode when Escape is pressed", async () => {
    const user = userEvent.setup();
    render(<InlineEdit value="초기 텍스트" onSave={vi.fn()} />);

    await user.click(screen.getByText("초기 텍스트"));
    fireEvent.keyDown(screen.getByRole("textbox"), { key: "Escape" });

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByText("초기 텍스트")).toBeInTheDocument();
  });
});
